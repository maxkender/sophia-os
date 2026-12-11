import { describe, expect, it } from "vitest";

import {
  budgetParDefaut,
  bilanDesCartes, consigneIteration, dansCombien, engageUsd, erreurSujet, lireLangues, minutesAvantPassage, rangerSujets, RECHERCHE_LIBRE, sujetIteration,
  type SujetRecherche, sujetVersionSuivante,
} from "./sujets";

const sujet = (o: Partial<SujetRecherche>): SujetRecherche => ({
  id: "s1", sujet: "l'art : tableaux, sculptures", consigne: null, langues: [], labelNom: null, budgetUsd: 12, cartesMax: 15, jour: "2026-11-24",
  statut: "en_attente", agent: null, prisLe: null, faitLe: null, compteRendu: null, creeLe: "2026-11-24T08:00:00Z", depenseUsd: 0, cartes: 0, ...o,
});

describe("les sujets de recherche des éclaireurs", () => {
  it("lit les langues tapées à la main", () => {
    expect(lireLangues("DE, it  tr;de")).toEqual(["de", "it", "tr"]);
    expect(lireLangues("  ")).toEqual([]);
  });

  it("refuse un sujet vide, trop long, ou hors budget", () => {
    const bon = { sujet: "l'histoire en polonais", consigne: "", langues: "pl", budgetUsd: null, cartesMax: null };
    expect(erreurSujet(bon)).toBeNull();
    expect(erreurSujet({ ...bon, sujet: " a " })).toMatch(/quelques mots/);
    expect(erreurSujet({ ...bon, sujet: "x".repeat(201) })).toMatch(/200 caractères/);
    expect(erreurSujet({ ...bon, budgetUsd: 0 })).toMatch(/1 à 50/);
    expect(erreurSujet({ ...bon, budgetUsd: 51 })).toMatch(/1 à 50/);
    expect(erreurSujet({ ...bon, cartesMax: 2.5 })).toMatch(/1 à 60/);
    expect(erreurSujet({ ...bon, budgetUsd: 20, cartesMax: 40 })).toBeNull();
  });

  it("range les sujets : en cours, puis en attente par ancienneté, puis les derniers rendus, sans les annulés", () => {
    const tous = [
      sujet({ id: "attente-2", creeLe: "2026-11-24T10:00:00Z" }),
      sujet({ id: "fait-vieux", statut: "fait", faitLe: "2026-11-22T09:00:00Z" }),
      sujet({ id: "annule", statut: "annule" }),
      sujet({ id: "en-cours", statut: "pris", agent: "eclaireur-2", creeLe: "2026-11-24T11:00:00Z" }),
      sujet({ id: "attente-1", creeLe: "2026-11-24T09:00:00Z" }),
      sujet({ id: "fait-recent", statut: "fait", faitLe: "2026-11-24T09:30:00Z" }),
    ];
    const { ouverts, rendus } = rangerSujets(tous, 1);
    expect(ouverts.map((s) => s.id)).toEqual(["en-cours", "attente-1", "attente-2"]);
    expect(rendus.map((s) => s.id)).toEqual(["fait-recent"]);
  });

  it("compte ce que les sujets ouverts peuvent encore coûter", () => {
    expect(engageUsd([sujet({ budgetUsd: 12, depenseUsd: 4.5 }), sujet({ budgetUsd: 10, depenseUsd: 11 }), sujet({ budgetUsd: 3 })])).toBe(10.5);
  });

  it("dit dans combien de minutes passe le prochain agent, heure de Paris", () => {
    // 30/11 : Paris est à UTC+1. 10 h 05 à Paris → passage de 10 h 23.
    expect(minutesAvantPassage(new Date("2026-11-30T09:05:00Z"))).toBe(18);
    // 10 h 23 pile : c'est le suivant, 10 h 43.
    expect(minutesAvantPassage(new Date("2026-11-30T09:23:00Z"))).toBe(20);
    // 21 h 50 : plus de passage ce soir, le premier du lendemain est à 8 h 03.
    expect(minutesAvantPassage(new Date("2026-11-30T20:50:00Z"))).toBe(10 * 60 + 13);
    // 6 h en été (UTC+2) : 8 h 03.
    expect(minutesAvantPassage(new Date("2026-07-01T04:00:00Z"))).toBe(123);
    expect(dansCombien(18)).toBe("dans 18 min");
    expect(dansCombien(613)).toBe("dans 10 h 13");
    expect(dansCombien(120)).toBe("dans 2 h");
  });

  it("la recherche libre d'un clic est un sujet valable", () => {
    expect(erreurSujet(RECHERCHE_LIBRE)).toBeNull();
  });
});

describe("« Améliorer la recherche » : la nouvelle version d'un sujet", () => {
  const LE = new Date("2026-12-08T10:00:00Z");
  const bilan = bilanDesCartes([
    { handle_tiktok: "a.compte", statut: "valide", raison_refus: null },
    { handle_tiktok: "@b.compte", statut: "valide", raison_refus: null },
    { handle_tiktok: "c.compte", statut: "refuse", raison_refus: "compte de marque" },
    { handle_tiktok: "d.compte", statut: "ecarte", raison_refus: null },
    { handle_tiktok: "e.compte", statut: "propose", raison_refus: null },
    { handle_tiktok: "f.compte", statut: "plus_tard", raison_refus: null },
  ]);

  it("range les cartes : validées, refusées (avec la raison), encore à décider", () => {
    expect(bilan).toEqual({
      total: 6,
      valides: ["a.compte", "b.compte"],
      refuses: [{ handle: "c.compte", raison: "compte de marque" }, { handle: "d.compte", raison: null }],
      ouverts: ["e.compte", "f.compte"],
    });
  });

  it("le suffixe de version : v2, puis v3, et le sujet tient en 200 caractères", () => {
    expect(sujetVersionSuivante("weight loss, gym")).toBe("weight loss, gym (v2)");
    expect(sujetVersionSuivante("weight loss, gym (v2)")).toBe("weight loss, gym (v3)");
    expect(sujetVersionSuivante("art (V9) ")).toBe("art (v10)");
    const long = sujetVersionSuivante("x".repeat(200));
    expect(long).toHaveLength(200);
    expect(long.endsWith(" (v2)")).toBe(true);
  });

  it("la consigne : celle d'origine, puis l'itération du jour avec la demande et les comptes déjà vus", () => {
    expect(consigneIteration("Des comptes de recettes.", "  Plus de comptes en espagnol.  ", bilan, LE)).toBe(
      "Des comptes de recettes.\n\n"
      + "— Itération du 08/12 (demandée dans la Bible) —\n"
      + "Plus de comptes en espagnol.\n"
      + "Version précédente : 6 cartes proposées. Validées : @a.compte, @b.compte. Refusées : @c.compte (compte de marque), @d.compte. "
      + "Déjà proposés : @e.compte, @f.compte. Ne repropose aucun de ces comptes.",
    );
  });

  it("sans consigne d'origine ni carte, le bloc seul", () => {
    expect(consigneIteration(null, "Moins de marques.", bilanDesCartes([]), LE)).toBe(
      "— Itération du 08/12 (demandée dans la Bible) —\nMoins de marques.\nVersion précédente : 0 carte proposée. Validées : aucune. Refusées : aucune.",
    );
  });

  it("trop long : les raisons sautent, les comptes restent", () => {
    const beaucoup = bilanDesCartes(Array.from({ length: 40 }, (_, i) => ({ handle_tiktok: `compte${i}`, statut: "refuse", raison_refus: "r".repeat(150) })));
    const c = consigneIteration("x".repeat(500), "Plus de comptes en espagnol.", beaucoup, LE);
    expect(c.length).toBeLessThanOrEqual(4000);
    expect(c).toContain("@compte39");
    expect(c).not.toContain("rrr");
  });

  it("le nouveau sujet garde langues, budget et cartes, et passe la validation", () => {
    const s = sujet({ sujet: "recettes (v2)", consigne: "Des comptes de recettes.", langues: ["es", "pt"], budgetUsd: 8, cartesMax: 10 });
    const n = sujetIteration(s, "Plus de comptes en espagnol.", bilan, LE);
    expect(n).toMatchObject({ sujet: "recettes (v3)", langues: "es, pt", budgetUsd: 8, cartesMax: 10 });
    expect(n.consigne).toContain("— Itération du 08/12 (demandée dans la Bible) —");
    expect(erreurSujet(n)).toBeNull();
  });
});

describe("10/12 : un label seul suffit", () => {
  it("accepte un sujet vide quand un label est choisi, pas sans", () => {
    const base = { sujet: "", consigne: "", langues: "", budgetUsd: null, cartesMax: null };
    expect(erreurSujet({ ...base, labelId: "lab" })).toBeNull();
    expect(erreurSujet({ ...base, labelId: null })).toMatch(/choisis seulement un label/);
    expect(erreurSujet({ ...base, sujet: "ab", labelId: "lab" })).toMatch(/quelques mots/);
  });
});

describe("10/12 : le budget suit le nombre de comptes demandés", () => {
  const base = { sujet: "", consigne: "", langues: "", labelId: "lab" };
  it("2,50 $ par compte, 3 $ au moins, 50 $ au plus ; un budget écrit l'emporte", () => {
    expect(budgetParDefaut({ ...base, budgetUsd: null, cartesMax: 2 })).toBe(5);
    expect(budgetParDefaut({ ...base, budgetUsd: null, cartesMax: 1 })).toBe(3);
    expect(budgetParDefaut({ ...base, budgetUsd: null, cartesMax: 30 })).toBe(50);
    expect(budgetParDefaut({ ...base, budgetUsd: 8, cartesMax: 2 })).toBe(8);
    expect(budgetParDefaut({ ...base, budgetUsd: null, cartesMax: null })).toBeNull();
  });
});
