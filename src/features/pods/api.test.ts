import { describe, expect, it } from "vitest";

import {
  autonomieMin,
  echeanceAutoValidation,
  ligneRemakes,
  nomApplication,
  parPod,
  partSurPeriode,
  variantesDeck,
  type AutonomiePod,
  type Livraison,
} from "./api";

const liv = (id: string, pod: string) => ({ id, pod }) as Livraison;

describe("parPod", () => {
  it("groupe par pod, dans l'ordre des pods connus, inconnus à la fin", () => {
    const g = parPod([{ slug: "page_blanche" }, { slug: "originaux" }], [liv("1", "inconnu"), liv("2", "page_blanche"), liv("3", "page_blanche")]);
    expect([...g.keys()]).toEqual(["page_blanche", "originaux", "inconnu"]);
    expect(g.get("page_blanche")!.map((l) => l.id)).toEqual(["2", "3"]);
    expect(g.get("originaux")).toEqual([]);
  });
});

describe("variantesDeck", () => {
  const slide = (position: number, position_sophia = false) => ({ position, media_id: `m${position}`, url: `u${position}`, position_sophia });
  it("deck Sophia seul : une seule version, Sophia", () => {
    const l = { decks: { fr: { hashtags: "#a", slides: [slide(1), slide(2, true)] } } } as unknown as Livraison;
    expect(variantesDeck(l, "fr").map((v) => v.cle)).toEqual(["sophia"]);
  });
  it("Sophia + variante UnSwipe : les deux, Sophia d'abord", () => {
    const l = {
      decks: { fr: { hashtags: "#a", slides: [slide(1), slide(2, true)] } },
      decks_applications: { unswipe: { fr: { slides: [slide(1), slide(2, true)] } } },
    } as unknown as Livraison;
    expect(variantesDeck(l, "fr").map((v) => [v.cle, v.hashtags])).toEqual([["sophia", "#a"], ["unswipe", "#a"]]);
  });
  it("label hors Sophia (pod 6) : seulement la version de l'application", () => {
    const l = {
      decks: { en: { hashtags: "#b", slides: [slide(1), slide(2)] } },
      decks_applications: { unswipe: { en: { hashtags: "#u", slides: [slide(1), slide(2, true)] } } },
    } as unknown as Livraison;
    const v = variantesDeck(l, "en");
    expect(v.map((x) => x.cle)).toEqual(["unswipe"]);
    expect(v[0].hashtags).toBe("#u");
    expect(v[0].slides[1].position_sophia).toBe(true);
    // Une langue absente : rien à montrer.
    expect(variantesDeck(l, "de")).toEqual([]);
  });
  it("label hors Sophia de plusieurs applications (Atala + Artura) : une version par application, chacune SA slide", () => {
    const l = {
      decks: { en: { hashtags: "#b", slides: [slide(1), slide(2), slide(3)] } },
      decks_applications: {
        atala: { en: { hashtags: "#b", slides: [slide(1), slide(2, true), slide(3)] } },
        artura: { en: { hashtags: "#b", slides: [slide(1), slide(2), slide(3, true)] } },
      },
    } as unknown as Livraison;
    const v = variantesDeck(l, "en");
    expect(v.map((x) => x.cle)).toEqual(["atala", "artura"]);
    expect(v.map((x) => x.slides.filter((s) => s.position_sophia).map((s) => s.position))).toEqual([[2], [3]]);
  });
  it("nomApplication : nom connu, sinon le slug", () => {
    expect(nomApplication("unswipe")).toBe("UnSwipe");
    expect(nomApplication("autre")).toBe("autre");
  });
});

describe("echeanceAutoValidation", () => {
  it("dépôt + délai du podz", () => {
    expect(echeanceAutoValidation("2026-10-21T06:30:00.000Z", 12)?.toISOString()).toBe("2026-10-21T18:30:00.000Z");
  });
  it("sans date de dépôt ou sans délai : pas d'échéance", () => {
    expect(echeanceAutoValidation(null, 12)).toBeNull();
    expect(echeanceAutoValidation("pas une date", 12)).toBeNull();
    expect(echeanceAutoValidation("2026-10-21T06:30:00.000Z", 0)).toBeNull();
  });
});

describe("partSurPeriode", () => {
  it("posts des podz sur posts publiés, au dixième", () => {
    expect(partSurPeriode([{ publies: 300, publies_pods: 24 }, { publies: 442, publies_pods: 40 }])).toBe(8.6);
  });
  it("rien de publié : pas de part", () => {
    expect(partSurPeriode([])).toBeNull();
    expect(partSurPeriode([{ publies: 0, publies_pods: 0 }])).toBeNull();
  });
});

describe("autonomieMin", () => {
  const a = (application: string, jours: number | null): AutonomiePod => ({
    application,
    a_publier: 10,
    par_jour: 1,
    jours,
    reserve_label_jours: null,
  });
  it("l'application la plus courte, en ignorant celles sans rythme", () => {
    expect(autonomieMin([a("sophia", 9.8), a("unswipe", 3.4), a("micabo", null)])?.application).toBe("unswipe");
  });
  it("rien de mesuré : null", () => {
    expect(autonomieMin([])).toBeNull();
    expect(autonomieMin([a("sophia", null)])).toBeNull();
  });
});

describe("ligneRemakes", () => {
  it("lit une ligne de podz_remakes : les numeric en nombres", () => {
    const r = ligneRemakes({
      pod: "remakes_fathom",
      voie: 2,
      modeles: ["fathom0g"],
      prouves: 42,
      refaits: 37,
      importes: "0",
      ecartes: "0",
      restants: 5,
      restants_recents: 2,
      restants_50k: 0,
      par_jour: "2.5",
      jours_restants: "2.0",
      etat: "alerte",
      message: "plus que 5 post(s) prouvé(s) du compte modèle à refaire",
      besoin_par_jour: null,
      besoin_raison: null,
    });
    expect(r).toEqual({
      pod: "remakes_fathom",
      voie: 2,
      modeles: ["fathom0g"],
      prouves: 42,
      refaits: 37,
      importes: 0,
      ecartes: 0,
      restants: 5,
      restants_recents: 2,
      restants_50k: 0,
      par_jour: 2.5,
      jours_restants: 2,
      etat: "alerte",
      message: "plus que 5 post(s) prouvé(s) du compte modèle à refaire",
      besoin_par_jour: null,
      besoin_raison: null,
    });
  });

  it("les manques : compteurs à zéro, rythme et besoin nuls, un état inconnu n'est pas deviné", () => {
    const r = ligneRemakes({ pod: "originaux_rh", voie: 1, modeles: null, etat: "autre_chose", message: "", besoin_par_jour: 0, besoin_raison: "pas de besoin" });
    expect(r).toMatchObject({ modeles: [], prouves: 0, importes: 0, ecartes: 0, restants: 0, par_jour: null, jours_restants: null, etat: null, message: null, besoin_par_jour: 0 });
  });
});
