import { describe, expect, it } from "vitest";

import { dansCombien, engageUsd, erreurSujet, lireLangues, minutesAvantPassage, rangerSujets, RECHERCHE_LIBRE, type SujetRecherche } from "./sujets";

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
