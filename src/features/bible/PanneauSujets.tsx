/**
 * 24/11 (Adrien) : en tête de l'onglet « Propositions », les sujets donnés aux agents éclaireurs (0853). On écrit un
 * sujet, un agent le prend à son prochain réveil ; on voit qui cherche quoi, ce que ça a coûté, combien de cartes
 * sont arrivées, et le compte rendu une fois le sujet rendu. Sans sujet en attente, les agents cherchent librement.
 *
 * 30/11 (Adrien) : les agents passent chaque heure ; le panneau dit dans combien de minutes vient le prochain, et un
 * bouton lance une recherche libre de plus en un clic.
 *
 * 08/12 (Max) : « Améliorer la recherche » sur chaque sujet : l'admin dit ce qu'il faut changer, le sujet repart en
 * nouvelle version avec le bilan de la précédente (comptes validés, refusés, déjà proposés).
 *
 * 14/12 (Max) : « voir le résultat des recherches libres ». « Voir les N cartes » sur un sujet (libre ou donné) ne
 * montre, dans l'onglet, que les cartes de cette recherche ; les derniers sujets rendus vont jusqu'à 20.
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Play, Plus, RefreshCw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import {
  ajouterSujet, annulerSujet, lireLabelsSujet, NOMBRES_COMPTES, surLabelSeul, dansCombien, engageUsd, erreurSujet, lancerRechercheLibre, lireBilanSujet, lireBudgetEclaireurs, lireSujets, LIBELLE_STATUT,
  minutesAvantPassage, type NouveauSujet, rangerSujets, RECHERCHE_LIBRE, sujetIteration, sujetVersionSuivante, type SujetRecherche,
} from "./sujets";

const VIDE: NouveauSujet = { sujet: "", consigne: "", langues: "", budgetUsd: null, cartesMax: null, labelId: null };
const dollars = (n: number): string => `${n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} $`;
const CHAMP = "h-8 rounded-lg border border-stone-200 bg-white px-2.5 text-xs text-stone-900 outline-none placeholder:text-stone-400 focus:border-stone-400 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100";

/** Combien de sujets rendus le panneau garde sous la main (les plus récents). */
export const SUJETS_RENDUS_MAX = 20;

function LigneSujet({ s, onAnnuler, onAmeliorer, occupe, onVoirCartes, vu }: {
  s: SujetRecherche; onAnnuler?: () => void; onAmeliorer: () => void; occupe: boolean;
  /** 14/12 : ne montrer que les cartes de ce sujet dans l'onglet (absent : pas de bouton). */
  onVoirCartes?: (s: SujetRecherche) => void;
  /** Ses cartes sont celles affichées. */
  vu?: boolean;
}) {
  const [ouvert, setOuvert] = React.useState(false);
  const detail = s.statut === "fait" ? s.compteRendu : s.consigne;
  return (
    <li className={cn("rounded-lg border bg-white px-3 py-2 dark:bg-stone-900", vu ? "border-sky-400 ring-1 ring-sky-200 dark:border-sky-700 dark:ring-sky-900" : "border-stone-200/80 dark:border-stone-800")} data-sujet={s.id}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={cn(
          "rounded-full px-1.5 py-px text-[10px] font-medium ring-1",
          s.statut === "pris" ? "bg-sky-50 text-sky-700 ring-sky-200" : s.statut === "fait" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-stone-100 text-stone-600 ring-stone-200",
        )}>
          {LIBELLE_STATUT[s.statut]}{s.agent ? ` · ${s.agent}` : ""}
        </span>
        <span className="min-w-0 text-[13px] font-medium text-stone-900 dark:text-stone-100">{s.sujet}</span>
        <span className="text-[11px] tabular-nums text-stone-500">
          {s.langues.length > 0 ? s.langues.join(", ") : "toutes langues"}{s.labelNom ? ` · pour ${s.labelNom}` : ""} · {dollars(s.depenseUsd)} sur {dollars(s.budgetUsd)} · {s.cartes} carte{s.cartes > 1 ? "s" : ""} sur {s.cartesMax}
        </span>
        <span className="ml-auto flex gap-2">
          {onVoirCartes && s.cartes > 0 && (
            <button type="button" aria-pressed={Boolean(vu)} className={cn("inline-flex items-center gap-0.5 text-[11px] font-medium underline-offset-2 hover:underline", vu ? "text-sky-700 dark:text-sky-300" : "text-stone-800 dark:text-stone-100")} onClick={() => onVoirCartes(s)}>
              <Eye className="size-3" aria-hidden />{vu ? "Cartes affichées" : `Voir ${s.cartes === 1 ? "la carte" : `les ${s.cartes} cartes`}`}
            </button>
          )}
          {detail && <button type="button" className="text-[11px] text-stone-500 underline-offset-2 hover:underline" onClick={() => setOuvert((o) => !o)}>{ouvert ? "Replier" : s.statut === "fait" ? "Compte rendu" : "Consigne"}</button>}
          <button type="button" disabled={occupe} className="inline-flex items-center gap-0.5 text-[11px] text-stone-700 underline-offset-2 hover:underline disabled:opacity-50 dark:text-stone-200" onClick={onAmeliorer}>
            <RefreshCw className="size-3" aria-hidden />Améliorer la recherche
          </button>
          {onAnnuler && <button type="button" disabled={occupe} className="inline-flex items-center gap-0.5 text-[11px] text-red-600 underline-offset-2 hover:underline disabled:opacity-50" onClick={onAnnuler}><X className="size-3" aria-hidden />Annuler</button>}
        </span>
      </div>
      {ouvert && detail && <p className="mt-1.5 whitespace-pre-line text-[11px] leading-snug text-stone-600 dark:text-stone-300">{detail}</p>}
    </li>
  );
}

/** Ce qu'il faut changer au sujet, puis « Relancer » : une nouvelle version part dans la file. */
function DialogueAmeliorer({ s, onFermer, onRelancer }: { s: SujetRecherche | null; onFermer: () => void; onRelancer: (s: SujetRecherche, demande: string) => Promise<void> }) {
  const [demande, setDemande] = React.useState("");
  const [occupe, setOccupe] = React.useState(false);
  const [erreur, setErreur] = React.useState<string | null>(null);
  React.useEffect(() => { setDemande(""); setErreur(null); }, [s?.id]);
  const relancer = async () => {
    if (!s) return;
    setOccupe(true);
    setErreur(null);
    try {
      await onRelancer(s, demande);
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };
  return (
    <Dialog open={Boolean(s)} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">Améliorer la recherche</DialogTitle>
          <DialogDescription>
            {s ? <>« {s.sujet} » repart en « {sujetVersionSuivante(s.sujet)} », mêmes langues, budget et cartes. Les éclaireurs reçoivent ta demande et la liste des comptes déjà vus.</> : null}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3 pb-5">
          <Textarea
            rows={4}
            value={demande}
            onChange={(e) => setDemande(e.target.value)}
            placeholder="Ce qu'il faut changer : plus de comptes en espagnol, moins de comptes de marque, des comptes comme @x…"
            aria-label="Ce qu'il faut changer"
            className="text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <p role="alert" className="text-sm text-rose-600">{erreur}</p>
            <Button onClick={() => void relancer()} disabled={occupe || demande.trim().length < 3}>
              <RefreshCw className="size-4" aria-hidden />{occupe ? "Envoi…" : "Relancer"}
            </Button>
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

export function PanneauSujets({ onVoirCartes, sujetVu }: {
  /** 14/12 : « Voir les N cartes » d'un sujet ; un second clic sur le sujet affiché le referme. */
  onVoirCartes?: (s: SujetRecherche | null) => void;
  /** L'id du sujet dont les cartes sont affichées. */
  sujetVu?: string | null;
} = {}) {
  const qc = useQueryClient();
  const sujets = useQuery({ queryKey: ["eclaireurs", "sujets"], queryFn: lireSujets });
  const budget = useQuery({ queryKey: ["eclaireurs", "budget"], queryFn: lireBudgetEclaireurs });
  const labels = useQuery({ queryKey: ["eclaireurs", "labels"], queryFn: lireLabelsSujet, staleTime: 10 * 60_000 });
  const [n, setN] = React.useState<NouveauSujet>(VIDE);
  const [occupe, setOccupe] = React.useState(false);
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [aAmeliorer, setAAmeliorer] = React.useState<SujetRecherche | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);

  // L'attente avant le prochain passage, relue chaque minute.
  const [attente, setAttente] = React.useState(() => minutesAvantPassage());
  React.useEffect(() => {
    const t = window.setInterval(() => setAttente(minutesAvantPassage()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const { ouverts, rendus } = rangerSujets(sujets.data ?? [], SUJETS_RENDUS_MAX);
  const voir = onVoirCartes ? (s: SujetRecherche) => onVoirCartes(s.id === sujetVu ? null : s) : undefined;
  const engage = engageUsd(ouverts);
  const faire = async (action: () => Promise<void>) => {
    setOccupe(true);
    setErreur(null);
    try {
      await action();
      await qc.invalidateQueries({ queryKey: ["eclaireurs"] });
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };
  const envoyer = (ev: React.FormEvent) => {
    ev.preventDefault();
    const pb = erreurSujet(n);
    if (pb) { setErreur(pb); return; }
    void faire(async () => { await ajouterSujet(n); setN(VIDE); });
  };
  // La nouvelle version : le bilan des cartes de l'ancienne, puis le sujet dans la file comme un autre.
  const relancer = async (s: SujetRecherche, demande: string) => {
    const bilan = await lireBilanSujet(s.id);
    const nouveau = sujetIteration(s, demande, bilan);
    const pb = erreurSujet(nouveau);
    if (pb) throw new Error(pb);
    await ajouterSujet(nouveau);
    await qc.invalidateQueries({ queryKey: ["eclaireurs"] });
    setAAmeliorer(null);
    setErreur(null);
    setInfo("Relancé : les éclaireurs le prennent au prochain passage.");
  };
  const entier = (v: string): number | null => (v.trim() === "" ? null : Number(v.replace(",", ".")));

  return (
    <section className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/60 p-3 dark:border-stone-800 dark:bg-stone-900/40" data-testid="panneau-sujets">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-900 dark:text-white">Sujets de recherche</h2>
        {budget.data && (
          <p className="text-[11px] tabular-nums text-stone-500" data-testid="budget-eclaireurs">
            Aujourd'hui : <b className="font-medium text-stone-800 dark:text-stone-200">{dollars(budget.data.depenseUsd)}</b> dépensés sur {dollars(budget.data.plafondUsd)}
            {engage > 0 && <> · {dollars(engage)} réservés par les sujets ouverts</>}
          </p>
        )}
      </div>
      <p className="text-[11px] leading-snug text-stone-500">
        Trois agents passent chaque heure de 8 h à 21 h, à 20 minutes d'écart. Celui qui passe prend le plus ancien sujet en attente ;
        sans sujet, chacun cherche librement une fois par jour (des sources pour les labels qui en manquent, des concepts nouveaux,
        les langues hors anglais). <span data-testid="prochain-passage">Prochain passage {dansCombien(attente)}.</span>
      </p>

      <form onSubmit={envoyer} className="flex flex-wrap items-start gap-2" aria-label="Nouveau sujet de recherche">
        <input className={cn(CHAMP, "min-w-[220px] flex-[2]")} placeholder="Le sujet (ou rien : choisis juste un label)" value={n.sujet} maxLength={200}
          onChange={(e) => setN({ ...n, sujet: e.target.value })} aria-label="Sujet" />
        <input className={cn(CHAMP, "min-w-[220px] flex-[3]")} placeholder="Consigne (facultatif) : formats voulus, comptes modèles, ce qu'on ne veut pas" value={n.consigne}
          onChange={(e) => setN({ ...n, consigne: e.target.value })} aria-label="Consigne" />
        <input className={cn(CHAMP, "w-36")} placeholder="Langues : de, it… (vide : toutes)" value={n.langues}
          onChange={(e) => setN({ ...n, langues: e.target.value })} aria-label="Langues" />
        <select className={cn(CHAMP, "w-44")} value={n.labelId ?? ""} aria-label="Label du sujet"
          onChange={(e) => setN({ ...n, labelId: e.target.value || null })}>
          <option value="">Label : tous</option>
          {(labels.data ?? []).map((l) => <option key={l.id} value={l.id}>{l.nom}</option>)}
        </select>
        <select className={cn(CHAMP, "w-32")} value={n.cartesMax ?? ""} aria-label="Nombre de comptes"
          onChange={(e) => setN({ ...n, cartesMax: e.target.value ? Number(e.target.value) : null })}>
          <option value="">Comptes : 15</option>
          {NOMBRES_COMPTES.map((k) => <option key={k} value={k}>{k} compte{k > 1 ? "s" : ""}</option>)}
        </select>
        <input className={cn(CHAMP, "w-24")} inputMode="decimal" placeholder="Budget 12 $" value={n.budgetUsd ?? ""}
          onChange={(e) => setN({ ...n, budgetUsd: entier(e.target.value) })} aria-label="Budget en dollars" />
        <button type="submit" disabled={occupe || (n.sujet.trim().length < 3 && !surLabelSeul(n))}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-stone-900 bg-stone-900 px-3 text-xs font-medium text-white transition hover:bg-stone-800 disabled:opacity-50 dark:border-white dark:bg-white dark:text-stone-900">
          <Plus className="size-3.5" aria-hidden />{surLabelSeul(n) ? "Lancer sur ce label" : "Donner le sujet"}
        </button>
        <button type="button" disabled={occupe} onClick={() => void faire(lancerRechercheLibre)}
          title={`Met une recherche libre dans la file (${RECHERCHE_LIBRE.budgetUsd} $, ${RECHERCHE_LIBRE.cartesMax} cartes) : le prochain agent qui passe la prend.`}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-stone-300 bg-white px-3 text-xs font-medium text-stone-800 transition hover:bg-stone-100 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100">
          <Play className="size-3.5" aria-hidden />Lancer une recherche libre
        </button>
      </form>
      {erreur && <p className="text-xs text-destructive" role="alert">{erreur}</p>}
      {info && (
        <p className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400" role="status" data-testid="sujets-info">
          {info}
          <button type="button" className="text-[11px] text-stone-500 underline-offset-2 hover:underline" onClick={() => setInfo(null)}>Fermer</button>
        </p>
      )}
      {sujets.isError && <p className="text-xs text-destructive">Les sujets n'ont pas pu être lus : {(sujets.error as Error).message}</p>}

      {ouverts.length > 0 && (
        <ul className="space-y-1.5" data-testid="sujets-ouverts">
          {ouverts.map((s) => (
            <LigneSujet key={s.id} s={s} occupe={occupe} onVoirCartes={voir} vu={s.id === sujetVu} onAmeliorer={() => setAAmeliorer(s)} onAnnuler={() => {
              if (window.confirm(`Annuler le sujet « ${s.sujet} » ?${s.statut === "pris" ? ` ${s.agent} s'arrêtera à sa prochaine étape ; ses cartes déjà déposées restent.` : ""}`)) void faire(() => annulerSujet(s.id));
            }} />
          ))}
        </ul>
      )}
      {sujets.data && ouverts.length === 0 && <p className="text-[11px] text-stone-500" data-testid="sujets-vide">Aucun sujet en attente : les agents cherchent librement.</p>}
      {rendus.length > 0 && (
        <details className="text-[11px] text-stone-500" open={rendus.some((s) => s.id === sujetVu) || undefined}>
          <summary className="cursor-pointer select-none">Derniers sujets rendus ({rendus.length})</summary>
          <ul className="mt-1.5 space-y-1.5" data-testid="sujets-rendus">
            {rendus.map((s) => <LigneSujet key={s.id} s={s} occupe={occupe} onVoirCartes={voir} vu={s.id === sujetVu} onAmeliorer={() => setAAmeliorer(s)} />)}
          </ul>
        </details>
      )}
      <DialogueAmeliorer s={aAmeliorer} onFermer={() => setAAmeliorer(null)} onRelancer={relancer} />
    </section>
  );
}
