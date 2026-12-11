import { describe, expect, it } from "vitest";

import { COMME_IMPORT, groupesImport, nombrePris, SANS_LABEL } from "./importParCompte";

describe("l'ajout de comptes réglé compte par compte (08/12)", () => {
  const importe = { carte: "bloc-sophia", apps: ["sophia"] };

  it("sans réglage : tous les comptes suivent l'import, en un seul groupe", () => {
    expect(groupesImport(["a", "b"], {}, importe)).toEqual([{ carte: "bloc-sophia", apps: ["sophia"], handles: ["a", "b"] }]);
  });

  it("un compte écarté n'est pas ajouté ; une app et un label propres font leur groupe", () => {
    const g = groupesImport(["a", "b", "c", "d"], {
      b: { prendre: false, app: COMME_IMPORT, carte: COMME_IMPORT },
      c: { prendre: true, app: "calyra", carte: "bloc-calyra" },
      d: { prendre: true, app: COMME_IMPORT, carte: SANS_LABEL },
    }, importe);
    expect(g).toEqual([
      { carte: "bloc-sophia", apps: ["sophia"], handles: ["a"] },
      { carte: "bloc-calyra", apps: ["calyra"], handles: ["c"] },
      { carte: "", apps: ["sophia"], handles: ["d"] },
    ]);
    expect(nombrePris(["a", "b", "c", "d"], { b: { prendre: false, app: COMME_IMPORT, carte: COMME_IMPORT } })).toBe(3);
  });

  it("deux comptes au même réglage partagent un groupe ; un import sans app laisse les apps du label", () => {
    const g = groupesImport(["a", "b"], {
      a: { prendre: true, app: "artura", carte: "x" },
      b: { prendre: true, app: "artura", carte: "x" },
    }, { carte: "", apps: [] });
    expect(g).toEqual([{ carte: "x", apps: ["artura"], handles: ["a", "b"] }]);
    expect(groupesImport(["a"], {}, { carte: "", apps: [] })).toEqual([{ carte: "", apps: [], handles: ["a"] }]);
  });
});
