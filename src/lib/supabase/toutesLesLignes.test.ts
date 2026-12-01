import { describe, expect, it } from "vitest";

import { parPaquets, toutesLesLignes, valeursDistinctesDecroissantes } from "./toutesLesLignes";

describe("toutesLesLignes (lib)", () => {
  it("relit jusqu'à une page incomplète, comme la base qui rend 1 000 lignes au plus", async () => {
    const base = Array.from({ length: 1108 }, (_, i) => i);
    const lignes = await toutesLesLignes(async (de, a) => ({ data: base.slice(de, Math.min(a + 1, de + 1000)), error: null }));
    expect(lignes).toHaveLength(1108);
  });
});

describe("parPaquets", () => {
  it("découpe en paquets de la taille donnée, le dernier plus court", () => {
    expect(parPaquets([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(parPaquets([], 100)).toEqual([]);
  });
});

describe("valeursDistinctesDecroissantes", () => {
  const jours = ["2026-11-30", "2026-11-29", "2026-11-27", "2026-11-01"];
  const lire = (borne: string | null) =>
    Promise.resolve({ data: jours.find((j) => borne === null || j < borne) ?? null, error: null });

  it("rend chaque valeur une fois, de la plus récente à la plus ancienne", async () => {
    expect(await valeursDistinctesDecroissantes(lire, 90)).toEqual(jours);
  });

  it("s'arrête au plafond", async () => {
    expect(await valeursDistinctesDecroissantes(lire, 2)).toEqual(["2026-11-30", "2026-11-29"]);
  });

  it("s'arrête si la base rend une valeur qui ne descend pas (pas de boucle infinie)", async () => {
    const appels: Array<string | null> = [];
    const valeurs = await valeursDistinctesDecroissantes((borne) => {
      appels.push(borne);
      return Promise.resolve({ data: "2026-11-30", error: null });
    }, 90);
    expect(valeurs).toEqual(["2026-11-30"]);
    expect(appels).toHaveLength(2);
  });

  it("remonte l'erreur", async () => {
    await expect(
      valeursDistinctesDecroissantes(() => Promise.resolve({ data: null, error: new Error("boom") }), 5),
    ).rejects.toThrow("boom");
  });
});
