import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: { access_token: "jeton" } } }) } },
}));

import { lancerContenusABlanc } from "./api";

const occupe = () =>
  new Response(JSON.stringify({ error: "Un test à blanc tourne déjà sur cette instance — réessaie dans un instant." }), {
    status: 409,
  });
const fini = () =>
  new Response(`${JSON.stringify({ etape: "ready", resultat: { resume: "ok" } })}\n`, {
    status: 200,
    headers: { "Content-Type": "application/x-ndjson" },
  });

describe("lancerContenusABlanc : instance occupée", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("attend et réessaie au lieu d'échouer quand le serveur répond 409", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
    vi.useFakeTimers();
    const f = vi.fn().mockResolvedValueOnce(occupe()).mockResolvedValueOnce(occupe()).mockResolvedValueOnce(fini());
    vi.stubGlobal("fetch", f);
    const logs: string[] = [];
    const p = lancerContenusABlanc("app", ["c1"], null, (l) => logs.push(l.detail));
    await vi.runAllTimersAsync();
    await expect(p).resolves.toEqual({ resume: "ok" });
    expect(f).toHaveBeenCalledTimes(3);
    expect(logs.filter((l) => l.includes("en attente"))).toHaveLength(1);
  });

  it("une autre erreur n'est pas réessayée", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "contenuIds invalides" }), { status: 400 }));
    vi.stubGlobal("fetch", f);
    await expect(lancerContenusABlanc("app", ["c1"], null)).rejects.toThrow("contenuIds invalides");
    expect(f).toHaveBeenCalledTimes(1);
  });
});
