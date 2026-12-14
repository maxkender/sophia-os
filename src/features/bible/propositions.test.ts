import { describe, expect, it } from "vitest";

import {
  type BesoinLabel, blocAutreIdees, CLE_CONCEPTS, compterPropositions, compterVerdicts, dernierTri, jourCourtDe, jourDe, jourEnLettres, manquesDuLabel,
  parSujet, phraseBesoin, phraseReference, prioriteDuLabel, type Proposition, raisonDuTri, RAISONS_REFUS, rangerParLabel, rangerPropositions,
  referencesParHandle, triDe,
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

describe("le tri des propositions (14/12)", () => {
  const tri = (verdict: "oui" | "a_voir" | "non", o: Partial<NonNullable<Proposition["tri"]>> = {}) => ({ verdict, motif: null, raison: null, doublonDe: null, le: "2026-12-14T11:00:00Z", ...o });
  const filtre = { statut: "a_decider" as const, recherche: "", section: "" as const };

  it("lit le verdict de la base : un verdict connu, la raison, le doublon sans @ ; sinon rien", () => {
    expect(triDe({ tri_verdict: "non", tri_motif: "doublon", tri_raison: " Même format que @x. ", tri_doublon_de: "@x", tri_le: "2026-12-14T11:00:00Z" }))
      .toEqual({ verdict: "non", motif: "doublon", raison: "Même format que @x.", doublonDe: "x", le: "2026-12-14T11:00:00Z" });
    expect(triDe({ tri_verdict: null })).toBeNull();
    expect(triDe({ tri_verdict: "peut-etre", tri_raison: "?" })).toBeNull();
  });

  it("dans un label, à valider puis à regarder, les cartes pas triées, et à refuser ; à verdict égal le meilleur score", () => {
    const ps = [
      proposition({ id: "a", handle: "refuse.fort", score: 95, tri: tri("non") }),
      proposition({ id: "b", handle: "pas.trie", score: 70 }),
      proposition({ id: "c", handle: "a.regarder", score: 60, tri: tri("a_voir") }),
      proposition({ id: "d", handle: "valide.bas", score: 55, tri: tri("oui") }),
      proposition({ id: "e", handle: "valide.haut", score: 80, tri: tri("oui") }),
    ];
    const [g] = rangerParLabel(ps, filtre, sectionDe, new Map());
    expect(g.propositions.map((p) => p.handle)).toEqual(["valide.haut", "valide.bas", "a.regarder", "pas.trie", "refuse.fort"]);
    expect(rangerPropositions(ps, filtre, sectionDe)[0].propositions.map((p) => p.handle)).toEqual(["valide.haut", "valide.bas", "a.regarder", "pas.trie", "refuse.fort"]);
    expect(compterVerdicts(ps)).toEqual({ oui: 2, a_voir: 1, non: 1, sans: 1 });
    expect(dernierTri(ps)).toBe("2026-12-14T11:00:00Z");
  });

  it("le filtre de verdict ne garde que ces cartes ; « sans » : celles pas encore triées", () => {
    const ps = [
      proposition({ id: "a", handle: "oui", tri: tri("oui") }),
      proposition({ id: "b", handle: "non", tri: tri("non") }),
      proposition({ id: "c", handle: "rien" }),
    ];
    const voit = (verdict: "" | "oui" | "non" | "sans") => rangerParLabel(ps, { ...filtre, verdict }, sectionDe, new Map()).flatMap((g) => g.propositions.map((p) => p.handle));
    expect(voit("oui")).toEqual(["oui"]);
    expect(voit("sans")).toEqual(["rien"]);
    expect(voit("")).toEqual(["oui", "rien", "non"]);
  });

  it("ce qu'on attend d'un label vient de ses cartes ; la raison d'un refus selon le tri est celle de la carte", () => {
    const ps = [proposition({ id: "a", labelAttendu: null }), proposition({ id: "b", labelAttendu: "Un fait court par slide." })];
    expect(rangerParLabel(ps, filtre, sectionDe, new Map())[0].attendu).toBe("Un fait court par slide.");
    expect(raisonDuTri(proposition({ tri: tri("non", { raison: "Hors de l'app." }) }))).toBe("Hors de l'app.");
    expect(raisonDuTri(proposition({}))).toBe("À refuser selon le tri.");
  });
});
