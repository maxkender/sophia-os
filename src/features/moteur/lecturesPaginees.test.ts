/**
 * 30/11 : la base rend 1 000 lignes au plus par requête. Ces lectures dépassaient ce plafond (comptes actifs,
 * slideshows d'un label, langues des slideshows listés, jours du banc de relecture…) et rendaient une liste
 * coupée sans erreur. Le faux client ci-dessous plafonne chaque réponse à 1 000 lignes comme la base.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

type Ligne = Record<string, unknown>;
type Appel = { methode: string; args: unknown[] };

const faux = vi.hoisted(() => {
  const PLAFOND = 1000;
  const tables: Record<string, Ligne[]> = {};
  const requetes: Array<{ table: string; appels: Appel[] }> = [];

  function executer(table: string, appels: Appel[]) {
    let lignes = [...(tables[table] ?? [])];
    let de = 0;
    let a = Infinity;
    let limite = Infinity;
    let unique = false;
    for (const { methode, args } of appels) {
      const [col, val] = args as [string, unknown];
      if (methode === "eq" && !col.includes(".")) lignes = lignes.filter((l) => l[col] === val);
      if (methode === "in") lignes = lignes.filter((l) => (val as unknown[]).includes(l[col]));
      if (methode === "lt") lignes = lignes.filter((l) => String(l[col]) < String(val));
      if (methode === "order" && (args[1] as { ascending?: boolean } | undefined)?.ascending === false) {
        lignes.sort((x, y) => String(y[col]).localeCompare(String(x[col])));
      }
      if (methode === "range") [de, a] = args as [number, number];
      if (methode === "limit") limite = args[0] as number;
      if (methode === "maybeSingle") unique = true;
    }
    const n = Math.min(PLAFOND, limite, a - de + 1);
    const page = lignes.slice(de, de + n);
    return { data: unique ? (page[0] ?? null) : page, error: null };
  }

  function from(table: string) {
    const appels: Appel[] = [];
    requetes.push({ table, appels });
    const builder: Record<string, unknown> = {};
    for (const m of ["select", "eq", "neq", "in", "is", "not", "or", "lt", "gt", "gte", "order", "range", "limit", "maybeSingle"]) {
      builder[m] = (...args: unknown[]) => {
        appels.push({ methode: m, args });
        return builder;
      };
    }
    builder.then = (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) =>
      Promise.resolve(executer(table, appels)).then(ok, ko);
    return builder;
  }

  return { tables, requetes, supabase: { from } };
});

vi.mock("@/lib/supabase/client", () => ({ supabase: faux.supabase }));

import { compterComptesParLangue } from "@/features/chaine/api";
import { listerComptes, listerContenus, listerJoursRelecture, listerSurveillanceComptes } from "./api";

const appelsDe = (table: string) => faux.requetes.filter((r) => r.table === table).map((r) => r.appels);
const argsDe = (appels: Appel[], methode: string) => appels.filter((a) => a.methode === methode).map((a) => a.args);

beforeEach(() => {
  for (const k of Object.keys(faux.tables)) delete faux.tables[k];
  faux.requetes.length = 0;
});

describe("comptes actifs (1 108) : plus coupés à 1 000", () => {
  beforeEach(() => {
    faux.tables.comptes = Array.from({ length: 1108 }, (_, i) => ({
      id: `c${String(i).padStart(4, "0")}`,
      is_active: true,
      langue: i < 1000 ? "fr" : "it",
      type_compte: "perso",
      ugcv: false,
      poster_id: `p${i}`,
      created_at: "2026-11-01",
    }));
  });

  it("l'éditeur liste tous les comptes", async () => {
    expect(await listerComptes()).toHaveLength(1108);
  });

  it("le comptage par langue compte aussi les comptes après le 1 000e", async () => {
    expect(await compterComptesParLangue()).toEqual({ fr: 1000, it: 108 });
  });

  it("la surveillance voit tous les comptes, et les nudges sont gardés pour ces comptes sans `.in` géant", async () => {
    faux.tables.compte_nudges = [
      { id: 1, compte_id: "c1050", created_at: "2026-11-29" },
      { id: 2, compte_id: "ailleurs", created_at: "2026-11-28" },
    ];
    const lignes = await listerSurveillanceComptes();
    expect(lignes).toHaveLength(1108);
    expect(lignes.find((l) => l.compte_id === "c1050")?.nudges).toBe(1);
    expect(appelsDe("compte_nudges").every((a) => argsDe(a, "in").length === 0)).toBe(true);
  });
});

describe("liste des slideshows (page Slideshows)", () => {
  it("filtre par label côté serveur, par jointure, sans lire les liens du label", async () => {
    faux.tables.contenus = [{ id: "k1", created_at: "2026-11-30", structure_slides: [] }];
    await listerContenus({ labelId: "lab", limit: 200 });
    const [req] = appelsDe("contenus");
    expect(argsDe(req!, "select")[0]![0]).toBe("*, contenu_labels!inner()");
    expect(argsDe(req!, "eq")).toContainEqual(["contenu_labels.label_id", "lab"]);
    expect(argsDe(req!, "limit")).toEqual([[200]]);
    // Les liens ne sont plus lus que pour les slideshows rendus (enrichissement), jamais par label.
    expect(appelsDe("contenu_labels").every((a) => argsDe(a, "eq").length === 0)).toBe(true);
  });

  it("« sans label » : anti-jointure côté serveur, plus de lecture de tous les liens", async () => {
    faux.tables.contenus = [{ id: "k1", created_at: "2026-11-30", structure_slides: [] }];
    await listerContenus({ sansLabel: true, statut: "valide" });
    const [req] = appelsDe("contenus");
    expect(argsDe(req!, "select")[0]![0]).toBe("*, contenu_labels()");
    expect(argsDe(req!, "is")).toContainEqual(["contenu_labels", null]);
    expect(argsDe(req!, "eq")).toContainEqual(["statut", "valide"]);
    expect(appelsDe("contenu_labels").every((a) => argsDe(a, "in").length > 0)).toBe(true);
  });

  it("les langues des slideshows listés ne sont plus coupées (200 slideshows × 12 langues)", async () => {
    faux.tables.contenus = Array.from({ length: 200 }, (_, i) => ({
      id: `k${i}`,
      created_at: `2026-11-${String((i % 28) + 1).padStart(2, "0")}`,
      structure_slides: [],
    }));
    faux.tables.contenu_langues = faux.tables.contenus.flatMap((c) =>
      Array.from({ length: 12 }, (_, j) => ({ contenu_id: c.id, langue: `l${j}`, score: 1, nb_passages: 0 })),
    );
    faux.tables.passages = faux.tables.contenus.flatMap((c) =>
      Array.from({ length: 6 }, (_, j) => ({ id: `${c.id}-${j}`, contenu_id: c.id })),
    );
    const liste = await listerContenus({ limit: 200 });
    expect(liste).toHaveLength(200);
    expect(liste.every((c) => c.scores?.length === 12)).toBe(true);
    expect(liste.every((c) => c.nb_posts === 6)).toBe(true);
  });
});

describe("banc de relecture", () => {
  it("propose tous les jours, pas seulement ceux des 1 000 dernières relectures", async () => {
    // ~890 relectures par jour : avant, `.select("jour").limit(2000)` ne voyait que les deux derniers jours.
    faux.tables.relectures_auto = ["2026-11-30", "2026-11-29", "2026-11-28"].flatMap((jour) =>
      Array.from({ length: 890 }, (_, i) => ({ id: `${jour}-${i}`, jour })),
    );
    expect(await listerJoursRelecture()).toEqual(["2026-11-30", "2026-11-29", "2026-11-28"]);
  });
});
