import { describe, expect, it } from "vitest";

import {
  ANGLE_LONGUEUR_MAX,
  anglesTestCompares,
  groupesAnglesApplication,
  MAX_ANGLES_TEST,
  normaliserAngle,
} from "./angles";

const SOPHIA = "00000000-0000-4000-8000-000000000001";
const UNSWIPE = "00000000-0000-4000-8000-000000000003";

const LABELS = [
  { id: "w", nom: "weird_alpha", slug: "weird-alpha" },
  { id: "b", nom: "beau_smart_girl", slug: "beau-smart-girl" },
  { id: "h", nom: "hook", slug: "hook" },
  { id: "s", nom: "smart_girl", slug: "smart-girl" },
  { id: "z", nom: "zen", slug: "zen" },
];

// w : Sophia + Unswipe ; b : Unswipe ; h : système ; s : Sophia ; z : aucune ligne (sert Sophia).
const LIENS = [
  { label_id: "w", application_id: SOPHIA },
  { label_id: "w", application_id: UNSWIPE },
  { label_id: "b", application_id: UNSWIPE },
  { label_id: "h", application_id: UNSWIPE },
  { label_id: "s", application_id: SOPHIA },
];

const angle = (id: string, label_id: string, statut: string, minute: number, application_id = UNSWIPE) => ({
  id,
  label_id,
  application_id,
  texte: `angle ${id}`,
  statut,
  created_at: `2026-10-14T08:${String(minute).padStart(2, "0")}:00Z`,
});

describe("angles de placement", () => {
  it("bornes identiques à celles du moteur", () => {
    expect(ANGLE_LONGUEUR_MAX).toBe(2000);
    expect(MAX_ANGLES_TEST).toBe(4);
  });

  it("normaliserAngle : blancs de bord retirés, null = vide", () => {
    expect(normaliserAngle("  x \n")).toBe("x");
    expect(normaliserAngle(null)).toBe("");
    expect(normaliserAngle(undefined)).toBe("");
  });

  it("une carte par label qui sert l'application, système exclu, ceux qui servent d'abord puis par nom", () => {
    const g = groupesAnglesApplication(UNSWIPE, LABELS, LIENS, []);
    expect(g.map((x) => [x.nom, x.sert, x.actif, x.tests])).toEqual([
      ["beau_smart_girl", true, null, []],
      ["weird_alpha", true, null, []],
    ]);
  });

  it("Sophia : un label sans application cochée ne la sert pas (21/10)", () => {
    expect(groupesAnglesApplication(SOPHIA, LABELS, LIENS, []).map((x) => x.nom)).toEqual([
      "smart_girl",
      "weird_alpha",
    ]);
  });

  it("actif et tests rangés par paire, tests du plus ancien au plus récent, autres applications ignorées", () => {
    const angles = [
      angle("t2", "w", "test", 5),
      angle("a", "w", "actif", 1),
      angle("t1", "w", "test", 2),
      angle("sophia", "w", "test", 0, SOPHIA),
      angle("b1", "b", "test", 3),
    ];
    const [b, w] = groupesAnglesApplication(UNSWIPE, LABELS, LIENS, angles);
    expect(w.actif?.id).toBe("a");
    expect(w.tests.map((x) => x.id)).toEqual(["t1", "t2"]);
    expect(b.actif).toBeNull();
    expect(b.tests.map((x) => x.id)).toEqual(["b1"]);
  });

  it("un label qui ne sert plus l'application mais garde des angles : listé en dernier, marqué", () => {
    const g = groupesAnglesApplication(UNSWIPE, LABELS, LIENS, [angle("x", "s", "actif", 1)]);
    expect(g.map((x) => [x.nom, x.sert])).toEqual([
      ["beau_smart_girl", true],
      ["weird_alpha", true],
      ["smart_girl", false],
    ]);
    expect(g[2].actif?.id).toBe("x");
  });

  it("label inconnu ou système : jamais de carte, même avec des angles", () => {
    const g = groupesAnglesApplication(UNSWIPE, LABELS, LIENS, [angle("x", "inconnu", "test", 1), angle("y", "h", "actif", 2)]);
    expect(g.map((x) => x.nom)).toEqual(["beau_smart_girl", "weird_alpha"]);
  });

  it("anglesTestCompares : même règle que le moteur — sans copie de l'actif, sans doublon, les plus anciens d'abord", () => {
    const a = (id: string, texte: string) => ({ id, texte });
    const actif = a("actif", "insister sur le temps");
    const tests = [
      a("t1", " insister sur le temps "),
      a("t2", "montrer la fierté"),
      a("t3", "montrer la fierté"),
      a("t4", "b"),
      a("t5", "c"),
      a("t6", "d"),
      a("t7", "e"),
    ];
    const { compares, nonCompares } = anglesTestCompares(actif, tests);
    expect(compares.map((x) => x.id)).toEqual(["t2", "t4", "t5", "t6"]);
    expect(Object.fromEntries(nonCompares)).toEqual({ t1: "identique_actif", t3: "doublon", t7: "au_dela_max" });
    expect(anglesTestCompares(null, [a("x", "y")]).compares.map((x) => x.id)).toEqual(["x"]);
  });
});

describe("page Labels : « new » et « angles missing » (30/11)", () => {
  it("un label est neuf moins de 7 jours après sa création", async () => {
    const { estLabelNeuf } = await import("./angles");
    const maintenant = Date.parse("2026-11-30T12:00:00Z");
    expect(estLabelNeuf("2026-11-30T09:00:00Z", maintenant)).toBe(true);
    expect(estLabelNeuf("2026-11-23T12:00:01Z", maintenant)).toBe(true);
    expect(estLabelNeuf("2026-11-23T12:00:00Z", maintenant)).toBe(false);
    expect(estLabelNeuf(null, maintenant)).toBe(false);
    expect(estLabelNeuf("pas une date", maintenant)).toBe(false);
  });

  it("il manque un angle quand le label sert l'appli sans angle actif (sauf label manuel) ; slides finies : sans aucun angle", async () => {
    const { anglesManquants } = await import("./angles");
    const base = { labelId: "w", applicationId: SOPHIA, sert: true, manuel: false, slidesFinies: false, angles: [] as { label_id: string; application_id: string; statut: string }[] };
    expect(anglesManquants(base)).toBe(true);
    expect(anglesManquants({ ...base, angles: [{ label_id: "w", application_id: SOPHIA, statut: "actif" }] })).toBe(false);
    // Un angle en test, ou actif pour une autre appli ou un autre label, ne compte pas.
    expect(anglesManquants({ ...base, angles: [{ label_id: "w", application_id: SOPHIA, statut: "test" }] })).toBe(true);
    expect(anglesManquants({ ...base, angles: [{ label_id: "w", application_id: UNSWIPE, statut: "actif" }, { label_id: "b", application_id: SOPHIA, statut: "actif" }] })).toBe(true);
    expect(anglesManquants({ ...base, sert: false })).toBe(false);
    expect(anglesManquants({ ...base, applicationId: null })).toBe(false);
    expect(anglesManquants({ ...base, manuel: true })).toBe(false);
    // Podz à slides finies : il manque un angle tant qu'il n'en a aucun ; un angle à blanc (statut test) suffit.
    expect(anglesManquants({ ...base, slidesFinies: true })).toBe(true);
    expect(anglesManquants({ ...base, slidesFinies: true, angles: [{ label_id: "w", application_id: SOPHIA, statut: "test" }] })).toBe(false);
    expect(anglesManquants({ ...base, slidesFinies: true, angles: [{ label_id: "w", application_id: UNSWIPE, statut: "test" }] })).toBe(true);
  });
});
