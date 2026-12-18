import { describe, expect, it } from "vitest";

import {
  estRechercheSpeciale,
  type BesoinLabel, blocAutreIdees, CLE_CONCEPTS, compterPropositions, conseilImport, conseilPodz, estEnManque, type FileTestLabel, filesTestParLabel,
  clePodzACreer, cleLabelDe, filtrerPropositions, jourCourtDe, jourDe, jourEnLettres, labelsDesPropositions, manquesDuLabel, nomPodzACreer, parSujet,
  phraseBesoin, phrasePassage, phraseReference, PODZ_A_SEC_JOURS, PODZ_RESERVE_JOURS, prioriteDuLabel, type Proposition, RAISONS_REFUS, rangerParLabel,
  rangerPropositions, referencesParHandle, type ReservePodz, sectionDeClePodz, sectionPodzDe,
} from "./propositions";
import { sectionDuLabel } from "./sources";
import type { CarteLabel } from "./moodboard";
import type { LabelBible } from "./types";

const SOPHIA = "00000000-0000-4000-8000-000000000001";
const MICABO = "00000000-0000-4000-8000-000000000002";
const ATALA = "00000000-0000-4000-8000-000000000004";

const proposition = (o: Partial<Proposition>): Proposition => ({
  id: "p1", handle: "un.compte", langue: "en", sorte: "label", labelId: "L1", labelNom: "smart_girl", concept: null, pourquoi: "", risques: null, score: 50,
  piste: "accroches", statut: "propose", raisonRefus: null, note: null, creeLe: "2026-11-19T07:00:00Z", sujetId: null, sujetNom: null,
  chiffres: { posts: null, slideshows: null, vuesMediane: null, vuesMax: null, posts10k: null, posts100k: null, abonnes: null, postsTotal: null, dernierSlideshow: null, releveLe: null },
  exemples: [], ...o,
});
const labels: LabelBible[] = [
  { id: "L1", nom: "smart_girl", style_theme: null, application_id: SOPHIA, apps: [SOPHIA] },
  { id: "L2", nom: "classic_study", style_theme: null, application_id: MICABO, apps: [MICABO] },
  { id: "L3", nom: "white_female_run", style_theme: null, application_id: ATALA, apps: [ATALA] },
  { id: "L4", nom: "beau_smart_girl", style_theme: null, application_id: SOPHIA, apps: [MICABO, SOPHIA] },
];
const carte = (o: Partial<CarteLabel>): CarteLabel => ({
  id: "k1", nom: "smart_girl", titre: null, section: "sophia", badge: "existe", description_da: null, label_id: "L1", ordre: 1, statut: "valide", ...o,
});
const sectionDe = (id: string) => sectionDuLabel(id, [], labels);

describe("les propositions de l'éclaireur, par jour", () => {
  const toutes = [
    proposition({ id: "a", handle: "hier.soir", creeLe: "2026-11-18T22:30:00Z", score: 60 }),          // 23 h 30 à Paris : le 18
    proposition({ id: "b", handle: "nuit", creeLe: "2026-11-18T23:30:00Z", score: 40 }),               // 0 h 30 à Paris : le 19
    proposition({ id: "c", handle: "matin", creeLe: "2026-11-19T07:00:00Z", score: 90, sorte: "concept", labelId: null, labelNom: null, concept: "Chaque tableau a un secret" }),
    proposition({ id: "d", handle: "etude", creeLe: "2026-11-15T10:00:00Z", statut: "plus_tard", labelId: "L2", labelNom: "classic_study" }),
  ];
  const handles = (f: Partial<Parameters<typeof rangerPropositions>[1]>) =>
    rangerPropositions(toutes, { statut: "toutes", recherche: "", section: "", ...f }, sectionDe).map((j) => [j.jour, j.propositions.map((p) => p.handle)]);

  it("le jour est celui de Paris ; le plus récent d'abord, et dans un jour le meilleur score d'abord", () => {
    expect(jourDe("2026-11-18T22:30:00Z")).toBe("2026-11-18");
    expect(jourDe("2026-11-18T23:30:00Z")).toBe("2026-11-19");
    expect(jourEnLettres("2026-11-19")).toBe("jeudi 19 novembre");
    expect(handles({})).toEqual([["2026-11-19", ["matin", "nuit"]], ["2026-11-18", ["hier.soir"]], ["2026-11-15", ["etude"]]]);
    expect(compterPropositions(toutes)).toEqual({ toutes: 4, a_decider: 3, plus_tard: 1 });
  });

  it("filtres : à décider ou plus tard, recherche (handle, label, concept), app du label proposé", () => {
    expect(handles({ statut: "plus_tard" })).toEqual([["2026-11-15", ["etude"]]]);
    expect(handles({ statut: "a_decider" }).flatMap((j) => j[1])).toEqual(["matin", "nuit", "hier.soir"]);
    expect(handles({ recherche: "@nui" }).flatMap((j) => j[1])).toEqual(["nuit"]);
    expect(handles({ recherche: "tableau" }).flatMap((j) => j[1])).toEqual(["matin"]);
    expect(handles({ recherche: "classic" }).flatMap((j) => j[1])).toEqual(["etude"]);
    expect(handles({ section: "micabo" }).flatMap((j) => j[1])).toEqual(["etude"]);
    // Un concept n'a pas de label : il n'est d'aucune app.
    expect(handles({ section: "sans" }).flatMap((j) => j[1])).toEqual(["matin"]);
  });
});

describe("les cartes d'un sujet de recherche, dans leur cadre", () => {
  it("les cartes d'un même sujet vont ensemble, dans l'ordre du jour ; les recherches libres restent à part", () => {
    const g = parSujet([
      proposition({ id: "a", handle: "poids", sujetId: "S1", sujetNom: "weight loss, gym, fitness" }),
      proposition({ id: "b", handle: "libre" }),
      proposition({ id: "c", handle: "tdah", sujetId: "S2", sujetNom: "contenu pour adhd" }),
      proposition({ id: "d", handle: "salle", sujetId: "S1", sujetNom: "weight loss, gym, fitness" }),
    ]);
    expect(g.sujets.map((s) => [s.sujet, s.propositions.map((p) => p.handle)])).toEqual([
      ["weight loss, gym, fitness", ["poids", "salle"]],
      ["contenu pour adhd", ["tdah"]],
    ]);
    expect(g.libres.map((p) => p.handle)).toEqual(["libre"]);
  });

  it("sans sujet, tout est libre ; un sujet dont le nom n'a pas été lu garde un cadre", () => {
    expect(parSujet([proposition({})])).toEqual({ sujets: [], libres: [proposition({})] });
    expect(parSujet([proposition({ sujetId: "S9" })]).sujets[0].sujet).toBe("Sujet de recherche");
  });
});

describe("la section d'un label de l'OS", () => {
  it("celle de sa carte de la Bible, sinon l'app qu'il sert (Sophia, puis Micabo, puis Atala)", () => {
    expect(sectionDuLabel("L1", [carte({ section: "idees" })], labels)).toBe("idees");
    expect(sectionDuLabel("L1", [], labels)).toBe("sophia");
    expect(sectionDuLabel("L2", [], labels)).toBe("micabo");
    expect(sectionDuLabel("L3", [], labels)).toBe("atala");
    expect(sectionDuLabel("L4", [], labels)).toBe("sophia");
    expect(sectionDuLabel("inconnu", [], labels)).toBe("sophia");
  });
});

describe("les propositions par label (11/12)", () => {
  const besoin = (o: Partial<BesoinLabel>): BesoinLabel => ({ demandeJour: 40, reserveJours: 20, sources: 6, enRoute: 0, ...o });

  it("le besoin d'un label : forte demande, réserve basse et peu de sources le font monter ; sans demande, seules les sources comptent", () => {
    expect(prioriteDuLabel(besoin({ demandeJour: 200, reserveJours: 0, sources: 0 }))).toBe(65);
    expect(prioriteDuLabel(besoin({ reserveJours: 2 }))).toBeGreaterThan(prioriteDuLabel(besoin({ reserveJours: 30 })));
    expect(prioriteDuLabel(besoin({ sources: 0 }))).toBeGreaterThan(prioriteDuLabel(besoin({ sources: 9 })));
    // Les comptes déjà en route comptent comme des sources à venir.
    expect(prioriteDuLabel(besoin({ sources: 0, enRoute: 6 }))).toBe(prioriteDuLabel(besoin({ sources: 6 })));
    expect(prioriteDuLabel(besoin({ demandeJour: 0, reserveJours: null, sources: 0 }))).toBe(15);
    expect(prioriteDuLabel(null)).toBe(0);
  });

  it("ce qui manque, en mots courts ; rien sans demande", () => {
    expect(manquesDuLabel(besoin({ reserveJours: 3.4, sources: 1 }))).toEqual(["réserve basse", "peu de sources"]);
    expect(manquesDuLabel(besoin({ reserveJours: 3.4, sources: 1, enRoute: 2 }))).toEqual(["réserve basse"]);
    expect(manquesDuLabel(besoin({}))).toEqual([]);
    expect(manquesDuLabel(besoin({ demandeJour: 0, reserveJours: null, sources: 0 }))).toEqual([]);
  });

  it("le besoin en une ligne", () => {
    expect(phraseBesoin(besoin({ sources: 0, enRoute: 2, reserveJours: 3.44, demandeJour: 39.6 }))).toBe("0 source active · 2 en route · réserve 3,4 j · 40 passages par jour");
    expect(phraseBesoin(besoin({ sources: 12, reserveJours: 45.2, demandeJour: 1 }))).toBe("12 sources actives · réserve 45 j · 1 passage par jour");
    expect(phraseBesoin(besoin({ demandeJour: 0, reserveJours: null, sources: 1 }))).toBe("1 source active · aucun compte ne publie sur ce label");
    expect(phraseBesoin(besoin({ sources: null, reserveJours: null }))).toBe("40 passages par jour");
    expect(phraseBesoin(null)).toBe("Besoin inconnu : ce label n'a pas de réserve suivie.");
  });

  it("rangées par label : le plus en manque d'abord, puis le plus de cartes ; dans un label la meilleure carte, puis la plus récente ; les concepts à la fin", () => {
    const toutes = [
      proposition({ id: "a", handle: "smart.vieux", labelId: "L1", labelNom: "smart_girl", score: 80, creeLe: "2026-11-10T10:00:00Z" }),
      proposition({ id: "b", handle: "smart.neuf", labelId: "L1", labelNom: "smart_girl", score: 80, creeLe: "2026-12-10T10:00:00Z" }),
      proposition({ id: "c", handle: "smart.top", labelId: "L1", labelNom: "smart_girl", score: 92 }),
      proposition({ id: "d", handle: "etude", labelId: "L2", labelNom: "classic_study", score: 99 }),
      proposition({ id: "e", handle: "course", labelId: "L3", labelNom: "white_female_run", score: 70 }),
      proposition({ id: "f", handle: "un.concept", sorte: "concept", labelId: "L1", labelNom: "smart_girl", concept: "Chaque tableau a un secret", score: 100 }),
      proposition({ id: "g", handle: "plus.tard", labelId: "L3", labelNom: "white_female_run", statut: "plus_tard" }),
    ];
    const besoins = new Map<string, BesoinLabel>([
      ["L1", besoin({ demandeJour: 40, reserveJours: 30, sources: 8 })],
      ["L2", besoin({ demandeJour: 40, reserveJours: 30, sources: 8 })],
      ["L3", besoin({ demandeJour: 60, reserveJours: 1, sources: 0 })],
    ]);
    const filtre = { statut: "toutes" as const, recherche: "", section: "" as const };
    const g = rangerParLabel(toutes, filtre, sectionDe, besoins);
    expect(g.map((x) => [x.cle, x.nom, x.propositions.map((p) => p.handle)])).toEqual([
      ["L3", "white_female_run", ["course", "plus.tard"]],
      ["L1", "smart_girl", ["smart.top", "smart.neuf", "smart.vieux"]],
      ["L2", "classic_study", ["etude"]],
      [CLE_CONCEPTS, "Concepts nouveaux", ["un.concept"]],
    ]);
    expect(g[0]!.besoin?.reserveJours).toBe(1);
    expect(g[3]!.labelId).toBeNull();
    // Les filtres de la page s'appliquent de la même façon.
    expect(rangerParLabel(toutes, { ...filtre, statut: "plus_tard" }, sectionDe, besoins).map((x) => x.cle)).toEqual(["L3"]);
    expect(rangerParLabel(toutes, { ...filtre, section: "micabo" }, sectionDe, besoins).map((x) => x.cle)).toEqual(["L2"]);
    // Un label sans besoin connu passe après ceux qui en ont un.
    expect(rangerParLabel(toutes, filtre, sectionDe, new Map([["L2", besoin({})]])).map((x) => x.cle)).toEqual(["L2", "L1", "L3", CLE_CONCEPTS]);
  });

  it("les raisons de refus toutes prêtes sont des phrases entières, toutes différentes", () => {
    expect(RAISONS_REFUS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(RAISONS_REFUS.map((r) => r.libelle)).size).toBe(RAISONS_REFUS.length);
    for (const r of RAISONS_REFUS) expect(r.raison).toMatch(/^[A-ZÀ-Ý].+\.$/);
  });

  it("le jour de dépôt court, à l'heure de Paris", () => {
    expect(jourCourtDe("2026-11-18T23:30:00Z")).toBe("19 nov.");
    expect(jourCourtDe("pas une date")).toBe("");
  });

  it("11/12 : un compte déjà en référence, source de l'import ou modèle d'un podz, même arrêtés (handle sans @, en minuscules)", () => {
    const refs = referencesParHandle(
      [{ handle: "Une.Source", actif: false }, { handle: "une.source", actif: true }, { handle: "arretee", actif: false }, { handle: " ", actif: true }],
      [
        { nom: "Remakes @studyingsmiski (Sophia)", actif: false, modeles: ["@StudyingSmiski"] },
        { nom: "Originaux arretee", actif: true, modeles: ["arretee", "arretee"] },
      ],
    );
    expect(refs.get("une.source")).toEqual({ source: { actif: true }, podz: [] });
    expect(phraseReference(refs.get("studyingsmiski"))).toBe("Déjà en référence : modèle du podz « Remakes @studyingsmiski (Sophia) » (arrêté).");
    expect(phraseReference(refs.get("arretee"))).toBe("Déjà en référence : source de l'import (arrêtée) ; modèle du podz « Originaux arretee ».");
    expect(phraseReference(refs.get("une.source"))).toBe("Déjà en référence : source de l'import.");
    expect(phraseReference(refs.get("inconnu"))).toBeNull();
    expect(phraseReference({ source: null, podz: [] })).toBeNull();
    expect(refs.has("")).toBe(false);
  });

  it("11/12 : le bloc « Autre » des Idées (par son nom, sinon par son titre ; jamais un bloc refusé ni d'une autre section)", () => {
    const bloc = (o: Partial<CarteLabel>): CarteLabel => ({
      id: "x", nom: "x", titre: null, section: "idees", badge: "idee", description_da: null, label_id: null, ordre: 1, statut: "a_valider", a_podzer: false, podz_valide_at: null, ...o,
    });
    expect(blocAutreIdees([bloc({ id: "a", nom: "autre", titre: "Autre", section: "sophia" }), bloc({ id: "b", nom: "autre_idee", titre: "Autre" })])?.id).toBe("b");
    expect(blocAutreIdees([bloc({ id: "c", nom: "divers", titre: " Autre " })])?.id).toBe("c");
    expect(blocAutreIdees([bloc({ id: "d", nom: "autre_idee", statut: "refuse" })])).toBeNull();
    expect(blocAutreIdees([])).toBeNull();
  });
});

describe("chercher par label et voir le résultat d'une recherche (14/12)", () => {
  const ps = [
    proposition({ id: "a", handle: "fille.smart", labelId: "L1", labelNom: "smart_girl", sujetId: "s1" }),
    proposition({ id: "b", handle: "etude", labelId: "L2", labelNom: "classic_study" }),
    proposition({ id: "c", handle: "de.cote", labelId: "L2", labelNom: "classic_study", statut: "plus_tard", sujetId: "s1" }),
    proposition({ id: "d", handle: "idee", sorte: "concept", labelId: null, labelNom: null, concept: "Un format neuf", sujetId: "s1" }),
    proposition({ id: "e", handle: "beau", labelId: "L4", labelNom: "beau_smart_girl" }),
  ];
  const base = { statut: "a_decider" as const, recherche: "", section: "" as const };
  const voit = (f: Partial<Parameters<typeof filtrerPropositions>[1]>) => filtrerPropositions(ps, { ...base, ...f }, sectionDe).map((p) => p.handle);

  it("des labels cochés ne gardent que leurs cartes ; « concepts » les concepts nouveaux ; rien de coché : tout (16/12)", () => {
    expect(voit({ labels: ["L2"] })).toEqual(["etude"]);
    expect(voit({ labels: [CLE_CONCEPTS] })).toEqual(["idee"]);
    expect(voit({ labels: ["L1", "L4", CLE_CONCEPTS] })).toEqual(["fille.smart", "idee", "beau"]);
    expect(voit({ labels: [] })).toEqual(["fille.smart", "etude", "idee", "beau"]);
    expect(voit({})).toEqual(["fille.smart", "etude", "idee", "beau"]);
  });

  it("les labels à choisir : par ordre alphabétique avec leur nombre de cartes, les concepts à la fin, le choisi gardé à 0", () => {
    expect(labelsDesPropositions(filtrerPropositions(ps, base, sectionDe))).toEqual([
      { cle: "L4", nom: "beau_smart_girl", n: 1 },
      { cle: "L2", nom: "classic_study", n: 1 },
      { cle: "L1", nom: "smart_girl", n: 1 },
      { cle: CLE_CONCEPTS, nom: "Concepts nouveaux", n: 1 },
    ]);
    expect(labelsDesPropositions([], ["L3", CLE_CONCEPTS])).toEqual([{ cle: "L3", nom: "Label choisi", n: 0 }, { cle: CLE_CONCEPTS, nom: "Concepts nouveaux", n: 0 }]);
  });

  it("le résultat d'une recherche : ses cartes à décider et celles mises à plus tard, les autres filtres en plus", () => {
    expect(voit({ sujetId: "s1" })).toEqual(["fille.smart", "de.cote", "idee"]);
    expect(voit({ sujetId: "s1", labels: ["L2"] })).toEqual(["de.cote"]);
    expect(rangerParLabel(ps, { ...base, sujetId: "s1" }, sectionDe, new Map()).map((g) => g.cle)).toEqual(["L2", "L1", CLE_CONCEPTS]); // à besoin égal, le label qui a le plus de cartes
  });
});

describe("« Label podz à créer (App) » : rangé sous son application, pas dans les concepts (17/12, 1120)", () => {
  const podz = (o: Partial<Proposition>) => proposition({ sorte: "concept", labelId: null, labelNom: null, concept: "Label podz à créer (Calyra)", ...o });
  const ps = [
    proposition({ id: "a", handle: "fille.smart" }),
    podz({ id: "b", handle: "grille.food", score: 80 }),
    podz({ id: "c", handle: "tier.list", concept: "Label podz à créer (Sophia)" }),
    podz({ id: "d", handle: "fiche.mot", concept: "  label podz à créer (bovary) " }),
    proposition({ id: "e", handle: "idee", sorte: "concept", labelId: null, labelNom: null, concept: "Un format neuf" }),
    podz({ id: "f", handle: "sans.app", concept: "Label podz à créer" }),
  ];
  const base = { statut: "a_decider" as const, recherche: "", section: "" as const };

  it("la carte donne la section de son application ; un concept ou une carte de label n'en a pas", () => {
    expect(ps.map(sectionPodzDe)).toEqual([null, "calyra", "sophia", "bovary", null, null]);
    expect(sectionPodzDe(proposition({ concept: "Label podz à créer (Calyra)" }))).toBeNull(); // posée sur un label : le label d'abord
    expect(ps.map(cleLabelDe)).toEqual(["L1", "podz_a_creer:calyra", "podz_a_creer:sophia", "podz_a_creer:bovary", CLE_CONCEPTS, CLE_CONCEPTS]);
    expect(sectionDeClePodz(clePodzACreer("calyra"))).toBe("calyra");
    expect(sectionDeClePodz("L1")).toBeNull();
    expect(nomPodzACreer("calyra")).toBe("Label podz à créer (Calyra)");
  });

  it("le filtre par application les garde avec les labels de cette application ; « sans » ne garde que les vrais concepts", () => {
    const voit = (section: string) => filtrerPropositions(ps, { ...base, section }, sectionDe).map((p) => p.handle);
    expect(voit("calyra")).toEqual(["grille.food"]);
    expect(voit("sophia")).toEqual(["fille.smart", "tier.list"]);
    expect(voit("sans")).toEqual(["idee", "sans.app"]);
    expect(filtrerPropositions(ps, { ...base, labels: [clePodzACreer("calyra")] }, sectionDe).map((p) => p.handle)).toEqual(["grille.food"]);
  });

  it("par label : un groupe par application, après les labels et avant les concepts nouveaux", () => {
    const g = rangerParLabel(ps, base, sectionDe, new Map());
    expect(g.map((x) => [x.cle, x.nom, x.podz, x.propositions.map((p) => p.handle)])).toEqual([
      ["L1", "smart_girl", null, ["fille.smart"]],
      ["podz_a_creer:bovary", "Label podz à créer (Bovary)", "bovary", ["fiche.mot"]],
      ["podz_a_creer:calyra", "Label podz à créer (Calyra)", "calyra", ["grille.food"]],
      ["podz_a_creer:sophia", "Label podz à créer (Sophia)", "sophia", ["tier.list"]],
      [CLE_CONCEPTS, "Concepts nouveaux", null, ["idee", "sans.app"]],
    ]);
    expect(labelsDesPropositions(ps).map((l) => [l.cle, l.nom, l.n])).toEqual([
      ["L1", "smart_girl", 1],
      ["podz_a_creer:bovary", "Label podz à créer (Bovary)", 1],
      ["podz_a_creer:calyra", "Label podz à créer (Calyra)", 1],
      ["podz_a_creer:sophia", "Label podz à créer (Sophia)", 1],
      [CLE_CONCEPTS, "Concepts nouveaux", 2],
    ]);
    expect(labelsDesPropositions([], [clePodzACreer("artura")])).toEqual([{ cle: "podz_a_creer:artura", nom: "Label podz à créer (Artura)", n: 0 }]);
  });
});

describe("faut-il importer sur ce label ? (16/12)", () => {
  // Les chiffres du 16/12 au matin (bleo_imports_manquants).
  const file = (o: Partial<FileTestLabel>): FileTestLabel => ({
    rythme: 18, jours: 3, imports: 20, importsFrais: 5, acceptes14j: 30, passagesTest: 2, fraisJours: 10, ...o,
  });
  const besoin = (o: Partial<BesoinLabel>): BesoinLabel => ({ demandeJour: 150, reserveJours: 4, sources: 6, enRoute: 0, fileTest: file({}), ...o });

  it("psychologiefaits : 28 j de tests en attente, ses sources remplissent presque tout : pas besoin", () => {
    const c = conseilImport(besoin({ fileTest: file({ rythme: 18, jours: 28.1, imports: 261, importsFrais: 84, acceptes14j: 119 }) }));
    expect(c?.verdict).toBe("pas_besoin");
    expect(c?.titre).toBe("Pas besoin d'importer");
    expect(c?.raison).toBe("Un nouvel import a peu de chance d'être testé à temps : 28 j de tests déjà en attente (261 imports), et ses sources en apportent déjà ~8,5 imports par jour pour 9 testables.");
  });

  it("des sources qui apportent plus que les places de test, ou des imports récents qui attendent 10 jours : pas besoin", () => {
    // art_analyse : ~29 imports par jour pour 16 testables.
    expect(conseilImport(besoin({ fileTest: file({ rythme: 32, jours: 5, importsFrais: 20, acceptes14j: 411 }) }))?.verdict).toBe("pas_besoin");
    // psycho_alpha_male : 76 imports récents pour 8 tests par jour (19 j d'attente).
    const c = conseilImport(besoin({ fileTest: file({ rythme: 8, jours: 9, imports: 147, importsFrais: 76, acceptes14j: 20 }) }));
    expect(c?.verdict).toBe("pas_besoin");
    expect(c?.raison).toContain("76 imports récents attendent déjà leur test (~19 j)");
  });

  it("des sources qui remplissent 70 % des places : pas urgent ; moins : à importer, « à sec » si rien n'attend", () => {
    // smart_girl : ~16 imports par jour pour 18 testables (91 %).
    const pu = conseilImport(besoin({ fileTest: file({ rythme: 36, jours: 6.8, imports: 133, importsFrais: 20, acceptes14j: 230 }) }));
    expect(pu?.verdict).toBe("pas_urgent");
    expect(pu?.raison).toBe("Ses sources remplissent déjà 91 % de ses places de test (~16 imports par jour pour 18 testables) ; 6,8 j de tests déjà en attente (133 imports). Seulement une très bonne source.");
    // looksmaxxing_man : ~0,7 import par jour pour 5,5 testables.
    const oui = conseilImport(besoin({ fileTest: file({ rythme: 11, jours: 8, imports: 55, importsFrais: 0, acceptes14j: 10 }) }));
    expect(oui?.verdict).toBe("importer");
    expect(oui?.raison).toBe("Ses sources ne remplissent que 13 % de ses places de test (~0,7 import par jour pour 5,5 testables) ; 8 j de tests déjà en attente (55 imports).");
    const sec = conseilImport(besoin({ fileTest: file({ rythme: 22, jours: 0.6, imports: 4, importsFrais: 2, acceptes14j: 14 }) }));
    expect(sec?.verdict).toBe("importer");
    expect(sec?.raison).toMatch(/^Sa file de test est à sec : ses places de test partent ailleurs\. Ses sources n'en remplissent que 9 %/);
  });

  it("aucun compte, aucune place de test : pas besoin ; la file pas encore lue : pas de conseil", () => {
    expect(conseilImport(besoin({ demandeJour: 0, fileTest: undefined }))).toMatchObject({ verdict: "pas_besoin", titre: "Pas besoin pour l'instant" });
    expect(conseilImport(besoin({ demandeJour: 4, fileTest: null }))?.raison).toBe("Aucune place de test pour ses imports au dernier tirage : un import n'y serait pas testé.");
    expect(conseilImport(besoin({ fileTest: undefined }))).toBeNull();
    expect(conseilImport(null)).toBeNull();
  });

  describe("17/12 (Max) : un label 100 % podz suit les remakes qu'il reste à son podz", () => {
    const reserve = (o: Partial<ReservePodz>): ReservePodz => ({ pod: "remakes_kai", podNom: "Remakes @kai.maxed (Calyra)", actif: true, restants: 30, parJour: 4, ...o });
    const podz = (r: ReservePodz | null | undefined) => conseilImport(besoin({ centPodz: true, fileTest: undefined, reservePodz: r }));

    it("moins de 7 jours de remakes : à importer (un modèle de plus) ; de 7 à 14 : pas urgent ; au-delà : pas besoin", () => {
      const sec = podz(reserve({ restants: 15, parJour: 3.43 }));
      expect(sec).toEqual({
        verdict: "importer",
        titre: "À importer",
        raison: "Le podz « Remakes @kai.maxed (Calyra) » a encore 15 posts prouvés à refaire, soit ~4,4 j au rythme de 3,4 remakes par jour (7 derniers jours). Importer = ajouter ce compte à ses modèles.",
      });
      expect(podz(reserve({ restants: 27, parJour: 4 }))?.verdict).toBe("importer");
      const pu = podz(reserve({ restants: 28, parJour: 4 }));
      expect(pu?.verdict).toBe("pas_urgent");
      expect(pu?.raison).toBe("Le podz « Remakes @kai.maxed (Calyra) » a encore 28 posts prouvés à refaire, soit ~7 j au rythme de 4 remakes par jour (7 derniers jours). Seulement un très bon modèle.");
      expect(podz(reserve({ restants: 55, parJour: 4 }))?.verdict).toBe("pas_urgent");
      const non = podz(reserve({ restants: 769, parJour: 1.43 }));
      expect(non).toMatchObject({ verdict: "pas_besoin", titre: "Pas besoin d'importer" });
      expect(non?.raison).toBe("Le podz « Remakes @kai.maxed (Calyra) » a encore 769 posts prouvés à refaire, soit ~538 j au rythme de 1,4 remake par jour (7 derniers jours).");
    });

    it("plus aucun post à refaire : à importer ; rien refait en 7 jours, ou podz en pause : pas besoin", () => {
      expect(podz(reserve({ restants: 0, parJour: 3 }))).toEqual({
        verdict: "importer",
        titre: "À importer",
        raison: "Le podz « Remakes @kai.maxed (Calyra) » n'a plus aucun post prouvé à refaire. Importer = ajouter ce compte à ses modèles.",
      });
      expect(podz(reserve({ restants: 1, parJour: 0 }))?.raison).toBe("Le podz « Remakes @kai.maxed (Calyra) » n'a rien refait ces 7 derniers jours et a encore 1 post prouvé à refaire : un modèle de plus n'y changerait rien.");
      expect(podz(reserve({ actif: false, restants: 0, podNom: null, pod: "remakes_bitter" }))).toEqual({
        verdict: "pas_besoin",
        titre: "Pas besoin (podz en pause)",
        raison: "Le podz « remakes_bitter » est en pause : un nouveau modèle n'y serait pas refait.",
      });
    });

    it("réserve pas encore lue : pas de conseil ; illisible : « Modèle du podz » ; « Labels en manque » le suit", () => {
      expect(podz(undefined)).toBeNull();
      expect(podz(null)).toMatchObject({ verdict: "pas_besoin", titre: "Modèle du podz" });
      expect(conseilPodz(null)?.raison).toMatch(/^Label 100 % podz : rien ne s'importe, « Importer » ajoute le compte aux modèles du podz\./);
      expect(estEnManque(besoin({ centPodz: true, reservePodz: reserve({ restants: 7, parJour: 2 }) }))).toBe(true);
      expect(estEnManque(besoin({ centPodz: true, reservePodz: reserve({ restants: 87, parJour: 3.71 }) }))).toBe(false);
      expect(PODZ_A_SEC_JOURS).toBe(7);
      expect(PODZ_RESERVE_JOURS).toBe(14);
    });
  });

  it("« Labels en manque » : ceux à importer ; tant que la file n'est pas lue, réserve basse ou peu de sources", () => {
    expect(estEnManque(besoin({ fileTest: file({ acceptes14j: 10 }) }))).toBe(true);
    expect(estEnManque(besoin({ reserveJours: 0, fileTest: file({ jours: 28 }) }))).toBe(false);
    expect(estEnManque(besoin({ reserveJours: 3, fileTest: undefined }))).toBe(true);
    expect(estEnManque(besoin({ reserveJours: 20, fileTest: undefined }))).toBe(false);
    expect(estEnManque(null)).toBe(false);
  });

  it("la file de test de chaque label, lue de bleo_imports_manquants", () => {
    const m = filesTestParLabel({
      import_frais_jours: 10, passages_test: 2,
      labels: [{ label_id: "L1", rythme: 18, jours: 28.1, imports: 261, imports_frais: 84, acceptes_14j: 119 }],
    });
    expect(m.get("L1")).toEqual({ rythme: 18, jours: 28.1, imports: 261, importsFrais: 84, acceptes14j: 119, passagesTest: 2, fraisJours: 10 });
    expect(m.get("L2")).toBeUndefined();
  });
});

describe("estRechercheSpeciale (17/12)", () => {
  it("garde les sujets demandés exprès, pas les sujets automatiques du matin ni la recherche libre", () => {
    expect(estRechercheSpeciale({ sujetId: "a", sujetNom: "ADHD (Artura) — voisins des meilleures sources adhd" })).toBe(true);
    expect(estRechercheSpeciale({ sujetId: "b", sujetNom: "Sources pour le label History (history)" })).toBe(false);
    expect(estRechercheSpeciale({ sujetId: null, sujetNom: null })).toBe(false);
  });
});

describe("18/12 : le passage du rangeur en une phrase", () => {
  const passage = { fin: "2026-12-18T08:52:00Z", cartes: 0, aImporter: 0, prochainBatch: 0, plusTard: 0, compteRendu: null };
  it("dit ce qu'il a rangé, où, et quand (heure de Paris)", () => {
    expect(phrasePassage({ ...passage, cartes: 5, aImporter: 2, prochainBatch: 1, plusTard: 2 }))
      .toBe("Rangement auto du vendredi 18 décembre à 9 h 52 : 5 cartes rangées — 2 dans À importer, 1 en Prochain batch, 2 en Plus tard.");
    expect(phrasePassage({ ...passage, cartes: 1, plusTard: 1 })).toBe("Rangement auto du vendredi 18 décembre à 9 h 52 : 1 carte rangée — 1 en Plus tard.");
  });
  it("rien de rangé : il le dit", () => {
    expect(phrasePassage(passage)).toBe("Rangement auto du vendredi 18 décembre à 9 h 52 : aucune carte rangée.");
  });
});
