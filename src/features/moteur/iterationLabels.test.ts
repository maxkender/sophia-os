import { describe, expect, it } from "vitest";

import { actionAngle, basculerLabel, bornerParLabel, creerFile, MAX_PAR_LABEL } from "./iterationLabels";

describe("iterationLabels", () => {
  it("coche et décoche les labels dans l'ordre, sans dépasser le maximum", () => {
    expect(basculerLabel([], "a")).toEqual(["a"]);
    expect(basculerLabel(["a", "b"], "a")).toEqual(["b"]);
    expect(basculerLabel(["a", "b"], "c", 2)).toEqual(["a", "b"]);
    // Sans plafond par défaut.
    expect(basculerLabel(["a", "b", "c", "d", "e", "f"], "g")).toHaveLength(7);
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

  it("la file ne lance que `max` tâches à la fois, dans l'ordre", async () => {
    const executer = creerFile(2);
    const ordre: string[] = [];
    const attentes: string[] = [];
    const fins: Record<string, () => void> = {};
    const tache = (id: string) => () =>
      new Promise<string>((r) => {
        ordre.push(id);
        fins[id] = () => r(id);
      });
    const p = ["a", "b", "c", "d"].map((id) => executer(tache(id), () => attentes.push(id)));
    await Promise.resolve();
    expect(ordre).toEqual(["a", "b"]);
    expect(attentes).toEqual(["c", "d"]);
    fins.a();
    await p[0];
    await new Promise((r) => setTimeout(r, 0));
    expect(ordre).toEqual(["a", "b", "c"]);
    fins.b();
    fins.c();
    await new Promise((r) => setTimeout(r, 0));
    fins.d();
    expect(await Promise.all(p)).toEqual(["a", "b", "c", "d"]);
  });
});
