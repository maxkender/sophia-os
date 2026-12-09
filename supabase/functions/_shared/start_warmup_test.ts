/**
 * Start warmup : la lecture du @ avant le départ du warm-up (manage-users). Sans réseau ni base.
 * 08/12 : un posteur Mellow qui confirme un @ introuvable démarre ; tous les autres cas restent ceux d'avant.
 */
import { assertEquals } from "jsr:@std/assert@1";

import type { ProfilTiktok } from "./profil_tiktok.ts";
import { decisionStart, MENTION_CONFIRME, verifierHandleStart } from "./start_warmup.ts";

const profil = (existe: boolean | null, erreur: string | null = null): ProfilTiktok => ({
  existe,
  creeLe: existe ? "2026-12-07T10:00:00.000Z" : null,
  abonnements: existe ? 3 : null,
  likes: null,
  abonnes: null,
  videos: null,
  erreur,
});

function banc(existe: boolean | null, canal: string | null, erreur: string | null = null) {
  const releves: Record<string, unknown>[] = [];
  const handles: string[] = [];
  let canalLu = 0;
  const deps = {
    lire: (_h: string) => Promise.resolve(profil(existe, erreur)),
    canalPaie: () => {
      canalLu++;
      return Promise.resolve(canal);
    },
    noterReleve: (l: Record<string, unknown>) => {
      releves.push(l);
      return Promise.resolve();
    },
    majHandle: (h: string) => {
      handles.push(h);
      return Promise.resolve(null);
    },
  };
  return { deps, releves, handles, canalLu: () => canalLu };
}

const compte = { id: "c1", handle_tiktok: "lea.studio" };

Deno.test("decisionStart : trouvé, illisible, introuvable (refus sauf Mellow qui confirme)", () => {
  assertEquals(decisionStart(true, false, null), "trouve");
  assertEquals(decisionStart(null, false, null), "illisible");
  assertEquals(decisionStart(false, false, "mellow"), "refuse");
  assertEquals(decisionStart(false, true, "mellow"), "confirme");
  assertEquals(decisionStart(false, true, "ruul"), "refuse");
  assertEquals(decisionStart(false, true, "upwork"), "refuse");
  assertEquals(decisionStart(false, true, null), "refuse");
});

Deno.test("Mellow, introuvable, @ confirmé : démarre, @ enregistré, relevé du jour noté avec la mention", async () => {
  const b = banc(false, "mellow");
  const r = await verifierHandleStart(b.deps, compte, { handle: "@Lea.Studio2", confirmer: true });
  assertEquals(r, { ok: true, verification: { statut: "confirme", handle: "lea.studio2" } });
  assertEquals(b.handles, ["lea.studio2"]);
  assertEquals(b.releves.length, 1);
  assertEquals(b.releves[0]!.compte_id, "c1");
  assertEquals(b.releves[0]!.handle, "lea.studio2");
  // Le relevé garde ce qui a été lu (introuvable) : les relevés suivants le revérifient comme après un départ illisible.
  assertEquals(b.releves[0]!.existe, false);
  assertEquals(b.releves[0]!.erreur, MENTION_CONFIRME);
});

Deno.test("Mellow, introuvable, sans confirmation : refus comme avant (« check the spelling »)", async () => {
  const b = banc(false, "mellow");
  const r = await verifierHandleStart(b.deps, compte, { handle: "lea.studio2" });
  assertEquals(r, { ok: false, error: "compte_introuvable", handle: "lea.studio2" });
  assertEquals(b.handles, []);
  assertEquals(b.releves.length, 1);
  assertEquals(b.releves[0]!.erreur, null);
  // Sans confirmation, le canal n'est même pas lu.
  assertEquals(b.canalLu(), 0);
});

Deno.test("Ruul ou Upwork qui envoie confirmer : refus, rien ne change pour eux", async () => {
  for (const canal of ["ruul", "upwork", null]) {
    const b = banc(false, canal);
    const r = await verifierHandleStart(b.deps, compte, { handle: "lea.studio2", confirmer: true });
    assertEquals(r, { ok: false, error: "compte_introuvable", handle: "lea.studio2" });
    assertEquals(b.handles, []);
    assertEquals(b.releves[0]!.erreur, null);
  }
});

Deno.test("trouvé et illisible : comme avant, avec ou sans confirmation (le canal n'est pas lu)", async () => {
  const t = banc(true, "mellow");
  assertEquals(await verifierHandleStart(t.deps, compte, { handle: "lea.studio", confirmer: true }), {
    ok: true,
    verification: { statut: "trouve", handle: "lea.studio" },
  });
  // Même @ : pas de mise à jour.
  assertEquals(t.handles, []);
  assertEquals(t.canalLu(), 0);

  const i = banc(null, "upwork", "2 lectures illisibles : captcha");
  assertEquals(await verifierHandleStart(i.deps, compte, { handle: "autre.nom" }), {
    ok: true,
    verification: { statut: "illisible", handle: "autre.nom" },
  });
  assertEquals(i.handles, ["autre.nom"]);
  assertEquals(i.releves[0]!.existe, null);
  assertEquals(i.releves[0]!.erreur, "2 lectures illisibles : captcha");
});

Deno.test("@ invalide : refusé avant toute lecture", async () => {
  const b = banc(true, "mellow");
  assertEquals(await verifierHandleStart(b.deps, compte, { handle: "a b", confirmer: true }), { ok: false, error: "handle_invalide" });
  assertEquals(b.releves.length, 0);
});

Deno.test("erreur de base à l'enregistrement du @ : rendue telle quelle", async () => {
  const b = banc(false, "mellow");
  const deps = { ...b.deps, majHandle: () => Promise.resolve("duplicate key") };
  assertEquals(await verifierHandleStart(deps, compte, { handle: "lea.studio2", confirmer: true }), { ok: false, erreurBase: "duplicate key" });
});
