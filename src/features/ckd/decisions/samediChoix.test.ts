import { describe, expect, it } from "vitest";

import { choixPropose, raisonComplete, texteRaison } from "./samediChoix";
import type { EvaluationCompte, Proposition } from "./statutCompte";

const evaluation = (proposition: Proposition) => ({ proposition }) as EvaluationCompte;

describe("choixPropose", () => {
  it("reprend Kill, Double et Recreate", () => {
    expect(choixPropose(evaluation("kill"))).toBe("kill");
    expect(choixPropose(evaluation("double"))).toBe("double");
    expect(choixPropose(evaluation("recreate"))).toBe("recreate");
  });

  it("met tout le reste sur Keep (Je réponds compris)", () => {
    expect(choixPropose(evaluation("keep"))).toBe("keep");
    expect(choixPropose(evaluation("repondre"))).toBe("keep");
    expect(choixPropose(evaluation("reporter"))).toBe("keep");
  });
});

describe("texteRaison", () => {
  const libelle = (c: string) => `[${c}]`;

  it("met la raison en clair, suivie du détail", () => {
    expect(texteRaison({ code: "fraude", detail: "  faux liens  " }, libelle)).toBe("[fraude] : faux liens");
  });

  it("sans détail, la raison seule ; sans raison, rien", () => {
    expect(texteRaison({ code: "zero_post", detail: " " }, libelle)).toBe("[zero_post]");
    expect(texteRaison({ code: "", detail: "un détail" }, libelle)).toBe("");
    expect(texteRaison(undefined, libelle)).toBe("");
  });
});

describe("raisonComplete", () => {
  it("demande une raison, et un détail pour « autre »", () => {
    expect(raisonComplete(undefined)).toBe(false);
    expect(raisonComplete({ code: "", detail: "x" })).toBe(false);
    expect(raisonComplete({ code: "fraude", detail: "" })).toBe(true);
    expect(raisonComplete({ code: "autre", detail: "  " })).toBe(false);
    expect(raisonComplete({ code: "autre", detail: "il a disparu" })).toBe(true);
  });
});
