import { describe, expect, it } from "vitest";

import { actionAngle, basculerLabel, bornerParLabel, MAX_PAR_LABEL } from "./iterationLabels";

describe("iterationLabels", () => {
  it("coche et décoche les labels dans l'ordre, sans dépasser le maximum", () => {
    expect(basculerLabel([], "a")).toEqual(["a"]);
    expect(basculerLabel(["a", "b"], "a")).toEqual(["b"]);
    expect(basculerLabel(["a", "b"], "c", 2)).toEqual(["a", "b"]);
  });

  it("borne le nombre de slideshows par label", () => {
    expect(bornerParLabel(0)).toBe(1);
    expect(bornerParLabel(99)).toBe(MAX_PAR_LABEL);
    expect(bornerParLabel(2.4)).toBe(2);
    expect(bornerParLabel(Number.NaN)).toBe(3);
  });

  it("enregistrer l'angle : modifier l'actif, en créer un, ou rien", () => {
    expect(actionAngle({ id: "x", texte: "ancien" }, "nouveau")).toEqual({ type: "modifier", id: "x" });
    expect(actionAngle(null, "nouveau")).toEqual({ type: "creer" });
    expect(actionAngle({ id: "x", texte: "même" }, " même ")).toEqual({ type: "rien" });
    expect(actionAngle(null, "  ")).toEqual({ type: "rien" });
  });
});
