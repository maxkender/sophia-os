import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronDown, Download, ExternalLink, Link2Off, MoreHorizontal, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { BarreChargement } from "@/components/ui/progress";
import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { lireBonus, lireReglagesBonus, marquerBonusPaye } from "@/features/bonus/api";
import { prochainLundiBonus } from "@/features/bonus/logique";
import { ajouterJours } from "@/features/onboarding/datesRuul";
import { BadgePosteur } from "@/features/ruul/BadgePlateforme";
import { marquerPayee, marquerSemaineSuivante } from "@/features/paie/api";
import { dollars } from "@/features/paie/logique";
import { Case, CelluleContrat } from "@/features/paie/TableauPaie";
import { supabase } from "@/lib/supabase/client";
import { telechargerCsv } from "@/lib/csv";
import { cn } from "@/lib/utils";

import { BoutonPayer, EtatPaiementLigne } from "@/features/paie/api-upwork/DialogPaiement";
import { lireEtatPaiementsApi, type EtatPaiementApi } from "@/features/paie/api-upwork/api";
import { useAuth } from "@/features/auth/AuthContext";
import {
  corrigerPaie,
  exclurePaie,
  fixerTarifContrat,
  lireJalonsPaie,
  lireListePaie,
  lireSourcesDecisions,
  lireTarifsPaie,
  relireJalonsUpwork,
  type LigneListePaie,
  type TarifPaie,
} from "./api";
import { ContratsATerminer } from "./ContratsATerminer";
import { PaieAuto } from "./PaieAuto";
import { SimulationPaie } from "./SimulationPaie";
import {
  actionAffichee,
  besoinPaye,
  besoinSuivante,
  consigne,
  csvListe,
  differentDeZone,
  noteJalon,
  parEquipe,
  postsParCompte,
  raisonsLigne,
  resteAFaire,
  totauxPaie,
  TEXTES_NOTE_JALON,
  type ActionAffichee,
} from "./logique";


const VARIANTE_ACTION: Record<ActionAffichee, "success" | "warning" | "error" | "info" | "secondary" | "outline"> = {
  a_verifier: "warning",
  payer: "success",
  payer_moins: "warning",
  kill: "error",
  modifier: "info",
  annuler: "error",
  rien: "secondary",
  legacy: "info",
};

/** « Modifier le montant » (raison obligatoire) et « Retirer de la liste », journalisés (0380). */
function MenuLigne({ l, tarif }: { l: LigneListePaie; tarif?: TarifPaie }) {
  const { t, i18n } = useTranslation();
  const admin = useAuth().role === "admin";
  const queryClient = useQueryClient();
  const [tarifContrat, setTarifContrat] = React.useState(tarif?.tarif_contrat === null || tarif?.tarif_contrat === undefined ? "" : String(tarif.tarif_contrat));
  const fixer = useMutation({
    mutationFn: () => fixerTarifContrat(tarif!.contrat_id!, tarifContrat.trim() === "" ? null : Number(tarifContrat)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["paie"] }),
  });
  const [ouvert, setOuvert] = React.useState(false);
  const [montant, setMontant] = React.useState(String(l.montant));
  const [raison, setRaison] = React.useState("");
  const action = useMutation({
    mutationFn: (quoi: "montant" | "calcul" | "retirer" | "remettre") =>
      quoi === "montant"
        ? corrigerPaie(l.id, Number(montant), raison)
        : quoi === "calcul"
          ? corrigerPaie(l.id, null, raison)
          : exclurePaie(l.id, quoi === "retirer", raison),
    onSuccess: () => {
      setOuvert(false);
      setRaison("");
      void queryClient.invalidateQueries({ queryKey: ["paie"] });
    },
  });
  const raisonOk = raison.trim().length > 0;
  const montantOk = montant.trim() !== "" && Number(montant) >= 0;
  return (
    <>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="size-7"
        disabled={Boolean(l.paye_at)}
        aria-label={t("paie.liste.menu", { nom: l.poster_nom ?? "" })}
        onClick={() => setOuvert(true)}
      >
        <MoreHorizontal className="size-4" />
      </Button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogPopup className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">{l.poster_nom}</DialogTitle>
            <DialogDescription>
              {t("paie.liste.cols.montant")} : {dollars(l.montant, i18n.resolvedLanguage ?? "fr")}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="space-y-3 pb-5">
            <label className="block space-y-1 text-sm">
              <span className="text-xs text-muted-foreground">{t("paie.liste.raison")}</span>
              <Input value={raison} onChange={(e) => setRaison(e.target.value)} aria-label={t("paie.liste.raison")} />
            </label>
            {!l.exclu && (
              <div className="flex items-end gap-2">
                <label className="flex-1 space-y-1 text-sm">
                  <span className="text-xs text-muted-foreground">{t("paie.liste.nouveauMontant")}</span>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    aria-label={t("paie.liste.nouveauMontant")}
                  />
                </label>
                <Button
                  size="sm"
                  disabled={!raisonOk || !montantOk || action.isPending}
                  onClick={() => action.mutate("montant")}
                >
                  {t("paie.liste.modifierMontant")}
                </Button>
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {l.montant_corrige !== null && (
                <Button size="sm" variant="ghost" disabled={action.isPending} onClick={() => action.mutate("calcul")}>
                  {t("paie.liste.revenirCalcul")}
                </Button>
              )}
              {l.exclu ? (
                <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate("remettre")}>
                  {t("paie.liste.remettre")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={!raisonOk || action.isPending}
                  onClick={() => action.mutate("retirer")}
                >
                  {t("paie.liste.retirer")}
                </Button>
              )}
            </div>
            <ErreurChargement erreur={action.error} />
            {/* Prompt 21, S : l'admin fixe le tarif d'un contrat impossible à déduire. */}
            {admin && tarif?.contrat_id && (
              <div className="space-y-1 border-t pt-3">
                <p className="text-xs text-muted-foreground">{t("paie.liste.tarifs.fixerAide", { raison: tarif.raison ?? "—" })}</p>
                <div className="flex items-end gap-2">
                  <label className="flex-1 space-y-1 text-sm">
                    <span className="text-xs text-muted-foreground">{t("paie.liste.tarifs.fixer")}</span>
                    <Input
                      type="number"
                      min={1}
                      step="0.01"
                      value={tarifContrat}
                      onChange={(e) => setTarifContrat(e.target.value)}
                      aria-label={t("paie.liste.tarifs.fixer")}
                    />
                  </label>
                  <Button size="sm" variant="outline" disabled={fixer.isPending} onClick={() => fixer.mutate()}>
                    {t("paie.liste.tarifs.enregistrer")}
                  </Button>
                </div>
                <ErreurChargement erreur={fixer.error} />
              </div>
            )}
          </DialogPanel>
        </DialogPopup>
      </Dialog>
    </>
  );
}

/** Le texte du badge : « Payer moins 2 $ », « À vérifier »… */
function useTexteAction() {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  return (l: LigneListePaie) => {
    const a = actionAffichee(l);
    return a === "payer_moins" ? t("paie.liste.actions.payer_moins", { retenue: dollars(l.retenue, langue) }) : t(`paie.liste.actions.${a}`);
  };
}

/** Le lien du contrat : une icône ; manquant, une petite icône rouge (à compléter plus haut). */
function IconeContrat({ lien }: { lien: string | null }) {
  const { t } = useTranslation();
  if (lien) {
    return (
      <a
        href={lien}
        target="_blank"
        rel="noreferrer"
        className="inline-flex text-primary hover:opacity-80"
        title={t("paie.contrat")}
        aria-label={t("paie.contrat")}
      >
        <ExternalLink className="size-3.5" />
      </a>
    );
  }
  return (
    <span className="inline-flex text-destructive" title={t("paie.lienManquant")} aria-label={t("paie.lienManquant")} data-contrat-manquant>
      <Link2Off className="size-3.5" />
    </span>
  );
}

/** Prompt 21, S : le tarif du contrat (hebdo par compte, Legacy, ou à vérifier). */
function CelluleTarifContrat({ tarif }: { tarif?: TarifPaie }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  if (!tarif?.rythme) return <span className="text-muted-foreground">—</span>;
  const different = differentDeZone(tarif);
  if (tarif.rythme === "legacy") {
    return (
      <span className="text-xs font-medium text-info-foreground" title={tarif.raison ?? ""}>
        {t("paie.liste.tarifs.legacy", { montant: dollars(tarif.montant ?? 0, langue), jours: tarif.periode_jours ?? "?" })}
      </span>
    );
  }
  if (tarif.rythme === "a_verifier") {
    return (
      <span className="text-xs font-medium text-destructive" title={tarif.raison ?? ""} data-tarif-a-verifier>
        {t("paie.liste.tarifs.aVerifier")}
      </span>
    );
  }
  return (
    <span className={cn("tabular-nums", different && "font-semibold text-warning-foreground")} title={tarif.raison ?? ""}>
      {tarif.tarif_contrat === null ? "—" : dollars(tarif.tarif_contrat, langue)}
      {tarif.force && <span className="ml-1 text-xs text-muted-foreground">{t("paie.liste.tarifs.force")}</span>}
    </span>
  );
}

function LignePaie({
  l,
  semaine,
  simulation,
  etatApi,
  admin,
  tarif,
  source,
}: {
  l: LigneListePaie;
  semaine: string;
  simulation: boolean;
  etatApi?: EtatPaiementApi;
  admin: boolean;
  tarif?: TarifPaie;
  /** 0530 : la décision qui touche cette ligne et d'où elle vient. */
  source?: string;
}) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  const texteAction = useTexteAction();
  const action = actionAffichee(l);
  const texte = consigne(l, semaine);
  const note = noteJalon(l, semaine);
  const raisons = raisonsLigne(l);
  return (
    <TRow data-paie={l.poster_nom ?? l.id} className={cn(l.exclu && "opacity-60", l.paye_at && "bg-success/5")}>
      <TCell className={cn("align-top", "font-medium")}>
        <span className="inline-flex items-center gap-1.5">
          {l.poster_nom}
          <BadgePosteur posterId={l.poster_id} />
          <IconeContrat lien={l.contrat_url} />
        </span>
        {l.exclu && (
          <p className="text-xs font-normal text-destructive-foreground">{t("paie.liste.retire", { raison: l.exclu_raison })}</p>
        )}
        {source && <p className="text-xs font-normal text-destructive-foreground" data-testid="source-decision">{source}</p>}
        {raisons
          .filter((r) => r === "tarif_manquant")
          .map((r) => (
            <p key={r} className="text-xs font-normal text-warning-foreground">
              {t(`paie.liste.raisons.${r}`)}
            </p>
          ))}
        {l.premiere_semaine && l.bonus > 0 && (
          <p className="text-xs font-normal text-muted-foreground">
            {t("paie.liste.premiereSemaine", { bonus: dollars(l.bonus, langue) })}
          </p>
        )}
      </TCell>
      <TCell className={cn("align-top", "text-xs text-muted-foreground")}>{l.upwork_compte ?? "—"}</TCell>
      <TCell className={cn("align-top", "tabular-nums")}>{l.nb_comptes}</TCell>
      <TCell className={cn("align-top", "text-xs tabular-nums")}>{postsParCompte(l) || "—"}</TCell>
      <TCell className={cn("align-top", "tabular-nums")}>{l.tarif === null ? "—" : dollars(l.tarif, langue)}</TCell>
      <TCell className={cn("align-top", "tabular-nums text-muted-foreground")}>
        {tarif?.tarif_zone === null || tarif?.tarif_zone === undefined ? "—" : dollars(tarif.tarif_zone, langue)}
      </TCell>
      <TCell className="align-top">
        <CelluleTarifContrat tarif={tarif} />
      </TCell>
      <TCell className={cn("align-top", "tabular-nums")}>
        <span className="font-semibold">{action === "a_verifier" ? "—" : dollars(l.montant, langue)}</span>
        {l.montant_corrige !== null && (
          <p className="text-xs text-muted-foreground">
            {t("paie.liste.corrige", { raison: l.raison_correction, calcule: dollars(l.montant_calcule, langue) })}
          </p>
        )}
      </TCell>
      <TCell className="align-top">
        <Badge variant={VARIANTE_ACTION[action]}>{texteAction(l)}</Badge>
        {texte && (
          <p className="mt-1 max-w-72 text-xs font-medium" data-consigne>
            {texte}
          </p>
        )}
        {note && (
          <p className="mt-0.5 text-xs text-warning-foreground" data-note-jalon={note}>
            {TEXTES_NOTE_JALON[note]}
          </p>
        )}
        {action === "rien" &&
          raisons
            .filter((r) => r !== "tarif_manquant")
            .map((r) => (
              <p key={r} className="mt-0.5 text-xs text-muted-foreground">
                {t(`paie.liste.raisons.${r}`)}
              </p>
            ))}
      </TCell>
      <TCell className="align-top">
        {!l.exclu && !simulation && besoinPaye(l) && (
          <Case
            coche={Boolean(l.paye_at)}
            libelle={t("paie.liste.cols.paye")}
            aideAnnuler={t("paie.liste.cols.paye")}
            basculer={(c) => marquerPayee(l.id, c)}
          />
        )}
      </TCell>
      <TCell className="align-top">
        {!l.exclu && !simulation && besoinSuivante(l) && (
          <Case
            coche={Boolean(l.semaine_suivante_faite_at)}
            libelle={t("paie.liste.cols.suivante")}
            aideAnnuler={t("paie.liste.cols.suivante")}
            basculer={(c) => marquerSemaineSuivante(l.id, c)}
          />
        )}
      </TCell>
      <TCell className="align-top">
        {etatApi ? (
          <EtatPaiementLigne etat={etatApi} admin={admin} />
        ) : (
          !simulation &&
          !l.exclu &&
          !l.paye_at &&
          besoinPaye(l) && (
            <BoutonPayer semaine={semaine} ids={[l.id]} titre={t("paie.api.titreLigne", { nom: l.poster_nom ?? "" })} libelle={t("paie.api.payer")} petit />
          )
        )}
      </TCell>
      <TCell className={cn("align-top", "w-8")}>{!simulation && <MenuLigne l={l} tarif={tarif} />}</TCell>
    </TRow>
  );
}

function Tableau({
  lignes,
  semaine,
  simulation,
  etatsApi,
  admin,
  tarifs,
  sources,
}: {
  sources?: Map<string, string>;
  lignes: LigneListePaie[];
  semaine: string;
  simulation: boolean;
  etatsApi: Map<string, EtatPaiementApi>;
  admin: boolean;
  tarifs: Map<string, TarifPaie>;
}) {
  const { t } = useTranslation();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <Table className="min-w-[1100px]">
        <THead className="bg-muted/40">
          <TRow>
            {(["posteur", "compteUpwork", "comptes", "posts", "tarif", "tarifZone", "tarifContrat", "montant", "action", "paye", "suivante"] as const).map(
              (c) => (
                <TH key={c} className="whitespace-nowrap">
                  {t(`paie.liste.cols.${c}`)}
                </TH>
              ),
            )}
            <TH className="whitespace-nowrap">{t("paie.api.colonne")}</TH>
            <TH className="whitespace-nowrap" />
          </TRow>
        </THead>
        <TBody className="divide-y">
          {lignes.map((l) => (
            <LignePaie key={l.id} l={l} semaine={semaine} simulation={simulation} etatApi={etatsApi.get(l.id)} admin={admin} tarif={tarifs.get(l.poster_id)} source={sources?.get(l.poster_id)} />
          ))}
        </TBody>
      </Table>
    </div>
  );
}

/** « Contrats à compléter » : les posteurs à payer sans lien de contrat, avec le champ pour le coller. */
function ContratsACompleter({ lignes }: { lignes: LigneListePaie[] }) {
  const { t } = useTranslation();
  const manquants = lignes.filter((l) => !l.contrat_url && !l.exclu && actionAffichee(l) !== "rien");
  if (manquants.length === 0) return null;
  return (
    <details className="group rounded-xl border border-destructive/30 bg-destructive/5" data-testid="paie-contrats-a-completer">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3">
        <ChevronDown className="size-4 transition-transform group-[:not([open])]:-rotate-90" aria-hidden />
        <Link2Off className="size-4 text-destructive" aria-hidden />
        <span className="font-medium">{t("paie.liste.contratsACompleter", { n: manquants.length })}</span>
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <p className="text-xs text-muted-foreground">{t("paie.liste.contratsACompleterDesc")}</p>
        <ul className="divide-y rounded-lg border bg-card">
          {manquants.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <span className="text-sm">
                <span className="font-medium">{l.poster_nom}</span>
                <span className="text-muted-foreground"> · {l.equipe ?? t("paie.liste.sansEquipe")}</span>
              </span>
              <CelluleContrat posterId={l.poster_id} lien={l.contrat_url} />
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

/** « Read milestones » : relit chez Upwork la milestone à approuver de chaque contrat (F1). Lecture seule. */
function BoutonJalons() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const relire = useMutation({
    mutationFn: () => relireJalonsUpwork(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["paie", "jalons"] }),
  });
  return (
    <span className="inline-flex items-center gap-2">
      <Button variant="outline" size="sm" disabled={relire.isPending} onClick={() => relire.mutate()} data-testid="relire-jalons">
        <RefreshCw className={cn(relire.isPending && "animate-spin")} />
        {t("paie.liste.jalons.relire")}
      </Button>
      {relire.data && (
        <span className="text-xs text-muted-foreground">
          {t("paie.liste.jalons.lus", { lus: relire.data.lus, contrats: relire.data.contrats })}
        </span>
      )}
      {relire.isError && <span className="text-xs text-destructive">{(relire.error as Error).message}</span>}
    </span>
  );
}

/** Le bloc Comment Masters, seulement le lundi bonus (0374, compteur de 0373). */
function BlocCommentMasters({ lundi }: { lundi: string }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  const donnees = useQuery({
    queryKey: ["paie", "bonus-cm", lundi],
    queryFn: async () => {
      const lignes = (await lireBonus(lundi)).filter((b) => b.type === "comment_master");
      const ids = lignes.map((l) => l.poster_id);
      const [noms, mandats] = await Promise.all([
        ids.length
          ? supabase.from("profiles").select("id, prenom, nom").in("id", ids)
          : Promise.resolve({ data: [], error: null }),
        ids.length
          ? supabase.from("comment_master_mandats").select("profile_id, langue").in("profile_id", ids)
          : Promise.resolve({ data: [], error: null }),
      ]);
      const langues = new Map<string, string[]>();
      for (const m of mandats.data ?? []) {
        const id = m.profile_id as string;
        if (!langues.get(id)?.includes(m.langue as string)) langues.set(id, [...(langues.get(id) ?? []), m.langue as string]);
      }
      return {
        lignes,
        noms: new Map((noms.data ?? []).map((p) => [p.id as string, [p.prenom, p.nom].filter(Boolean).join(" ")])),
        langues: new Map([...langues].map(([id, ls]) => [id, ls.join(", ")])),
      };
    },
  });
  const fmt = new Intl.DateTimeFormat(langue, { day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <Card data-testid="paie-bloc-cm">
      <CardHeader>
        <CardTitle>{t("paie.liste.cm.titre", { date: fmt.format(new Date(`${lundi}T12:00:00Z`)) })}</CardTitle>
        <CardDescription>{t("paie.liste.cm.desc")}</CardDescription>
      </CardHeader>
      <CardContent>
        {donnees.data && donnees.data.lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("paie.liste.cm.aucun")}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table className="min-w-[720px]">
              <THead className="bg-muted/40">
                <TRow>
                  {(["nom", "pays", "contrat", "done", "montant", "action", "paye"] as const).map((c) => (
                    <TH key={c} className="whitespace-nowrap">
                      {t(`paie.liste.cm.cols.${c}`)}
                    </TH>
                  ))}
                </TRow>
              </THead>
              <TBody className="divide-y">
                {(donnees.data?.lignes ?? []).map((b) => (
                  <TRow key={b.id} data-cm={b.poster_id}>
                    <TCell className={cn("align-top", "font-medium")}>{donnees.data!.noms.get(b.poster_id) ?? "—"}</TCell>
                    <TCell className="align-top">{donnees.data!.langues.get(b.poster_id) ?? "—"}</TCell>
                    <TCell className="align-top">
                      {b.contrat_url ? (
                        <a
                          href={b.contrat_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline"
                        >
                          {t("paie.contrat")}
                          <ExternalLink className="size-3" aria-hidden />
                        </a>
                      ) : (
                        <span className="text-xs font-medium text-destructive">{t("paie.lienManquant")}</span>
                      )}
                    </TCell>
                    <TCell className={cn("align-top", "tabular-nums")}>
                      {b.quantite}
                      {b.verifies !== null && (
                        <p className="text-xs text-muted-foreground">{t("paie.liste.cm.verifies", { n: b.verifies })}</p>
                      )}
                    </TCell>
                    <TCell className={cn("align-top", "font-semibold tabular-nums")}>{dollars(b.montant, langue)}</TCell>
                    <TCell className="align-top">
                      <Badge variant="info">{t("paie.liste.cm.action")}</Badge>
                    </TCell>
                    <TCell className="align-top">
                      <Case
                        coche={b.statut === "paye"}
                        libelle={t("paie.liste.cols.paye")}
                        aideAnnuler={t("paie.liste.cols.paye")}
                        basculer={(c) => marquerBonusPaye(b.id, c)}
                      />
                    </TCell>
                  </TRow>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * La liste de paie du lundi (0380), pour l'admin et le Head of Ops : une
 * seule liste pour la semaine `semaine` (son lundi), un bloc repliable par
 * équipe avec son total, le total général en haut, et le bloc Comment Masters
 * le lundi bonus. `simulation` : la liste calculée avec les règles v3 sur les
 * données d'aujourd'hui, sans rien enregistrer ni rien cocher.
 */
export function ListePaie({ semaine, simulation = false }: { semaine: string; simulation?: boolean }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  const liste = useQuery({
    queryKey: ["paie", "liste", semaine, simulation],
    queryFn: () => lireListePaie(semaine, simulation),
  });
  const reglagesBonus = useQuery({ queryKey: ["reglages", "bonus"], queryFn: lireReglagesBonus });
  // 0530 : les décisions (Kill samedi…) et leur source, sur chaque ligne touchée.
  const sources = useQuery({ queryKey: ["paie", "sources", semaine], queryFn: () => lireSourcesDecisions(semaine) });
  const lundiPaie = ajouterJours(semaine, 7);
  const lundiBonus =
    reglagesBonus.data && prochainLundiBonus(lundiPaie, reglagesBonus.data.premier_lundi) === lundiPaie;
  const { role } = useAuth();
  // Les paiements par l'API de la semaine (prompt 14, point 3, 0399).
  const etatsApi = useQuery({
    queryKey: ["paie", "api-etat", semaine],
    queryFn: () => lireEtatPaiementsApi(semaine),
    enabled: !simulation,
  });
  const etats = etatsApi.data ?? new Map<string, EtatPaiementApi>();
  // La milestone à approuver de chaque posteur, relue chez Upwork (F1, 0398).
  const posterIds = (liste.data ?? []).map((l) => l.poster_id);
  const jalons = useQuery({
    queryKey: ["paie", "jalons", posterIds],
    queryFn: () => lireJalonsPaie(posterIds),
    enabled: !simulation && posterIds.length > 0,
  });
  const lignes = React.useMemo(
    () => (liste.data ?? []).map((l) => ({ ...l, jalon: jalons.data?.get(l.poster_id) ?? null })),
    [liste.data, jalons.data],
  );
  // Prompt 21, S : le tarif du contrat et celui de la zone.
  const tarifsQ = useQuery({
    queryKey: ["paie", "tarifs", posterIds],
    queryFn: () => lireTarifsPaie(posterIds),
    enabled: posterIds.length > 0,
  });
  const tarifs = tarifsQ.data ?? new Map<string, TarifPaie>();
  const nbDifferents = lignes.filter((l) => differentDeZone(tarifs.get(l.poster_id))).length;
  // « À faire » par défaut : cache « Nothing to pay », les lignes terminées et les retirées.
  const [toutVoir, setToutVoir] = React.useState(false);
  const [seulementDifferents, setSeulementDifferents] = React.useState(false);
  const visibles = (toutVoir ? lignes : lignes.filter(resteAFaire)).filter(
    (l) => !seulementDifferents || differentDeZone(tarifs.get(l.poster_id)),
  );
  // Les totaux d'une équipe restent ceux de toute l'équipe, même filtrée.
  const totauxEquipe = new Map(parEquipe(lignes).map((e) => [e.equipe, e.totaux]));
  const equipes = parEquipe(visibles).map((e) => ({ ...e, totaux: totauxEquipe.get(e.equipe) ?? e.totaux }));
  const tot = totauxPaie(lignes);
  const texteAction = useTexteAction();
  const exporter = (ls: LigneListePaie[], nom: string) =>
    telechargerCsv(`paie_${simulation ? "simulation_" : ""}${nom}_${semaine}.csv`, csvListe(ls, texteAction, semaine));
  const slug = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  return (
    <div className="space-y-4" data-testid="liste-paie">
      {simulation && (
        <Alert variant="info" data-testid="paie-simulation">
          <AlertTitle>{t("paie.liste.simulationBandeau")}</AlertTitle>
        </Alert>
      )}
      {!simulation && <PaieAuto semaine={semaine} />}
      {/* Prompt 26 : la paie du lundi, simulée (rien n'est payé). */}
      {!simulation && <SimulationPaie />}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-4 py-3">
        <p className="text-sm font-medium tabular-nums">
          {t("paie.liste.totalGeneral", {
            total: dollars(tot.total, langue),
            reste: dollars(tot.reste, langue),
            payees: tot.payees,
            lignes: tot.lignes,
          })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border p-0.5 text-sm" role="group" aria-label={t("paie.liste.filtre.label")}>
            {([false, true] as const).map((tout) => (
              <button
                key={String(tout)}
                type="button"
                aria-pressed={toutVoir === tout}
                className={cn(
                  "rounded px-2.5 py-1",
                  toutVoir === tout ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                )}
                onClick={() => setToutVoir(tout)}
              >
                {tout ? t("paie.liste.filtre.tout", { n: lignes.length }) : t("paie.liste.filtre.aFaire", { n: lignes.filter(resteAFaire).length })}
              </button>
            ))}
          </div>
          <Button
            variant={seulementDifferents ? "default" : "outline"}
            size="sm"
            aria-pressed={seulementDifferents}
            data-testid="filtre-different-zone"
            onClick={() => setSeulementDifferents((v) => !v)}
          >
            {t("paie.liste.tarifs.filtre", { n: nbDifferents })}
          </Button>
          {!simulation && <BoutonJalons />}
          <Button variant="outline" size="sm" disabled={lignes.length === 0} onClick={() => exporter(lignes, "tout")}>
            <Download />
            {t("paie.liste.exporter")}
          </Button>
        </div>
      </div>

      <ContratsACompleter lignes={lignes} />
      {!simulation && <ContratsATerminer lundi={semaine} />}

      {liste.isLoading && <BarreChargement actif />}
      <ErreurChargement erreur={liste.error} />
      {liste.data && lignes.length === 0 && <p className="text-sm text-muted-foreground">{t("paie.liste.vide")}</p>}
      {liste.data && lignes.length > 0 && visibles.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("paie.liste.toutFait")}</p>
      )}

      {equipes.map((e) => (
        <details key={e.equipe ?? "aucune"} open className="group rounded-xl border bg-card" data-equipe={e.equipe ?? ""}>
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3">
            <ChevronDown className="size-4 transition-transform group-[:not([open])]:-rotate-90" aria-hidden />
            <span className="font-medium">{e.equipe ?? t("paie.liste.sansEquipe")}</span>
            <span className="text-sm tabular-nums text-muted-foreground">
              {t("paie.liste.totalEquipe", { total: dollars(e.totaux.total, langue), reste: dollars(e.totaux.reste, langue) })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-7"
              onClick={(ev) => {
                ev.preventDefault();
                exporter(
                  lignes.filter((l) => l.equipe === e.equipe),
                  slug(e.equipe ?? "sans-equipe"),
                );
              }}
            >
              <Download />
              {t("paie.liste.exporterEquipe")}
            </Button>
            {!simulation && (
              <BoutonPayer
                semaine={semaine}
                ids={e.lignes.filter((l) => !l.exclu && !l.paye_at && besoinPaye(l) && !etats.has(l.id)).map((l) => l.id)}
                titre={t("paie.api.titreEquipe", { equipe: e.equipe ?? t("paie.liste.sansEquipe") })}
                libelle={t("paie.api.payerEquipe")}
              />
            )}
          </summary>
          <div className="px-4 pb-4">
            <Tableau lignes={e.lignes} semaine={semaine} simulation={simulation} etatsApi={etats} admin={role === "admin"} tarifs={tarifs} sources={sources.data} />
          </div>
        </details>
      ))}

      {lundiBonus && !simulation && <BlocCommentMasters lundi={lundiPaie} />}
    </div>
  );
}
