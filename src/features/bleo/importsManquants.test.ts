import { describe, expect, it } from "vitest";

import type { LabelImportsManquants } from "./api";
import {
  bilanImports,
  dureeTests,
  enListe,
  fourchetteSemaines,
  groupeImports,
  grouperImports,
  motifPrincipal,
  motifsRefus,
} from "./importsManquants";

function label(p: Partial<LabelImportsManquants>): LabelImportsManquants {
  return {
    label_id: p.label ?? "l",
    label: "l",
    slug: "l",
    creneaux: 50,
    tests: 0,
    recolte: 20,
    gagnant_servi: 20,
    non_gagnant: 5,
    capacite: 10,
    utilise: 0,
    tests_au_dela: 0,
    age_max: 30,
    rythme: 10,
    imports: 0,
    imports_frais: 0,
    podz: 0,
    tests_restants: 0,
    tests_servis: 0,
    jours: 0,
    sources_actives: 3,
    candidats: 0,
    recus_14j: 0,
    acceptes_14j: 0,
    refuses_14j: 0,
    refus: { note: 0, sticker: 0, slides: 0, pertinence: 0, nettoyage: 0, autre: 0 },
    dernier_import: null,
    ...p,
  };
}

describe("groupeImports", () => {
  it("à sec sous un jour de tests, bientôt sous 8 jours, sinon les autres", () => {
    expect(groupeImports(label({ jours: 0 }))).toBe("aSec");
    expect(groupeImports(label({ jours: 0.7 }))).toBe("aSec");
    expect(groupeImports(label({ jours: 1 }))).toBe("bientot");
    expect(groupeImports(label({ jours: 7.5 }))).toBe("bientot");
    expect(groupeImports(label({ jours: 8 }))).toBe("autres");
    expect(groupeImports(label({ jours: 37.7 }))).toBe("autres");
  });
});

describe("grouperImports", () => {
  it("met les plus grandes places à sec d'abord, et les plus courts d'abord ailleurs", () => {
    const g = grouperImports([
      label({ label: "History", jours: 37.7 }),
      label({ label: "clean_study", jours: 0.7, capacite: 12 }),
      label({ label: "adhd", jours: 4.6 }),
      label({ label: "alpha_male", jours: 0.1, capacite: 38 }),
      label({ label: "art_analyse", jours: 10.6 }),
      label({ label: "weight_loss_girl", jours: 2.6 }),
      label({ label: "smart_girl", jours: 0.1, capacite: 35 }),
    ]);
    expect(g.aSec.map((l) => l.label)).toEqual(["alpha_male", "smart_girl", "clean_study"]);
    expect(g.bientot.map((l) => l.label)).toEqual(["weight_loss_girl", "adhd"]);
    expect(g.autres.map((l) => l.label)).toEqual(["art_analyse", "History"]);
  });
});

describe("motifsRefus", () => {
  it("additionne les labels, trie du plus fréquent et laisse les zéros", () => {
    const m = motifsRefus([
      label({ refus: { note: 268, sticker: 2, slides: 31, pertinence: 0, nettoyage: 0, autre: 0 } }),
      label({ refus: { note: 95, sticker: 132, slides: 6, pertinence: 0, nettoyage: 0, autre: 0 } }),
    ]);
    expect(m).toEqual([
      { motif: "note", n: 363 },
      { motif: "sticker", n: 134 },
      { motif: "slides", n: 37 },
    ]);
  });

  it("garde l'ordre des motifs à égalité", () => {
    const m = motifsRefus([label({ refus: { note: 0, sticker: 4, slides: 0, pertinence: 4, nettoyage: 0, autre: 4 } })]);
    expect(m.map((x) => x.motif)).toEqual(["sticker", "pertinence", "autre"]);
  });

  it("ne casse pas sans refus", () => {
    expect(motifPrincipal(label({}))).toBeNull();
    expect(motifPrincipal(label({ refus: { note: 1, sticker: 3, slides: 0, pertinence: 0, nettoyage: 0, autre: 0 } }))).toEqual({
      motif: "sticker",
      n: 3,
    });
  });
});

describe("bilanImports", () => {
  it("fait les totaux du groupe et la part refusée", () => {
    const b = bilanImports([
      label({ capacite: 38, utilise: 0, recus_14j: 6, refuses_14j: 5, sources_actives: 11, candidats: 4, recolte: 83, gagnant_servi: 65 }),
      label({ capacite: 21, utilise: 4, tests: 4, recus_14j: 34, refuses_14j: 13, sources_actives: 12, recolte: 45, gagnant_servi: 27 }),
    ]);
    expect(b).toMatchObject({ labels: 2, places: 59, utilisees: 4, tests: 4, recolte: 128, gagnantServi: 92, recus: 40, refuses: 18 });
    expect(b.partRefusee).toBeCloseTo(0.45);
    expect(b.sourcesActives).toBe(23);
    expect(b.candidats).toBe(4);
  });

  it("n'invente pas de part sans post reçu", () => {
    expect(bilanImports([label({})]).partRefusee).toBeNull();
    expect(bilanImports([]).places).toBe(0);
  });
});

describe("dureeTests", () => {
  it("dit des jours sous une semaine, des semaines au-delà", () => {
    expect(dureeTests(2.6)).toEqual({ unite: "jours", n: 3 });
    expect(dureeTests(4.6)).toEqual({ unite: "jours", n: 5 });
    expect(dureeTests(1.2)).toEqual({ unite: "jours", n: 1 });
    expect(dureeTests(7.2)).toEqual({ unite: "semaines", n: 1 });
    expect(dureeTests(10.6)).toEqual({ unite: "semaines", n: 2 });
    expect(dureeTests(37.7)).toEqual({ unite: "semaines", n: 5 });
  });
});

describe("fourchetteSemaines", () => {
  it("donne la plus courte et la plus longue", () => {
    expect(fourchetteSemaines([label({ jours: 10.6 }), label({ jours: 37.7 }), label({ jours: 13 })])).toEqual({ min: 2, max: 5 });
    expect(fourchetteSemaines([])).toBeNull();
  });
});

describe("enListe", () => {
  it("lie les noms comme une phrase", () => {
    expect(enListe([], "et")).toBe("");
    expect(enListe(["adhd"], "et")).toBe("adhd");
    expect(enListe(["adhd", "RH"], "et")).toBe("adhd et RH");
    expect(enListe(["a", "b", "c"], "and")).toBe("a, b and c");
  });
});
