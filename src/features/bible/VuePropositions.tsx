/**
 * 19/11 (Adrien) : l'onglet « Propositions » de la Bible. Les comptes trouvés par l'agent éclaireur, rangés par
 * jour : ceux à décider et ceux mis à plus tard. Chaque tuile dit pourquoi l'agent propose le compte (ses chiffres,
 * son format, ses meilleurs posts) et le fait passer dans « À importer » ou « Prochain batch ».
 * 30/11 : dans un jour, les cartes d'un sujet de recherche (0853) sont réunies dans le cadre de ce sujet.
 * 08/12 (Max) : la fiche de style de chaque compte proposé (veille 0b), et la section « Twitter » (veille 2b, 1019).
 * 11/12 (Max) : rangées par label par défaut, le label le plus en manque d'abord, avec son besoin (sources, réserve,
 * demande) ; « Par jour » garde l'ancien rangement. Refuser se fait en un clic, avec une raison toute prête, pour une
 * carte ou pour toutes les cartes d'un label.
 * 11/12 (Max) : les propositions mises à plus tard quittent l'onglet et se rangent, cachées, dans Sorties → Plus tard
 * (même vue, `mise` « plus_tard »). Une carte dit si le compte est déjà en référence (source de l'import ou modèle
 * d'un podz, même arrêtés), et « Idées → Autre » l'envoie d'un clic dans À importer, bloc « Autre » des Idées. Le titre
 * d'un label ouvre sa fiche (celle de Labels & applications) dans un panneau.
 * 14/12 (Max) : le tri en évidence. En tête, combien de cartes sont « à valider », « à regarder » et « à refuser » (un
 * clic filtre) ; sur chaque carte, son verdict et sa raison ; sous chaque label, ce qu'on y attend. Dans un label, les
 * cartes à valider passent devant, et « Refuser les N à refuser » les refuse chacune avec la raison du tri.
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookMarked, ChevronDown, Clock, FileText, ImageOff, Lightbulb, Loader2, PenLine, Rocket, RotateCcw, Search, Target, X } from "lucide-react";

import { vuesCourtes } from "@/features/moteur/candidatsSources";
import { drapeauLangue, nomLangue } from "@/features/moteur/langues";
import { cn } from "@/lib/utils";

import { DialogueFicheStyle } from "./DialogueFicheStyle";
import { aUneFiche } from "./ficheStyle";
import { MenuActions } from "./MenuActions";
import { type EtapeManuelle, type Section, SECTIONS } from "./moodboard";
import {
  type BesoinLabel, compterPropositions, compterVerdicts, dernierTri, filtrerPropositions, type FiltreVerdict, type GroupeLabel, jourCourtDe, jourDe,
  jourEnLettres, LIBELLE_MOTIF, manquesDuLabel, parSujet, phraseBesoin, phraseReference, type Proposition, RAISONS_REFUS, rangerParLabel,
  raisonDuTri, rangerPropositions, type ReferenceCompte, VERDICTS, type VerdictTri,
} from "./propositions";
import { CLE_TWEETS, SectionTweets } from "./SectionTweets";
import { lireTweets } from "./tweets";

export interface ActionsProposition {
  onPasser: (p: Proposition, etape: EtapeManuelle) => void;
  onDecider: (p: Proposition, statut: "plus_tard" | "propose" | "refuse", raison?: string) => void;
  /**
   * Refuser d'un coup toutes les cartes d'un label, avec la même raison ; 14/12 : ou chacune avec la sienne (la
   * raison du tri).
   */
  onRefuserLot: (ps: Proposition[], raison: string | ((p: Proposition) => string)) => void;
  /** 11/12 : « Idées → Autre », d'un clic dans À importer, bloc « Autre » des Idées (absent : pas de bouton). */
  onIdeesAutre?: (p: Proposition) => void;
  /** 11/12 : ouvrir la fiche d'un label (son titre, ou « pour … » sur une carte). */
  onOuvrirLabel?: (labelId: string) => void;
}

/** Les propositions affichées : à décider (l'onglet « Propositions ») ou mises à plus tard (Sorties → Plus tard). */
export type MisePropositions = "a_decider" | "plus_tard";

type Rangement = "label" | "jour";
const RANGEMENTS: { cle: Rangement; libelle: string }[] = [
  { cle: "label", libelle: "Par label" },
  { cle: "jour", libelle: "Par jour" },
];

/** Les cartes d'un label montrées d'emblée ; les autres se déplient. */
export const VISIBLES_PAR_LABEL = 4;

/** 14/12 : les couleurs d'un verdict du tri (pastille, bloc de la carte, bord de la carte, part de la barre). */
const STYLE_VERDICT: Record<VerdictTri, { pastille: string; bloc: string; bord: string; barre: string; chiffre: string }> = {
  oui: {
    pastille: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:ring-emerald-900",
    bloc: "bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-900",
    bord: "border-l-emerald-500", barre: "bg-emerald-500", chiffre: "text-emerald-700 dark:text-emerald-300",
  },
  a_voir: {
    pastille: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900",
    bloc: "bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-100 dark:ring-amber-900",
    bord: "border-l-amber-400", barre: "bg-amber-400", chiffre: "text-amber-700 dark:text-amber-300",
  },
  non: {
    pastille: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:ring-rose-900",
    bloc: "bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-100 dark:ring-rose-900",
    bord: "border-l-rose-400", barre: "bg-rose-400", chiffre: "text-rose-700 dark:text-rose-300",
  },
};
const LIBELLE_VERDICT: Record<VerdictTri, string> = Object.fromEntries(VERDICTS.map((v) => [v.cle, v.libelle])) as Record<VerdictTri, string>;

const CLASSE_BOUTON = "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition disabled:opacity-50";
const CLASSE_BOUTON_REPOS = "border-stone-200 bg-white text-stone-700 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200";
const CLASSE_DANGER = "text-red-600 hover:border-red-300 hover:bg-red-50";

function Bouton({ icone: Icone, libelle, onClick, fort, danger, disabled }: {
  icone: typeof Clock; libelle: string; onClick: () => void; fort?: boolean; danger?: boolean; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        CLASSE_BOUTON,
        fort ? "border-stone-900 bg-stone-900 text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900" : CLASSE_BOUTON_REPOS,
        danger && CLASSE_DANGER,
      )}
    >
      <Icone className="size-3.5" aria-hidden />
      {libelle}
    </button>
  );
}

/**
 * « Refuser » : un menu des raisons qui reviennent (un clic suffit), et « Autre raison… » en texte libre. Occupé, le
 * bouton reste là mais ne s'ouvre pas.
 */
function MenuRefus({ nom, libelle, disabled, questionAutre, onRaison, aGauche }: {
  /** Le nom lu du menu (« Raisons de refuser @compte »). */
  nom: string; libelle: string; disabled?: boolean; questionAutre: string; onRaison: (raison: string) => void;
  /** Le menu part du bord gauche du bouton (sur une carte, où le bouton est à gauche). */
  aGauche?: boolean;
}) {
  if (disabled) return <Bouton icone={X} libelle={libelle} danger disabled onClick={() => undefined} />;
  return (
    <MenuActions
      nom={nom}
      declencheur={<><X className="size-3.5" aria-hidden />{libelle}</>}
      classeBouton={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS, CLASSE_DANGER)}
      aGauche={aGauche}
      entrees={[
        ...RAISONS_REFUS.map((r) => ({ libelle: r.libelle, titre: r.raison, onClick: () => onRaison(r.raison) })),
        {
          libelle: "Autre raison…",
          icone: PenLine,
          onClick: () => {
            const raison = window.prompt(questionAutre, "");
            if (raison !== null) onRaison(raison);
          },
        },
      ]}
    />
  );
}

function TuileProposition({ p, dejaBible, reference, actions, occupe, parLabel }: {
  p: Proposition; dejaBible: boolean; actions: ActionsProposition; occupe: boolean;
  /** Ce que le compte est déjà chez nous (source de l'import, modèle d'un podz) ; rien : il n'y est pas. */
  reference?: ReferenceCompte;
  /** Rangée sous son label : le label va sans dire, le jour de dépôt se lit sur la carte. */
  parLabel?: boolean;
}) {
  const enReference = phraseReference(reference);
  const c = p.chiffres;
  const chiffres = [
    c.slideshows != null ? `${c.slideshows} slideshow${c.slideshows > 1 ? "s" : ""}${c.posts != null ? ` sur ${c.posts} posts` : ""}` : null,
    c.vuesMediane != null ? `méd. ${vuesCourtes(c.vuesMediane)}` : null,
    c.vuesMax != null ? `pic ${vuesCourtes(c.vuesMax)}` : null,
    c.posts100k ? `${c.posts100k} à 100 k ou plus` : null,
    c.abonnes != null ? `${vuesCourtes(c.abonnes)} abonnés` : null,
  ].filter(Boolean).join(" · ");
  // L'aperçu, comme sur les autres onglets : les 3 posts d'exemple (les plus vus), en miniatures cliquables.
  const apercus = p.exemples.slice(0, 3);
  const [ficheOuverte, setFicheOuverte] = React.useState(false);
  const fiche = aUneFiche(p.ficheStyle) ? p.ficheStyle : null;

  return (
    <article
      className={cn(
        "flex w-[300px] shrink-0 flex-col gap-2 rounded-xl border border-stone-200/80 bg-white p-3 dark:border-stone-800 dark:bg-stone-900",
        p.tri && cn("border-l-4", STYLE_VERDICT[p.tri.verdict].bord),
        occupe && "opacity-60",
      )}
      data-proposition={p.handle}
      data-verdict={p.tri?.verdict ?? "sans"}
    >
      <div className="flex items-start justify-between gap-1.5">
        <a href={`https://www.tiktok.com/@${p.handle}`} target="_blank" rel="noreferrer" className="block min-w-0 truncate text-[13px] font-semibold leading-snug text-stone-900 hover:underline dark:text-stone-100">
          @{p.handle}
        </a>
        <span className="shrink-0 text-sm leading-snug" title={nomLangue(p.langue)}>{drapeauLangue(p.langue)}</span>
      </div>

      <div className="flex flex-wrap gap-1">
        {p.sorte === "label" && p.labelNom
          ? !parLabel && (p.labelId && actions.onOuvrirLabel
            ? <button type="button" onClick={() => actions.onOuvrirLabel?.(p.labelId!)} title={`Voir la fiche du label ${p.labelNom}`} className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 hover:underline">pour {p.labelNom}</button>
            : <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200">pour {p.labelNom}</span>)
          : <span className="rounded-full bg-violet-50 px-1.5 py-px text-[10px] font-medium text-violet-700 ring-1 ring-violet-200">concept nouveau</span>}
        {parLabel && <span className="rounded-full bg-stone-50 px-1.5 py-px text-[10px] tabular-nums text-stone-500 ring-1 ring-stone-200 dark:bg-stone-800 dark:ring-stone-700" title={jourEnLettres(jourDe(p.creeLe))}>déposée le {jourCourtDe(p.creeLe)}</span>}
        {p.statut === "plus_tard" && <span className="rounded-full bg-stone-100 px-1.5 py-px text-[10px] font-medium text-stone-600 ring-1 ring-stone-200">plus tard</span>}
        {dejaBible && <span className="rounded-full bg-sky-50 px-1.5 py-px text-[10px] font-medium text-sky-700 ring-1 ring-sky-200">déjà dans la Bible</span>}
        {enReference && <span className="rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">déjà en référence</span>}
      </div>
      {p.tri && (
        <div className={cn("rounded-md px-1.5 py-1 text-[11px] leading-snug ring-1", STYLE_VERDICT[p.tri.verdict].bloc)} data-testid={`tri-${p.handle}`}>
          <p>
            <b className="font-semibold">{LIBELLE_VERDICT[p.tri.verdict]}</b>
            {p.tri.motif && p.tri.motif !== "colle" && <span className="opacity-75"> · {LIBELLE_MOTIF[p.tri.motif] ?? p.tri.motif.replace(/_/g, " ")}</span>}
          </p>
          {p.tri.raison && <p className="mt-0.5">{p.tri.raison}</p>}
          {p.tri.doublonDe && <p className="mt-0.5 opacity-80">Double @{p.tri.doublonDe}.</p>}
        </div>
      )}
      {enReference && (
        <p className="flex items-start gap-1 rounded-md bg-amber-50 px-1.5 py-1 text-[11px] font-medium leading-snug text-amber-900 dark:bg-amber-950/40 dark:text-amber-100" data-testid={`reference-${p.handle}`}>
          <BookMarked className="mt-px size-3 shrink-0" aria-hidden />{enReference}
        </p>
      )}

      {chiffres && <p className="text-[11px] leading-snug tabular-nums text-stone-600 dark:text-stone-300">{chiffres}</p>}
      {p.concept && <p className="line-clamp-3 text-xs font-medium leading-snug text-stone-800 dark:text-stone-200" title={p.concept}>{p.concept}</p>}
      {p.pourquoi && <p className="line-clamp-4 text-[11px] leading-snug text-stone-500" title={p.pourquoi}>{p.pourquoi}</p>}
      {p.risques && <p className="line-clamp-2 rounded-md bg-amber-50 px-1.5 py-1 text-[11px] leading-snug text-amber-800 dark:bg-amber-950/40 dark:text-amber-200" title={p.risques}>À savoir : {p.risques}</p>}
      {p.note && <p className="text-[11px] leading-snug text-stone-600 dark:text-stone-300"><b className="font-medium">Note :</b> {p.note}</p>}

      {apercus.length > 0 && (
        <div className="grid grid-cols-3 gap-1" data-testid={`apercus-${p.handle}`}>
          {apercus.map((e, i) => (e.miniature ? (
            <a key={e.url} href={e.url} target="_blank" rel="noreferrer" title={e.accroche || undefined} className="relative block aspect-[9/16] overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800">
              <img src={e.miniature} alt={`@${p.handle}, TikTok ${i + 1}`} loading="lazy" className="size-full object-cover" />
              {e.vues != null && <span className="absolute bottom-0.5 left-0.5 rounded bg-black/55 px-1 text-[9px] font-medium text-white">{vuesCourtes(e.vues)}</span>}
            </a>
          ) : (
            <a key={e.url} href={e.url} target="_blank" rel="noreferrer" title={e.sansMiniature ? "TikTok n'a pas rendu l'image" : "Aperçu en cours"} className="flex aspect-[9/16] items-center justify-center rounded-md bg-stone-100 text-stone-400 dark:bg-stone-800">
              {e.sansMiniature ? <ImageOff className="size-3.5" aria-hidden /> : <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            </a>
          )))}
        </div>
      )}

      {p.exemples.length > 0 && (
        <ul className="space-y-0.5">
          {p.exemples.slice(0, 3).map((e) => (
            <li key={e.url} className="flex items-baseline gap-1.5 text-[11px] leading-snug">
              <span className="w-10 shrink-0 text-right tabular-nums text-stone-400">{vuesCourtes(e.vues)}</span>
              <a href={e.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-stone-700 underline-offset-2 hover:underline dark:text-stone-300" title={e.accroche}>
                {e.accroche || "voir le post"}
              </a>
            </li>
          ))}
        </ul>
      )}

      {fiche?.resume && <p className="line-clamp-2 border-t border-stone-100 pt-1.5 text-[11px] italic leading-snug text-stone-600 dark:border-stone-800 dark:text-stone-300" title={fiche.resume} data-testid={`resume-${p.handle}`}>{fiche.resume}</p>}

      <div className="mt-auto flex flex-wrap gap-1 pt-1">
        {fiche && <Bouton icone={FileText} libelle="Fiche de style" onClick={() => setFicheOuverte(true)} />}
        <Bouton icone={ArrowRight} libelle="À importer" fort disabled={occupe} onClick={() => actions.onPasser(p, "a_importer")} />
        <Bouton icone={Rocket} libelle="Prochain batch" disabled={occupe} onClick={() => actions.onPasser(p, "prochain_batch")} />
        {actions.onIdeesAutre && <Bouton icone={Lightbulb} libelle="Idées → Autre" disabled={occupe} onClick={() => actions.onIdeesAutre?.(p)} />}
        {p.statut === "plus_tard"
          ? <Bouton icone={RotateCcw} libelle="Remettre à décider" disabled={occupe} onClick={() => actions.onDecider(p, "propose")} />
          : <Bouton icone={Clock} libelle="Plus tard" disabled={occupe} onClick={() => actions.onDecider(p, "plus_tard")} />}
        <MenuRefus
          nom={`Raisons de refuser @${p.handle}`}
          libelle="Refuser"
          aGauche
          disabled={occupe}
          questionAutre={`Pourquoi refuser @${p.handle} ? L'agent éclaireur relit la raison pour mieux chercher.`}
          onRaison={(raison) => actions.onDecider(p, "refuse", raison)}
        />
      </div>
      {ficheOuverte && <DialogueFicheStyle handle={p.handle} fiche={fiche} onFermer={() => setFicheOuverte(false)} />}
    </article>
  );
}

/**
 * 14/12 (Max) : le tri en tête de l'onglet. Combien de cartes sont à valider, à regarder et à refuser, en chiffres et
 * en une barre ; un clic sur un chiffre ne montre que ces cartes, un second clic les remet toutes.
 */
function BandeauTri({ ps, verdict, onVerdict }: { ps: Proposition[]; verdict: FiltreVerdict; onVerdict: (v: FiltreVerdict) => void }) {
  const n = compterVerdicts(ps);
  const triees = n.oui + n.a_voir + n.non;
  if (triees === 0) return null;
  const le = dernierTri(ps);
  const choix: { cle: VerdictTri | "sans"; libelle: string; n: number }[] = [
    ...VERDICTS.map((v) => ({ cle: v.cle, libelle: v.libelle, n: n[v.cle] })),
    ...(n.sans > 0 ? [{ cle: "sans" as const, libelle: "Pas encore triées", n: n.sans }] : []),
  ];
  return (
    <section className="space-y-2.5 rounded-xl border border-stone-200 bg-white px-4 py-3 dark:border-stone-800 dark:bg-stone-900" data-testid="tri-en-bref" aria-label="Tri des propositions">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <h2 className="text-sm font-semibold text-stone-900 dark:text-white">Tri{le ? ` du ${jourCourtDe(le)}` : ""}</h2>
        <p className="text-xs text-stone-500">
          {triees} carte{triees > 1 ? "s" : ""} relue{triees > 1 ? "s" : ""} contre ce qui marche sur leur label. Un avis, pas une décision : rien ne bouge tant que vous ne validez ou ne refusez pas.
        </p>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800" aria-hidden>
        {VERDICTS.map((v) => n[v.cle] > 0 && <span key={v.cle} className={STYLE_VERDICT[v.cle].barre} style={{ width: `${(100 * n[v.cle]) / ps.length}%` }} />)}
      </div>
      <div role="group" aria-label="Filtrer par verdict du tri" className="flex flex-wrap gap-2">
        {choix.map((c) => {
          const actif = verdict === c.cle;
          return (
            <button
              key={c.cle}
              type="button"
              aria-pressed={actif}
              onClick={() => onVerdict(actif ? "" : c.cle)}
              className={cn(
                "flex items-baseline gap-1.5 rounded-lg border px-3 py-1.5 text-left transition",
                actif ? "border-stone-900 bg-stone-50 dark:border-white dark:bg-stone-800" : "border-stone-200 hover:border-stone-400 dark:border-stone-700",
              )}
            >
              <span className={cn("text-lg font-semibold tabular-nums leading-none", c.cle === "sans" ? "text-stone-500" : STYLE_VERDICT[c.cle].chiffre)}>{c.n}</span>
              <span className="text-xs text-stone-600 dark:text-stone-300">{c.libelle.toLowerCase()}</span>
            </button>
          );
        })}
        {verdict && (
          <button type="button" onClick={() => onVerdict("")} className="self-center text-xs font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
            Tout revoir
          </button>
        )}
      </div>
    </section>
  );
}

/** Un segment de boutons (« Par label / Par jour »). */
function Segments<T extends string>({ nom, choix, valeur, onChoix }: {
  nom: string; choix: { cle: T; libelle: string; n?: number }[]; valeur: T; onChoix: (cle: T) => void;
}) {
  return (
    <div role="group" aria-label={nom} className="inline-flex rounded-full bg-stone-100 p-0.5 dark:bg-stone-800">
      {choix.map((f) => (
        <button
          key={f.cle}
          type="button"
          aria-pressed={valeur === f.cle}
          onClick={() => onChoix(f.cle)}
          className={cn("rounded-full px-3 py-1 text-xs transition", valeur === f.cle ? "bg-white font-semibold text-stone-900 shadow-sm dark:bg-stone-950 dark:text-white" : "text-stone-500 hover:text-stone-800")}
        >
          {f.libelle}{f.n != null && <> <span className="tabular-nums text-stone-400">{f.n}</span></>}
        </button>
      ))}
    </div>
  );
}

/**
 * Un label et ses cartes : son besoin en une ligne (sources, en route, réserve, demande), ce qui manque en pastilles,
 * les meilleures cartes d'abord (les autres se déplient), et « Refuser les N » une fois les bonnes prises.
 */
function GroupeDuLabel({ g, app, ouvert, onOuvrir, actions, occupes, tuile }: {
  g: GroupeLabel; app: string | null; ouvert: boolean; onOuvrir: () => void; actions: ActionsProposition; occupes: Set<string>;
  tuile: (p: Proposition) => React.ReactNode;
}) {
  const nb = g.propositions.length;
  const visibles = ouvert ? g.propositions : g.propositions.slice(0, VISIBLES_PAR_LABEL);
  const reste = nb - visibles.length;
  const manques = manquesDuLabel(g.besoin);
  const concepts = !g.labelId;
  const libres = g.propositions.filter((p) => !occupes.has(p.id));
  const verdicts = compterVerdicts(g.propositions);
  const aRefuser = libres.filter((p) => p.tri?.verdict === "non");
  const refuserSelonTri = () => {
    if (!window.confirm(`Refuser les ${aRefuser.length} cartes « à refuser » de ${g.nom} ?\n\nChacune garde la raison du tri, que l'agent éclaireur relit.\n\nOn peut annuler juste après.`)) return;
    actions.onRefuserLot(aRefuser, raisonDuTri);
  };
  const refuserTout = (raison: string) => {
    const quoi = concepts ? "concepts nouveaux" : `propositions de ${g.nom}`;
    if (!window.confirm(`Refuser les ${libres.length} ${quoi} affichées ?\n\nRaison : « ${raison} »\n\nOn peut annuler juste après.`)) return;
    actions.onRefuserLot(libres, raison);
  };

  return (
    <section className="space-y-2.5 rounded-xl border border-stone-200 bg-stone-50/60 p-3 dark:border-stone-800 dark:bg-stone-900/40" data-groupe-label={g.cle}>
      <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="text-base font-semibold tracking-tight text-stone-900 dark:text-white">
          {g.labelId && actions.onOuvrirLabel ? (
            <button
              type="button"
              onClick={() => actions.onOuvrirLabel?.(g.labelId!)}
              title={`Voir la fiche du label ${g.nom} (comme dans Labels & applications)`}
              className="underline-offset-4 hover:underline focus-visible:underline"
            >
              {g.nom}
            </button>
          ) : g.nom}
        </h2>
        {app && <span className="text-xs text-stone-500">{app}</span>}
        <span className="text-xs tabular-nums text-stone-400">· {nb} proposition{nb > 1 ? "s" : ""}</span>
        {manques.map((m) => (
          <span key={m} className="rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-medium text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900">{m}</span>
        ))}
        {VERDICTS.some((v) => verdicts[v.cle] > 0) && (
          <span className="flex flex-wrap gap-1" data-testid={`verdicts-${g.cle}`}>
            {VERDICTS.filter((v) => verdicts[v.cle] > 0).map((v) => (
              <span key={v.cle} className={cn("rounded-full px-1.5 py-px text-[10px] font-medium tabular-nums ring-1", STYLE_VERDICT[v.cle].pastille)}>
                {verdicts[v.cle]} {v.libelle.toLowerCase()}
              </span>
            ))}
          </span>
        )}
        {(aRefuser.length > 0 || libres.length > 1) && (
          <span className="ml-auto flex flex-wrap gap-1">
            {aRefuser.length > 0 && (
              <Bouton icone={X} libelle={aRefuser.length === 1 ? "Refuser la carte « à refuser »" : `Refuser les ${aRefuser.length} « à refuser »`} danger onClick={refuserSelonTri} />
            )}
            {libres.length > 1 && (
              <MenuRefus
                nom={`Raisons de refuser les cartes de ${g.nom}`}
                libelle={`Refuser les ${libres.length}`}
                questionAutre={`Pourquoi refuser ces ${libres.length} cartes ? L'agent éclaireur relit la raison pour mieux chercher.`}
                onRaison={refuserTout}
              />
            )}
          </span>
        )}
      </header>
      <p className="text-[11px] leading-snug tabular-nums text-stone-500" data-testid={`besoin-${g.cle}`}>
        {concepts ? "Des formats qu'on n'a pas encore : de quoi faire un label ou un podz, pas des sources à importer telles quelles." : phraseBesoin(g.besoin)}
      </p>
      {g.attendu && (
        <p className="flex items-start gap-1.5 text-xs leading-snug text-stone-700 dark:text-stone-200" data-testid={`attendu-${g.cle}`}>
          <Target className="mt-0.5 size-3.5 shrink-0 text-stone-400" aria-hidden />
          <span><b className="font-semibold">Ce qu'on attend :</b> {g.attendu}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {visibles.map(tuile)}
      </div>
      {(reste > 0 || (ouvert && nb > VISIBLES_PAR_LABEL)) && (
        <button type="button" onClick={onOuvrir} className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
          <ChevronDown className={cn("size-3.5 transition", ouvert && "rotate-180")} aria-hidden />
          {ouvert ? "Replier" : reste === 1 ? "Voir l'autre carte" : `Voir les ${reste} autres cartes`}
        </button>
      )}
    </section>
  );
}

export function VuePropositions({ propositions, mise = "a_decider", recherche, section, sectionDe, besoins, handlesBible, references, actions, occupes }: {
  propositions: Proposition[];
  /** À décider (l'onglet « Propositions ») ou mises à plus tard (Sorties → Plus tard). */
  mise?: MisePropositions;
  recherche: string; section: Section | "sans" | ""; sectionDe: (labelId: string) => Section;
  /** Le besoin de chaque label (par id) : range les labels « Par label », le plus en manque d'abord. */
  besoins?: ReadonlyMap<string, BesoinLabel>;
  /** Les handles déjà dans la Bible (ajoutés à la main) : la tuile le dit. */
  handlesBible: Set<string>;
  /** Les comptes déjà en référence (handle en minuscules, sans @) : sources de l'import, modèles des podz. */
  references?: ReadonlyMap<string, ReferenceCompte>;
  actions: ActionsProposition; occupes: Set<string>;
}) {
  const statut = mise;
  const [rangement, setRangement] = React.useState<Rangement>("label");
  const [ouverts, setOuverts] = React.useState<Set<string>>(new Set());
  const [partie, setPartie] = React.useState<"comptes" | "twitter">("comptes");
  const [verdict, setVerdict] = React.useState<FiltreVerdict>("");
  const tweets = useQuery({ queryKey: CLE_TWEETS, queryFn: lireTweets });
  const n = compterPropositions(propositions);
  const filtre = { statut, recherche, section, verdict };
  // Le tri se compte sur ce que les autres filtres laissent voir (onglet, app, recherche), pas sur le verdict choisi.
  const pourLeTri = filtrerPropositions(propositions, { statut, recherche, section }, sectionDe);
  const jours = rangement === "jour" ? rangerPropositions(propositions, filtre, sectionDe) : [];
  const groupes = rangement === "label" ? rangerParLabel(propositions, filtre, sectionDe, besoins ?? new Map()) : [];
  const tuile = (p: Proposition) => (
    <TuileProposition
      key={p.id} p={p} dejaBible={handlesBible.has(p.handle)} reference={references?.get(p.handle.trim().replace(/^@+/, "").toLowerCase())}
      actions={actions} occupe={occupes.has(p.id)} parLabel={rangement === "label"}
    />
  );
  const appDe = (labelId: string | null) => (labelId ? SECTIONS.find((x) => x.cle === sectionDe(labelId))?.libelle ?? null : null);
  const basculer = (cle: string) => setOuverts((s) => { const x = new Set(s); if (x.has(cle)) x.delete(cle); else x.add(cle); return x; });

  const parties: { cle: typeof partie; libelle: string; n: number | null }[] = [
    { cle: "comptes", libelle: "Comptes TikTok", n: n.a_decider },
    { cle: "twitter", libelle: "Twitter", n: tweets.data?.length ?? null },
  ];

  // Les tweets sont des propositions à décider : rien à mettre « à plus tard » de ce côté.
  const voitTweets = mise === "a_decider";
  return (
    <>
      {voitTweets && <div role="group" aria-label="Propositions : comptes ou tweets" className="inline-flex rounded-full bg-stone-100 p-0.5 dark:bg-stone-800">
        {parties.map((x) => (
          <button
            key={x.cle}
            type="button"
            aria-pressed={partie === x.cle}
            onClick={() => setPartie(x.cle)}
            className={cn("rounded-full px-3 py-1 text-xs transition", partie === x.cle ? "bg-white font-semibold text-stone-900 shadow-sm dark:bg-stone-950 dark:text-white" : "text-stone-500 hover:text-stone-800")}
          >
            {x.libelle}{x.n != null && <> <span className="tabular-nums text-stone-400">{x.n}</span></>}
          </button>
        ))}
      </div>}

      {voitTweets && partie === "twitter" ? (
        <SectionTweets tweets={tweets.data} chargement={tweets.isLoading} erreur={tweets.error as Error | null} />
      ) : (
      <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-2.5 dark:border-stone-800 dark:bg-stone-900" data-testid="propositions-en-bref">
        {mise === "plus_tard" ? (
          <p className="text-sm text-stone-600">
            <b className="text-stone-900 dark:text-white">{n.plus_tard}</b> proposition{n.plus_tard > 1 ? "s" : ""} mise{n.plus_tard > 1 ? "s" : ""} à plus tard, hors de l'onglet « Propositions ».
            {" "}« Remettre à décider » y renvoie une carte.
          </p>
        ) : (
          <p className="text-sm text-stone-600">
            <b className="text-stone-900 dark:text-white">{n.a_decider}</b> proposition{n.a_decider > 1 ? "s" : ""} à décider. L'agent éclaireur en dépose de nouvelles chaque jour ;
            {" "}celles mises à plus tard ({n.plus_tard}) attendent dans Sorties → Plus tard.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Segments nom="Ranger les propositions" choix={RANGEMENTS} valeur={rangement} onChoix={setRangement} />
        </div>
      </div>

      <BandeauTri ps={pourLeTri} verdict={verdict} onVerdict={setVerdict} />

      {rangement === "label" ? (
        <div className="space-y-4" data-testid="propositions-par-label">
          {groupes.length === 0 && <p className="py-10 text-center text-sm text-stone-500">Aucune proposition ici.</p>}
          {groupes.length > 0 && (
            <p className="text-xs text-stone-500">
              Le label le plus en manque d'abord (peu de sources, réserve basse, forte demande), ses cartes à valider en tête.
            </p>
          )}
          {groupes.map((g) => (
            <GroupeDuLabel
              key={g.cle} g={g} app={appDe(g.labelId)} ouvert={ouverts.has(g.cle)} onOuvrir={() => basculer(g.cle)}
              actions={actions} occupes={occupes} tuile={tuile}
            />
          ))}
        </div>
      ) : (
      <div className="space-y-7" data-testid="moodboard-propositions">
        {jours.length === 0 && <p className="py-10 text-center text-sm text-stone-500">Aucune proposition ici.</p>}
        {jours.map((j) => {
          const groupesSujet = parSujet(j.propositions);
          return (
          <section key={j.jour} className="space-y-3" data-jour={j.jour}>
            <h2 className="flex items-baseline gap-2.5">
              <span className="text-base font-semibold tracking-tight text-stone-900 first-letter:uppercase dark:text-white">{jourEnLettres(j.jour)}</span>
              <span className="text-xs tabular-nums text-stone-400">· {j.propositions.length} proposition{j.propositions.length > 1 ? "s" : ""}</span>
            </h2>
            {groupesSujet.sujets.map((s) => (
              <div key={s.id} className="space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/50 p-3 dark:border-sky-900 dark:bg-sky-950/20" data-cadre-sujet={s.id}>
                <h3 className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-1.5 py-px text-[10px] font-medium text-sky-800 ring-1 ring-sky-200 dark:bg-sky-900/60 dark:text-sky-100 dark:ring-sky-800">
                    <Search className="size-3" aria-hidden />Sujet demandé
                  </span>
                  <span className="min-w-0 text-[13px] font-semibold text-stone-900 dark:text-stone-100">{s.sujet}</span>
                  <span className="text-xs tabular-nums text-stone-500">· {s.propositions.length} proposition{s.propositions.length > 1 ? "s" : ""}</span>
                </h3>
                <div className="flex flex-wrap gap-3">
                  {s.propositions.map(tuile)}
                </div>
              </div>
            ))}
            {groupesSujet.libres.length > 0 && (
              <div className="space-y-2" data-testid={groupesSujet.sujets.length > 0 ? `libres-${j.jour}` : undefined}>
                {groupesSujet.sujets.length > 0 && <p className="text-[11px] font-medium text-stone-500">Recherche libre · {groupesSujet.libres.length} proposition{groupesSujet.libres.length > 1 ? "s" : ""}</p>}
                <div className="flex flex-wrap gap-3">
                  {groupesSujet.libres.map(tuile)}
                </div>
              </div>
            )}
          </section>
          );
        })}
      </div>
      )}
      </>
      )}
    </>
  );
}
