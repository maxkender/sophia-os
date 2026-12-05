import { describe, expect, it } from "vitest";

import { doitReporterLundi, jourLocal } from "./lundiSansTiktok";

// Lundi 7 décembre 2026, 10:00 à Paris.
const LUNDI_MATIN = new Date("2026-12-07T09:00:00Z");
const base = { cohorteLundi: "2026-12-07", pays: "FR", warmupStartedAt: null, canalPaie: "upwork", aPublie: false };

describe("04/12 : connecté le lundi sans compte TikTok installé → lundi suivant", () => {
  it("lundi de sa cohorte, Start warmup jamais cliqué : reporté", () => {
    expect(doitReporterLundi(base, LUNDI_MATIN)).toBe(true);
  });

  it("compte TikTok trouvé (sans Start warmup) : pas de report ; introuvable ou inconnu : la base tranche", () => {
    expect(doitReporterLundi({ ...base, compteExiste: true }, LUNDI_MATIN)).toBe(false);
    expect(doitReporterLundi({ ...base, compteExiste: false }, LUNDI_MATIN)).toBe(true);
    expect(doitReporterLundi({ ...base, compteExiste: null }, LUNDI_MATIN)).toBe(true);
  });

  it("compte installé (Start warmup cliqué) ou déjà un post publié : rien", () => {
    expect(doitReporterLundi({ ...base, warmupStartedAt: "2026-12-05T10:00:00Z" }, LUNDI_MATIN)).toBe(false);
    expect(doitReporterLundi({ ...base, aPublie: true }, LUNDI_MATIN)).toBe(false);
  });

  it("pas le lundi de sa cohorte : rien (dimanche, mardi, autre cohorte, pas de cohorte)", () => {
    expect(doitReporterLundi(base, new Date("2026-12-06T12:00:00Z"))).toBe(false);
    expect(doitReporterLundi(base, new Date("2026-12-08T09:00:00Z"))).toBe(false);
    expect(doitReporterLundi({ ...base, cohorteLundi: "2026-12-14" }, LUNDI_MATIN)).toBe(false);
    expect(doitReporterLundi({ ...base, cohorteLundi: null }, LUNDI_MATIN)).toBe(false);
  });

  it("Ruul et Mellow : leur propre parcours, jamais ici", () => {
    expect(doitReporterLundi({ ...base, canalPaie: "ruul" }, LUNDI_MATIN)).toBe(false);
    expect(doitReporterLundi({ ...base, canalPaie: "mellow" }, LUNDI_MATIN)).toBe(false);
  });

  it("le lundi à l'heure de son pays : aux États-Unis, lundi 01:00 à Paris est encore dimanche", () => {
    const lundi1hParis = new Date("2026-12-07T00:00:00Z");
    expect(jourLocal(lundi1hParis, "US")).toBe("2026-12-06");
    expect(doitReporterLundi({ ...base, pays: "US" }, lundi1hParis)).toBe(false);
    expect(doitReporterLundi({ ...base, pays: "US" }, new Date("2026-12-07T20:00:00Z"))).toBe(true);
    // Sans pays : le défaut existant (Honolulu), comme fuseau_pays en base.
    expect(jourLocal(lundi1hParis, null)).toBe("2026-12-06");
    expect(jourLocal(new Date("2026-12-07T12:00:00Z"), null)).toBe("2026-12-07");
  });
});
