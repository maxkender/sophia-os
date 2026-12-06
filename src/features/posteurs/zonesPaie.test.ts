import { describe, expect, it } from "vitest";

import {
  comparerPerf,
  mediane,
  paysPaie,
  regrouperParZonePaie,
  resumer,
  SANS_PAYS,
  SANS_ZONE,
  tagsPresents,
  vuesCourtes,
  type PerfPosteur,
} from "./zonesPaie";

const ZONES = {
  tarifs: new Map([["A", 14], ["B", 10], ["C", 7], ["US", 30]]),
  zoneDuPays: new Map([["FR", "A"], ["ES", "B"], ["TR", "C"], ["RO", "C"], ["US", "US"]]),
};

describe("paysPaie", () => {
  it("le plus ancien compte perso qui a un pays, comme paie_pays_posteur", () => {
    expect(
      paysPaie([
        { pays: "tr", type_compte: "perso", created_at: "2026-11-01" },
        { pays: "FR", type_compte: "perso", created_at: "2026-10-01" },
        { pays: "US", type_compte: "cm", created_at: "2026-09-01" },
        { pays: null, type_compte: "perso", created_at: "2026-08-01" },
      ]),
    ).toBe("FR");
  });
  it("sans date : le dernier de la liste (l'OS liste du plus récent au plus ancien)", () => {
    expect(paysPaie([{ pays: "TR", type_compte: "perso" }, { pays: "es", type_compte: "perso" }])).toBe("ES");
  });
  it("aucun compte perso avec un pays : null", () => {
    expect(paysPaie([])).toBeNull();
    expect(paysPaie([{ pays: "FR", type_compte: "cm" }])).toBeNull();
  });
});

describe("regrouperParZonePaie", () => {
  const pays: Record<string, string | null> = { a: "FR", b: "TR", c: "RO", d: "TR", e: "DE", f: null, g: "US" };
  const groupes = regrouperParZonePaie(Object.keys(pays), (id) => pays[id]!, ZONES, (l) => [...l].sort());

  it("A, B?, C, US, puis Sans zone ; seules les zones qui ont des posteurs", () => {
    expect(groupes.map((g) => g.zone)).toEqual(["A", "C", "US", SANS_ZONE]);
    expect(groupes.map((g) => g.tarif)).toEqual([14, 7, 30, null]);
  });
  it("dans une zone, les pays les plus fournis d'abord ; « pays à renseigner » en dernier", () => {
    const c = groupes.find((g) => g.zone === "C")!;
    expect(c.pays.map((p) => [p.pays, p.membres])).toEqual([["TR", ["b", "d"]], ["RO", ["c"]]]);
    expect(c.membres).toEqual(["b", "d", "c"]);
    const sans = groupes.find((g) => g.zone === SANS_ZONE)!;
    expect(sans.pays.map((p) => p.pays)).toEqual(["DE", SANS_PAYS]);
  });
});

describe("classement et résumés", () => {
  const p = (vues28: number, mediane28: number | null, posts7 = 1): PerfPosteur => ({ vues28, mediane28, posts7 });
  it("du meilleur au pire : vues 28 j, puis médiane ; sans mesure en dernier", () => {
    const liste = [null, p(100, 10), p(5_000, 1), p(5_000, 900)];
    expect([...liste].sort(comparerPerf)).toEqual([p(5_000, 900), p(5_000, 1), p(100, 10), null]);
  });
  it("résumé d'un groupe : actifs sur 7 j, total et médiane des vues par posteur", () => {
    const perfs: Record<string, PerfPosteur | null> = { x: p(10, 1, 0), y: p(30, 2, 3), z: p(1_000, 5, 1), w: null };
    expect(resumer(["x", "y", "z", "w"], (id) => perfs[id])).toEqual({ n: 4, actifs: 2, vues28: 1_040, medianeVues28: 30 });
    expect(mediane([])).toBeNull();
    expect(mediane([1, 3])).toBe(2);
  });
  it("vues en court", () => {
    expect([vuesCourtes(null), vuesCourtes(950), vuesCourtes(1_234), vuesCourtes(52_000), vuesCourtes(2_500_000)]).toEqual([
      "–",
      "950",
      "1.2k",
      "52k",
      "2.5M",
    ]);
  });
  it("tags présents : sans doublon, triés, limités aux posteurs donnés", () => {
    const tags = new Map([["a", ["équipe maximilien kender"]], ["b", ["équipe maximilien kender", " "]], ["c", ["autre"]]]);
    expect(tagsPresents(tags)).toEqual(["autre", "équipe maximilien kender"]);
    expect(tagsPresents(tags, ["a", "b"])).toEqual(["équipe maximilien kender"]);
    expect(tagsPresents(new Map())).toEqual([]);
  });
});
