import { describe, expect, it } from "vitest";

import type { LigneVendredi } from "./api";
import { choixSamediDuMoteur, compterVendredi, filtrerVendredi, resumeHistorique, resumePreuve } from "./logique";

const ligne = (x: Partial<LigneVendredi>): LigneVendredi => ({
  id: "l", lundi: "2026-11-30", compte_id: "c", poster_id: "p", handle: "a", posteur_nom: null, pays: "FR", canal_paie: "upwork",
  hm_nom: null, categorie: "ok", decision_proposee: "keep", decision_max: null, decision_finale: "keep", raison: null, drapeaux: [],
  executable: true, note: null, preuve: null, historique: {}, donnees: {}, reponse: null, calcule_at: "", execution_statut: null,
  execution_detail: null, execute_at: null, ...x,
});

describe("04/12 : la page du vendredi", () => {
  it("le choix de la page samedi suit le moteur", () => {
    expect(choixSamediDuMoteur("kill_pay")).toBe("kill");
    expect(choixSamediDuMoteur("kill_np")).toBe("kill_np");
    expect(choixSamediDuMoteur("recreate")).toBe("recreate");
    expect(choixSamediDuMoteur("keep")).toBe("keep");
  });

  it("filtres et compteurs (les inactifs ne comptent pas dans les Kills exécutables)", () => {
    const l = [
      ligne({ id: "1", categorie: "zero_post", decision_proposee: "kill_np", decision_finale: "kill_np" }),
      ligne({ id: "2", categorie: "shadowban", decision_proposee: "kill_pay", decision_finale: "kill_pay" }),
      ligne({ id: "3", categorie: "pas_sur" }),
      ligne({ id: "4" }),
      ligne({ id: "5", decision_max: "kill_pay", decision_finale: "kill_pay" }),
      ligne({ id: "6", categorie: "inactif", executable: false, decision_proposee: "kill_np", decision_finale: "kill_np" }),
    ];
    expect(filtrerVendredi(l, "a_voir").map((x) => x.id)).toEqual(["1", "2", "3", "5", "6"]);
    expect(filtrerVendredi(l, "kills").map((x) => x.id)).toEqual(["1", "2", "5", "6"]);
    expect(filtrerVendredi(l, "pas_sur").map((x) => x.id)).toEqual(["3"]);
    expect(compterVendredi(l)).toMatchObject({ kill_np: 1, kill_pay: 2, pas_sur: 1, inactifs: 1 });
  });

  it("historique et preuve en clair", () => {
    expect(resumeHistorique({ j0: "2026-11-03", semaines_postees: 4, semaines_payees: 3, recreations: 1, support_ouvert: true }))
      .toBe("1er post 2026-11-03 · 4 sem. postées · 3 payées · 1 recréation(s) · support ouvert");
    expect(resumePreuve({ statut: "rien", verifie_at: "2026-12-05T13:00:00Z", definitive: false, posts_semaine: 0, posts_lus: 10, dernier_post: "2026-11-20T10:00:00Z" }))
      .toContain("aucun post sur TikTok cette semaine (dernier : 2026-11-20) · 10 lus");
    expect(resumePreuve(null)).toBeNull();
  });
});
