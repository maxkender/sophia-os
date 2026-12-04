import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { envoyerFile } from "@/features/auto/sent/attenteApi";
import { useAuth } from "@/features/auth/AuthContext";
import { deciderCkd, recreerShadowban } from "@/features/ckd/api";
import { aujourdhuiParis } from "@/features/moteur/cohortes";
import { conversationDe, useConversations } from "@/features/upwork/conversation";
import { LienConversation } from "@/features/upwork/LienConversation";
import { cn } from "@/lib/utils";
import { BadgeProblemesPosteur, useResumeProblemes } from "@/features/problemes/BadgeProblemesPosteur";
import type { ResumeProblemes } from "@/features/problemes/api";
import { duHub, plateformeDe, useIdsMellow, useIdsRuul } from "@/features/ruul/canal";

import { ContexteJeudi } from "./ContexteJeudi";
import { lireContexte } from "./contexte";
import { FicheSamedi } from "./FicheSamedi";
import { lireEtatsHandle, marquerKillSamedi, phraseStatut } from "./handlesEtat";
import { LigneHandle } from "./LigneHandle";
import { LigneMellow, lireDecisionsMellow } from "./LigneMellow";
import { BadgePlateforme, LigneRuul } from "./LigneRuul";
import { BadgesPosteur, StatutCompte } from "./LigneStatut";
import { lundiDeLaSemaine } from "./logique";
import { marquerRituelFait, recreerManuel, vuesCompte } from "./rituelsFaits";
import { lireDecisionsRuul, nudgerRuul } from "./ruulDecisions";
import { evaluerCompte, lireExtras, ordreStatut } from "./statutCompte";
import {
  attendusJusquIci,
  type ChoixJeudi,
  choixJeudiInitial,
  type CompteSemaine,
  FILTRES_VIDES,
  filtrerComptes,
  lireSemaineComptes,
  lireBrouillonsJeudi,
  jourMois,
  type Tri,
  trierComptes,
  validerNudgesJeudi,
} from "./semaineComptes";
import { BarreFiltres, CelluleCompte, CellulesJours, CelluleVues, Choix, EnTetesJours, Signaux, TD } from "./TableauComptes";

// 30/11 (nettoyage /admin/auto, étape 3) : tableau dense ; les petites lignes sous un compte
// restent en text-[11px] (text-xs les ferait passer à la ligne). Ailleurs, text-xs.

const CHOIX: readonly ChoixJeudi[] = ["nudge", "recreate", "kill_samedi", "rien"];

type FiltrePlateforme = "" | "ruul" | "mellow" | "upwork";

/**
 * 19/11 (Max) : pour un posteur Ruul, une relance qui n'a pas pu partir parce qu'un canal est en pause (DM Slack) n'est
 * pas un échec : la catégorie « Reminder failed » n'est pas montrée sur sa ligne.
 */
function sansRelanceEchec(r: ResumeProblemes | undefined): ResumeProblemes | undefined {
  if (!r?.categories?.includes("relance_echec")) return r;
  const categories = r.categories.filter((c) => c !== "relance_echec");
  if (!categories.length && !r.kill_samedi_lundi && !r.proposition && !r.attend) return undefined;
  return { ...r, categories, n: Math.max(1, r.n - 1) };
}

/**
 * Prompt 25, partie 3 : Weekly decisions → Thursday. Tous les comptes actifs,
 * une ligne par compte : posts avec lien jour par jour depuis lundi
 * (aujourd'hui compris) et le total, vues des derniers posts, signaux. Pour
 * chaque compte : Nudge, Recreate ou rien, pré-coché (Nudge : a manqué au
 * moins un post avec lien depuis lundi ; Recreate : shadowban supposé ou
 * compte mort). Rien ne part avant « Send » : les Nudge partent sur Slack
 * d'abord (Upwork dans le budget du jour), un par posteur ; les Recreate
 * suivent le parcours existant (contrôle du jeudi, ou page Shadowban).
 */
export function ListeJeudi({ maintenant = new Date() }: { maintenant?: Date }) {
  const { t } = useTranslation();
  const { role } = useAuth();
  // Prompt 25 MAJ : le nudge du jeudi se choisit par Lucia (Head of Ops) ou Max.
  const admin = role === "admin" || role === "head_of_ops";
  const qc = useQueryClient();
  const aujourdhui = aujourdhuiParis(maintenant);
  const lundi = lundiDeLaSemaine(aujourdhui);
  const lu = useQuery({ queryKey: ["semaine-comptes", lundi, aujourdhui], queryFn: () => lireSemaineComptes(lundi, aujourdhui) });
  const extras = useQuery({ queryKey: ["semaine-extras", lundi], queryFn: () => lireExtras(lundi) });
  const comptesListe = React.useMemo(() => (lu.data ?? []).filter((c) => c.cohorte_lundi === lundi).map((c) => c.compte_id).sort(), [lu.data, lundi]);
  const etats = useQuery({
    queryKey: ["handles-etat", lundi, comptesListe],
    queryFn: () => lireEtatsHandle(lundi, comptesListe),
    enabled: comptesListe.length > 0,
  });
  // « Kill Saturday » : gardé tout de suite (rien ne part) ; une autre décision l'annule.
  const kill = useMutation({
    mutationFn: (v: { c: CompteSemaine; marquer: boolean }) => marquerKillSamedi(v.c.compte_id, lundi, phraseStatut(ev(v.c), t), v.marquer),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["handles-etat"] }),
  });
  const [ouverts, setOuverts] = React.useState<Record<string, string | true | undefined>>({});
  const [choix, setChoix] = React.useState<Record<string, ChoixJeudi>>({});
  const [filtres, setFiltres] = React.useState(FILTRES_VIDES);
  const [tri, setTri] = React.useState<Tri>("posts_asc");
  const [bilan, setBilan] = React.useState<string | null>(null);
  // 19/11 (Max) : la plateforme de chaque posteur (Ruul : contrat Hub, pas de contrat Upwork).
  // 03/12 (Max) : Mellow (hors US) est aussi un posteur du Hub : même circuit que Ruul (email + bandeau, jamais de
  // contrat Upwork), avec ses pastilles Mellow. Ruul ne concerne plus que les posteurs US.
  const idsRuul = useIdsRuul();
  const idsMellow = useIdsMellow();
  const plateformeC = React.useCallback((c: CompteSemaine) => plateformeDe(idsRuul, c.poster_id, idsMellow), [idsRuul, idsMellow]);
  /** Posteur du Hub (Ruul ou Mellow). */
  const estRuul = React.useCallback((c: CompteSemaine) => duHub(plateformeC(c)), [plateformeC]);
  const [plateforme, setPlateforme] = React.useState<FiltrePlateforme>("");

  // Correction du prompt 12 : le jeudi, seulement la nouvelle cohorte (1re semaine de posts).
  const liste = React.useMemo(() => (lu.data ?? []).filter((c) => c.cohorte_lundi === lundi), [lu.data, lundi]);
  // 0469 : la conversation Upwork de chaque posteur de la liste.
  const conv = useConversations(liste.map((c) => c.poster_id));
  // Le contexte de chaque posteur (dernier message des deux côtés, connexion, dernier post, stop, absence).
  const posteursListe = React.useMemo(() => [...new Set(liste.map((c) => c.poster_id).filter(Boolean))].sort() as string[], [liste]);
  const contexte = useQuery({
    queryKey: ["contexte-jeudi", lundi, posteursListe],
    queryFn: () => lireContexte(lundi, posteursListe),
    enabled: posteursListe.length > 0,
  });
  const evals = React.useMemo(() => new Map(liste.map((c) => [c.compte_id, evaluerCompte(c, extras.data?.get(c.compte_id), {
    lundi, aujourdhui, maintenant, page: "jeudi", ruul: estRuul(c),
  })])), [liste, extras.data, lundi, aujourdhui, maintenant, estRuul]);
  // Les infos Ruul (contrat Hub, pastilles, emails, réponses, support) des posteurs Ruul de la liste.
  const posteursRuul = React.useMemo(() => posteursListe.filter((p) => idsRuul.has(p)), [posteursListe, idsRuul]);
  const ruul = useQuery({
    queryKey: ["decisions-ruul", posteursRuul],
    queryFn: () => lireDecisionsRuul(posteursRuul),
    enabled: posteursRuul.length > 0,
  });
  // 03/12 : les étapes Mellow (mellow_posteurs) et le contexte des posteurs Mellow de la liste.
  const posteursMellow = React.useMemo(() => posteursListe.filter((p) => idsMellow.has(p)), [posteursListe, idsMellow]);
  const mellow = useQuery({
    queryKey: ["decisions-mellow", posteursMellow],
    queryFn: () => lireDecisionsMellow(posteursMellow),
    enabled: posteursMellow.length > 0,
  });
  const ev = (c: CompteSemaine) => evals.get(c.compte_id)!;
  // 0531 : Recréer décidé dans Problèmes (pré-coché) ; un Kill samedi prévu grise la ligne.
  const brouillons = useQuery({ queryKey: ["jeudi-brouillons", lundi], queryFn: () => lireBrouillonsJeudi(lundi) });
  const resumes = useResumeProblemes();
  const deProblemes = (c: CompteSemaine) => {
    const b = brouillons.data?.get(c.compte_id);
    return b?.raison?.source === "problemes" && b.choix === "recreate" ? b : null;
  };
  const killPrevu = (c: CompteSemaine) => Boolean(resumes.data?.get(c.poster_id)?.kill_samedi_lundi);
  const choixDe = (c: CompteSemaine): ChoixJeudi =>
    choix[c.compte_id] ??
    (etats.data?.get(c.compte_id)?.kill_jeudi_at || killPrevu(c) ? "kill_samedi" : deProblemes(c) && c.recreer ? "recreate" : choixJeudiInitial(c));
  const nudges = liste.filter((c) => choixDe(c) === "nudge");
  // 5/11 : Recreate n'est jamais grisé ; un compte non recommandé passe après confirmation.
  const recreates = liste.filter((c) => choixDe(c) === "recreate");
  const nudgesRuul = nudges.filter(estRuul);
  const nudgesUpwork = nudges.filter((c) => !estRuul(c));
  const recreatesRuul = recreates.filter(estRuul).length;
  const recreatesUpwork = recreates.length - recreatesRuul;
  const parPlateforme = plateforme ? liste.filter((c) => plateformeC(c) === plateforme) : liste;
  const visibles = trierComptes(filtrerComptes(parPlateforme, filtres), tri).sort((a, b) => ordreStatut(ev(a), ev(b)));
  // « À traiter » d'abord ; les comptes sans problème regroupés en bas, fermés.
  const principaux = visibles.filter((c) => ev(c).statut === "rouge" || ev(c).statut === "orange");
  const rienASignaler = visibles.filter((c) => ev(c).statut === "ok" || ev(c).statut === "vert");
  const jours = liste[0]?.jours.map((j) => j.jour) ?? [];

  const envoyer = useMutation({
    mutationFn: async () => {
      // Upwork : comme avant (Slack, file d'envoi). Ruul (19/11) : email + bandeau sur le dashboard, jamais de DM Slack.
      const r = nudgesUpwork.length ? await validerNudgesJeudi(lundi, nudgesUpwork.map((c) => c.compte_id)) : { prepares: 0, deja: 0, sans_canal: 0 };
      const f = r.prepares > 0 ? await envoyerFile() : null;
      const erreurs: string[] = [];
      let ruulEnvoyes = 0;
      if (nudgesRuul.length) {
        try {
          const nr = await nudgerRuul(lundi, nudgesRuul.map((c) => c.compte_id));
          ruulEnvoyes = nr.envoyes ?? 0;
          for (const e of nr.erreurs ?? []) erreurs.push(`Ruul ${e}`);
        } catch (e) {
          erreurs.push(`Ruul : ${(e as Error).message}`);
        }
      }
      let recrees = 0;
      for (const c of recreates) {
        try {
          if (c.recreer === "ckd" && c.ckd_jeudi_id) await deciderCkd(c.ckd_jeudi_id, "recreer", null);
          else {
            if (!c.recreer) await recreerManuel(c.compte_id, vuesCompte(c.vues));
            await recreerShadowban(c.compte_id);
          }
          recrees++;
        } catch (e) {
          erreurs.push(`@${c.handle ?? "?"} : ${(e as Error).message}`);
        }
      }
      // 0540 : le jeudi est fait jusqu'au jeudi suivant.
      await marquerRituelFait("jeudi", lundi, { nudges: r.prepares + ruulEnvoyes, nudges_ruul: ruulEnvoyes, recreates: recrees, erreurs: erreurs.length }).catch(() => undefined);
      return { ...r, partis: f?.envoyes ?? 0, attente: f?.upwork_bloque ?? 0, recrees, erreurs, ruulEnvoyes };
    },
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ["rituels-faits"] });
      setChoix({});
      setBilan(t("autoOnglets.decisions.liste.jeudi.bilan", r) + (r.ruulEnvoyes ? ` · Mellow + Ruul : ${r.ruulEnvoyes} nudge(s) par email + bandeau` : "")
        + (r.erreurs.length ? ` · ${r.erreurs.join(" · ")}` : ""));
      void qc.invalidateQueries({ queryKey: ["decisions-ruul"] });
      void qc.invalidateQueries({ queryKey: ["semaine-comptes"] });
      void qc.invalidateQueries({ queryKey: ["ckd"] });
    },
  });

  const ligne = (c: CompteSemaine) => (
    <React.Fragment key={c.compte_id}>

                <TRow className={cn("border-b border-border/40", ev(c).statut === "rouge" && "bg-destructive/5")} data-compte={c.handle ?? c.compte_id}>
                  <TCell className={TD}>
                    <Choix
                      valeur={choixDe(c)}
                      options={CHOIX}
                      libelle={(o) => t(`autoOnglets.decisions.liste.jeudi.choix.${o}`)}
                      desactives={c.nudge_envoye_at || c.nudge_en_file ? ["nudge"] : []}
                      lecture={!admin || killPrevu(c)}
                      onChange={(o) => {
                        // 5/11 : Recreate non recommandé (le compte fait des vues) : cliquable, avec confirmation.
                        if (o === "recreate" && !c.recreer
                            && !window.confirm(t("autoOnglets.decisions.liste.jeudi.recreerQuandMeme", { vues: (vuesCompte(c.vues) ?? 0).toLocaleString() }))) return;
                        const avant = choixDe(c);
                        setChoix((x) => ({ ...x, [c.compte_id]: o }));
                        if (o === "kill_samedi") kill.mutate({ c, marquer: true });
                        else if (avant === "kill_samedi") kill.mutate({ c, marquer: false });
                      }}
                    />
                    {c.nudge_envoye_at && (
                      <p className="mt-1 text-[11px] text-muted-foreground">{t("autoOnglets.decisions.liste.jeudi.dejaNudge")}</p>
                    )}
                    {deProblemes(c) && (
                      <p className="mt-1 text-[11px] font-medium" data-testid="recreer-problemes">
                        {t("autoOnglets.decisions.liste.jeudi.problemes", { date: jourMois(deProblemes(c)!.raison?.decide_le) })}
                      </p>
                    )}
                    <BadgeProblemesPosteur r={estRuul(c) ? sansRelanceEchec(resumes.data?.get(c.poster_id)) : resumes.data?.get(c.poster_id)} />
                    {c.nudge_en_file && !c.nudge_envoye_at && (
                      <p className="mt-1 text-[11px] text-muted-foreground">{t("autoOnglets.decisions.liste.jeudi.enFile")}</p>
                    )}
                  </TCell>
                  <TCell className={TD}>
                    <StatutCompte e={ev(c)} x={extras.data?.get(c.compte_id)} />
                  </TCell>
                  <TCell className={TD}>
                    <div className="flex items-center gap-1.5">
                      <BadgePlateforme plateforme={plateformeC(c)} />
                      <CelluleCompte c={c} />
                    </div>
                    <BadgesPosteur e={ev(c)} x={estRuul(c) ? (extras.data?.get(c.compte_id) ? { ...extras.data.get(c.compte_id)!, sans_contrat: false } : undefined) : extras.data?.get(c.compte_id)} />
                    {/* Ruul : « Ask for @ » seulement si le @ manque vraiment. */}
                    {(!estRuul(c) || !c.handle) && <LigneHandle compteId={c.compte_id} e={etats.data?.get(c.compte_id)} admin={admin} />}
                    {plateformeC(c) === "mellow" ? (
                      <LigneMellow i={mellow.data?.get(c.poster_id)} maintenant={maintenant} />
                    ) : estRuul(c) ? (
                      <LigneRuul i={ruul.data?.get(c.poster_id)} maintenant={maintenant} />
                    ) : (
                      <>
                        <LienConversation className="mt-1" c={conversationDe(conv.data, { posteur: c.poster_id })} />
                        {c.poster_id && (
                          <div className="mt-1 max-w-80">
                            <ContexteJeudi posterId={c.poster_id} c={contexte.data?.get(c.poster_id)} />
                          </div>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      className="mt-1 block text-[11px] text-primary underline"
                      onClick={() => setOuverts((v) => ({ ...v, [c.compte_id]: v[c.compte_id] ? undefined : true }))}
                    >
                      {t(ouverts[c.compte_id] ? "autoOnglets.decisions.liste.samedi.fiche.masquer" : "autoOnglets.decisions.liste.samedi.fiche.voir")}
                    </button>
                  </TCell>
                  <TCell className={`${TD} text-xs`}>{c.pays ?? "—"}</TCell>
                  <CellulesJours c={c} aujourdhui={aujourdhui} onJour={(j) => setOuverts((v) => ({ ...v, [c.compte_id]: j }))} />
                  <TCell className={`${TD} text-right tabular-nums`}>
                    <span className={c.lien_total < attendusJusquIci(c) ? "font-semibold text-warning-foreground" : undefined}>
                      {c.lien_total}/{attendusJusquIci(c)}
                    </span>
                  </TCell>
                  <TCell className={TD}>
                    <CelluleVues c={c} />
                  </TCell>
                  <TCell className={TD}>
                    <Signaux c={c} />
                  </TCell>
                </TRow>

      {ouverts[c.compte_id] && (
        <TRow className="bg-muted/20" data-fiche={c.handle ?? c.compte_id}>
          <TCell className={TD} colSpan={jours.length + 7}>
            <FicheSamedi posterId={c.poster_id} lundi={lundi} jour={typeof ouverts[c.compte_id] === "string" ? (ouverts[c.compte_id] as string) : null} />
          </TCell>
        </TRow>
      )}
    </React.Fragment>
  );

  return (
    <Card data-testid="liste-jeudi">
      <CardHeader>
        <CardTitle>{t("autoOnglets.decisions.liste.jeudi.titre", { n: liste.length })}</CardTitle>
        <CardDescription>{t("autoOnglets.decisions.liste.jeudi.aide")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ErreurChargement erreur={lu.error} />
        {lu.isPending && <Chargement />}
        <div className="flex flex-wrap items-start gap-2">
          <select
            className="h-8 rounded-md border bg-background px-2 text-sm"
            value={plateforme}
            onChange={(e) => setPlateforme(e.target.value as FiltrePlateforme)}
            aria-label="Plateforme"
            data-testid="filtre-plateforme"
          >
            <option value="">Plateforme : toutes</option>
            <option value="mellow">Plateforme : Mellow</option>
            <option value="ruul">Plateforme : Ruul (US)</option>
            <option value="upwork">Plateforme : Upwork</option>
          </select>
          <div className="min-w-0 flex-1">
            <BarreFiltres liste={parPlateforme} filtres={filtres} setFiltres={setFiltres} tri={tri} setTri={setTri} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {t("autoOnglets.decisions.liste.affiches", { n: visibles.length, total: parPlateforme.length })}
        </p>
        <div className="relative overflow-x-auto">
          <Table>
            <THead>
              <TRow>
                <TH>{t("autoOnglets.decisions.liste.colonnes.choix")}</TH>
                <TH>{t("autoOnglets.decisions.liste.colonnes.statut")}</TH>
                <TH>{t("autoOnglets.decisions.liste.colonnes.compte")}</TH>
                <TH>{t("autoOnglets.decisions.liste.colonnes.pays")}</TH>
                <EnTetesJours jours={jours} />
                <TH align="droite">{t("autoOnglets.decisions.liste.colonnes.total")}</TH>
                <TH>{t("autoOnglets.decisions.liste.colonnes.vues")}</TH>
                <TH>{t("autoOnglets.decisions.liste.colonnes.signaux")}</TH>
              </TRow>
            </THead>
            <TBody>
              {principaux.map(ligne)}
            </TBody>
          </Table>
          {principaux.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.rienATraiter")}</p>}
        </div>
        {rienASignaler.length > 0 && (
          <details className="rounded-md border" data-testid="section-rien">
            <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
              {t("autoOnglets.decisions.liste.jeudi.rienASignaler", { n: rienASignaler.length })}
            </summary>
              <Table>
                <TBody>{rienASignaler.map(ligne)}</TBody>
              </Table>
          </details>
        )}
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-3">
          <Badge variant="info" data-testid="compteur-upwork">Upwork : {nudgesUpwork.length} nudge{nudgesUpwork.length > 1 ? "s" : ""} · {recreatesUpwork} recreate{recreatesUpwork > 1 ? "s" : ""}</Badge>
          <Badge variant="info" data-testid="compteur-ruul">Mellow + Ruul : {nudgesRuul.length} nudge{nudgesRuul.length > 1 ? "s" : ""} (email + bandeau) · {recreatesRuul} recreate{recreatesRuul > 1 ? "s" : ""}</Badge>
          {admin && (
            <Button
              data-action="envoyer-jeudi"
              loading={envoyer.isPending}
              disabled={nudges.length + recreates.length === 0}
              onClick={() => {
                if (window.confirm(`${t("autoOnglets.decisions.liste.jeudi.confirm", { nudges: nudgesUpwork.length, recreates: recreatesUpwork })}\n\nMellow + Ruul : ${nudgesRuul.length} nudge(s) par email + bandeau (pas de DM Slack), ${recreatesRuul} recreate(s).`)) envoyer.mutate();
              }}
            >
              {t("autoOnglets.decisions.liste.jeudi.envoyer")}
            </Button>
          )}
          <span className="text-xs text-muted-foreground">{t("autoOnglets.decisions.liste.jeudi.rythme")}</span>
        </div>
        {bilan && <p className="text-sm">{bilan}</p>}
        <ErreurChargement erreur={envoyer.error} />
      </CardContent>
    </Card>
  );
}
