import { describe, expect, it } from "vitest";

import { localeDate } from "./localeDate";

describe("localeDate", () => {
  it("l'anglais passe au format britannique : le jour avant le mois", () => {
    expect(localeDate("en")).toBe("en-GB");
    expect(localeDate("en-US")).toBe("en-GB");
    expect(new Date("2026-10-22T12:00:00Z").toLocaleDateString(localeDate("en"), { timeZone: "UTC" })).toBe("22/10/2026");
  });

  it("08/12 : langues des écrans posteur Mellow (serbe latin, portugais du Brésil, bokmål)", () => {
    expect(localeDate("sr")).toBe("sr-Latn");
    expect(localeDate("pt")).toBe("pt-BR");
    expect(localeDate("no")).toBe("nb");
    expect(localeDate("hu")).toBe("hu");
    expect(new Date("2026-12-07T12:00:00Z").toLocaleDateString(localeDate("sr"), { month: "long", timeZone: "UTC" })).toBe("decembar");
  });

  it("le français ne change pas", () => {
    expect(localeDate("fr")).toBe("fr");
    expect(new Date("2026-10-22T12:00:00Z").toLocaleDateString(localeDate("fr"), { timeZone: "UTC" })).toBe("22/10/2026");
  });
});
