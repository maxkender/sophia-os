import { describe, expect, it } from "vitest";

import { messageErreur, nomPersonne, ongletDuJour } from "./outils";

describe("ongletDuJour", () => {
  it("ouvre Thursday le jeudi et le vendredi (Paris), sauf si le jeudi est fait", () => {
    expect(ongletDuJour(new Date("2026-11-26T10:00:00Z"))).toBe("jeudi");
    expect(ongletDuJour(new Date("2026-11-27T10:00:00Z"))).toBe("jeudi");
    expect(ongletDuJour(new Date("2026-11-26T10:00:00Z"), true)).toBe("samedi");
  });

  it("ouvre Sunday le dimanche et Saturday les autres jours", () => {
    expect(ongletDuJour(new Date("2026-11-29T10:00:00Z"))).toBe("dimanche");
    expect(ongletDuJour(new Date("2026-11-28T10:00:00Z"))).toBe("samedi");
    expect(ongletDuJour(new Date("2026-11-30T10:00:00Z"))).toBe("samedi");
  });

  it("compte le jour à Paris : mercredi 23:30 UTC est déjà jeudi", () => {
    expect(ongletDuJour(new Date("2026-11-25T23:30:00Z"))).toBe("jeudi");
  });
});

describe("messageErreur", () => {
  it("lit le message d'une Error, d'un objet avec message, sinon le texte", () => {
    expect(messageErreur(new Error("boum"))).toBe("boum");
    expect(messageErreur({ message: "refusé", code: "42501" })).toBe("refusé");
    expect(messageErreur("simple")).toBe("simple");
    expect(messageErreur(null)).toBe("null");
  });
});

describe("nomPersonne", () => {
  it("joint prénom et nom, sans les vides", () => {
    expect(nomPersonne({ id: "1", prenom: "Lucia", nom: "M.", zone_recrutement: null })).toBe("Lucia M.");
    expect(nomPersonne({ id: "1", prenom: "Lucia", nom: null, zone_recrutement: null })).toBe("Lucia");
    expect(nomPersonne(undefined)).toBe("");
  });
});
