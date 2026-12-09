// apps/join (09/12, Max) : le pays du visiteur pour sa paie sur l'accueil, sans service externe : le lien (?pays=,
// ?country=), sinon la région de la langue du navigateur.
import { describe, expect, it } from "vitest";

import { paysDe } from "../../apps/join/src/paysConnu";

describe("pays connu de apps/join", () => {
  it("prend le pays du lien d'abord", () => {
    expect(paysDe("?pays=gb", ["fr-FR"])).toBe("GB");
    expect(paysDe("?lang=es&country=MX", ["en-US"])).toBe("MX");
  });

  it("ignore un pays mal écrit et prend alors la région du navigateur", () => {
    expect(paysDe("?pays=france", ["fr-FR"])).toBe("FR");
    expect(paysDe("", ["fr", "en-GB"])).toBe("GB");
    expect(paysDe("", ["es-419", "pt_BR"])).toBe("BR");
  });

  it("ne devine rien sans pays", () => {
    expect(paysDe("", ["fr", "en"])).toBe("");
    expect(paysDe("", [])).toBe("");
  });
});
