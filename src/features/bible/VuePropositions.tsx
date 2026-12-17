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
 * 14/12 (Max) : « voir le résultat des recherches libres ». « Voir les cartes » sur un sujet du panneau ne montre que
 * les cartes de cette recherche (à décider et plus tard), dans un cadre qui dit aussi celles déjà validées ou refusées.
 * Et un choix de label ne montre que les cartes d'un label (ou les concepts nouveaux).
 * 14/12 (Max) : un post d'une carte se lit sur place, dans le lecteur officiel de TikTok (DialogueTiktok), sans ouvrir
 * TikTok ni passer son captcha ; on décide du compte sans fermer.
 * 15/12 (Max) : « Une par une » (TriUneParUne) : les cartes s'ouvrent l'une après l'autre, profil TikTok ouvert, pour
 * trier vite, aux boutons ou au clavier.
 * 16/12 (Max) : « pouvoir choisir plusieurs labels à la fois à avoir dans les vues (et un choix « labels en manque » qui
 * présélectionne tous les labels en manque de contenu), trucs à cocher idéalement ». Les labels se cochent (ChoixLabels) ;
 * « Labels en manque » coche ceux où importer sert. Sous chaque label, une notice dit s'il faut importer ou pas
 * (`conseilImport` : ses places de test, ce que ses sources apportent déjà).
 * 17/12 (Max) : « possibilité de trier les Recherche spéciale en une par une ». « Trier une par une » dans le carré
 * ouvre le tri une par une sur ses seules trouvailles, dans l'ordre du carré (sujet par sujet) ; « Retour au carré ».
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookMarked, ChevronDown, Clock, FileText, ImageOff, Layers, Lightbulb, Loader2, PenLine, Rocket, RotateCcw, Search, Sparkles, Tag, X } from "lucide-react";

import { vuesCourtes } from "@/features/moteur/candidatsSources";
import { drapeauLangue, nomLangue } from "@/features/moteur/langues";
import { cn } from "@/lib/utils";

import { DialogueFicheStyle } from "./DialogueFicheStyle";
import { DialogueTiktok } from "./DialogueTiktok";
import { TriUneParUne } from "./TriUneParUne";
import { aUneFiche } from "./ficheStyle";
import { MenuActions } from "./MenuActions";
import { type EtapeManuelle, type Section, SECTIONS } from "./moodboard";
import { NoticeImport, PastilleImport } from "./PastilleImport";
import {
  appsDAbord, type BesoinLabel, CLE_CONCEPTS, type ConseilImport, compterPropositions, conseilImport, estEnManque, estRechercheSpeciale, filtrerPropositions, type GroupeLabel,
  jourCourtDe, jourDe, jourEnLettres, labelsDesPropositions, ligneChiffres, lireCartesDecideesDuSujet, lireDernierRangement, manquesDuLabel,
  nomPodzACreer, parSujet, phraseBesoin, phrasePassage, phraseReference, type Proposition, RAISONS_REFUS, rangerParLabel, rangerPropositions,
  type ReferenceCompte, sectionDeClePodz, sectionPodzDe, type VerdictImport,
} from "./propositions";
import { CLE_TWEETS, SectionTweets } from "./SectionTweets";
import type { SujetRecherche } from "./sujets";
import { lireTweets } from "./tweets";

export interface ActionsProposition {
  onPasser: (p: Proposition, etape: EtapeManuelle) => void;
  onDecider: (p: Proposition, statut: "plus_tard" | "propose" | "refuse", raison?: string) => void;
  /** Refuser d'un coup toutes les cartes d'un label, avec la même raison. */
  onRefuserLot: (ps: Proposition[], raison: string) => void;
  /** 11/12 : « Idées → Autre », d'un clic dans À importer, bloc « Autre » des Idées (absent : pas de bouton). */
  onIdeesAutre?: (p: Proposition) => void;
  /** 11/12 : ouvrir la fiche d'un label (son titre, ou « pour … » sur une carte). */
  onOuvrirLabel?: (labelId: string) => void;
  /**
   * 16/12 : « Podz à créer » : d'un clic dans À importer, bloc « Label podz à créer » de l'application choisie
   * (`appsPodz` : les applications proposées ; absent : pas de bouton).
   */
  onPodzACreer?: (p: Proposition, section: string) => void;
  appsPodz?: { cle: string; libelle: string }[];
}

/** Les propositions affichées : à décider (l'onglet « Propositions ») ou mises à plus tard (Sorties → Plus tard). */
export type MisePropositions = "a_decider" | "plus_tard";

type Rangement = "label" | "jour" | "une";
const RANGEMENTS: { cle: Rangement; libelle: string }[] = [
  { cle: "label", libelle: "Par label" },
  { cle: "jour", libelle: "Par jour" },
  { cle: "une", libelle: "Une par une" },
];

/** Les cartes d'un label montrées d'emblée ; les autres se déplient. */
export const VISIBLES_PAR_LABEL = 4;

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

/** 16/12 : « Podz à créer », le choix de l'application (celle du label de la carte d'abord). */
function MenuPodz({ p, apps, app, disabled, onChoisir }: {
  p: Proposition; apps: { cle: string; libelle: string }[]; app: string | null; disabled?: boolean; onChoisir: (section: string) => void;
}) {
  if (disabled) return <Bouton icone={Sparkles} libelle="Podz à créer" disabled onClick={() => undefined} />;
  return (
    <MenuActions
      nom={`Podz à créer : l'application de @${p.handle}`}
      aGauche
      declencheur={<><Sparkles className="size-3.5" aria-hidden />Podz à créer</>}
      classeBouton={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS)}
      entrees={appsDAbord(apps, app).map((a) => ({
        libelle: a.cle === app ? `${a.libelle} (son app)` : a.libelle,
        titre: `Dans « À importer », ${a.libelle} → Label podz à créer.`,
        onClick: () => onChoisir(a.cle),
      }))}
    />
  );
}

function TuileProposition({ p, dejaBible, reference, actions, occupe, parLabel, app }: {
  p: Proposition; dejaBible: boolean; actions: ActionsProposition; occupe: boolean;
  /** L'application du label de la carte, ou de son « Label podz à créer » (rien : concept nouveau). */
  app?: string | null;
  /** Ce que le compte est déjà chez nous (source de l'import, modèle d'un podz) ; rien : il n'y est pas. */
  reference?: ReferenceCompte;
  /** Rangée sous son label : le label va sans dire, le jour de dépôt se lit sur la carte. */
  parLabel?: boolean;
}) {
  const enReference = phraseReference(reference);
  const chiffres = ligneChiffres(p);
  // 17/12 : une carte « Label podz à créer (Calyra) » : un compte au format podz, rangé sous son application.
  const podz = sectionPodzDe(p);
  // L'aperçu, comme sur les autres onglets : les 3 posts d'exemple (les plus vus), en miniatures cliquables.
  // 14/12 : un clic les lit ici, dans le lecteur officiel de TikTok, au lieu d'ouvrir TikTok.
  const apercus = p.exemples.slice(0, 3);
  const [ficheOuverte, setFicheOuverte] = React.useState(false);
  const [lecteur, setLecteur] = React.useState<number | "profil" | null>(null);
  const decider = (faire: () => void) => { setLecteur(null); faire(); };
  const fiche = aUneFiche(p.ficheStyle) ? p.ficheStyle : null;

  return (
    <article
      className={cn("flex w-[300px] shrink-0 flex-col gap-2 rounded-xl border border-stone-200/80 bg-white p-3 dark:border-stone-800 dark:bg-stone-900", occupe && "opacity-60")}
      data-proposition={p.handle}
    >
      <div className="flex items-start justify-between gap-1.5">
        <a href={`https://www.tiktok.com/@${p.handle}`} target="_blank" rel="noreferrer" className="block min-w-0 truncate text-[13px] font-semibold leading-snug text-stone-900 hover:underline dark:text-stone-100">
          @{p.handle}
        </a>
        <span className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => setLecteur("profil")} aria-label={`Voir le profil de @${p.handle} ici`} className="rounded-full px-1.5 py-px text-[10px] font-medium text-stone-600 ring-1 ring-stone-200 hover:bg-stone-50 dark:text-stone-300 dark:ring-stone-700 dark:hover:bg-stone-800">
            profil
          </button>
          <span className="text-sm leading-snug" title={nomLangue(p.langue)}>{drapeauLangue(p.langue)}</span>
        </span>
      </div>

      <div className="flex flex-wrap gap-1">
        {p.sorte === "label" && p.labelNom
          ? !parLabel && (p.labelId && actions.onOuvrirLabel
            ? <button type="button" onClick={() => actions.onOuvrirLabel?.(p.labelId!)} title={`Voir la fiche du label ${p.labelNom}`} className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 hover:underline">pour {p.labelNom}</button>
            : <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200">pour {p.labelNom}</span>)
          : podz
            ? !parLabel && <span className="rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-medium text-amber-800 ring-1 ring-amber-200" title="Format podz : texte au design spécial, pas retapable dans TikTok">pour {nomPodzACreer(podz)}</span>
            : <span className="rounded-full bg-violet-50 px-1.5 py-px text-[10px] font-medium text-violet-700 ring-1 ring-violet-200">concept nouveau</span>}
        {parLabel && <span className="rounded-full bg-stone-50 px-1.5 py-px text-[10px] tabular-nums text-stone-500 ring-1 ring-stone-200 dark:bg-stone-800 dark:ring-stone-700" title={jourEnLettres(jourDe(p.creeLe))}>déposée le {jourCourtDe(p.creeLe)}</span>}
        {p.statut === "plus_tard" && <span className="rounded-full bg-stone-100 px-1.5 py-px text-[10px] font-medium text-stone-600 ring-1 ring-stone-200">plus tard</span>}
        {dejaBible && <span className="rounded-full bg-sky-50 px-1.5 py-px text-[10px] font-medium text-sky-700 ring-1 ring-sky-200">déjà dans la Bible</span>}
        {enReference && <span className="rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">déjà en référence</span>}
      </div>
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
      {p.rangeAuto && (
        <p className="flex items-start gap-1 rounded-md bg-indigo-50 px-1.5 py-1 text-[11px] leading-snug text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100" data-testid={`range-auto-${p.handle}`}>
          <Sparkles className="mt-px size-3 shrink-0" aria-hidden />
          <span><b className="font-medium">Rangée par l'agent le {jourCourtDe(p.rangeAuto.le)}</b>{p.rangeAuto.raison ? ` : ${p.rangeAuto.raison}` : "."}</span>
        </p>
      )}

      {apercus.length > 0 && (
        <div className="grid grid-cols-3 gap-1" data-testid={`apercus-${p.handle}`}>
          {apercus.map((e, i) => (e.miniature ? (
            <button key={e.url} type="button" onClick={() => setLecteur(i)} title={e.accroche ? `${e.accroche} : lire ici` : "Lire ici"} className="relative block aspect-[9/16] overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800">
              <img src={e.miniature} alt={`@${p.handle}, TikTok ${i + 1}`} loading="lazy" className="size-full object-cover" />
              {e.vues != null && <span className="absolute bottom-0.5 left-0.5 rounded bg-black/55 px-1 text-[9px] font-medium text-white">{vuesCourtes(e.vues)}</span>}
            </button>
          ) : (
            <button key={e.url} type="button" onClick={() => setLecteur(i)} aria-label={`@${p.handle}, TikTok ${i + 1}`} title={e.sansMiniature ? "TikTok n'a pas rendu l'image : lire ici" : "Aperçu en cours : lire ici"} className="flex aspect-[9/16] items-center justify-center rounded-md bg-stone-100 text-stone-400 dark:bg-stone-800">
              {e.sansMiniature ? <ImageOff className="size-3.5" aria-hidden /> : <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            </button>
          )))}
        </div>
      )}

      {p.exemples.length > 0 && (
        <ul className="space-y-0.5">
          {p.exemples.slice(0, 3).map((e, i) => (
            <li key={e.url} className="flex items-baseline gap-1.5 text-[11px] leading-snug">
              <span className="w-10 shrink-0 text-right tabular-nums text-stone-400">{vuesCourtes(e.vues)}</span>
              <button type="button" onClick={() => setLecteur(i)} className="min-w-0 truncate text-left text-stone-700 underline-offset-2 hover:underline dark:text-stone-300" title={e.accroche}>
                {e.accroche || "voir le post"}
              </button>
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
        {actions.onPodzACreer && actions.appsPodz && actions.appsPodz.length > 0 && (
          <MenuPodz p={p} apps={actions.appsPodz} app={app ?? null} disabled={occupe} onChoisir={(section) => actions.onPodzACreer?.(p, section)} />
        )}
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
      {lecteur != null && (
        <DialogueTiktok
          p={p}
          indexInitial={lecteur}
          chiffres={chiffres || undefined}
          onFermer={() => setLecteur(null)}
          pied={<>
            <Bouton icone={ArrowRight} libelle="À importer" fort disabled={occupe} onClick={() => decider(() => actions.onPasser(p, "a_importer"))} />
            <Bouton icone={Rocket} libelle="Prochain batch" disabled={occupe} onClick={() => decider(() => actions.onPasser(p, "prochain_batch"))} />
            {p.statut !== "plus_tard" && <Bouton icone={Clock} libelle="Plus tard" disabled={occupe} onClick={() => decider(() => actions.onDecider(p, "plus_tard"))} />}
            <MenuRefus
              nom={`Raisons de refuser @${p.handle} (lecteur)`}
              libelle="Refuser"
              aGauche
              disabled={occupe}
              questionAutre={`Pourquoi refuser @${p.handle} ? L'agent éclaireur relit la raison pour mieux chercher.`}
              onRaison={(raison) => decider(() => actions.onDecider(p, "refuse", raison))}
            />
          </>}
        />
      )}
    </article>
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
  const concepts = !g.labelId && !g.podz;
  const conseil = g.labelId ? conseilImport(g.besoin) : null;
  const libres = g.propositions.filter((p) => !occupes.has(p.id));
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
        {libres.length > 1 && (
          <span className="ml-auto">
            <MenuRefus
              nom={`Raisons de refuser les cartes de ${g.nom}`}
              libelle={`Refuser les ${libres.length}`}
              questionAutre={`Pourquoi refuser ces ${libres.length} cartes ? L'agent éclaireur relit la raison pour mieux chercher.`}
              onRaison={refuserTout}
            />
          </span>
        )}
      </header>
      <p className="text-[11px] leading-snug tabular-nums text-stone-500" data-testid={`besoin-${g.cle}`}>
        {concepts
          ? "Des formats qu'on n'a pas encore : de quoi faire un label ou un podz, pas des sources à importer telles quelles."
          : g.podz
            ? "Des comptes au format podz (texte au design spécial, pas retapable dans TikTok) : à refaire par un podz de cette application, pas à importer tels quels. « Podz à créer » les met dans « À importer », sous son bloc « Label podz à créer »."
            : phraseBesoin(g.besoin)}
      </p>
      {conseil && <NoticeImport conseil={conseil} testId={`import-${g.cle}`} />}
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

/**
 * 14/12 (Max) : le résultat d'une recherche (sujet donné ou recherche libre), en tête de l'onglet : qui l'a faite,
 * quand, combien de cartes, celles encore à décider (en dessous) et celles déjà validées ou refusées.
 */
function ResultatRecherche({ sujet, aDecider, onFermer }: { sujet: SujetRecherche; aDecider: number; onFermer?: () => void }) {
  const decidees = useQuery({ queryKey: ["bible", "propositions", "sujet", sujet.id, "decidees"], queryFn: () => lireCartesDecideesDuSujet(sujet.id) });
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => { ref.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }); }, [sujet.id]);
  const valides = (decidees.data ?? []).filter((c) => c.statut === "valide");
  const refuses = (decidees.data ?? []).filter((c) => c.statut === "refuse");
  const quand = sujet.faitLe ?? sujet.prisLe ?? sujet.creeLe;
  const liste = (cs: typeof valides) => cs.map((c) => `@${c.handle}${c.labelNom ? ` (${c.labelNom})` : ""}`).join(", ");
  return (
    <section ref={ref} className="space-y-1 rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-2.5 dark:border-sky-900 dark:bg-sky-950/30" data-testid="resultat-recherche">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-1.5 py-px text-[10px] font-medium text-sky-800 ring-1 ring-sky-200 dark:bg-sky-900/60 dark:text-sky-100 dark:ring-sky-800">
          <Search className="size-3" aria-hidden />Résultat de la recherche
        </span>
        <h2 className="min-w-0 text-sm font-semibold text-stone-900 dark:text-white">{sujet.sujet}</h2>
        <span className="text-xs tabular-nums text-stone-500">
          {sujet.agent ? `${sujet.agent} · ` : ""}{jourCourtDe(quand)} · {sujet.cartes} carte{sujet.cartes > 1 ? "s" : ""}
        </span>
        {onFermer && (
          <button type="button" onClick={onFermer} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
            <X className="size-3.5" aria-hidden />Revenir à toutes les propositions
          </button>
        )}
      </div>
      <p className="text-[11px] leading-snug text-stone-600 dark:text-stone-300">
        {aDecider === 0 ? "Plus aucune carte à décider." : `${aDecider} carte${aDecider > 1 ? "s" : ""} à décider ou mise${aDecider > 1 ? "s" : ""} à plus tard, ci-dessous.`}
        {valides.length > 0 && <> Validée{valides.length > 1 ? "s" : ""} : {liste(valides)}.</>}
        {refuses.length > 0 && <> Refusée{refuses.length > 1 ? "s" : ""} : {liste(refuses)}.</>}
      </p>
    </section>
  );
}

/** Un label à cocher : sa clé (id, ou « concepts »), son nom, son application, ses cartes et son conseil d'import. */
export interface LabelACocher {
  cle: string; nom: string; app: string | null; n: number; conseil: ConseilImport | null;
  /** Coché par « Labels en manque » : importer y sert (et il a des cartes). */
  enManque: boolean;
}

const RANG_VERDICT: Record<VerdictImport, number> = { importer: 0, pas_urgent: 1, pas_besoin: 2 };

/**
 * Les labels à cocher : ceux où importer sert d'abord, puis pas urgent, pas besoin, inconnu ; les « Label podz à
 * créer » des applications ensuite (17/12), les concepts à la fin.
 */
function ordonnerLabelsACocher(ls: readonly LabelACocher[]): LabelACocher[] {
  const rang = (l: LabelACocher) => (l.cle === CLE_CONCEPTS ? 9 : sectionDeClePodz(l.cle) ? 8 : l.conseil ? RANG_VERDICT[l.conseil.verdict] : 3);
  return [...ls].sort((a, b) => rang(a) - rang(b) || a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
}

const memesCles = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * 16/12 (Max) : les labels se cochent, plusieurs à la fois ; rien de coché : tous. « Labels en manque » coche d'un coup
 * ceux où importer sert ; « Tous les labels » décoche tout.
 */
function ChoixLabels({ labels, choisis, onChoix, onFermer }: {
  labels: LabelACocher[]; choisis: readonly string[]; onChoix: (cles: string[]) => void; onFermer: () => void;
}) {
  const enManque = labels.filter((l) => l.enManque).map((l) => l.cle);
  const basculer = (cle: string) => onChoix(choisis.includes(cle) ? choisis.filter((c) => c !== cle) : [...choisis, cle]);
  return (
    <div className="w-full space-y-2 border-t border-stone-100 pt-2.5 dark:border-stone-800" id="choix-labels" data-testid="choix-labels">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-xs text-stone-500">
          Coche les labels à voir dans les vues (Par label, Par jour, Une par une) ; rien de coché : tous.
        </p>
        <button
          type="button"
          onClick={() => onChoix(enManque)}
          disabled={enManque.length === 0}
          title="Les labels où importer sert : leurs places de test ne sont pas remplies par leurs sources"
          className={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS)}
        >
          Labels en manque ({enManque.length})
        </button>
        <button type="button" onClick={() => onChoix([])} disabled={choisis.length === 0} className={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS)}>
          Tous les labels
        </button>
        <button type="button" onClick={onFermer} className={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS)}>
          <X className="size-3.5" aria-hidden />Fermer
        </button>
      </div>
      <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {labels.map((l) => (
          <li key={l.cle}>
            <label className={cn("flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-stone-50 dark:hover:bg-stone-800", l.n === 0 && "opacity-60")}>
              <input
                type="checkbox"
                checked={choisis.includes(l.cle)}
                onChange={() => basculer(l.cle)}
                className="size-3.5 shrink-0 accent-stone-900 dark:accent-white"
              />
              <span className="min-w-0 truncate font-medium text-stone-800 dark:text-stone-100">{l.nom}</span>
              {l.app && <span className="shrink-0 text-[10px] text-stone-400">{l.app}</span>}
              <span className="shrink-0 tabular-nums text-stone-400">({l.n})</span>
              {l.conseil && <PastilleImport conseil={l.conseil} court className="ml-auto" />}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ce que dit le bouton des labels : « Tous les labels », le nom du label coché, ou « 3 labels ». */
function resumeChoix(labels: readonly LabelACocher[], choisis: readonly string[]): string {
  if (choisis.length === 0) return "Tous les labels";
  if (choisis.length === 1) return labels.find((l) => l.cle === choisis[0])?.nom ?? "1 label";
  return `${choisis.length} labels`;
}

/** Les trouvailles des recherches spéciales dans l'ordre du carré : sujet par sujet. */
const ordreSpeciale = (ps: Proposition[]): Proposition[] => parSujet(ps).sujets.flatMap((s) => s.propositions);

/** 17/12 (Max) : les trouvailles des recherches spéciales, dans un carré tout en haut, rangées par sujet. */
function RechercheSpeciale({ ps, tuile, onTrier }: { ps: Proposition[]; tuile: (p: Proposition) => React.ReactNode; onTrier: () => void }) {
  if (ps.length === 0) return null;
  const { sujets } = parSujet(ps);
  return (
    <section className="space-y-3 rounded-xl border-2 border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/20" data-testid="recherche-speciale">
      <h2 className="flex flex-wrap items-baseline gap-2.5">
        <span className="text-base font-semibold tracking-tight text-stone-900 dark:text-white">Recherche spéciale</span>
        <span className="text-xs tabular-nums text-stone-500">· {ps.length} trouvaille{ps.length > 1 ? "s" : ""} à décider</span>
        <button
          type="button"
          onClick={onTrier}
          title="Les trouvailles du carré l'une après l'autre, profil TikTok ouvert, décision au clavier ou aux boutons"
          className={cn(CLASSE_BOUTON, "ml-auto self-center border-stone-900 bg-stone-900 text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900")}
        >
          <Layers className="size-3.5" aria-hidden />Trier une par une
        </button>
      </h2>
      {sujets.map((s) => (
        <div key={s.id} className="space-y-2" data-cadre-speciale={s.id}>
          <h3 className="text-[13px] font-semibold text-stone-800 dark:text-stone-100">
            {s.sujet} <span className="text-xs font-normal tabular-nums text-stone-500">· {s.propositions.length}</span>
          </h3>
          <div className="flex flex-wrap gap-3">{s.propositions.map(tuile)}</div>
        </div>
      ))}
    </section>
  );
}

/**
 * 18/12 : le dernier passage du rangeur (rangeur/AGENT.md), qui range chaque matin les propositions nouvelles comme Max
 * (Plus tard : pas adaptée). Ce qu'il a rangé, et son compte rendu à déplier.
 */
function DernierRangement() {
  const passage = useQuery({ queryKey: ["bible", "rangeur"], queryFn: lireDernierRangement });
  const r = passage.data;
  if (!r) return null;
  return (
    <details className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-2 text-sm text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-100" data-testid="dernier-rangement">
      <summary className="flex cursor-pointer list-none items-start gap-1.5">
        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-indigo-500" aria-hidden />
        <span>{phrasePassage(r)}{r.compteRendu && <span className="text-indigo-700 underline-offset-2 hover:underline dark:text-indigo-300"> Compte rendu</span>}</span>
      </summary>
      {r.compteRendu && <p className="mt-1.5 whitespace-pre-line pl-5 text-xs leading-relaxed text-indigo-900 dark:text-indigo-100">{r.compteRendu}</p>}
    </details>
  );
}

export function VuePropositions({ propositions, mise = "a_decider", recherche, section, sectionDe, besoins, handlesBible, references, actions, occupes, sujet, onFermerSujet }: {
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
  /** 14/12 : la recherche dont on regarde le résultat (« Voir les cartes » du panneau des sujets) ; rien : toutes. */
  sujet?: SujetRecherche | null;
  onFermerSujet?: () => void;
}) {
  const statut = mise;
  const [rangement, setRangement] = React.useState<Rangement>("label");
  const [ouverts, setOuverts] = React.useState<Set<string>>(new Set());
  const [partie, setPartie] = React.useState<"comptes" | "twitter">("comptes");
  // 16/12 : les labels cochés (rien : tous), et la liste à cocher ouverte ou non.
  const [choisis, setChoisis] = React.useState<string[]>([]);
  const [choixOuvert, setChoixOuvert] = React.useState(false);
  // 17/12 (Max) : le tri une par une des seules trouvailles de la Recherche spéciale.
  const [triSpeciale, setTriSpeciale] = React.useState(false);
  const tweets = useQuery({ queryKey: CLE_TWEETS, queryFn: lireTweets });
  const n = compterPropositions(propositions);
  const sujetId = sujet?.id;
  // Le résultat d'une recherche se lit côté comptes TikTok.
  React.useEffect(() => { if (sujetId) setPartie("comptes"); }, [sujetId]);
  const filtre = { statut, recherche, section, labels: choisis, sujetId };
  const libelleSection = (section: Section | null) => (section ? SECTIONS.find((x) => x.cle === section)?.libelle ?? section : null);
  const appDe = (labelId: string | null) => (labelId ? libelleSection(sectionDe(labelId)) : null);
  // 17/12 : l'application d'un label, ou celle d'un groupe « Label podz à créer ».
  const appDeCle = (cle: string, labelId: string | null) => appDe(labelId) ?? libelleSection(sectionDeClePodz(cle));
  // Les labels à cocher : ceux des cartes que les autres filtres laissent voir, et ceux cochés.
  const sansLabel = filtrerPropositions(propositions, { ...filtre, labels: [] }, sectionDe);
  const labelsACocher = ordonnerLabelsACocher(labelsDesPropositions(sansLabel, choisis).map((l) => {
    const podz = sectionDeClePodz(l.cle);
    if (l.cle === CLE_CONCEPTS || podz) return { ...l, app: libelleSection(podz), conseil: null, enManque: false };
    const b = besoins?.get(l.cle) ?? null;
    return { ...l, app: appDe(l.cle), conseil: conseilImport(b), enManque: l.n > 0 && estEnManque(b) };
  }));
  const enManque = labelsACocher.filter((l) => l.enManque).map((l) => l.cle);
  const surEnManque = enManque.length > 0 && memesCles(choisis, enManque);
  const conseils = new Map(labelsACocher.filter((l) => l.conseil).map((l) => [l.cle, l.conseil as ConseilImport]));
  // 17/12 (Max) : les trouvailles des recherches spéciales vont dans leur carré, tout en haut, et pas une 2e fois dessous.
  const voitSpeciale = mise === "a_decider" && !sujet;
  const speciales = voitSpeciale ? filtrerPropositions(propositions, filtre, sectionDe).filter(estRechercheSpeciale) : [];
  const idsSpeciales = new Set(speciales.map((p) => p.id));
  const enTriSpeciale = triSpeciale && voitSpeciale;
  const restantes = idsSpeciales.size > 0 && rangement !== "une" ? propositions.filter((p) => !idsSpeciales.has(p.id)) : propositions;
  const jours = rangement === "jour" ? rangerPropositions(restantes, filtre, sectionDe) : [];
  const groupes = rangement !== "jour" ? rangerParLabel(restantes, filtre, sectionDe, besoins ?? new Map()) : [];
  const appDeCarte = (p: Proposition) => (p.sorte === "label" && p.labelId ? sectionDe(p.labelId) : sectionPodzDe(p));
  const tuile = (p: Proposition) => (
    <TuileProposition
      key={p.id} p={p} dejaBible={handlesBible.has(p.handle)} reference={references?.get(p.handle.trim().replace(/^@+/, "").toLowerCase())}
      actions={actions} occupe={occupes.has(p.id)} parLabel={rangement === "label"} app={appDeCarte(p)}
    />
  );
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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={choixOuvert}
            aria-controls="choix-labels"
            aria-label={`Choisir les labels : ${resumeChoix(labelsACocher, choisis)}`}
            onClick={() => setChoixOuvert((o) => !o)}
            className={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS, "max-w-64", choisis.length > 0 && "border-stone-900 text-stone-900 dark:border-white dark:text-white")}
            data-testid="bouton-labels"
          >
            <Tag className="size-3.5 shrink-0 text-stone-400" aria-hidden />
            <span className="truncate">{resumeChoix(labelsACocher, choisis)}</span>
            <ChevronDown className={cn("size-3.5 shrink-0 transition", choixOuvert && "rotate-180")} aria-hidden />
          </button>
          <button
            type="button"
            aria-pressed={surEnManque}
            onClick={() => setChoisis(surEnManque ? [] : enManque)}
            disabled={enManque.length === 0 && !surEnManque}
            title="Coche les labels où importer sert : leurs places de test ne sont pas remplies par leurs sources"
            className={cn(CLASSE_BOUTON, surEnManque ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900" : CLASSE_BOUTON_REPOS)}
          >
            Labels en manque ({enManque.length})
          </button>
          <Segments nom="Ranger les propositions" choix={RANGEMENTS} valeur={rangement} onChoix={(r) => { setTriSpeciale(false); setRangement(r); }} />
        </div>
        {choixOuvert && <ChoixLabels labels={labelsACocher} choisis={choisis} onChoix={setChoisis} onFermer={() => setChoixOuvert(false)} />}
      </div>

      <DernierRangement />

      {sujet && <ResultatRecherche sujet={sujet} aDecider={propositions.filter((p) => p.sujetId === sujet.id).length} onFermer={onFermerSujet} />}

      {voitSpeciale && rangement !== "une" && !enTriSpeciale && <RechercheSpeciale ps={speciales} tuile={tuile} onTrier={() => setTriSpeciale(true)} />}

      {enTriSpeciale ? (
        <div className="space-y-2" data-testid="tri-speciale">
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border-2 border-amber-300 bg-amber-50/70 px-4 py-2.5 dark:border-amber-800 dark:bg-amber-950/20">
            <span className="text-base font-semibold tracking-tight text-stone-900 dark:text-white">Recherche spéciale</span>
            <span className="text-xs tabular-nums text-stone-500">· une par une · {speciales.length} trouvaille{speciales.length > 1 ? "s" : ""} à décider</span>
            <button type="button" onClick={() => setTriSpeciale(false)} className={cn(CLASSE_BOUTON, CLASSE_BOUTON_REPOS, "ml-auto")}>
              <X className="size-3.5" aria-hidden />Retour au carré
            </button>
          </div>
          <TriUneParUne
            key="speciale"
            ps={ordreSpeciale(speciales)}
            labels={rangerParLabel(propositions.filter(estRechercheSpeciale), { ...filtre, labels: [] }, sectionDe, besoins ?? new Map())
              .map((g) => ({ cle: g.cle, nom: g.nom, app: appDeCle(g.cle, g.labelId), n: g.propositions.length }))}
            choisis={choisis} onChoisir={setChoisis} conseils={conseils}
            actions={actions} occupes={occupes} handlesBible={handlesBible} references={references} appDe={appDeCarte}
            onQuitter={() => setTriSpeciale(false)} libelleQuitter="Retour au carré"
          />
        </div>
      ) : rangement === "une" ? (
        <TriUneParUne
          key="toutes"
          ps={groupes.flatMap((g) => g.propositions)}
          labels={rangerParLabel(propositions, { ...filtre, labels: [] }, sectionDe, besoins ?? new Map())
            .map((g) => ({ cle: g.cle, nom: g.nom, app: appDeCle(g.cle, g.labelId), n: g.propositions.length }))}
          choisis={choisis} onChoisir={setChoisis} conseils={conseils}
          actions={actions} occupes={occupes} handlesBible={handlesBible} references={references} appDe={appDeCarte}
          onQuitter={() => setRangement("label")}
        />
      ) : rangement === "label" ? (
        <div className="space-y-4" data-testid="propositions-par-label">
          {groupes.length === 0 && <p className="py-10 text-center text-sm text-stone-500">Aucune proposition ici.</p>}
          {groupes.length > 0 && (
            <p className="text-xs text-stone-500">
              Le label le plus en manque d'abord (peu de sources, réserve basse, forte demande), ses meilleures cartes en tête.
            </p>
          )}
          {groupes.map((g) => (
            <GroupeDuLabel
              key={g.cle} g={g} app={appDeCle(g.cle, g.labelId)} ouvert={ouverts.has(g.cle)} onOuvrir={() => basculer(g.cle)}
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
