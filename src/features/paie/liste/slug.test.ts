import { describe, expect, it } from "vitest";

import { slug } from "./slug";

describe("slug", () => {
  it("retire les accents, met en minuscules et remplace le reste par des tirets", () => {
    expect(slug("Équipe Brésil")).toBe("equipe-bresil");
    expect(slug("LATAM / Ops (2)")).toBe("latam-ops-2");
  });

  it("ne laisse pas de tiret au début ni à la fin", () => {
    expect(slug("  -- Zone Asie --  ")).toBe("zone-asie");
    expect(slug("sans-equipe")).toBe("sans-equipe");
  });
});
