import { beforeAll, describe, expect, it } from "vitest";

import i18n from "@/locales";

import { manqueSetup, texteAvantPremierPost } from "./avantPremierPost";

const base = { pret: false, abonnements: 0, existe: true, warmup_started_at: "2026-11-28T10:00:00Z" };
const t = (cle: string, o?: Record<string, unknown>) => i18n.t(cle, o);

describe("04/12 : l'avertissement du 1er post (ce qui manque → le texte)", () => {
  beforeAll(async () => {
    await i18n.changeLanguage("en");
  });

  it("prêt (compte_pret, déclaration validée comprise) : rien", () => {
    expect(manqueSetup({ ...base, pret: true, abonnements: 1 })).toBeNull();
    expect(manqueSetup(null)).toBeNull();
    expect(manqueSetup(undefined)).toBeNull();
  });

  it("follows sous 5 : X = 5 − follows, puis les 5 minutes", () => {
    expect(manqueSetup({ ...base, abonnements: 2 })).toEqual({ follows: 3 });
    expect(texteAvantPremierPost({ follows: 3 }, t)).toBe(
      "You have not finished yet: you need to follow 3 more people, then scroll and repost for just 5 minutes before posting.",
    );
    expect(texteAvantPremierPost(manqueSetup({ ...base, abonnements: 4 })!, t)).toBe(
      "You have not finished yet: you need to follow 1 more person, then scroll and repost for just 5 minutes before posting.",
    );
    // Aucun follow et Start warmup pas cliqué : les deux.
    expect(manqueSetup({ ...base, warmup_started_at: null })).toEqual({ follows: 5 });
  });

  it("Start warmup pas cliqué, follows inconnus : seulement les 5 minutes (jamais de follows inventés)", () => {
    const m = manqueSetup({ ...base, warmup_started_at: null, existe: null, abonnements: null });
    expect(m).toEqual({ follows: 0 });
    expect(texteAvantPremierPost(m!, t)).toBe("You have not finished yet: scroll and repost for just 5 minutes before posting.");
    // Compte pas trouvé : les follows lus ne comptent pas.
    expect(manqueSetup({ ...base, warmup_started_at: null, existe: false, abonnements: 0 })).toEqual({ follows: 0 });
  });

  it("Start warmup cliqué, 5 follows ou relevé illisible : rien (on ne parle que de ce qui manque vraiment)", () => {
    expect(manqueSetup({ ...base, abonnements: 5 })).toBeNull();
    expect(manqueSetup({ ...base, abonnements: 12 })).toBeNull();
    expect(manqueSetup({ ...base, existe: null, abonnements: null })).toBeNull();
  });
});
