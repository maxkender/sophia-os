import { beforeEach, describe, expect, it, vi } from "vitest";

/** Une base de test : `exemples_natifs` en mémoire, la requête `select … eq … like … limit` et l'`insert`. */
const base = vi.hoisted(() => ({ lignes: [] as Record<string, unknown>[], inserts: [] as Record<string, unknown>[] }));
vi.mock("@/lib/supabase/client", () => {
  const from = () => {
    const filtres: ((l: Record<string, unknown>) => boolean)[] = [];
    const q = {
      select: () => q,
      eq: (col: string, v: unknown) => { filtres.push((l) => l[col] === v); return q; },
      like: (col: string, motif: string) => {
        const re = new RegExp(`^${motif.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*")}$`);
        filtres.push((l) => re.test(String(l[col])));
        return q;
      },
      limit: async () => ({ data: base.lignes.filter((l) => filtres.every((f) => f(l))), error: null }),
      insert: async (l: Record<string, unknown>) => { base.inserts.push(l); return { error: null }; },
    };
    return q;
  };
  return { supabase: { from } };
});
const api = vi.hoisted(() => ({ resoudreLiens: vi.fn() }));
vi.mock("./api", () => api);

import { estLienCourt, importerPost, libelleStatut, lienPostPropre } from "./importPost";

const PHOTO = "https://www.tiktok.com/@Un.Compte/photo/7581234567890123456?is_from_webapp=1&sender_device=pc";

describe("lienPostPropre", () => {
  it("garde le pseudo en minuscules, la sorte et l'identifiant, sans paramètres", () => {
    expect(lienPostPropre(PHOTO)).toBe("https://www.tiktok.com/@un.compte/photo/7581234567890123456");
    expect(lienPostPropre("https://m.tiktok.com/@x_y/video/7581234567890123456")).toBe("https://www.tiktok.com/@x_y/video/7581234567890123456");
  });
  it("refuse un profil ou un lien court", () => {
    expect(lienPostPropre("https://www.tiktok.com/@un.compte")).toBeNull();
    expect(lienPostPropre("https://vm.tiktok.com/ZMabc123/")).toBeNull();
    expect(estLienCourt("https://vm.tiktok.com/ZMabc123/")).toBe(true);
    expect(estLienCourt(PHOTO)).toBe(false);
  });
});

describe("libelleStatut", () => {
  it("dit où en est la lecture", () => {
    expect(libelleStatut({ statut: "en_attente", erreur: null, slides: [] })).toBe("Lecture en cours");
    expect(libelleStatut({ statut: "pret", erreur: null, slides: ["a", "b", "c"] })).toBe("Lu · 3 slides");
    expect(libelleStatut({ statut: "erreur", erreur: "Post introuvable, supprimé ou privé.", slides: [] })).toBe("Pas lu : Post introuvable, supprimé ou privé.");
  });
});

describe("importerPost", () => {
  beforeEach(() => { base.lignes = []; base.inserts = []; api.resoudreLiens.mockReset(); });

  it("ajoute le post en attente, origine « import », avec sa note, son app et son label", async () => {
    const r = await importerPost({ lien: PHOTO, langue: "fr", applicationId: "app-1", labelId: "lab-1", note: "  garder la couverture  " });
    expect(r).toEqual({ ok: true, lien: "https://www.tiktok.com/@un.compte/photo/7581234567890123456" });
    expect(base.inserts).toEqual([{
      langue: "fr", source_url: "https://www.tiktok.com/@un.compte/photo/7581234567890123456", handle: "un.compte",
      label_id: "lab-1", application_id: "app-1", note: "garder la couverture", origine: "import", statut: "en_attente",
    }]);
  });

  it("suit un lien court jusqu'au post", async () => {
    api.resoudreLiens.mockResolvedValue({ "https://vm.tiktok.com/ZMabc123/": "https://www.tiktok.com/@un.compte/video/7581234567890123456?_r=1" });
    const r = await importerPost({ lien: "https://vm.tiktok.com/ZMabc123/", langue: "de", applicationId: null, labelId: null, note: "" });
    expect(r.ok).toBe(true);
    expect(base.inserts[0]).toMatchObject({ source_url: "https://www.tiktok.com/@un.compte/video/7581234567890123456", note: null, application_id: null });
  });

  it("ne recrée pas un post déjà dans la banque pour cette langue, et ne touche pas sa ligne", async () => {
    base.lignes = [{ id: "x", langue: "fr", origine: "natif", source_url: "https://www.tiktok.com/@un.compte/video/7581234567890123456" }];
    const r = await importerPost({ lien: PHOTO, langue: "fr", applicationId: null, labelId: null, note: "" });
    expect(r).toEqual({ ok: false, raison: "Ce post est déjà dans la banque des exemples natifs pour cette langue." });
    expect(base.inserts).toEqual([]);
    // Une autre langue : c'est un autre exemple.
    expect((await importerPost({ lien: PHOTO, langue: "it", applicationId: null, labelId: null, note: "" })).ok).toBe(true);
  });

  it("refuse un profil, un lien court mort ou une langue vide, sans rien écrire", async () => {
    api.resoudreLiens.mockResolvedValue({ "https://vm.tiktok.com/ZMmort/": null });
    expect((await importerPost({ lien: "https://www.tiktok.com/@un.compte", langue: "fr", applicationId: null, labelId: null, note: "" })).ok).toBe(false);
    expect((await importerPost({ lien: "https://vm.tiktok.com/ZMmort/", langue: "fr", applicationId: null, labelId: null, note: "" })).ok).toBe(false);
    expect((await importerPost({ lien: PHOTO, langue: "", applicationId: null, labelId: null, note: "" })).ok).toBe(false);
    expect(base.inserts).toEqual([]);
  });
});
