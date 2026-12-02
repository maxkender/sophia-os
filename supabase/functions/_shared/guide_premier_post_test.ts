import { assertEquals } from "jsr:@std/assert@1";

import { validerLienTiktok } from "./guide_premier_post.ts";

const H = "anna.ksiazki406";

Deno.test("guide premier post : seul un lien /photo/ du bon @ passe", () => {
  assertEquals(validerLienTiktok(`https://www.tiktok.com/@${H}/photo/7713661632563432726?is_from_webapp=1&sender_device=pc`, H), {
    ok: true, url: `https://www.tiktok.com/@${H}/photo/7713661632563432726`,
  });
  assertEquals(validerLienTiktok(`https://tiktok.com/@Anna.Ksiazki406/photo/7713661632563432726/`, `@${H}`).ok, true);
  assertEquals(validerLienTiktok(`https://www.tiktok.com/@${H}/video/7713661632563432726`, H), { ok: false, raison: "video" });
  assertEquals(validerLienTiktok(`https://www.tiktok.com/@${H}`, H), { ok: false, raison: "profil" });
  assertEquals(validerLienTiktok(`https://www.tiktok.com/@quelquun/photo/7713661632563432726`, H), { ok: false, raison: "autre_handle" });
  assertEquals(validerLienTiktok("j'ai posté !", H), { ok: false, raison: "pas_un_lien" });
  assertEquals(validerLienTiktok("", H), { ok: false, raison: "vide" });
  // Lien court de l'appli : suivi par le serveur, puis validé.
  assertEquals(validerLienTiktok("https://vm.tiktok.com/ZMabc123/", H), { ok: false, raison: "court" });
  assertEquals(validerLienTiktok("https://www.tiktok.com/t/ZTabc123/", H), { ok: false, raison: "court" });
  assertEquals(validerLienTiktok("https://www.instagram.com/p/abc", H), { ok: false, raison: "pas_tiktok" });
  assertEquals(validerLienTiktok(`https://www.tiktok.com/@${H}/photo/abc`, H), { ok: false, raison: "format" });
});
