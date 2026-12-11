import { beforeEach, describe, expect, it, vi } from "vitest";

const base = vi.hoisted(() => {
  const appels: { table: string; methode: string; args: unknown[] }[] = [];
  let reponse: { data: unknown; error: { message: string } | null } = { data: null, error: null };
  const chaine = (table: string) => {
    const c: Record<string, unknown> = {};
    for (const methode of ["select", "in", "order", "limit", "update", "eq"]) {
      c[methode] = (...args: unknown[]) => { appels.push({ table, methode, args }); return c; };
    }
    c.then = (ok: (r: typeof reponse) => unknown, ko?: (e: unknown) => unknown) => Promise.resolve(reponse).then(ok, ko);
    return c;
  };
  return {
    appels,
    repondre: (r: typeof reponse) => { reponse = r; },
    supabase: { from: (table: string) => chaine(table) },
  };
});
vi.mock("@/lib/supabase/client", () => ({ supabase: base.supabase }));

import { dateTweet, deciderTweet, lienCourt, lireTweets, versTweet } from "./tweets";

describe("les tweets de la veille (sources_tweets)", () => {
  beforeEach(() => {
    base.appels.length = 0;
    base.repondre({ data: null, error: null });
  });

  it("« Garder » et « Écarter » changent le statut du tweet, et rien d'autre", async () => {
    await deciderTweet("t1", "garde");
    expect(base.appels).toEqual([
      { table: "sources_tweets", methode: "update", args: [{ statut: "garde" }] },
      { table: "sources_tweets", methode: "eq", args: ["id", "t1"] },
    ]);
    base.appels.length = 0;
    await deciderTweet("t2", "ecarte");
    expect(base.appels.find((a) => a.methode === "update")?.args).toEqual([{ statut: "ecarte" }]);
  });

  it("dit l'erreur de la base", async () => {
    base.repondre({ data: null, error: { message: "permission denied" } });
    await expect(deciderTweet("t1", "garde")).rejects.toThrow("permission denied");
  });

  it("lit les tweets proposés et gardés, les plus récents d'abord, 200 au plus", async () => {
    base.repondre({ data: [{ id: "t1", url: "https://x.com/a/status/1", auteur: "@a", texte: "salut", statut: "garde", pseudos: ["@x", "x", "y"], images: ["https://pbs.twimg.com/1.jpg", null], liens: [] }], error: null });
    const lus = await lireTweets();
    expect(base.appels.map((a) => a.methode)).toEqual(["select", "in", "order", "limit"]);
    expect(base.appels[1].args).toEqual(["statut", ["propose", "garde"]]);
    expect(base.appels[2].args).toEqual(["created_at", { ascending: false }]);
    expect(base.appels[3].args).toEqual([200]);
    expect(lus[0]).toMatchObject({ id: "t1", auteur: "a", statut: "garde", pseudos: ["x", "y"], images: ["https://pbs.twimg.com/1.jpg"], technique: null });
  });

  it("met en forme : statut inconnu → proposé, date du tweet ou du jour, lien sans protocole", () => {
    expect(versTweet({ id: "t", statut: "autre" }).statut).toBe("propose");
    expect(dateTweet({ publieLe: "2026-12-07T23:30:00Z", jour: "2026-12-08" })).toBe("8 déc. 2026");
    expect(dateTweet({ publieLe: null, jour: "2026-12-05" })).toBe("5 déc. 2026");
    expect(lienCourt("https://www.example.com/guide/")).toBe("example.com/guide");
  });
});
