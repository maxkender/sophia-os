import { describe, expect, it } from "vitest";

import type { AutreLabelTenue, LabelTenue } from "./api";
import {
  ajouterJours,
  debutPlanB,
  ecartJours,
  joursAvantPlanB,
  lireResultat,
  murs,
  optionsSecours,
  proposerVieuxImports,
  secoursParDefaut,
} from "./tenue";

const SOPHIA = "00000000-0000-4000-8000-000000000001";

function label(p: Partial<LabelTenue>): LabelTenue {
  return {
    label_id: "l",
    label: "l",
    slug: "l",
    genre: "femme",
    applications: [SOPHIA],
    etat: "orange",
    jours_etat: 1,
    historique: null,
    creneaux: 20,
    tests: 0,
    g10k: 5,
    gsans: 5,
    perdants: 0,
    r3: 1,
    r7: 1,
    r14: 1,
    r21: 1,
    nouveaux_10k_sem: 0,
    t_jours: 30,
    f: 0,
    imports_testables: 0,
    podz_testables: 0,
    imports_vieux: 0,
    imp7: 0,
    imp14: 0,
    dernier_import: null,
    capacite_test: 4,
    besoin_sem: 14,
    age_max_import: 30,
    vieux_imports_ouverts: false,
    candidats: 0,
    secours_propose: null,
    plan_b: null,
    ...p,
  };
}

const autre = (p: Partial<AutreLabelTenue>): AutreLabelTenue => ({
  label_id: "a",
  label: "a",
  slug: "a",
  genre: "femme",
  applications: [SOPHIA],
  etat: "vert",
  r14: 0.7,
  creneaux: 100,
  ...p,
});

describe("BLEO, tenue des labels : dates", () => {
  it("ajoute et compte des jours, mois et année compris", () => {
    expect(ajouterJours("2026-12-07", 2)).toBe("2026-12-09");
    expect(ajouterJours("2026-12-30", 3)).toBe("2027-01-02");
    expect(ecartJours("2026-12-14", "2026-12-28")).toBe(14);
  });

  it("un plan B compte dès demain avant 14 h à Paris, dès après-demain ensuite", () => {
    expect(debutPlanB(new Date("2026-12-06T12:59:00Z"))).toBe("2026-12-07");
    expect(debutPlanB(new Date("2026-12-06T13:00:00Z"))).toBe("2026-12-08");
    // Heure d'été : 14 h à Paris, c'est 12 h UTC.
    expect(debutPlanB(new Date("2026-07-01T11:59:00Z"))).toBe("2026-07-02");
    expect(debutPlanB(new Date("2026-07-01T12:00:00Z"))).toBe("2026-07-03");
    // 23 h 30 UTC le 31/12, c'est déjà 0 h 30 le 1/1 à Paris : avant 14 h, le plan B compte dès le 2/1.
    expect(debutPlanB(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-02");
  });
});

describe("BLEO, tenue des labels : le prochain mur", () => {
  it("psych_art du 7/12 : perdants en majorité, puis plus de tests, puis que des perdants le 9/12", () => {
    const l = label({ creneaux: 14, perdants: 8, g10k: 0, gsans: 0, tests: 6, r3: 0, r7: 0, r14: 0, r21: 0, t_jours: 1.3, imp14: 15, f: 0.68 });
    expect(murs(l, "2026-12-07").map((m) => [m.cle, m.jour])).toEqual([
      ["perdants", "2026-12-07"],
      ["tests", "2026-12-08"],
      ["quePerdants", "2026-12-09"],
      ["recolte", "2026-12-10"],
    ]);
  });

  it("RH : la récolte passe sous la moitié à J+14, et plus rien à tester dès demain", () => {
    const l = label({ r3: 0.87, r7: 0.53, r14: 0.42, r21: 0.26, t_jours: 0.1, imp14: 2 });
    const m = murs(l, "2026-12-07");
    expect(m.map((x) => x.cle)).toEqual(["tests", "recolte"]);
    expect(m[1]).toMatchObject({ jour: "2026-12-21", part: 0.42 });
  });

  it("un label qui vit de ses imports n'a pas de mur de récolte", () => {
    const l = label({ r3: 0.2, r7: 0, r14: 0, r21: 0, f: 1.4, imp7: 73, imp14: 140, t_jours: 9 });
    expect(murs(l, "2026-12-07")).toEqual([]);
  });

  it("rien au-delà de 21 jours, et pas de « que des perdants » tant que le plan a des gagnants", () => {
    expect(murs(label({ t_jours: 40 }), "2026-12-07")).toEqual([]);
    expect(murs(label({ g10k: 0, gsans: 0, t_jours: 25 }), "2026-12-07")).toEqual([]);
  });
});

describe("BLEO, tenue des labels : les boutons", () => {
  it("vieux imports : orange ou rouge, R7 sous 50 %, et des imports de 30 à 60 jours", () => {
    expect(proposerVieuxImports(label({ r7: 0.3, imports_vieux: 12 }))).toBe(true);
    expect(proposerVieuxImports(label({ r7: 0.6, imports_vieux: 12 }))).toBe(false);
    expect(proposerVieuxImports(label({ r7: 0.3, imports_vieux: 0 }))).toBe(false);
    expect(proposerVieuxImports(label({ etat: "vert", r7: 0.3, imports_vieux: 12 }))).toBe(false);
    expect(proposerVieuxImports(label({ r7: 0.3, imports_vieux: 12, vieux_imports_ouverts: true }))).toBe(false);
  });

  it("plan B : seulement pour un label rouge, après 7 jours rouges de suite", () => {
    expect(joursAvantPlanB(label({ etat: "orange" }), 7)).toBeNull();
    expect(joursAvantPlanB(label({ etat: "rouge", jours_etat: 3 }), 7)).toBe(4);
    expect(joursAvantPlanB(label({ etat: "rouge", jours_etat: 9 }), 7)).toBe(0);
  });

  it("secours : même appli ; la règle (même genre, R14 ≥ 50 %) d'abord ; aucun imposé sans proposition", () => {
    const rh = label({ label_id: "rh", label: "RH" });
    const autres = [
      autre({ label_id: "rh", label: "RH" }),
      autre({ label_id: "wa", label: "weird_alpha", genre: "homme", r14: 0.91 }),
      autre({ label_id: "sg", label: "smart_girl", r14: 0.7 }),
      autre({ label_id: "bsg", label: "beau_smart_girl", r14: 0.44 }),
      autre({ label_id: "ar", label: "art", applications: ["artura"], r14: 0.9 }),
    ];
    const options = optionsSecours(rh, autres);
    expect(options.map((o) => [o.label, o.dansRegle])).toEqual([
      ["smart_girl", true],
      ["weird_alpha", false],
      ["beau_smart_girl", false],
    ]);
    expect(secoursParDefaut(rh, options)).toBe("");
    const cs = label({ label_id: "cs", secours_propose: { label_id: "sg", label: "smart_girl" } });
    expect(secoursParDefaut(cs, optionsSecours(cs, autres))).toBe("sg");
  });
});

describe("BLEO, tenue des labels : le résultat d'un plan B", () => {
  it("lisible à 20 posts mûrs de chaque côté ; repère : 1,5 fois plus de 10 k avec le secours", () => {
    expect(lireResultat(null).lisible).toBe(false);
    const r = lireResultat({ avec_posts: 40, avec_10k: 6, temoins_posts: 40, temoins_10k: 3 });
    expect(r).toMatchObject({ lisible: true, partAvec: 0.15, partTemoins: 0.075, ratio: 2, repereEtendre: true });
    expect(lireResultat({ avec_posts: 40, avec_10k: 4, temoins_posts: 40, temoins_10k: 3 }).repereEtendre).toBe(false);
    expect(lireResultat({ avec_posts: 10, avec_10k: 6, temoins_posts: 40, temoins_10k: 0 })).toMatchObject({ lisible: false, repereEtendre: false });
    expect(lireResultat({ avec_posts: 30, avec_10k: 2, temoins_posts: 30, temoins_10k: 0 }).repereEtendre).toBe(true);
  });
});
