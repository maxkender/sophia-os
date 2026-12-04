import { describe, expect, it } from "vitest";

import {
  AUCUN,
  basculer,
  compterOptions,
  ecrireFiltres,
  filtrerLignes,
  filtresVides,
  lireFiltres,
  mediane,
  nbFiltresActifs,
  optionsDimension,
  resumer,
  sansFiltres,
  trierLignes,
  trierPar,
  type ActivitePosteur,
  type FiltresAnalyse,
  type Libelles,
  type LignePosteur,
} from "./analyse";

const ACT = (o: Partial<ActivitePosteur> = {}): ActivitePosteur => ({
  posts7: 0,
  posts14: 0,
  posts28: 0,
  dernierPublie: null,
  vuesMediane28: null,
  vues28: 0,
  postsMesures28: 0,
  mellow: null,
  vendrediLundi: null,
  vendrediCategories: [],
  vendrediDecisions: [],
  ...o,
});

const L = (o: Partial<LignePosteur>): LignePosteur => ({
  id: "p",
  nom: "Ana B",
  email: "ana@x.io",
  handles: ["ana.b"],
  hmId: "hm1",
  hmNom: "Hugo",
  cohorte: "2026-11-16",
  etape: "posting",
  labels: [{ id: "l1", nom: "smart_girl" }],
  langues: ["fr"],
  pays: ["FR"],
  applications: ["sophia"],
  canal: "upwork",
  nbComptesActifs: 1,
  activite: ACT({ posts7: 10, posts14: 20, posts28: 40, vuesMediane28: 1500, vues28: 60_000, dernierPublie: "2026-12-03" }),
  ...o,
});

const LIGNES: LignePosteur[] = [
  L({ id: "a", nom: "Ana" }),
  L({
    id: "b",
    nom: "Bruno",
    canal: "mellow",
    pays: ["DE"],
    langues: ["de"],
    labels: [{ id: "l2", nom: "alpha_male" }],
    activite: ACT({ posts7: 0, posts14: 3, posts28: 9, vuesMediane28: 250, vues28: 2_000, mellow: "invite", vendrediCategories: ["pas_sur"], vendrediDecisions: ["keep"] }),
  }),
  L({
    id: "c",
    nom: "Chloé",
    cohorte: null,
    etape: "warming_up",
    labels: [],
    hmId: null,
    hmNom: null,
    handles: ["chloe.x"],
    activite: ACT(),
  }),
  L({
    id: "d",
    nom: "Dan",
    pays: ["FR", "BE"],
    labels: [{ id: "l1", nom: "smart_girl" }, { id: "l2", nom: "alpha_male" }],
    nbComptesActifs: 2,
    canal: "ruul",
    activite: ACT({ posts7: 4, posts28: 30, vuesMediane28: 12_000, vues28: 400_000, vendrediDecisions: ["kill_pay"], vendrediCategories: ["regle_ckd"] }),
  }),
];

const avec = (o: Partial<FiltresAnalyse> = {}, choix: Partial<FiltresAnalyse["choix"]> = {}): FiltresAnalyse => {
  const f = filtresVides();
  return { ...f, ...o, choix: { ...f.choix, ...choix } };
};
const ids = (l: LignePosteur[]) => l.map((x) => x.id);

describe("Posteurs → Analyse : filtres", () => {
  it("sans filtre : tout le monde", () => {
    expect(ids(filtrerLignes(LIGNES, filtresVides()))).toEqual(["a", "b", "c", "d"]);
  });

  it("OU dans un filtre, ET entre les filtres", () => {
    expect(ids(filtrerLignes(LIGNES, avec({}, { pays: ["DE", "BE"] })))).toEqual(["b", "d"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { pays: ["DE", "BE"], label: ["l1"] })))).toEqual(["d"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { label: ["l1", "l2"], canal: ["upwork"] })))).toEqual(["a"]);
  });

  it("l'option « vide » retrouve les posteurs sans label, sans cohorte, sans HM", () => {
    expect(ids(filtrerLignes(LIGNES, avec({}, { label: [AUCUN] })))).toEqual(["c"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { cohorte: [AUCUN] })))).toEqual(["c"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { hm: [AUCUN] })))).toEqual(["c"]);
  });

  it("« poste » suit la fenêtre choisie (7, 14 ou 28 jours) ; activité inconnue à part", () => {
    expect(ids(filtrerLignes(LIGNES, avec({ jours: 7 }, { poste: ["oui"] })))).toEqual(["a", "d"]);
    expect(ids(filtrerLignes(LIGNES, avec({ jours: 14 }, { poste: ["oui"] })))).toEqual(["a", "b"]);
    expect(ids(filtrerLignes(LIGNES, avec({ jours: 28 }, { poste: ["non"] })))).toEqual(["c"]);
    const sans = LIGNES.map((l) => ({ ...l, activite: null }));
    expect(ids(filtrerLignes(sans, avec({}, { poste: [AUCUN] })))).toEqual(["a", "b", "c", "d"]);
  });

  it("type de compte, tranche de vues, vendredi, Mellow", () => {
    expect(ids(filtrerLignes(LIGNES, avec({}, { typeCompte: ["double"] })))).toEqual(["d"]);
    // 1 500 → « 1k – 2k » (index 2) ; 250 → « < 300 » (0) ; 12 000 → « 10k – 20k » (5).
    expect(ids(filtrerLignes(LIGNES, avec({}, { vues: ["0", "5"] })))).toEqual(["b", "d"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { vues: [AUCUN] })))).toEqual(["c"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { vendrediDecision: ["kill_pay", "kill_np"] })))).toEqual(["d"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { vendrediCategorie: ["pas_sur"] })))).toEqual(["b"]);
    expect(ids(filtrerLignes(LIGNES, avec({}, { mellow: ["invite"] })))).toEqual(["b"]);
  });

  it("recherche : nom sans accents, @handle, email, HM", () => {
    expect(ids(filtrerLignes(LIGNES, avec({ recherche: "chloe" })))).toEqual(["c"]);
    expect(ids(filtrerLignes(LIGNES, avec({ recherche: "@chloe.x" })))).toEqual(["c"]);
    expect(ids(filtrerLignes(LIGNES, avec({ recherche: "HUGO" })))).toEqual(["a", "b", "d"]);
  });
});

describe("Posteurs → Analyse : compteurs par option (facettes)", () => {
  it("compte avec les AUTRES filtres, pas le sien", () => {
    const f = avec({}, { pays: ["DE"], canal: ["mellow", "ruul"] });
    // Le compteur de « pays » ignore le filtre pays mais garde canal (b mellow, d ruul).
    const pays = compterOptions(LIGNES, f, "pays");
    expect(Object.fromEntries(pays)).toEqual({ DE: 1, FR: 1, BE: 1 });
    // Le compteur de « canal » garde le filtre pays (DE : b seulement), et une option choisie reste à 0.
    expect(Object.fromEntries(compterOptions(LIGNES, f, "canal"))).toEqual({ mellow: 1, ruul: 0 });
  });

  it("options tirées des données, dans l'ordre de l'OS pour les étapes, la plus récente cohorte d'abord, le vide en dernier", () => {
    const lib: Libelles = {
      etape: (e) => e,
      langue: (c) => c,
      pays: (c) => c,
      application: (s) => s,
      cohorte: (c) => c,
    };
    const lignes = [...LIGNES, L({ id: "e", cohorte: "2026-11-30" })];
    expect(optionsDimension(lignes, filtresVides(), "cohorte", lib).map((o) => o.valeur)).toEqual([
      "2026-11-30",
      "2026-11-16",
      AUCUN,
    ]);
    expect(optionsDimension(LIGNES, filtresVides(), "etape", lib).map((o) => [o.valeur, o.n])).toEqual([
      ["warming_up", 1],
      ["posting", 3],
    ]);
    const labels = optionsDimension(LIGNES, filtresVides(), "label", lib);
    expect(labels.map((o) => [o.libelle, o.n])).toEqual([
      ["alpha_male", 2],
      ["smart_girl", 2],
      ["Sans label", 1],
    ]);
  });
});

describe("Posteurs → Analyse : tri, totaux", () => {
  it("trie par colonne ; les inconnus toujours en bas", () => {
    const f = trierPar(filtresVides(), "mediane");
    expect(f).toMatchObject({ tri: "mediane", sens: "desc" });
    expect(ids(trierLignes(LIGNES, f))).toEqual(["d", "a", "b", "c"]);
    expect(ids(trierLignes(LIGNES, trierPar(f, "mediane")))).toEqual(["b", "a", "d", "c"]);
    expect(ids(trierLignes(LIGNES, trierPar(filtresVides(), "hm")))).toEqual(["a", "b", "d", "c"]);
  });

  it("totaux du lot filtré : posteurs, ceux qui postent, posts de la fenêtre, médiane des médianes", () => {
    const r = resumer(LIGNES, 7);
    expect(r).toEqual({ posteurs: 4, postent: 2, posts: 14, medianeVues: 1500, vues28: 462_000, comptesActifs: 5 });
    expect(resumer(LIGNES.map((l) => ({ ...l, activite: null })), 7)).toMatchObject({ postent: null, posts: null, medianeVues: null });
    expect(mediane([4, 1, 3, 2])).toBe(3);
    expect(mediane([])).toBeNull();
  });
});

describe("Posteurs → Analyse : l'adresse", () => {
  it("aller-retour, sans toucher aux autres paramètres de la page", () => {
    let f = basculer(filtresVides(), "label", "l1");
    f = basculer(f, "label", "l2");
    f = basculer(f, "poste", "oui");
    f = { ...f, recherche: "ana", jours: 14, tri: "posts", sens: "desc" };
    const p = ecrireFiltres(f, new URLSearchParams("vue=analyse&fiche=x"));
    expect(p.get("vue")).toBe("analyse");
    expect(p.get("fiche")).toBe("x");
    expect(p.get("a_label")).toBe("l1,l2");
    expect(lireFiltres(p)).toEqual(f);
    expect(nbFiltresActifs(f)).toBe(4);
  });

  it("valeurs par défaut omises, valeurs inconnues ignorées", () => {
    expect(ecrireFiltres(filtresVides(), new URLSearchParams()).toString()).toBe("");
    const f = lireFiltres(new URLSearchParams("a_jours=5&a_tri=n_importe&a_sens=x&a_pays=FR,,FR"));
    expect(f).toMatchObject({ jours: 7, tri: "nom", sens: "asc" });
    expect(f.choix.pays).toEqual(["FR"]);
  });

  it("« Tout effacer » vide filtres et recherche, garde tri et fenêtre ; décocher retire la valeur", () => {
    const f = { ...basculer(filtresVides(), "pays", "FR"), recherche: "x", jours: 28 as const, tri: "vues" as const };
    expect(sansFiltres(f)).toEqual({ ...filtresVides(), jours: 28, tri: "vues" });
    expect(basculer(f, "pays", "FR").choix.pays).toEqual([]);
  });
});
