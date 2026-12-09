/**
 * 03/12 (Max) : la page admin « Mellow » (Mellow remplace Ruul pour les posteurs hors US), sur le modèle de Paie Ruul.
 * Le solde Mellow, le lot d'une semaine (« Préparer le lot »), les lignes rangées par statut avec le posteur, le
 * montant, la source, la raison « à vérifier » et l'état Mellow du posteur ; « Valider » sur chaque ligne à vérifier ;
 * « Aperçu du paiement » (rien ne part) ; « Payer » seulement après une confirmation qui montre le total et le nombre.
 */
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleDollarSign, Clock3, Eye, Landmark, RefreshCw, Send, ShieldCheck, Users } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { MICRO_LABEL } from "@/components/ui/micro-label";
import { StatTile } from "@/components/ui/stat";
import { cn } from "@/lib/utils";

import {
  apercuPaiementMellow, type EtatMellow, lireEtatMellow, lireLotMellow, payerMellow, preparerLotMellow,
  type ResultatPayer, validerLigneMellow,
} from "./api";
import {
  aVerifier, decalerSemaine, grouperParStatut, LIBELLE_SOURCE, LIBELLE_STATUT, libelleSemaine, type LigneMellow, montant,
  preparation, resumeLot, semaineParDefaut, type StatutTache,
} from "./logique";
import { SuiviMellow } from "./SuiviMellow";

const VARIANTE_STATUT: Record<StatutTache, "info" | "success" | "warning" | "error" | "neutral"> = {
  a_creer: "info",
  creee: "warning",
  erreur: "error",
  payee: "success",
  annulee: "neutral",
};

const dateHeure = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }) : null;

export function PageMellow() {
  const qc = useQueryClient();
  const [semaine, setSemaine] = React.useState(() => semaineParDefaut());
  const lot = useQuery({ queryKey: ["mellow", "lot", semaine], queryFn: () => lireLotMellow(semaine) });
  const lignes = lot.data ?? [];
  const resume = React.useMemo(() => resumeLot(lignes), [lignes]);
  const cles = React.useMemo(() => resume.aPayer.map((l) => l.cle), [resume]);
  const rafraichir = () => qc.invalidateQueries({ queryKey: ["mellow", "lot"] });

  const preparer = useMutation({ mutationFn: () => preparerLotMellow(semaine), onSettled: rafraichir });
  const apercu = useMutation({ mutationFn: (c: string[]) => apercuPaiementMellow(c) });
  const [confirmation, setConfirmation] = React.useState(false);

  return (
    <div className="space-y-6" data-testid="page-mellow">
      <CarteSolde />

      <ChoixSemaine semaine={semaine} onChange={(s) => { setSemaine(s); apercu.reset(); preparer.reset(); }} />

      <Card className="overflow-hidden" data-testid="carte-lot-mellow">
        <div className="flex flex-col gap-4 border-b bg-gradient-to-br from-muted/60 to-card px-5 py-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <p className={MICRO_LABEL}>Lot Mellow</p>
            <h2 className="text-xl font-semibold tracking-tight">{libelleSemaine(semaine)}</h2>
            <p className="text-xs text-muted-foreground">
              Les lignes de la semaine, plus tout ce qui reste à payer (reste Ruul d'une autre semaine, bonus).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={preparer.isPending} onClick={() => preparer.mutate()} data-testid="mellow-preparer">
              <RefreshCw className={cn(preparer.isPending && "animate-spin")} />
              Préparer le lot
            </Button>
            <Button variant="outline" disabled={cles.length === 0 || apercu.isPending} onClick={() => apercu.mutate(cles)} data-testid="mellow-apercu">
              <Eye />
              Aperçu du paiement
            </Button>
            <Button disabled={cles.length === 0} onClick={() => setConfirmation(true)} data-testid="mellow-payer">
              <Send />
              Payer
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-border/70 lg:grid-cols-4">
          <StatTile icone={<CircleDollarSign className="size-3.5" aria-hidden />} label="À payer" value={montant(resume.total)} detail="lignes prêtes à partir" />
          <StatTile icone={<Users className="size-3.5" aria-hidden />} label="Lignes / posteurs" value={`${resume.nb} / ${resume.posteurs}`} detail="dans le prochain paiement" />
          <StatTile
            icone={<ShieldCheck className="size-3.5" aria-hidden />}
            label="À valider"
            value={String(resume.aValider)}
            tone={resume.aValider ? "attention" : "neutre"}
            detail={resume.aValider ? "ne partent pas avant « Valider »" : "rien à valider"}
          />
          <StatTile
            icone={<Clock3 className="size-3.5" aria-hidden />}
            label="Posteurs pas prêts"
            value={String(new Set(resume.aPayer.filter((l) => !preparation(l.suivi).pret).map((l) => l.poster_id)).size)}
            detail="Mellow les met en attente"
          />
        </div>

        {(preparer.data || preparer.error) && (
          <div className="border-t px-5 py-3 text-sm" data-testid="mellow-preparer-resultat">
            <ErreurChargement erreur={preparer.error} />
            {preparer.data && (
              <p>
                Lot préparé : {preparer.data.lignes} ligne{preparer.data.lignes > 1 ? "s" : ""} à payer, {preparer.data.posteurs} posteur
                {preparer.data.posteurs > 1 ? "s" : ""}, {montant(preparer.data.total)} ; {preparer.data.a_verifier} à vérifier
                {preparer.data.annulees ? ` ; ${preparer.data.annulees} annulée${preparer.data.annulees > 1 ? "s" : ""} (source déjà payée)` : ""}.
              </p>
            )}
          </div>
        )}
        {(apercu.data || apercu.error) && (
          <div className="border-t px-5 py-3" data-testid="mellow-apercu-resultat">
            <ErreurChargement erreur={apercu.error} />
            {apercu.data && <ResultatPaiement r={apercu.data} lignes={lignes} titre="Aperçu (rien n'est parti)" />}
          </div>
        )}
        <div className="border-t bg-muted/30 px-5 py-2.5 text-xs text-muted-foreground">
          Rien ne part sans « Payer » puis la confirmation. Une ligne payée marque sa source payée (semaine, reste Ruul, bonus).
        </div>
      </Card>

      {lot.isLoading ? (
        <Chargement />
      ) : lot.error ? (
        <ErreurChargement erreur={lot.error} />
      ) : lignes.length === 0 ? (
        <EmptyState title="Aucune ligne Mellow pour cette semaine. « Préparer le lot » la calcule." />
      ) : (
        grouperParStatut(lignes).map((g) => (
          <section key={g.statut} className="space-y-2" data-testid={`groupe-${g.statut}`}>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Badge size="lg" variant={VARIANTE_STATUT[g.statut]}>{g.lignes.length}</Badge>
              {LIBELLE_STATUT[g.statut]}
              <span className="text-sm font-normal text-muted-foreground">· {montant(g.total)}</span>
            </h2>
            <TableLignes lignes={g.lignes} semaine={semaine} onValide={rafraichir} />
          </section>
        ))
      )}

      <SuiviMellow />

      <DialogPayer
        ouvert={confirmation}
        onOpenChange={setConfirmation}
        cles={cles}
        nb={resume.nb}
        total={resume.total}
        posteurs={resume.posteurs}
        lignes={lignes}
        onFini={rafraichir}
      />
    </div>
  );
}

function CarteSolde() {
  const etat = useQuery({ queryKey: ["mellow", "etat"], queryFn: lireEtatMellow, staleTime: 60_000 });
  const e: EtatMellow | undefined = etat.data;
  const solde = e?.solde?.ok ? e.solde.data : null;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-4" data-testid="mellow-solde">
      <div className="flex items-center gap-3">
        <Landmark className="size-5 text-muted-foreground" aria-hidden />
        <div>
          <p className={MICRO_LABEL}>Solde Mellow</p>
          {etat.isLoading ? (
            <p className="text-sm text-muted-foreground">lecture…</p>
          ) : etat.error ? (
            <ErreurChargement erreur={etat.error} />
          ) : e && !e.ok ? (
            <p className="text-sm text-destructive">Connexion à Mellow impossible : {e.error}</p>
          ) : solde ? (
            <p className="text-xl font-semibold tabular-nums" data-testid="mellow-solde-valeur">
              {montant(Number(solde.balanceAmount ?? 0), e?.devise || "EUR")}
            </p>
          ) : (
            <p className="text-sm text-destructive">Solde illisible{e?.solde && !e.solde.ok ? ` : ${e.solde.error}` : ""}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {e?.freelances?.ok && e.freelances.total != null && <span>{e.freelances.total} freelances chez Mellow</span>}
        <Button size="sm" variant="ghost" onClick={() => etat.refetch()} disabled={etat.isFetching}>
          <RefreshCw className={cn(etat.isFetching && "animate-spin")} />
          Relire
        </Button>
      </div>
    </Card>
  );
}

function ChoixSemaine({ semaine, onChange }: { semaine: string; onChange: (s: string) => void }) {
  const recente = semaineParDefaut();
  const semaines = Array.from({ length: 6 }, (_, i) => decalerSemaine(recente, -i));
  if (!semaines.includes(semaine)) semaines.push(semaine);
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Semaine">
      <span className={MICRO_LABEL}>Semaine</span>
      {semaines.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={s === semaine}
          onClick={() => onChange(s)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs transition-colors",
            s === semaine ? "border-foreground bg-foreground font-medium text-background" : "bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          {libelleSemaine(s)}
        </button>
      ))}
    </div>
  );
}

function TableLignes({ lignes, semaine, onValide }: { lignes: LigneMellow[]; semaine: string; onValide: () => void }) {
  return (
    <Card className="divide-y overflow-hidden">
      <div className="hidden grid-cols-[minmax(0,1fr)_110px_minmax(0,1fr)_100px_110px] gap-4 bg-muted/40 px-5 py-2 md:grid">
        <span className={MICRO_LABEL}>Posteur</span>
        <span className={MICRO_LABEL}>Source</span>
        <span className={MICRO_LABEL}>Chez Mellow / à vérifier</span>
        <span className={cn(MICRO_LABEL, "text-right")}>Montant</span>
        <span />
      </div>
      {lignes.map((l) => (
        <Ligne key={l.id} l={l} semaine={semaine} onValide={onValide} />
      ))}
    </Card>
  );
}

function Ligne({ l, semaine, onValide }: { l: LigneMellow; semaine: string; onValide: () => void }) {
  const prep = preparation(l.suivi);
  const valider = useMutation({ mutationFn: () => validerLigneMellow(l.id), onSuccess: onValide });
  const attente = aVerifier(l) && (l.statut === "a_creer" || l.statut === "creee");
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 md:grid-cols-[minmax(0,1fr)_110px_minmax(0,1fr)_100px_110px]"
      data-testid="mellow-ligne"
      data-cle={l.cle}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{l.nom}</p>
        <p className="text-xs text-muted-foreground">
          {l.suivi?.email ?? ""}
          {l.semaine && l.semaine !== semaine ? ` · ${libelleSemaine(l.semaine)}` : ""}
          {l.payee_at ? ` · payée le ${dateHeure(l.payee_at)}` : ""}
        </p>
      </div>
      <p className="order-3 text-xs md:order-none">
        <Badge variant="outline">{LIBELLE_SOURCE[l.source ?? ""] ?? l.source ?? "—"}</Badge>
      </p>
      <div className="order-4 space-y-0.5 text-xs md:order-none">
        <p className={prep.pret ? "text-success-foreground" : "text-warning-foreground"}>{prep.texte}</p>
        {(l.a_verifier ?? []).map((r) => (
          <p key={r} className={l.valide_at ? "text-muted-foreground line-through" : "text-warning-foreground"}>À vérifier : {r}</p>
        ))}
        {l.valide_at && <p className="text-muted-foreground">Validée le {dateHeure(l.valide_at)}</p>}
        {l.erreur && <p className="text-destructive">{l.erreur}</p>}
      </div>
      <p className="text-right text-sm font-semibold tabular-nums">{montant(l.montant, l.devise)}</p>
      <div className="order-5 flex justify-end md:order-none">
        {attente && (
          <Button size="sm" variant="outline" disabled={valider.isPending} onClick={() => valider.mutate()} data-testid="mellow-valider">
            <Check />
            Valider
          </Button>
        )}
      </div>
      {valider.error && <p className="col-span-full text-xs text-destructive">{(valider.error as Error).message}</p>}
    </div>
  );
}

function ResultatPaiement({ r, lignes, titre }: { r: ResultatPayer; lignes: LigneMellow[]; titre: string }) {
  const noms = new Map(lignes.map((l) => [l.cle, l.nom]));
  if (!r.ok) {
    return (
      <Alert variant="error">
        <AlertDescription>Refusé par Mellow : {r.error}</AlertDescription>
      </Alert>
    );
  }
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium">
        {titre} : {montant(r.total)} · {r.payees} payée{r.payees > 1 ? "s" : ""} · {r.en_attente} en attente · {r.erreurs} erreur{r.erreurs > 1 ? "s" : ""}{r.deja_payees ? ` · ${r.deja_payees} déjà payée${r.deja_payees > 1 ? "s" : ""} chez Mellow` : ""}
        {r.pas_prets ? ` · ${r.pas_prets} pas prêt${r.pas_prets > 1 ? "s" : ""} (${montant(r.montant_pas_prets ?? 0)}, lundi suivant)` : ""}
      </p>
      {r.details.length > 0 && (
        <ul className="divide-y rounded-lg border text-xs">
          {r.details.map((d) => (
            <li key={d.cle} className="flex flex-wrap justify-between gap-2 px-3 py-1.5">
              <span>{noms.get(d.cle) ?? d.cle}</span>
              <span className="text-muted-foreground">
                {{
                  apercu: "partirait",
                  pas_sur_mellow: "pas sur Mellow : sautée",
                  pas_pret: "pas prêt chez Mellow : gardée pour plus tard",
                  solde_insuffisant: "solde insuffisant : gardée pour plus tard",
                  bloque: "bloquée chez Mellow",
                  erreur: "erreur",
                  source_deja_payee: "source déjà payée ailleurs : sautée",
                }[d.etat] ?? d.etat}
                {d.raison ? ` (${d.raison})` : ""}
                {d.etat === "pas_pret" && d.manque?.length ? ` (${d.manque.join(", ")})` : ""}
                {d.montant != null ? ` · ${montant(d.montant)}` : ""}
                {d.erreur ? ` · ${d.erreur}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** « Payer » : le total et le nombre de lignes, puis la confirmation explicite de Max. */
function DialogPayer({
  ouvert, onOpenChange, cles, nb, total, posteurs, lignes, onFini,
}: {
  ouvert: boolean;
  onOpenChange: (o: boolean) => void;
  cles: string[];
  nb: number;
  total: number;
  posteurs: number;
  lignes: LigneMellow[];
  onFini: () => void;
}) {
  const payer = useMutation({ mutationFn: () => payerMellow(cles), onSettled: onFini });
  React.useEffect(() => {
    if (!ouvert) payer.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);
  return (
    <Dialog open={ouvert} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base">Payer le lot Mellow ?</DialogTitle>
          <DialogDescription>
            Paiement réel chez Mellow, prélevé sur le solde. Une ligne déjà payée ne repart jamais (clé unique).
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3" data-testid="mellow-dialog-payer">
          <p className="text-sm" data-testid="mellow-confirmation-resume">
            {nb} ligne{nb > 1 ? "s" : ""} · {posteurs} posteur{posteurs > 1 ? "s" : ""} · total <span className="font-semibold">{montant(total)}</span>
          </p>
          <ErreurChargement erreur={payer.error} />
          {payer.data && <ResultatPaiement r={payer.data} lignes={lignes} titre="Paiement" />}
        </DialogPanel>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {payer.data ? "Fermer" : "Annuler"}
          </Button>
          {!payer.data && (
            <Button disabled={nb === 0 || payer.isPending} onClick={() => payer.mutate()} data-testid="mellow-payer-confirmer">
              <Send />
              {payer.isPending ? "Paiement…" : `Confirmer et payer ${montant(total)}`}
            </Button>
          )}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
