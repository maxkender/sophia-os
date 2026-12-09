// apps/join (09/12, Max) : le pays du visiteur pour sa paie sur l'accueil, seulement par le lien (?pays=, ?country=) ;
// jamais deviné par la langue du navigateur.
import { describe, expect, it } from "vitest";

import { paysDe } from "../../apps/join/src/paysConnu";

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
});
