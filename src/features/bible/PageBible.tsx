/**
 * 19/11 (Max) : la Bible des comptes, en moodboard. Les comptes rangés par app (Atala, Micabo, Sophia, Idées, puis
 * Sans label) puis par label (nom, badge, DA), chacun avec ses 3 derniers TikToks en miniatures.
 *
 * 19/11 (Adrien) : la Bible est le chemin de l'import, d'un bout à l'autre, un onglet par étape :
 *   Propositions → À importer → Prochain batch   (à la main ; les propositions viennent de l'agent éclaireur)
 *   → En import → À l'essai → Mise à jour hebdo     (calculé depuis l'état réel de la source)
 *   et trois sorties : Essai raté (gardée, plus importée), Arrêtées (désactivée), Corbeille.
 * « Lancer l'import » crée les sources du prochain batch ; plus rien ne se coche « importé » à la main. Les onglets
 * des sources montrent ce que montre la page Sources (r, stock, état, décision du lundi), qui reste en place.
 *
 * 20/11 (Adrien) : « à podzer » se marque sur le LABEL (l'en-tête de son bloc), plus sur chaque compte. Un label à
 * podzer n'est jamais importé ; validé, il se range avec ses comptes dans « Mise à jour hebdo », catégorie Podz.
 * 23/11 : chaque app (tout son contenu) et chaque label se replie et se déplie (retenu dans le navigateur), et un
 * label se fusionne dans un autre (« Fusionner ») ; la fusion s'annule depuis le bloc qui a reçu les comptes.
 * 23/11 (refonte de l'écran) : un label tient sur UNE ligne, replié par défaut (chevron, nom, statut, nombre), ses
 * actions dans un menu « ⋯ » ; trois statuts seulement (rien : le label existe ; « à créer » ; « podz ») ; six
 * onglets pour le chemin et un menu « Sorties » (Essai raté, Arrêtées, Corbeille) ; la règle de l'étape dans une
 * bulle « i » ; les apps en pastilles avec leur nombre ; onglets et filtres collés en haut de l'écran.
 * 24/11 : actions groupées. On coche des tuiles (ou tout un label, ou tout l'onglet), puis une barre en bas de
 * l'écran les passe d'un coup dans une étape, sous un label, à l'import, à la corbeille (ou les restaure).
 * 6/12 (Max) : les comptes modèles des podz se tiennent d'ici (« Comptes modèles », en haut ; « Compte modèle d'un
 * podz… », dans le menu d'une tuile), et une tuile dit de quels podz son compte est le modèle.
 * 11/12 (Max) : depuis les propositions, « À importer » demande le label et la langue (préremplis) comme « Prochain
 * batch » ; « Plus tard » range la carte, cachée, dans Sorties → Plus tard ; « Idées → Autre » l'envoie d'un clic
 * dans À importer, bloc « Autre » des Idées ; le titre d'un label ouvre sa fiche dans un panneau.
 *
 * Admin au sens strict (RLS + route).
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, ChevronDown, ChevronRight, GitMerge, Info, Link2, Pencil, Plus, RotateCcw, Rocket, Search, Sparkles, Star, Tags, Trash2, Undo2, X } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { lireImportsManquants } from "@/features/bleo/api";
import { listerReserveLabels } from "@/features/moteur/api";
import { cn } from "@/lib/utils";

import { lancerRelevesModeles, lireLabelsCentPodz, lireModelesPodz, lireModelesTousPodz, lireReservesPodz } from "./api";
import { DialogueAjout, DialogueCarte, DialogueChoixLabel, DialogueFusion, DialogueLabel } from "./DialoguesBible";
import { DialogueACocher } from "./DialogueACocher";
import { DialogueImportPost } from "./DialogueImportPost";
import { CLE_A_COCHER, lireACocher } from "./finApp";
import { type ComptePret, DialogueLancement } from "./LancementBatch";
import {
  type Blocage, blocageImport, blocPodzACreer, blocsVersesDans, type CarteLabel, carteValidable, changerCarte, changerEtape, type CompteBible, compterEtapes, creerBlocPodzACreer,
  detacherCarte, estPodzACreer, estPodzValide, estVueSource,
  estVuePropositions, etapeAvantImport, lancerBatch, LIBELLE_BADGE, LIBELLE_BLOCAGE, lireApplications, lireCartes, lireComptes, marquerPodz, mettreCorbeille, modifierCompte, nomCarte, rafraichirMiniatures, ranger,
  restaurerCompte, type Section, SECTIONS, supprimerDefinitivement, valeurDuLabel, validerCarte, validerPodz, type Vue, VUES,
} from "./moodboard";
import { LigneLabel, TitreApp } from "./Bloc";
import { type EntreeMenu, MenuActions } from "./MenuActions";
import { CLE_MODELES, estModeleDe, handleModele, podzDuLabel, podzParModele } from "./modeles";
import { DialogueCompteModele, DialogueModeles } from "./ModelesPodz";
import { BarrePliage } from "./Pli";
import { usePliage } from "./pliage";
import { PanneauLabel } from "./PanneauLabel";
import { PanneauSujets } from "./PanneauSujets";
import type { SujetRecherche } from "./sujets";
import {
  type BesoinLabel, blocAutreIdees, chargerApercus, deciderProposition, filesTestParLabel, lirePropositions, LOT_APERCUS, passerDansLaBible, type Proposition,
  referencesParHandle, sansApercu, sectionPodzDe,
} from "./propositions";
import { compterSources, lireSources, rangerSources, regleDeLaVue, REGLES_DEFAUT, sectionDuLabel, sourcesParHandle } from "./sources";
import { couleurSection, PASTILLE_A_CREER, PASTILLE_PODZ } from "./teintes";
import { type ActionsTuile, TuileCompte } from "./TuileCompte";
import { type ActionsProposition, VuePropositions } from "./VuePropositions";
import { VueSources } from "./VueSources";

const BOUTON_BLOC = "inline-flex h-7 items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 text-[11px] font-medium text-stone-700 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200";
const BOUTON_BLOC_FORT = "inline-flex h-7 items-center gap-1 rounded-full border border-stone-900 bg-stone-900 px-2.5 text-[11px] font-medium text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900";
const ONGLET = "inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-[13px] transition";
const ONGLET_ACTIF = "bg-stone-900 font-semibold text-white dark:bg-white dark:text-stone-900";
const ONGLET_REPOS = "text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800";

export function PageBible() {
  const qc = useQueryClient();
  const comptes = useQuery({ queryKey: ["bible", "comptes"], queryFn: lireComptes });
  const cartes = useQuery({ queryKey: ["bible", "cartes"], queryFn: lireCartes });
  // Les applications de l'OS : chacune a sa section (la lecture complète la liste `SECTIONS`, puis la page se redessine).
  // Hors de la clé « bible » : une action sur un compte ne relit pas les applications.
  useQuery({ queryKey: ["applications-de-la-bible"], queryFn: lireApplications, staleTime: 5 * 60_000 });
  // Tant qu'une source neuve s'importe, la page se relit seule : on la voit avancer puis changer d'onglet.
  const donnees = useQuery({
    queryKey: ["bible", "sources"],
    queryFn: lireSources,
    refetchInterval: (q) => (q.state.data?.sources.some((s) => s.neuve) ? 10_000 : q.state.data?.file.enCours ? 20_000 : false),
  });
  const propositions = useQuery({ queryKey: ["bible", "propositions"], queryFn: lirePropositions });
  // 11/12 : la réserve de chaque label (demande, jours de réserve), pour ranger les propositions du label le plus en
  // manque au moins en manque. Hors de la clé « bible » : une décision sur une carte ne la relit pas.
  const reserves = useQuery({ queryKey: ["bible-reserves-labels"], queryFn: () => listerReserveLabels(), staleTime: 5 * 60_000 });
  // Les podz actifs et leurs comptes modèles : hors de la clé « bible » (une action sur un compte ne les relit pas),
  // sous « pods » (un compte modèle changé ici relit aussi la page des podz).
  const modeles = useQuery({ queryKey: CLE_MODELES, queryFn: lireModelesPodz, staleTime: 60_000 });
  // 0996 : les labels qui ne font que du podz. « Importer » n'y importe rien : le compte devient un compte modèle du podz.
  const centPodz = useQuery({ queryKey: ["pods", "labels-100-podz"], queryFn: lireLabelsCentPodz, staleTime: 60_000 });
  // 11/12 : les comptes modèles de tous les podz, même arrêtés : une proposition dit si son compte est déjà en référence.
  const modelesTous = useQuery({ queryKey: ["pods", "modeles-tous"], queryFn: lireModelesTousPodz, staleTime: 5 * 60_000 });
  const [vue, setVue] = React.useState<Vue>("a_importer");
  // 16/12 (Max) : la file de test des imports de chaque label (`bleo_imports_manquants`), pour dire sous chaque label de
  // l'onglet « Propositions » s'il faut importer ou pas. Lue seulement sur cet onglet ; hors de la clé « bible ».
  const filesTest = useQuery({ queryKey: ["bible-files-test-imports"], queryFn: lireImportsManquants, staleTime: 5 * 60_000, enabled: estVuePropositions(vue) });
  // 17/12 (Max, 1118) : la réserve du podz de chaque label 100 % podz (posts prouvés à refaire, remakes par jour), pour
  // son conseil d'import. Même règle de lecture que la file de test.
  const reservesPodz = useQuery({ queryKey: ["pods", "reserves-podz"], queryFn: lireReservesPodz, staleTime: 5 * 60_000, enabled: estVuePropositions(vue) });
  const [recherche, setRecherche] = React.useState("");
  // 14/12 : la recherche (sujet des éclaireurs) dont on regarde les cartes dans « Propositions » ; rien : toutes.
  const [sujetVu, setSujetVu] = React.useState<SujetRecherche | null>(null);
  const [section, setSection] = React.useState<Section | "sans" | "">("");
  const [podzer, setPodzer] = React.useState(false);
  const [ajout, setAjout] = React.useState(false);
  /** 08/12 : « Importer un post » (un post seul, avec une note). */
  const [importPost, setImportPost] = React.useState(false);
  /** 10/12 : « À cocher », la slide de fin de l'application, post par post avant l'import (1078). */
  const [aCocherOuvert, setACocherOuvert] = React.useState(false);
  const aCocher = useQuery({ queryKey: CLE_A_COCHER, queryFn: () => lireACocher(), refetchInterval: 60_000, retry: false });
  const nACocher = aCocher.data?.total ?? 0;
  const [aRanger, setARanger] = React.useState<CompteBible | null>(null);
  const [lancement, setLancement] = React.useState<ComptePret[] | null>(null);
  const [blocAModifier, setBlocAModifier] = React.useState<CarteLabel | null>(null);
  const [blocAFusionner, setBlocAFusionner] = React.useState<CarteLabel | null>(null);
  const [modelesOuverts, setModelesOuverts] = React.useState(false);
  /** Le compte dont on fait un compte modèle d'un podz (menu de sa tuile). */
  const [aModeler, setAModeler] = React.useState<CompteBible | null>(null);
  const pliage = usePliage();
  /** La proposition qu'on passe dans la Bible (« À importer » ou « Prochain batch ») : on choisit d'abord son label et sa langue. */
  const [propositionAPasser, setPropositionAPasser] = React.useState<{ p: Proposition; etape: "a_importer" | "prochain_batch" } | null>(null);
  /** 11/12 : le label dont la fiche est ouverte dans le panneau (depuis les propositions). */
  const [labelOuvert, setLabelOuvert] = React.useState<string | null>(null);
  const [occupes, setOccupes] = React.useState<Set<string>>(new Set());
  /** Les comptes cochés pour une action groupée. Vidée à chaque changement d'onglet. */
  const [selection, setSelection] = React.useState<Set<string>>(new Set());
  const [labelGroupe, setLabelGroupe] = React.useState(false);
  React.useEffect(() => { setSelection(new Set()); }, [vue]);
  const [erreur, setErreur] = React.useState<string | null>(null);
  /** Ce qu'une action vient de faire (un compte lancé, un bloc rattaché), dit en une phrase. */
  const [info, setInfoComplete] = React.useState<{ texte: string; annuler?: () => Promise<string> } | null>(null);
  const setInfo = (texte: string | null, annuler?: () => Promise<string>) => setInfoComplete(texte === null ? null : { texte, annuler });

  // Les aperçus des propositions (les miniatures de leurs posts d'exemple) : cherchés par lots de 5 tant que
  // l'onglet est ouvert, les plus récentes d'abord. Chaque proposition n'est demandée qu'une fois par visite ; si le
  // relevé ne répond pas, on s'arrête là.
  const apercusDemandes = React.useRef(new Set<string>());
  const apercusEnCours = React.useRef(false);
  React.useEffect(() => {
    if (!estVuePropositions(vue) || apercusEnCours.current) return;
    const lot = (propositions.data ?? []).filter((p) => !apercusDemandes.current.has(p.id) && sansApercu(p)).slice(0, LOT_APERCUS);
    if (!lot.length) return;
    apercusEnCours.current = true;
    for (const p of lot) apercusDemandes.current.add(p.id);
    void chargerApercus(lot.map((p) => p.id))
      .then((suite) => { apercusEnCours.current = false; if (suite) void qc.invalidateQueries({ queryKey: ["bible", "propositions"] }); })
      .catch(() => { apercusEnCours.current = false; });
  }, [vue, propositions.data, qc]);

  const liste = React.useMemo(() => comptes.data ?? [], [comptes.data]);
  const toutes = React.useMemo(() => cartes.data ?? [], [cartes.data]);
  // 17/12 : le bloc « Label podz à créer » de l'application d'une carte « Label podz à créer (App) », s'il existe.
  const blocPodzDeLaCarte = (p: Proposition) => { const section = sectionPodzDe(p); return section ? blocPodzACreer(toutes, section) : null; };
  const sources = React.useMemo(() => donnees.data?.sources ?? [], [donnees.data]);
  const regles = donnees.data?.regles ?? REGLES_DEFAUT;
  // Tous les labels de l'OS : un compte ou un bloc se rattache à n'importe lequel, pas seulement à ceux qui ont déjà un bloc.
  const labelsOs = React.useMemo(() => (donnees.data?.labels ?? []).map((l) => ({ id: l.id, nom: l.nom })).sort((a, b) => a.nom.localeCompare(b.nom)), [donnees.data]);

  const carteParId = React.useMemo(() => new Map(toutes.map((c) => [c.id, c])), [toutes]);
  const sourceParHandle = React.useMemo(() => sourcesParHandle(sources), [sources]);
  const podzActifs = React.useMemo(() => modeles.data ?? [], [modeles.data]);
  const modeleDe = React.useMemo(() => podzParModele(podzActifs), [podzActifs]);
  /** Les podz dont ce compte est un compte modèle (leurs noms). */
  const podzDuModele = (c: CompteBible) => modeleDe.get(handleModele(c.handle));
  const carteDe = (c: CompteBible) => (c.label_propose_id ? carteParId.get(c.label_propose_id) ?? null : null);
  const labelsCentPodz = React.useMemo(() => new Set(centPodz.data ?? []), [centPodz.data]);
  /** 0996 : le podz du label de la carte, quand ce label ne fait que du podz (« Importer » y ajoute un compte modèle). */
  const podzDeCarte = (carte: CarteLabel | null | undefined) => (carte?.a_podzer ? null : podzDuLabel(carte?.label_id, labelsCentPodz, podzActifs));
  // L'onglet d'un compte avant l'import ; `null` : sa source existe, il se lit dans les onglets des sources. 0996 : un
  // compte déjà compte modèle du podz de son label (100 % podz) n'a plus rien à importer non plus.
  const etapeDe = (c: CompteBible) => (estModeleDe(c.handle, podzDeCarte(carteDe(c))) ? null : etapeAvantImport(c, carteDe(c), sourceParHandle.get(c.handle)));

  // 11/12 : le besoin de chaque label, pour l'onglet « Propositions » rangé par label. Les sources actives (hors essai
  // raté), les comptes de la Bible déjà en route vers lui, et sa réserve (demande, jours).
  const besoins = React.useMemo(() => {
    if (!estVuePropositions(vue)) return new Map<string, BesoinLabel>();
    const sourcesActives = new Map<string, number>();
    if (donnees.data) {
      for (const src of sources) {
        if (!src.actif || src.etape === "essai_rate") continue;
        for (const l of src.labels) sourcesActives.set(l.id, (sourcesActives.get(l.id) ?? 0) + 1);
      }
    }
    const enRoute = new Map<string, number>();
    for (const c of liste) {
      const labelId = carteDe(c)?.label_id;
      if (c.supprime_at || !labelId || !etapeDe(c)) continue;
      enRoute.set(labelId, (enRoute.get(labelId) ?? 0) + 1);
    }
    const m = new Map<string, BesoinLabel>();
    // 16/12 : la file de test (absente tant qu'elle n'est pas lue, ou si elle n'a pas pu l'être : pas de conseil).
    const fileDe = filesTest.data ? filesTestParLabel(filesTest.data) : null;
    const ids = new Set([
      ...(reserves.data ?? []).map((r) => r.label_id), ...sourcesActives.keys(), ...enRoute.keys(), ...(fileDe?.keys() ?? []), ...labelsCentPodz,
    ]);
    const reserveDe = new Map((reserves.data ?? []).map((r) => [r.label_id, r]));
    for (const id of ids) {
      const r = reserveDe.get(id);
      m.set(id, {
        demandeJour: r?.demande_jour ?? 0,
        reserveJours: r?.reserve_jours ?? null,
        sources: donnees.data ? sourcesActives.get(id) ?? 0 : null,
        enRoute: enRoute.get(id) ?? 0,
        fileTest: fileDe ? fileDe.get(id) ?? null : undefined,
        centPodz: labelsCentPodz.has(id),
        // 17/12 : absente tant qu'elle n'est pas lue (pas de conseil) ; `null` si la lecture a échoué ou n'a pas le label.
        reservePodz: reservesPodz.data ? reservesPodz.data.get(id) ?? null : reservesPodz.isError ? null : undefined,
      });
    }
    return m;
    // carteDe / etapeDe se recalculent à chaque rendu : leurs vraies dépendances sont listées ici.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vue, reserves.data, donnees.data, sources, liste, carteParId, sourceParHandle, labelsCentPodz, podzActifs, filesTest.data, reservesPodz.data, reservesPodz.isError]);

  // Les labels à podzer validés : jamais importés, rangés avec leurs comptes dans « Mise à jour hebdo » (catégorie Podz).
  const blocsPodz = toutes.filter(estPodzValide);
  const podz = liste.filter((c) => !c.supprime_at && estPodzValide(carteDe(c)));
  const nSources = compterSources(sources);
  const n: Record<Vue, number> = {
    propositions: (propositions.data ?? []).filter((p) => p.statut === "propose").length,
    plus_tard: (propositions.data ?? []).filter((p) => p.statut === "plus_tard").length,
    ...compterEtapes(liste, etapeDe), ...nSources, weekly: nSources.weekly + podz.length,
  };
  // 11/12 : les comptes déjà en référence (sources de l'import, même arrêtées ; modèles des podz, même arrêtés).
  const references = React.useMemo(
    () => (estVuePropositions(vue) ? referencesParHandle(sources.map((s) => ({ handle: s.handle, actif: s.actif })), modelesTous.data ?? []) : new Map()),
    [vue, sources, modelesTous.data],
  );
  // Les onglets tenus à la main sur des comptes de la Bible (pas les propositions, pas les sources).
  const vueComptes = !estVuePropositions(vue) && !estVueSource(vue);
  const groupes = vueComptes ? ranger(liste, toutes, { etape: vue, recherche, section, podzer }, etapeDe) : [];
  // Toutes apps confondues : le nombre affiché sur chaque pastille d'app (inconnu dans « Propositions »).
  const groupesSources = estVueSource(vue) && donnees.data ? rangerSources(donnees.data.sources, donnees.data.labels, toutes, { etape: vue, recherche, section: "" }) : [];
  const parApp = new Map<string, number>(
    vueComptes ? ranger(liste, toutes, { etape: vue, recherche, section: "", podzer }, etapeDe).map((g) => [g.section, g.total]) : groupesSources.map((g) => [g.section, g.total]),
  );
  const sourcesVues = groupesSources.filter((g) => !section || g.section === section);
  const rafraichir = () => { void qc.invalidateQueries({ queryKey: ["bible"] }); };

  // La sélection ne vaut que pour les comptes affichés (filtres et recherche compris) : un compte coché puis masqué
  // par un filtre n'est pas emporté par l'action groupée.
  const visibles = new Map<string, CompteBible>();
  for (const g of groupes) for (const x of g.cartes) for (const { compte } of x.comptes) visibles.set(compte.id, compte);
  const choisis = [...visibles.values()].filter((c) => selection.has(c.id));
  const basculerSelection = (ids: string[]) => setSelection((s) => {
    const n = new Set(s);
    const tous = ids.every((id) => n.has(id));
    for (const id of ids) { if (tous) n.delete(id); else n.add(id); }
    return n;
  });

  // Le prochain batch : qui peut partir, et ce qui bloque les autres.
  const batch = liste.filter((c) => !c.supprime_at && etapeDe(c) === "prochain_batch");
  // 0996 : dans un label 100 % podz, rien ne bloque : le compte devient un compte modèle du podz (une source déjà créée
  // pour lui ne compte pas).
  const blocageDe = (c: CompteBible): Blocage => (podzDeCarte(carteDe(c)) ? "pret" : blocageImport(carteDe(c), sourceParHandle.get(c.handle)));
  const prets: ComptePret[] = batch.filter((c) => blocageDe(c) === "pret").map((compte) => ({ compte, carte: carteDe(compte)!, podz: podzDeCarte(carteDe(compte)) }));
  const bloques = (Object.keys(LIBELLE_BLOCAGE) as Blocage[])
    .filter((b) => b !== "pret")
    .map((b) => ({ b, nb: batch.filter((c) => blocageDe(c) === b).length }))
    .filter((x) => x.nb > 0);

  const q = recherche.trim().toLowerCase().replace(/^@/, "");
  const podzVisibles = blocsPodz
    .filter((bloc) => !section || bloc.section === section)
    .map((bloc) => {
      const duBloc = podz.filter((c) => c.label_propose_id === bloc.id);
      const nomTrouve = !q || nomCarte(bloc).toLowerCase().includes(q);
      // La recherche garde le bloc entier si son nom répond, sinon seulement ses comptes qui répondent.
      const comptesVus = nomTrouve ? duBloc : duBloc.filter((c) => c.handle.includes(q) || (c.note_import ?? "").toLowerCase().includes(q) || (c.remarque ?? "").toLowerCase().includes(q));
      return { bloc, comptes: comptesVus, garde: nomTrouve || comptesVus.length > 0 };
    })
    .filter((x) => x.garde);
  // Les labels à podzer du prochain batch, pas encore validés.
  const podzDuBatch = toutes.filter((bloc) => bloc.a_podzer && !bloc.podz_valide_at && batch.some((c) => c.label_propose_id === bloc.id));

  const agir = async (c: CompteBible, f: () => Promise<unknown>) => {
    setErreur(null);
    setInfo(null);
    setOccupes((s) => new Set(s).add(c.id));
    try {
      await f();
      await qc.invalidateQueries({ queryKey: ["bible"] });
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupes((s) => { const x = new Set(s); x.delete(c.id); return x; });
    }
  };
  const actions: ActionsTuile = {
    onEtape: (c, e) => void agir(c, () => changerEtape([c.id], e)),
    onChangerLabel: (c) => setARanger(c),
    onModifier: (c, p) => void agir(c, () => modifierCompte(c.id, p)),
    onSupprimer: (c) => void agir(c, () => mettreCorbeille(c.id)),
    onRestaurer: (c) => void agir(c, () => restaurerCompte(c.id)),
    onSupprimerDefinitivement: (c) => { if (window.confirm(`Supprimer @${c.handle} pour de bon ? (On ne pourra plus le restaurer.)`)) void agir(c, () => supprimerDefinitivement(c.id)); },
    onImporter: (c) => importer(c),
    onCompteModele: (c) => setAModeler(c),
  };
  // « Importer » sur une tuile : la fenêtre de lancement s'ouvre pour ce seul compte, langue de ses TikToks
  // pré-remplie (si connue) et modifiable. Elle ne partait avant qu'après une simple confirmation (24/11).
  const importer = (c: CompteBible) => {
    const carte = carteDe(c);
    if (!carte || blocageDe(c) !== "pret") return;
    // 0996 (Max, 7/12) : un label qui ne fait que du podz n'importe rien. « Importer » ajoute tout de suite le compte
    // aux comptes modèles du podz du label, sans fenêtre de langue ; le podz refera ses posts qui ont marché.
    const pod = podzDeCarte(carte);
    if (pod) {
      void agir(c, async () => {
        const [r] = await lancerBatch([{ id: c.id, langue: c.langue ?? "", podz_seulement: true }]);
        void qc.invalidateQueries({ queryKey: ["pods"] });
        if (r?.statut !== "modele") throw new Error(`@${c.handle} : pas ajouté au podz (${r?.raison ?? "erreur"})`);
        // 1020 : la base a mis le compte dans la file des relevés ; on le lance sans attendre le cron.
        void lancerRelevesModeles();
        setInfo(`@${c.handle} est maintenant un compte modèle du podz « ${r.pod_nom ?? pod.nom} ». Rien n'est importé ; ses posts qui ont marché entrent dans la liste du podz dans quelques minutes (relevé lancé).`);
      });
      return;
    }
    setLancement([{ compte: c, carte }]);
  };
  // Une action sur tous les comptes cochés : elle dit ce qu'elle a fait, et la sélection se vide si elle a réussi.
  const agirGroupe = async (f: (ids: string[]) => Promise<unknown>, message: string) => {
    const ids = choisis.map((c) => c.id);
    if (!ids.length) return;
    setErreur(null);
    setInfo(null);
    setOccupes((s) => new Set([...s, ...ids]));
    try {
      await f(ids);
      await qc.invalidateQueries({ queryKey: ["bible"] });
      setSelection(new Set());
      setInfo(message);
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupes((s) => { const x = new Set(s); for (const id of ids) x.delete(id); return x; });
    }
  };
  const nComptes = (k: number) => `${k} compte${k > 1 ? "s" : ""}`;
  const pretsChoisis: ComptePret[] = choisis.filter((c) => blocageDe(c) === "pret").map((compte) => ({ compte, carte: carteDe(compte)!, podz: podzDeCarte(carteDe(compte)) }));
  const groupe = {
    etape: (e: "a_importer" | "prochain_batch") => void agirGroupe(
      (ids) => changerEtape(ids, e),
      `${nComptes(choisis.length)} ${e === "prochain_batch" ? "passé(s) dans le prochain batch" : "renvoyé(s) dans « À importer »"}.`,
    ),
    corbeille: () => {
      if (!window.confirm(`Mettre ${nComptes(choisis.length)} à la corbeille ? (Ils se restaurent depuis Sorties → Corbeille.)`)) return;
      void agirGroupe((ids) => mettreCorbeille(ids), `${nComptes(choisis.length)} à la corbeille.`);
    },
    restaurer: () => void agirGroupe((ids) => restaurerCompte(ids), `${nComptes(choisis.length)} restauré(s).`),
    supprimer: () => {
      if (!window.confirm(`Supprimer ${nComptes(choisis.length)} pour de bon ? (On ne pourra plus les restaurer.)`)) return;
      void agirGroupe((ids) => supprimerDefinitivement(ids), `${nComptes(choisis.length)} supprimé(s) pour de bon.`);
    },
  };
  // Défaire la dernière action (un rattachement) : elle rend sa phrase, les blocs sont relus.
  const annuler = async (f: () => Promise<string>) => {
    setErreur(null);
    try {
      setInfo(await f());
      rafraichir();
    } catch (e) {
      setErreur((e as Error).message);
    }
  };
  const detacher = (bloc: CarteLabel) => annuler(async () => {
    const d = await detacherCarte(bloc.id);
    return `Rattachement annulé : ${d.comptes} compte${d.comptes > 1 ? "s" : ""} de retour sous « ${nomCarte(bloc)} ».`;
  });
  // Une action sur un label à podzer (le marquer, valider son podz, le retirer) : elle dit ce qu'elle a fait.
  const surPodz = async (f: () => Promise<void>, message: string) => {
    setErreur(null);
    try {
      await f();
      setInfo(message);
      rafraichir();
    } catch (e) {
      setErreur((e as Error).message);
    }
  };
  const basculerPodz = (bloc: CarteLabel) => surPodz(
    () => marquerPodz(bloc.id, !bloc.a_podzer),
    bloc.a_podzer
      ? `« ${nomCarte(bloc)} » n'est plus à podzer : ses comptes peuvent de nouveau être importés.`
      : `« ${nomCarte(bloc)} » est à podzer : ses comptes ne seront pas importés. Valide le podz pour le ranger dans « Mise à jour hebdo ».`,
  );
  const validerPodzDuBloc = (bloc: CarteLabel, valide: boolean) => surPodz(
    () => validerPodz([bloc.id], valide),
    valide
      ? `Podz validé : « ${nomCarte(bloc)} » est dans « Mise à jour hebdo », catégorie Podz, avec ses comptes.`
      : `« ${nomCarte(bloc)} » est retiré des podz validés : ses comptes reviennent dans leurs onglets.`,
  );
  const validerLesPodz = () => surPodz(
    () => validerPodz(podzDuBatch.map((bloc) => bloc.id)),
    `${podzDuBatch.length} label${podzDuBatch.length > 1 ? "s" : ""} à podzer validé${podzDuBatch.length > 1 ? "s" : ""} : dans « Mise à jour hebdo », catégorie Podz.`,
  );
  // Une proposition de l'éclaireur : elle entre dans la Bible (puis ses miniatures arrivent), ou elle est décidée.
  const surProposition = async (p: Proposition, f: () => Promise<unknown>) => {
    setErreur(null);
    setOccupes((s) => new Set(s).add(p.id));
    try {
      await f();
      await qc.invalidateQueries({ queryKey: ["bible"] });
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupes((s) => { const x = new Set(s); x.delete(p.id); return x; });
    }
  };
  // Défaire un refus : la carte reprend son statut d'avant (« plus tard » ou à décider).
  const statutAvant = (p: Proposition): "plus_tard" | "propose" => (p.statut === "plus_tard" ? "plus_tard" : "propose");
  // 11/12 : toutes les cartes d'un label refusées d'un coup, avec la même raison (une à une côté base, une seule relecture).
  const refuserLot = async (ps: Proposition[], raison: string) => {
    if (ps.length === 0) return;
    setErreur(null);
    setInfo(null);
    const ids = ps.map((p) => p.id);
    setOccupes((s) => new Set([...s, ...ids]));
    const faites: Proposition[] = [];
    try {
      for (const p of ps) {
        await deciderProposition(p.id, "refuse", raison);
        faites.push(p);
      }
    } catch (e) {
      setErreur(`${faites.length} sur ${ps.length} refusées, puis : ${(e as Error).message}`);
    } finally {
      setOccupes((s) => { const x = new Set(s); for (const id of ids) x.delete(id); return x; });
      await qc.invalidateQueries({ queryKey: ["bible", "propositions"] });
    }
    if (faites.length === 0) return;
    const n = faites.length;
    setInfo(`${n} proposition${n > 1 ? "s" : ""} refusée${n > 1 ? "s" : ""} : « ${raison} ».`, async () => {
      for (const p of faites) await deciderProposition(p.id, statutAvant(p));
      await qc.invalidateQueries({ queryKey: ["bible", "propositions"] });
      return `${n} proposition${n > 1 ? "s" : ""} de retour dans « Propositions ».`;
    });
  };
  // La proposition entre dans la Bible. `carte` absent : sous le label que l'agent proposait ; donné : le bloc choisi.
  // `langue` : celle choisie dans la fenêtre (absente : celle de la proposition).
  const passer = (p: Proposition, etape: "a_importer" | "prochain_batch", carte?: CarteLabel | null, langue?: string) => surProposition(p, async () => {
    const r = await passerDansLaBible(p.id, etape, carte, langue);
    // 7/12 (0997) : les miniatures de la proposition suivent le compte. On ne relève (Apify) que s'il en manque,
    // sinon la tuile tournait puis changeait d'images.
    if (r.bibleId && r.miniatures === "a_faire") void rafraichirMiniatures(r.bibleId).catch(() => null).then(rafraichir);
  });
  const autreIdees = blocAutreIdees(toutes);
  const actionsProposition: ActionsProposition = {
    // « À importer » et « Prochain batch » : on choisit (ou on crée) d'abord le label et la langue, préremplis de ce
    // que l'agent proposait (11/12, Max ; avant, « À importer » arrivait toujours sans label).
    onPasser: (p, etape) => { if (etape === "a_importer" || etape === "prochain_batch") setPropositionAPasser({ p, etape }); },
    // « Idées → Autre » : d'un clic dans À importer, sous le bloc « Autre » des Idées.
    onIdeesAutre: autreIdees
      ? (p) => void surProposition(p, async () => {
        const r = await passerDansLaBible(p.id, "a_importer", autreIdees);
        setInfo(`@${p.handle} est dans « À importer », Idées → ${nomCarte(autreIdees)}.`);
        if (r.bibleId && r.miniatures === "a_faire") void rafraichirMiniatures(r.bibleId).catch(() => null).then(rafraichir);
      })
      : undefined,
    // 16/12 : « Podz à créer » : d'un clic dans À importer, sous le bloc « Label podz à créer » de l'application choisie.
    appsPodz: SECTIONS.filter((s) => s.applicationId).map((s) => ({ cle: s.cle, libelle: s.libelle })),
    onPodzACreer: (p, section) => void surProposition(p, async () => {
      const bloc = blocPodzACreer(toutes, section) ?? await creerBlocPodzACreer(section);
      const r = await passerDansLaBible(p.id, "a_importer", bloc);
      const app = SECTIONS.find((s) => s.cle === section)?.libelle ?? section;
      setInfo(`@${p.handle} est dans « À importer », ${app} → ${nomCarte(bloc)}.`);
      if (r.bibleId && r.miniatures === "a_faire") void rafraichirMiniatures(r.bibleId).catch(() => null).then(rafraichir);
    }),
    onOuvrirLabel: setLabelOuvert,
    onDecider: (p, statut, raison) => void surProposition(p, async () => {
      await deciderProposition(p.id, statut, raison);
      // 11/12 : « Plus tard » range la carte hors de l'onglet ; la phrase dit où, et « Annuler » la remet à décider.
      if (statut === "plus_tard") {
        setInfo(`@${p.handle} mis à plus tard : rangé dans Sorties → Plus tard.`, async () => {
          await deciderProposition(p.id, "propose");
          await qc.invalidateQueries({ queryKey: ["bible", "propositions"] });
          return `@${p.handle} est de retour dans « Propositions ».`;
        });
      }
      if (statut === "propose" && p.statut === "plus_tard") setInfo(`@${p.handle} est de retour dans « Propositions ».`);
      // 11/12 : refuser se fait maintenant en un clic ; la phrase le confirme, et « Annuler » remet la carte à décider.
      if (statut === "refuse") {
        setInfo(`@${p.handle} refusé : « ${raison ?? ""} ».`, async () => {
          await deciderProposition(p.id, statutAvant(p));
          await qc.invalidateQueries({ queryKey: ["bible", "propositions"] });
          return `@${p.handle} est de retour dans « Propositions ».`;
        });
      }
    }),
    onRefuserLot: (ps, raison) => void refuserLot(ps, raison),
  };
  const validerLabel = async (carte: CarteLabel) => {
    const app = SECTIONS.find((s) => s.cle === carte.section)?.libelle ?? carte.section;
    if (!window.confirm(`Créer le label « ${carte.nom} » pour ${app} ? Il devient un vrai label de l'OS, et les comptes de cette carte pourront être importés.`)) return;
    setErreur(null);
    try {
      await validerCarte(carte.id);
      rafraichir();
    } catch (e) {
      setErreur((e as Error).message);
    }
  };

  // Une recherche montre ce qu'elle trouve : rien ne reste replié.
  const cherche = q !== "";
  const plie = (cle: string) => !cherche && pliage.estPlie(cle);
  const sorties = VUES.filter((e) => !e.chemin);
  const sortieActive = sorties.find((e) => e.cle === vue);
  const nSorties = sorties.reduce((t, e) => t + n[e.cle], 0);
  const clesApps = vueComptes ? groupes.map((g) => `app:${g.section}`) : sourcesVues.map((g) => `app:${g.section}`);
  const clesLabels = vueComptes
    ? groupes.flatMap((g) => g.cartes.filter((x) => x.carte).map((x) => `label:${x.carte!.id}`))
    : [...sourcesVues.flatMap((g) => g.cartes.filter((x) => x.carte).map((x) => `source:${x.carte!.cle}`)), ...(vue === "weekly" ? podzVisibles.map((x) => `podz:${x.bloc.id}`) : [])];

  /** Les statuts d'un label : rien s'il existe dans l'OS (le cas normal), « à créer », « podz ». */
  const statuts = (carte: CarteLabel, valide?: boolean) => (
    <>
      {!carte.label_id && <span className={PASTILLE_A_CREER} title={`Label ${LIBELLE_BADGE[carte.badge]} : il n'existe pas encore dans l'OS, ses comptes ne peuvent pas être importés.`}>à créer</span>}
      {carte.a_podzer && (
        <span className={PASTILLE_PODZ} title={valide ? "Podz validé : ses comptes servent d'inspiration, ils ne sont ni importés ni mis à jour." : "Ce label est à faire en podz : ses comptes ne sont pas importés."}>
          <Sparkles className="size-3" aria-hidden />{valide ? "podz validé" : "podz"}
        </span>
      )}
    </>
  );
  /** Le menu « ⋯ » d'un label : tout ce qui n'est pas l'action du moment. */
  // « Label podz à créer » (1115) n'a que « Fusionner » : ses comptes vont dans le label du podz une fois créé.
  const menuDuLabel = (carte: CarteLabel): (EntreeMenu | false | null)[] => estPodzACreer(carte) ? [
    { libelle: "Fusionner", icone: GitMerge, titre: "Verser ces comptes dans le label du podz, une fois créé. La fusion s'annule depuis le label qui les reçoit.", onClick: () => setBlocAFusionner(carte) },
  ] : [
    { libelle: "Fusionner", icone: GitMerge, titre: "Verser tous les comptes de ce label dans un autre label. La fusion s'annule depuis le label qui les reçoit.", onClick: () => setBlocAFusionner(carte) },
    {
      libelle: carte.a_podzer ? "Plus à podzer" : "À podzer",
      icone: Sparkles,
      titre: carte.a_podzer ? "Ce label ne sera plus à podzer : ses comptes pourront être importés." : "Marquer ce label à podzer : on en fait un podz, ses comptes ne sont pas importés.",
      onClick: () => void basculerPodz(carte),
    },
    // Un bloc dont le label n'existe pas encore : on le corrige, on le rattache à un label de l'OS, ou on le crée.
    !carte.label_id && { libelle: "Modifier ou rattacher", icone: Pencil, titre: "Corriger ce label proposé, ou rattacher le bloc à un label qui existe déjà dans l'OS.", onClick: () => setBlocAModifier(carte) },
    !carte.label_id && carteValidable(carte) && { libelle: "Créer ce label", icone: BadgeCheck, titre: "Ce label n'existe pas encore dans l'OS : ses comptes ne peuvent pas être importés tant qu'il n'est pas créé.", onClick: () => void validerLabel(carte) },
    // Un rattachement se défait : le bloc qui a pris un label le rend, ou celui qui a reçu des comptes les rend.
    Boolean(carte.rattachement && !carte.rattachement.fusion && carte.label_id) && {
      libelle: "Annuler le rattachement", icone: Undo2, titre: `Ce bloc s'appelait « ${carte.nom} » avant d'être rattaché à ${carte.rattachement?.label}.`, onClick: () => void detacher(carte),
    },
    ...blocsVersesDans(carte, toutes).map((origine): EntreeMenu => ({
      libelle: `Rendre ${origine.rattachement!.comptes.length} compte${origine.rattachement!.comptes.length > 1 ? "s" : ""} à « ${nomCarte(origine)} »`,
      icone: Undo2, titre: "Ces comptes ont été rangés ici par un rattachement.", onClick: () => void detacher(origine),
    })),
  ];

  return (
    <div className="space-y-5" data-testid="page-bible">
      <PageHeader
        title="Bible des comptes"
        description="Le chemin d'un compte, du repérage à sa mise à jour de chaque lundi."
        actions={(
          <>
            {nACocher > 0 && (
              <Button onClick={() => setACocherOuvert(true)} title="Des posts importés attendent le choix de leur slide de fin avant l'import." className="bg-amber-500 text-white hover:bg-amber-600">
                <Check className="size-4" /> À cocher <span className="tabular-nums">{nACocher}</span>
              </Button>
            )}
            <Button variant="outline" onClick={() => setModelesOuverts(true)} title="Les comptes TikTok dont chaque podz refait les posts qui ont marché.">
              <Star className="size-4" /> Comptes modèles
            </Button>
            <Button variant="outline" onClick={() => setImportPost(true)} title="Un post TikTok seul, avec une note : ses slides sont lues et gardées.">
              <Link2 className="size-4" /> Importer un post
            </Button>
            <Button onClick={() => setAjout(true)}><Plus className="size-4" /> Ajouter des comptes</Button>
          </>
        )}
      />

      {/* Onglets et filtres restent en haut de l'écran quand on défile (sous la barre du haut, sur grand écran). */}
      <div className="-mx-4 space-y-2 border-b border-stone-200/80 bg-background/95 px-4 py-2.5 backdrop-blur lg:sticky lg:top-14 lg:z-20 lg:-mx-8 lg:px-8 dark:border-stone-800">
        <div className="flex flex-wrap items-center gap-y-1">
          <div role="tablist" aria-label="Étape" className="flex min-w-0 max-w-full items-center gap-y-1 max-sm:overflow-x-auto sm:flex-wrap">
            {VUES.filter((e) => e.chemin).map((e, i) => (
              <React.Fragment key={e.cle}>
                {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-stone-300" aria-hidden />}
                <button role="tab" type="button" aria-selected={vue === e.cle} onClick={() => setVue(e.cle)} className={cn(ONGLET, vue === e.cle ? ONGLET_ACTIF : ONGLET_REPOS)}>
                  {e.libelle} <span className={cn("ml-1.5 tabular-nums", vue === e.cle ? "text-stone-300 dark:text-stone-500" : "text-stone-400")}>{n[e.cle]}</span>
                </button>
              </React.Fragment>
            ))}
          </div>
          <span className="mx-2 h-4 w-px shrink-0 bg-stone-300 dark:bg-stone-700" aria-hidden />
          <MenuActions
            nom="Sorties"
            aGauche
            classeBouton={cn(ONGLET, "gap-1", sortieActive ? ONGLET_ACTIF : ONGLET_REPOS)}
            declencheur={<>{sortieActive ? sortieActive.libelle : "Sorties"} <span className={cn("tabular-nums", sortieActive ? "text-stone-300 dark:text-stone-500" : "text-stone-400")}>{sortieActive ? n[sortieActive.cle] : nSorties}</span><ChevronDown className="size-3.5" aria-hidden /></>}
            entrees={sorties.map((e) => ({ libelle: e.libelle, compte: n[e.cle], actif: vue === e.cle, onClick: () => setVue(e.cle) }))}
          />
          {/* La règle de l'étape : dans une bulle, pour qui veut la lire. */}
          <details key={vue} className="group relative ml-auto" data-testid="regle-etape">
            <summary aria-label="Comment marche cette étape" title="Comment marche cette étape" className="inline-flex size-8 cursor-pointer list-none items-center justify-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-900 group-open:bg-stone-100 group-open:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-white [&::-webkit-details-marker]:hidden">
              <Info className="size-4" aria-hidden />
            </summary>
            <p className="absolute right-0 top-full z-10 mt-1 w-[min(30rem,calc(100vw-2rem))] rounded-xl border border-stone-200 bg-white p-3 text-[13px] leading-relaxed text-stone-600 shadow-lg dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300">
              {vue !== "corbeille" && (
                <span className="mr-2 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                  {estVueSource(vue) ? "Automatique" : "À la main"}
                </span>
              )}
              {regleDeLaVue(vue, regles)}
            </p>
          </details>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-stone-400" aria-hidden />
            <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="@handle" aria-label="Rechercher" className="h-8 w-40 rounded-full border border-stone-200 bg-white pl-8 pr-3 text-[13px] dark:border-stone-700 dark:bg-stone-900" />
          </div>
          <div role="group" aria-label="App" className="flex flex-wrap items-center gap-1">
            {[{ cle: "" as const, libelle: "Toutes" }, ...SECTIONS]
              .filter((s) => s.cle === "" || s.cle === section || estVuePropositions(vue) || (parApp.get(s.cle) ?? 0) > 0)
              .map((s) => (
                <button
                  key={s.cle}
                  type="button"
                  aria-pressed={section === s.cle}
                  onClick={() => setSection(s.cle)}
                  className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[13px] transition", section === s.cle ? "border-stone-900 bg-stone-900 font-medium text-white dark:border-white dark:bg-white dark:text-stone-900" : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300")}
                >
                  {s.cle !== "" && <span className="size-2 rounded-full" style={{ backgroundColor: couleurSection(s.cle) }} aria-hidden />}
                  {s.libelle}
                  {s.cle !== "" && parApp.has(s.cle) && <span className={cn("tabular-nums", section === s.cle ? "text-stone-300 dark:text-stone-500" : "text-stone-400")}>{parApp.get(s.cle)}</span>}
                </button>
              ))}
          </div>
          {vueComptes && (
            <button
              type="button"
              aria-pressed={podzer}
              onClick={() => setPodzer((x) => !x)}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[13px] transition", podzer ? "border-teal-600 bg-teal-50 text-teal-800" : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300")}
            >
              <Sparkles className="size-3.5" aria-hidden />À podzer <span className="tabular-nums text-stone-400">{liste.filter((c) => (vue === "corbeille" ? c.supprime_at : !c.supprime_at && etapeDe(c) === vue) && carteDe(c)?.a_podzer).length}</span>
            </button>
          )}
          {vueComptes && visibles.size > 0 && (
            <button
              type="button"
              onClick={() => basculerSelection([...visibles.keys()])}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 text-[13px] text-stone-600 hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
            >
              <Check className="size-3.5" aria-hidden />
              {choisis.length === visibles.size ? "Tout désélectionner" : `Tout sélectionner (${visibles.size})`}
            </button>
          )}
          {!estVuePropositions(vue) && !cherche && <span className="ml-auto"><BarrePliage pliage={pliage} apps={clesApps} labels={clesLabels} /></span>}
        </div>
      </div>

      {vue === "prochain_batch" && batch.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-2.5 dark:border-stone-800 dark:bg-stone-900" data-testid="barre-batch">
          <p className="text-sm text-stone-600">
            <b className="text-stone-900 dark:text-white">{batch.length}</b> compte{batch.length > 1 ? "s" : ""} dans le prochain batch,{" "}
            <b className="text-stone-900 dark:text-white">{prets.length}</b> prêt{prets.length > 1 ? "s" : ""} à importer.
            {bloques.length > 0 && <span className="text-stone-500"> Les autres : {bloques.map((x) => `${LIBELLE_BLOCAGE[x.b]} (${x.nb})`).join(", ")}.</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            {podzDuBatch.length > 0 && <Button variant="outline" onClick={() => void validerLesPodz()}><Check className="size-4" /> Valider les podz ({podzDuBatch.length})</Button>}
            <Button onClick={() => setLancement(prets)} disabled={prets.length === 0}><Rocket className="size-4" /> Lancer l'import ({prets.length})</Button>
          </div>
        </div>
      )}
      {erreur && <p className="text-sm text-destructive">{erreur}</p>}
      {info && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" data-testid="info">
          {info.texte}
          <span className="ml-auto flex gap-3">
            {info.annuler && <button type="button" className="text-xs font-semibold underline underline-offset-2" onClick={() => void annuler(info.annuler!)}>Annuler</button>}
            <button type="button" className="text-xs underline-offset-2 hover:underline" onClick={() => setInfo(null)}>Fermer</button>
          </span>
        </p>
      )}
      {(comptes.isLoading || cartes.isLoading || (estVueSource(vue) && donnees.isLoading) || (estVuePropositions(vue) && propositions.isLoading)) && <p className="text-sm text-stone-500">Chargement…</p>}
      {estVuePropositions(vue) && propositions.isError && <p className="text-sm text-destructive">Les propositions n'ont pas pu être lues : {(propositions.error as Error).message}</p>}
      {donnees.isError && <p className="text-sm text-destructive">Les sources n'ont pas pu être lues : {(donnees.error as Error).message}</p>}
      {vue === "propositions" && <PanneauSujets onVoirCartes={setSujetVu} sujetVu={sujetVu?.id ?? null} />}

      {estVuePropositions(vue) ? (
        propositions.data && (
          <VuePropositions
            propositions={propositions.data}
            mise={vue === "plus_tard" ? "plus_tard" : "a_decider"}
            recherche={recherche}
            section={section}
            sectionDe={(labelId) => sectionDuLabel(labelId, toutes, donnees.data?.labels ?? [])}
            besoins={besoins}
            handlesBible={new Set(liste.filter((c) => !c.supprime_at).map((c) => c.handle))}
            references={references}
            actions={actionsProposition}
            occupes={occupes}
            sujet={vue === "propositions" ? sujetVu : null}
            onFermerSujet={() => setSujetVu(null)}
          />
        )
      ) : estVueSource(vue) ? (
        <>
          {donnees.data && <VueSources etape={vue} donnees={donnees.data} cartes={toutes} recherche={recherche} section={section} pliage={pliage} />}
          {vue === "weekly" && podzVisibles.length > 0 && (
            <div className="space-y-1" data-testid="podz">
              <TitreApp libelle="Podz" detail={`· ${podzVisibles.length} label${podzVisibles.length > 1 ? "s" : ""} faits en podz : leurs comptes servent d'inspiration, ils ne sont ni importés ni mis à jour`} teinte="#2dd4bf">
                {podzVisibles.map(({ bloc, comptes: cs }) => (
                  <LigneLabel
                    key={bloc.id}
                    cle={nomCarte(bloc)}
                    nom={nomCarte(bloc)}
                    plie={plie(`podz:${bloc.id}`)}
                    onBasculer={() => pliage.basculer(`podz:${bloc.id}`)}
                    statuts={statuts(bloc, true)}
                    nb={cs.length}
                    description={bloc.description_da}
                    actions={(
                      <button type="button" onClick={() => void validerPodzDuBloc(bloc, false)} title="Le label reste à podzer ; ses comptes reviennent dans « À importer » ou « Prochain batch »." className={BOUTON_BLOC}>
                        <ArrowLeft className="size-3.5" aria-hidden />
                        Retirer des podz
                      </button>
                    )}
                  >
                    {cs.length === 0 && <p className="text-sm text-stone-400">Aucun compte sous ce label.</p>}
                    {cs.map((c) => <TuileCompte key={c.id} c={c} actions={actions} occupe={occupes.has(c.id)} modeleDe={podzDuModele(c)} podzValide />)}
                  </LigneLabel>
                ))}
              </TitreApp>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-7" data-testid="moodboard">
          {!comptes.isLoading && groupes.length === 0 && (
            <p className="py-10 text-center text-sm text-stone-500">{vue === "prochain_batch" ? "Aucun compte dans le prochain batch : passe-les depuis « À importer »." : vue === "corbeille" ? "La corbeille est vide." : "Aucun compte ici."}</p>
          )}
          {groupes.map((g) => {
            const s = SECTIONS.find((x) => x.cle === g.section)!;
            const nLabels = g.cartes.filter((x) => x.carte).length;
            return (
              <TitreApp
                key={g.section}
                section={g.section}
                libelle={s.libelle}
                sous={s.sous}
                detail={`· ${g.total} compte${g.total > 1 ? "s" : ""}${nLabels > 0 ? `, ${nLabels} label${nLabels > 1 ? "s" : ""}` : ""}`}
                teinte={couleurSection(g.section)}
                plie={plie(`app:${g.section}`)}
                onBasculer={() => pliage.basculer(`app:${g.section}`)}
              >
                {g.cartes.map(({ carte, comptes: cs }) => (
                  <LigneLabel
                    key={carte?.id ?? "sans"}
                    cle={carte ? nomCarte(carte) : "sans_label"}
                    nom={carte ? nomCarte(carte) : null}
                    plie={Boolean(carte) && plie(`label:${carte!.id}`)}
                    onBasculer={carte ? () => pliage.basculer(`label:${carte.id}`) : undefined}
                    statuts={carte && statuts(carte)}
                    nb={cs.length}
                    description={carte?.description_da}
                    actions={carte && (
                      <>
                        <CaseGroupe ids={cs.map((x) => x.compte.id)} selection={selection} nom={nomCarte(carte)} onBasculer={basculerSelection} />
                        {/* L'action du moment reste visible ; le reste est dans le menu. */}
                        {vue !== "corbeille" && carte.a_podzer && (
                          <button type="button" onClick={() => void validerPodzDuBloc(carte, true)} title="Range ce label et ses comptes dans « Mise à jour hebdo », catégorie Podz. Rien n'est importé." className={BOUTON_BLOC_FORT}>
                            <Check className="size-3.5" aria-hidden />
                            Valider le podz
                          </button>
                        )}
                        {vue !== "corbeille" && <MenuActions nom={`Actions du label ${nomCarte(carte)}`} entrees={menuDuLabel(carte)} />}
                      </>
                    )}
                  >
                    {cs.length === 0 && carte && estPodzACreer(carte) && (
                      <p className="text-sm text-stone-400">Vide pour l'instant : « Podz à créer » sur une proposition y envoie le compte.</p>
                    )}
                    {cs.map(({ compte, aussi }) => (
                      <TuileCompte
                        key={compte.id + (aussi ? "-aussi" : "")}
                        c={compte}
                        aussi={aussi}
                        actions={actions}
                        occupe={occupes.has(compte.id)}
                        source={vue === "corbeille" ? null : sourceParHandle.get(compte.handle)}
                        modeleDe={podzDuModele(compte)}
                        podzImport={vue === "corbeille" ? null : podzDeCarte(carteDe(compte))?.nom}
                        blocage={vue === "corbeille" ? undefined : blocageDe(compte)}
                        montrerBlocage={vue === "prochain_batch"}
                        selectionne={selection.has(compte.id)}
                        onSelectionner={(c) => basculerSelection([c.id])}
                      />
                    ))}
                  </LigneLabel>
                ))}
              </TitreApp>
            );
          })}
        </div>
      )}

      {vueComptes && choisis.length > 0 && (
        <div className="sticky bottom-4 z-30 mx-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur dark:border-stone-700 dark:bg-stone-900/95" data-testid="barre-selection" role="toolbar" aria-label="Actions sur la sélection">
          <span className="px-1 text-sm font-medium tabular-nums">{nComptes(choisis.length)} sélectionné{choisis.length > 1 ? "s" : ""}</span>
          {vue === "corbeille" ? (
            <>
              <Button size="sm" variant="outline" onClick={groupe.restaurer}><RotateCcw className="size-3.5" /> Restaurer</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={groupe.supprimer}><Trash2 className="size-3.5" /> Supprimer pour de bon</Button>
            </>
          ) : (
            <>
              {vue !== "prochain_batch" && <Button size="sm" variant="outline" onClick={() => groupe.etape("prochain_batch")}><ArrowRight className="size-3.5" /> Prochain batch</Button>}
              {vue !== "a_importer" && <Button size="sm" variant="outline" onClick={() => groupe.etape("a_importer")}><ArrowLeft className="size-3.5" /> À importer</Button>}
              <Button size="sm" variant="outline" onClick={() => setLabelGroupe(true)}><Tags className="size-3.5" /> Mettre dans un label</Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setLancement(pretsChoisis)}
                disabled={pretsChoisis.length === 0}
                title={pretsChoisis.length < choisis.length ? `${choisis.length - pretsChoisis.length} ne peuvent pas partir (label à créer, à podzer, déjà source…).` : undefined}
              >
                <Rocket className="size-3.5" /> Importer ({pretsChoisis.length})
              </Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={groupe.corbeille}><Trash2 className="size-3.5" /> Corbeille</Button>
            </>
          )}
          <button type="button" onClick={() => setSelection(new Set())} aria-label="Vider la sélection" title="Vider la sélection" className="inline-flex size-7 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800">
            <X className="size-4" />
          </button>
        </div>
      )}

      <DialogueChoixLabel
        cible={labelGroupe ? { handle: "selection", valeur: "", sousTitre: `${nComptes(choisis.length)} : ${choisis.slice(0, 4).map((c) => `@${c.handle}`).join(", ")}${choisis.length > 4 ? "…" : ""}` } : null}
        titre="Mettre dans un label"
        bouton="Ranger ici"
        aide="Les comptes cochés passent tous sous ce label (et prennent son app)."
        cartes={toutes}
        labels={labelsOs}
        onFermer={() => setLabelGroupe(false)}
        onChoisir={async (carte) => { if (carte) await agirGroupe((ids) => changerCarte(ids, carte), `${nComptes(choisis.length)} rangé(s) sous « ${nomCarte(carte)} ».`); }}
      />
      <DialogueLabel compte={aRanger} cartes={toutes} labels={labelsOs} onFermer={() => setARanger(null)} onChoisir={async (carte) => { if (aRanger) await agir(aRanger, () => changerCarte(aRanger.id, carte)); }} />
      <DialogueImportPost ouvert={importPost} labels={labelsOs} onFermer={() => setImportPost(false)} />
      <DialogueACocher ouvert={aCocherOuvert} onFermer={() => { setACocherOuvert(false); void qc.invalidateQueries({ queryKey: ["bible", "sources"] }); }} />
      <DialogueAjout
        ouvert={ajout} cartes={toutes} labels={labelsOs} onFermer={() => setAjout(false)} onFini={rafraichir}
        ouEstLaSource={(h) => {
          const s = sources.find((x) => x.handle === h);
          return s ? { onglet: VUES.find((v) => v.cle === s.etape)?.libelle ?? s.etape, labels: s.labels.map((l) => l.nom) } : null;
        }}
      />
      <DialogueChoixLabel
        cible={propositionAPasser ? {
          handle: propositionAPasser.p.handle,
          // 17/12 : une carte « Label podz à créer (Calyra) » arrive sous le bloc « Label podz à créer » de son application.
          valeur: propositionAPasser.p.sorte === "label"
            ? valeurDuLabel(propositionAPasser.p.labelId, toutes, labelsOs)
            : blocPodzDeLaCarte(propositionAPasser.p)?.id ?? "",
          langue: propositionAPasser.p.langue ?? "",
        } : null}
        titre={propositionAPasser?.etape === "prochain_batch" ? "Envoyer dans le prochain batch" : "Envoyer dans « À importer »"}
        bouton="Envoyer"
        sansLabel
        aide={propositionAPasser?.etape === "prochain_batch"
          ? "Choisis le label du compte (un bloc de la Bible, un label de l'OS, ou un nouveau) et sa langue. Sans label, il ne pourra pas être importé."
          : "Le label et la langue que l'agent proposait sont déjà choisis : change-les si besoin. Sans label, le compte attend dans « À importer »."}
        cartes={toutes}
        labels={labelsOs}
        onFermer={() => setPropositionAPasser(null)}
        onChoisir={async (carte, langue) => { if (propositionAPasser) await passer(propositionAPasser.p, propositionAPasser.etape, carte, langue); }}
      />
      <PanneauLabel labelId={labelOuvert} onFermer={() => setLabelOuvert(null)} />
      <DialogueCarte
        carte={blocAModifier}
        labels={labelsOs}
        cartes={toutes}
        nbComptes={blocAModifier ? liste.filter((c) => !c.supprime_at && c.label_propose_id === blocAModifier.id).length : 0}
        sectionDe={(labelId) => sectionDuLabel(labelId, toutes, donnees.data?.labels ?? [])}
        onFermer={() => setBlocAModifier(null)}
        onFini={(message, defaire) => { setErreur(null); setInfo(message, defaire); rafraichir(); }}
      />
      <DialogueFusion
        carte={blocAFusionner}
        cartes={toutes}
        nbComptes={(id) => liste.filter((c) => !c.supprime_at && c.label_propose_id === id).length}
        onFermer={() => setBlocAFusionner(null)}
        onFini={(message, defaire) => { setErreur(null); setInfo(message, defaire); rafraichir(); }}
      />
      <DialogueModeles
        ouvert={modelesOuverts}
        podz={podzActifs}
        chargement={modeles.isLoading}
        erreur={modeles.isError ? (modeles.error as Error).message : null}
        onFermer={() => setModelesOuverts(false)}
      />
      <DialogueCompteModele
        compte={aModeler}
        podz={podzActifs}
        onFermer={() => setAModeler(null)}
        onFini={(message) => { setErreur(null); setInfo(message); }}
      />
      <DialogueLancement
        prets={lancement}
        regles={regles}
        onFermer={() => setLancement(null)}
        onFini={rafraichir}
        onVoir={() => { setLancement(null); setVue("en_import"); }}
      />
    </div>
  );
}

/** La case d'un label : coche ou décoche tous ses comptes affichés (à moitié cochée s'il y en a une partie). */
function CaseGroupe({ ids, selection, nom, onBasculer }: { ids: string[]; selection: Set<string>; nom: string; onBasculer: (ids: string[]) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const n = ids.filter((id) => selection.has(id)).length;
  React.useEffect(() => { if (ref.current) ref.current.indeterminate = n > 0 && n < ids.length; }, [n, ids.length]);
  if (!ids.length) return null;
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={n === ids.length}
      onChange={() => onBasculer(ids)}
      aria-label={`Sélectionner les comptes de ${nom}`}
      title={`Sélectionner les ${ids.length} comptes de ce label`}
      className="mr-1 size-3.5 cursor-pointer accent-stone-900"
    />
  );
}
