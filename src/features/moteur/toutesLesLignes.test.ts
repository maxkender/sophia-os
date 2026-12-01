import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ supabase: {} }));

import { toutesLesLignes } from "./api";

describe("toutesLesLignes", () => {
  it("lit page par page jusqu'à une page incomplète (plus de 1 000 lignes)", async () => {
    const base = Array.from({ length: 2345 }, (_, i) => i);
    const appels: Array<[number, number]> = [];
    const lignes = await toutesLesLignes(async (de, a) => {
      appels.push([de, a]);
      return { data: base.slice(de, a + 1), error: null };
    });
    expect(lignes).toEqual(base);
    expect(appels).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it("une page exactement pleine demande la suivante, vide", async () => {
    const lignes = await toutesLesLignes(async (de) => ({ data: de === 0 ? [1, 2] : [], error: null }), 2);
    expect(lignes).toEqual([1, 2]);
  });

  it("remonte l'erreur au lieu de rendre une liste tronquée", async () => {
    await expect(toutesLesLignes(async () => ({ data: null, error: new Error("boom") }))).rejects.toThrow("boom");
  });
});
