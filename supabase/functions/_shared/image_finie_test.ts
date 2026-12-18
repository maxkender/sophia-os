import { assertEquals } from "jsr:@std/assert@1";

import { estImageFinie } from "./image_finie.ts";

Deno.test("image finie : pod livré et slide de fin d'appli", () => {
  assertEquals(estImageFinie("pods/page_blanche/123/en/1.jpg"), true);
  assertEquals(estImageFinie("fins_app/calyra/tel-oeufs-jambon/lv-1796919119128.jpg"), true);
});

Deno.test("image finie : ni une photo nettoyée, ni un brut, ni rien", () => {
  assertEquals(estImageFinie("propre/c/1.jpg"), false);
  assertEquals(estImageFinie("brut/766840625178/1"), false);
  assertEquals(estImageFinie(null), false);
  assertEquals(estImageFinie(undefined), false);
  assertEquals(estImageFinie("x/fins_app/1.jpg"), false);
});
