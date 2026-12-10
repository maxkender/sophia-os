// apps/join (09/12, Max) : le pays du visiteur pour sa paie et (09/12 au soir) la langue du site : le lien (?pays=, ?country=),
// sinon le pays de son adresse IP lu par Vercel ; jamais deviné par la langue du navigateur.
import { describe, expect, it } from "vitest";

import { codePays, paysDe } from "../../apps/join/src/paysConnu";

describe("pays connu de apps/join", () => {
  it("prend le pays du lien", () => {
    expect(paysDe("?pays=gb")).toBe("GB");
    expect(paysDe("?lang=es&country=MX")).toBe("MX");
  });

  it("ne devine rien sans pays valable dans le lien", () => {
    expect(paysDe("?pays=france")).toBe("");
    expect(paysDe("?lang=en")).toBe("");
    expect(paysDe("")).toBe("");
  });

  it("ne garde du pays de l'adresse IP (api/pays.ts) qu'un code de 2 lettres", () => {
    expect(codePays("rs")).toBe("RS");
    expect(codePays(" GB ")).toBe("GB");
    expect(codePays("XYZ")).toBe("");
    expect(codePays(undefined)).toBe("");
    expect(codePays(null)).toBe("");
  });
});
