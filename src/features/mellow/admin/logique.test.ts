import { describe, expect, it } from "vitest";

import {
  aVerifier, decalerSemaine, grouperParStatut, type LigneMellow, lundiDe, payable, preparation, resumeLot, semaineParDefaut, texteBlocages,
} from "./logique";

const base: LigneMellow = {
  id: "1", poster_id: "p1", cle: "semaine:2026-11-23:p1", montant: 20, devise: "USD", statut: "a_creer", erreur: null,
  semaine: "2026-11-23", source: "semaine", detail: null, a_verifier: null, valide_at: null, payee_at: null, cree_at: null,
  nom: "Ana", suivi: null,
};

describe("Mellow admin : logique", () => {
  it("payable suit l'action payer : a_creer / creee, et validée si à vérifier", () => {
    expect(payable(base)).toBe(true);
    expect(payable({ ...base, statut: "creee" })).toBe(true);
    expect(payable({ ...base, statut: "payee" })).toBe(false);
    expect(payable({ ...base, statut: "erreur" })).toBe(false);
    expect(payable({ ...base, a_verifier: ["au-dessus du plafond (30 $)"] })).toBe(false);
    expect(payable({ ...base, a_verifier: ["x"], valide_at: "2026-12-01T10:00:00Z" })).toBe(true);
    expect(aVerifier({ a_verifier: [], valide_at: null })).toBe(false);
  });

  it("résumé : total, lignes, posteurs et à valider", () => {
    const lignes = [
      base,
      { ...base, id: "2", cle: "bonus:b1", source: "bonus", montant: 5.5 },
      { ...base, id: "3", cle: "semaine:2026-11-23:p2", poster_id: "p2", a_verifier: ["calcul à voir"], montant: 40 },
      { ...base, id: "4", cle: "x", poster_id: "p3", statut: "payee" as const, montant: 99 },
    ];
    const r = resumeLot(lignes);
    expect([r.nb, r.total, r.posteurs, r.aValider]).toEqual([2, 25.5, 1, 1]);
    expect(grouperParStatut(lignes).map((g) => [g.statut, g.lignes.length, g.total])).toEqual([["a_creer", 3, 65.5], ["payee", 1, 99]]);
  });

  it("préparation Mellow d'un posteur", () => {
    expect(preparation(null).texte).toBe("Pas sur Mellow");
    const s = { poster_id: "p1", email: null, freelancer_id: 1, inscrit: true, profil_complet: false, verifie: true, pret: false, blocages: [{ message: "Sign NDA" }], erreur: null };
    expect(preparation(s)).toEqual({ pret: false, texte: "profil incomplet · Sign NDA" });
    expect(preparation({ ...s, pret: true }).pret).toBe(true);
    expect(texteBlocages(["a", { type: "CONTRACT" }, { z: 1 }])).toEqual(["a", "CONTRACT", '{"z":1}']);
  });

  it("semaines : lundi, décalage, semaine qui vient de finir", () => {
    expect(lundiDe(new Date("2026-12-03T10:00:00Z"))).toBe("2026-11-30");
    expect(lundiDe(new Date("2026-11-30T00:00:00Z"))).toBe("2026-11-30");
    expect(lundiDe(new Date("2026-12-06T23:00:00Z"))).toBe("2026-11-30");
    expect(decalerSemaine("2026-11-30", -1)).toBe("2026-11-23");
    expect(semaineParDefaut(new Date("2026-12-03T10:00:00Z"))).toBe("2026-11-23");
  });
});
