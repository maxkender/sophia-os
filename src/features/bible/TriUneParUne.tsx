/**
 * 15/12 (Max) : « un mode où les cartes s'ouvrent l'une après l'autre, module profil ouvert, genre Tinder, pour trier
 * rapidement ». « Une par une » dans Bible → Propositions : la carte en grand, le profil TikTok du compte ouvert à côté
 * (les posts d'exemple à un clic), et la décision au clavier ou aux boutons ; la carte suivante s'ouvre aussitôt.
 *  - → À importer, ↑ Prochain batch : la fenêtre du label et de la langue s'ouvre comme depuis la carte ; la carte
 *    reste affichée jusqu'à ce qu'elle soit passée (annuler la fenêtre la laisse à décider, sous les yeux).
 *  - ↓ Plus tard (ou « Remettre à décider » dans Sorties → Plus tard), 1 à 6 : refuser avec cette raison ; la page
 *    garde son « Annuler ».
 *  - Espace : passer, la carte reste à décider. « Revoir les cartes passées » les remet dans la file.
 * L'ordre est celui de « Par label » (le label le plus en manque d'abord, ses meilleures cartes en tête), avec les
 * mêmes filtres (label, recherche, résultat d'une recherche). Un seul cadre TikTok monté à la fois.
 * Le clavier ne marche pas quand le curseur est dans le cadre TikTok (TikTok garde les touches) : cliquer à côté.
 * 15/12 (Max) : « pouvoir choisir le label dans lequel faire le tri ». « Label à trier » en tête (le même filtre que
 * « Filtrer par label » de la page), les labels dans l'ordre de « Par label » avec leurs cartes à décider ; un label
 * fini propose le suivant.
 * 16/12 (Max) : les labels se cochent sur la page, plusieurs à la fois ; « Label à trier » le dit (« Les 3 labels
 * cochés ») et choisir un label ici n'en garde qu'un. La carte dit aussi le conseil d'import de son label.
 * 16/12 (Max) : I : « Idées → Autre » ; P puis 1, 2… : « Podz à créer » dans l'application choisie (celle du label de
 * la carte en 1). Comme Plus tard et Refuser, la carte suivante arrive aussitôt.
 * 17/12 (Max) : sert aussi au carré « Recherche spéciale » (ses seules trouvailles) ; le bouton de sortie y dit
 * « Retour au carré » (`libelleQuitter`).
 */
import * as React from "react";
import { ArrowDown, ArrowRight, ArrowUp, BookMarked, Lightbulb, PenLine, RotateCcw, SkipForward, Sparkles, Tag } from "lucide-react";

import { drapeauLangue, nomLangue } from "@/features/moteur/langues";
import { cn } from "@/lib/utils";

import { CadreTiktok, ChoixTiktok, LienCompteTiktok, type VueTiktok } from "./DialogueTiktok";
import { NoticeImport } from "./PastilleImport";
import {
  appsDAbord, cleLabelDe, type ConseilImport, ligneChiffres, nomPodzACreer, phraseReference, type Proposition, RAISONS_REFUS, type ReferenceCompte,
  sectionPodzDe,
} from "./propositions";
import type { ActionsProposition } from "./VuePropositions";

const CLASSE = "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
const CLASSE_REPOS = "border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800";

function Touche({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-current/30 px-1 font-sans text-[10px] font-normal opacity-70">{children}</kbd>;
}

type Fait = { id: string; sorte: "passee" | "decidee" };

/** Un label à trier : sa clé (id du label, ou « concepts »), son nom, son application, ses cartes à décider. */
export interface LabelATrier { cle: string; nom: string; app: string | null; n: number }

/** La valeur du choix quand plusieurs labels sont cochés sur la page. */
const PLUSIEURS = "__plusieurs__";

function ChoixLabel({ labels, choisis, total, onChoisir }: {
  labels: LabelATrier[]; choisis: readonly string[]; total: number; onChoisir: (cles: string[]) => void;
}) {
  // Un label trié jusqu'au bout sort de la liste : il garde son nom dans le choix.
  const noms = React.useRef(new Map<string, string>());
  for (const l of labels) noms.current.set(l.cle, l.nom);
  const label = choisis.length === 0 ? "" : choisis.length === 1 ? choisis[0] : PLUSIEURS;
  const choisiAbsent = choisis.length === 1 && !labels.some((l) => l.cle === label);
  const nCoches = labels.filter((l) => choisis.includes(l.cle)).reduce((n, l) => n + l.n, 0);
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm font-medium text-stone-800 dark:text-stone-100">
      <Tag className="size-4 text-stone-400" aria-hidden />
      Label à trier
      <select
        value={label}
        onChange={(e) => { if (e.target.value !== PLUSIEURS) onChoisir(e.target.value ? [e.target.value] : []); }}
        aria-label="Label à trier"
        className={cn(
          "h-9 min-w-[16rem] max-w-full rounded-lg border bg-white px-2 text-sm outline-none focus:border-stone-500 dark:bg-stone-900",
          label ? "border-stone-900 font-semibold text-stone-900 dark:border-white dark:text-white" : "border-stone-300 text-stone-700 dark:border-stone-700 dark:text-stone-200",
        )}
      >
        <option value="">Tous les labels ({total})</option>
        {choisis.length > 1 && <option value={PLUSIEURS}>Les {choisis.length} labels cochés ({nCoches})</option>}
        {labels.map((l) => <option key={l.cle} value={l.cle}>{l.nom}{l.app ? ` · ${l.app}` : ""} ({l.n})</option>)}
        {choisiAbsent && <option value={label}>{noms.current.get(label) ?? "Label choisi"} (0)</option>}
      </select>
    </label>
  );
}

export function TriUneParUne({ ps, labels, choisis, onChoisir, conseils, actions, occupes, handlesBible, references, appDe, onQuitter, libelleQuitter = "Retour par label" }: {
  /** Les cartes visibles, dans l'ordre de « Par label ». */
  ps: Proposition[];
  /** Les labels qu'on peut trier (dans l'ordre de « Par label »), les labels cochés (aucun : tous), et le choix. */
  labels: LabelATrier[];
  choisis: readonly string[];
  onChoisir: (cles: string[]) => void;
  /** 16/12 : le conseil d'import de chaque label (par clé). */
  conseils?: ReadonlyMap<string, ConseilImport>;
  actions: ActionsProposition;
  occupes: Set<string>;
  handlesBible: Set<string>;
  references?: ReadonlyMap<string, ReferenceCompte>;
  /** L'application du label d'une carte (rien : concept nouveau), première dans « Podz à créer ». */
  appDe?: (p: Proposition) => string | null;
  onQuitter: () => void;
  /** Le texte du bouton de sortie, quand toutes les cartes sont vues. */
  libelleQuitter?: string;
}) {
  const [faits, setFaits] = React.useState<Fait[]>([]);
  // Les cartes envoyées vers « À importer » ou le prochain batch : elles comptent une fois sorties de la liste.
  const [envoyees, setEnvoyees] = React.useState<string[]>([]);
  const vus = React.useMemo(() => new Set(faits.map((f) => f.id)), [faits]);
  const reste = ps.filter((p) => !vus.has(p.id));
  const c = reste[0] ?? null;
  const [vue, setVue] = React.useState<VueTiktok>("profil");
  // ← : le choix de la raison de refus en avant ; P : le choix de l'application de « Podz à créer ».
  const [mode, setMode] = React.useState<"refus" | "podz" | null>(null);
  const refus = mode === "refus";
  // Chaque carte s'ouvre sur son profil.
  React.useEffect(() => { setVue("profil"); setMode(null); }, [c?.id]);
  const appsPodz = actions.onPodzACreer && actions.appsPodz ? appsDAbord(actions.appsPodz, c && appDe ? appDe(c) : null) : [];
  const appCarte = c && appDe ? appDe(c) : null;

  const occupe = c ? occupes.has(c.id) : false;
  const noter = (id: string, sorte: Fait["sorte"]) => setFaits((f) => [...f, { id, sorte }]);
  const ordres = {
    importer: () => {
      if (!c || occupe) return;
      setEnvoyees((e) => [...e, c.id]);
      actions.onPasser(c, "a_importer");
    },
    batch: () => {
      if (!c || occupe) return;
      setEnvoyees((e) => [...e, c.id]);
      actions.onPasser(c, "prochain_batch");
    },
    tard: () => {
      if (!c || occupe) return;
      noter(c.id, "decidee");
      actions.onDecider(c, c.statut === "plus_tard" ? "propose" : "plus_tard");
    },
    refuser: (raison: string) => {
      if (!c || occupe) return;
      noter(c.id, "decidee");
      actions.onDecider(c, "refuse", raison);
    },
    passer: () => { if (c) noter(c.id, "passee"); },
    idees: () => {
      if (!c || occupe || !actions.onIdeesAutre) return;
      noter(c.id, "decidee");
      actions.onIdeesAutre(c);
    },
    podz: (section: string) => {
      if (!c || occupe || !actions.onPodzACreer) return;
      noter(c.id, "decidee");
      actions.onPodzACreer(c, section);
    },
    mode,
    appsPodz,
  };
  const ordresRef = React.useRef(ordres);
  ordresRef.current = ordres;

  // Le clavier, tant qu'une carte est ouverte et qu'aucune fenêtre (choix du label…) ni champ n'a la main.
  React.useEffect(() => {
    if (!c) return;
    const surTouche = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const cible = e.target instanceof HTMLElement ? e.target : null;
      if (cible?.closest("input, textarea, select, [contenteditable='true'], [role='menu']")) return;
      if (document.querySelector("[role='dialog']")) return;
      const o = ordresRef.current;
      const n = Number(e.key);
      const chiffre = e.key.length === 1 && Number.isInteger(n) && n >= 1;
      if (e.key === "ArrowRight") o.importer();
      else if (e.key === "ArrowUp") o.batch();
      else if (e.key === "ArrowDown") o.tard();
      else if (e.key === "ArrowLeft") setMode("refus");
      else if (e.key === "Escape") setMode(null);
      else if (e.key === " ") o.passer();
      else if (e.key === "i" || e.key === "I") o.idees();
      else if ((e.key === "p" || e.key === "P") && o.appsPodz.length > 0) setMode("podz");
      // Après P, le chiffre choisit l'application ; sinon, la raison de refus.
      else if (chiffre && o.mode === "podz") { if (n <= o.appsPodz.length) o.podz(o.appsPodz[n - 1].cle); }
      else if (chiffre && n <= RAISONS_REFUS.length) o.refuser(RAISONS_REFUS[n - 1].raison);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [c]);

  const passees = faits.filter((f) => f.sorte === "passee" && ps.some((p) => p.id === f.id)).length;
  const decidees = faits.filter((f) => f.sorte === "decidee").length
    + new Set(envoyees.filter((id) => !ps.some((p) => p.id === id))).size;

  const total = labels.reduce((n, l) => n + l.n, 0);
  const choix = <ChoixLabel labels={labels} choisis={choisis} total={total} onChoisir={onChoisir} />;
  const suivant = choisis.length > 0 ? labels.find((l) => !choisis.includes(l.cle) && l.n > 0) : undefined;

  if (!c) {
    return (
      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900" data-testid="une-par-une">
        {choix}
        <p className="pt-6 text-center text-sm text-stone-700 dark:text-stone-200">
          {ps.length === 0 && decidees === 0
            ? "Aucune proposition ici."
            : `Toutes les cartes${choisis.length === 1 ? " de ce label" : choisis.length > 1 ? " de ces labels" : ""} sont vues : ${decidees} décidée${decidees > 1 ? "s" : ""} ici${passees ? `, ${passees} passée${passees > 1 ? "s" : ""} (toujours à décider)` : ""}.`}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pb-6">
          {suivant && (
            <button type="button" onClick={() => onChoisir([suivant.cle])} className={cn(CLASSE, "border-stone-900 bg-stone-900 text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900")}>
              <ArrowRight className="size-4" aria-hidden />Label suivant : {suivant.nom} ({suivant.n})
            </button>
          )}
          {choisis.length > 0 && (
            <button type="button" onClick={() => onChoisir([])} className={cn(CLASSE, CLASSE_REPOS)}>Tous les labels</button>
          )}
          {passees > 0 && (
            <button type="button" onClick={() => setFaits((f) => f.filter((x) => x.sorte !== "passee"))} className={cn(CLASSE, CLASSE_REPOS)}>
              <RotateCcw className="size-4" aria-hidden />Revoir les cartes passées
            </button>
          )}
          <button type="button" onClick={onQuitter} className={cn(CLASSE, CLASSE_REPOS)}>{libelleQuitter}</button>
        </div>
      </section>
    );
  }

  const conseil = conseils?.get(cleLabelDe(c)) ?? null;
  // 17/12 : une carte « Label podz à créer (Calyra) » le dit, au lieu de « concept nouveau ».
  const podzCarte = sectionPodzDe(c);
  const enReference = phraseReference(references?.get(c.handle.trim().replace(/^@+/, "").toLowerCase()));
  const chiffres = ligneChiffres(c);
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900" data-testid="une-par-une" data-proposition-ouverte={c.handle}>
      <div className="mb-3 border-b border-stone-100 pb-3 dark:border-stone-800">{choix}</div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-stone-600 dark:text-stone-300" data-testid="une-par-une-compte">
          <b className="text-stone-900 dark:text-white">{reste.length}</b> carte{reste.length > 1 ? "s" : ""} à voir
          {(decidees > 0 || passees > 0) && <> · {decidees} décidée{decidees > 1 ? "s" : ""}, {passees} passée{passees > 1 ? "s" : ""} ici</>}
        </p>
        <p className="text-[11px] text-stone-500">
          Clavier : → À importer · ↑ Prochain batch · ↓ Plus tard · ← puis 1 à 6 Refuser · I Idées → Autre · P puis 1, 2… Podz à créer · Espace Passer. Clique hors du cadre TikTok pour reprendre la main.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex h-[min(780px,78vh)] flex-col">
          <CadreTiktok p={c} vue={vue} />
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="min-w-0 truncate text-lg font-semibold text-stone-900 dark:text-white">@{c.handle}</h3>
              <span className="shrink-0 text-lg" title={nomLangue(c.langue)}>{drapeauLangue(c.langue)}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {c.sorte === "label" && c.labelNom
                ? <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">pour {c.labelNom}</span>
                : podzCarte
                  ? <span className="rounded-full bg-amber-50 px-1.5 py-px text-[11px] font-medium text-amber-800 ring-1 ring-amber-200" title="Format podz : texte au design spécial, pas retapable dans TikTok">pour {nomPodzACreer(podzCarte)}</span>
                  : <span className="rounded-full bg-violet-50 px-1.5 py-px text-[11px] font-medium text-violet-700 ring-1 ring-violet-200">concept nouveau</span>}
              {c.sujetNom && <span className="rounded-full bg-sky-50 px-1.5 py-px text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">{c.sujetNom}</span>}
              {handlesBible.has(c.handle) && <span className="rounded-full bg-sky-50 px-1.5 py-px text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">déjà dans la Bible</span>}
            </div>
            {conseil && <div className="mt-1.5"><NoticeImport conseil={conseil} testId="une-par-une-import" /></div>}
          </div>
          {enReference && (
            <p className="flex items-start gap-1 rounded-md bg-amber-50 px-1.5 py-1 text-xs font-medium leading-snug text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              <BookMarked className="mt-px size-3 shrink-0" aria-hidden />{enReference}
            </p>
          )}
          {chiffres && <p className="text-xs leading-snug tabular-nums text-stone-700 dark:text-stone-200">{chiffres}</p>}
          {c.concept && <p className="text-sm font-medium leading-snug text-stone-800 dark:text-stone-100">{c.concept}</p>}
          {c.pourquoi && <p className="text-xs leading-snug text-stone-600 dark:text-stone-300">{c.pourquoi}</p>}
          {c.risques && <p className="rounded-md bg-amber-50 px-1.5 py-1 text-xs leading-snug text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">À savoir : {c.risques}</p>}

          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={`Décider de @${c.handle}`}>
            <button type="button" disabled={occupe} onClick={ordres.importer} className={cn(CLASSE, "border-stone-900 bg-stone-900 text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900")}>
              <ArrowRight className="size-4" aria-hidden />À importer <Touche>→</Touche>
            </button>
            <button type="button" disabled={occupe} onClick={ordres.batch} className={cn(CLASSE, CLASSE_REPOS)}>
              <ArrowUp className="size-4" aria-hidden />Prochain batch <Touche>↑</Touche>
            </button>
            <button type="button" disabled={occupe} onClick={ordres.tard} className={cn(CLASSE, CLASSE_REPOS)}>
              {c.statut === "plus_tard"
                ? <><RotateCcw className="size-4" aria-hidden />Remettre à décider <Touche>↓</Touche></>
                : <><ArrowDown className="size-4" aria-hidden />Plus tard <Touche>↓</Touche></>}
            </button>
            <button type="button" onClick={ordres.passer} className={cn(CLASSE, CLASSE_REPOS)}>
              <SkipForward className="size-4" aria-hidden />Passer <Touche>Espace</Touche>
            </button>
            {actions.onIdeesAutre && (
              <button type="button" disabled={occupe} onClick={ordres.idees} className={cn(CLASSE, CLASSE_REPOS)}>
                <Lightbulb className="size-4" aria-hidden />Idées → Autre <Touche>I</Touche>
              </button>
            )}
            {appsPodz.length > 0 && (
              <button type="button" disabled={occupe} aria-pressed={mode === "podz"} onClick={() => setMode((m) => (m === "podz" ? null : "podz"))} className={cn(CLASSE, mode === "podz" ? "border-teal-600 bg-teal-50 text-teal-900 dark:bg-teal-950/40 dark:text-teal-100" : CLASSE_REPOS)}>
                <Sparkles className="size-4" aria-hidden />Podz à créer <Touche>P</Touche>
              </button>
            )}
          </div>

          {mode === "podz" && (
            <div className="rounded-lg border border-teal-300 bg-teal-50/60 p-2 dark:border-teal-800 dark:bg-teal-950/30">
              <p className="mb-1.5 text-xs font-medium text-teal-900 dark:text-teal-100">Podz à créer : dans quelle app ? (1 à {appsPodz.length}, Échap pour annuler)</p>
              <div className="flex flex-wrap gap-1" role="group" aria-label={`Podz à créer pour @${c.handle}`}>
                {appsPodz.map((a, i) => (
                  <button
                    key={a.cle}
                    type="button"
                    disabled={occupe}
                    title={`Dans « À importer », ${a.libelle} → Label podz à créer.`}
                    onClick={() => ordres.podz(a.cle)}
                    className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-white px-2 py-0.5 text-[11px] font-medium text-teal-900 hover:bg-teal-50 disabled:opacity-50 dark:border-teal-800 dark:bg-stone-900 dark:text-teal-100"
                  >
                    <Touche>{i + 1}</Touche>{a.libelle}{a.cle === appCarte && " (son app)"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={cn("rounded-lg border p-2 transition", refus ? "border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/30" : "border-stone-200 dark:border-stone-700")}>
            <p className="mb-1.5 text-xs font-medium text-rose-800 dark:text-rose-200">
              {refus ? "Refuser : quelle raison ? (1 à 6, Échap pour annuler)" : "Refuser, avec la raison :"}
            </p>
            <div className="flex flex-wrap gap-1" role="group" aria-label={`Refuser @${c.handle}`}>
              {RAISONS_REFUS.map((r, i) => (
                <button
                  key={r.libelle}
                  type="button"
                  disabled={occupe}
                  title={r.raison}
                  onClick={() => ordres.refuser(r.raison)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[11px] font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:bg-stone-900 dark:text-rose-200"
                >
                  <Touche>{i + 1}</Touche>{r.libelle}
                </button>
              ))}
              <button
                type="button"
                disabled={occupe}
                onClick={() => {
                  const raison = window.prompt(`Pourquoi refuser @${c.handle} ? L'agent éclaireur relit la raison pour mieux chercher.`, "");
                  if (raison) ordres.refuser(raison);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[11px] font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:bg-stone-900 dark:text-rose-200"
              >
                <PenLine className="size-3" aria-hidden />Autre raison…
              </button>
            </div>
          </div>

          <ChoixTiktok p={c} vue={vue} onVue={setVue} />
          <LienCompteTiktok handle={c.handle} />
        </div>
      </div>
    </section>
  );
}
