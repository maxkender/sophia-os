import { assertEquals } from "jsr:@std/assert@1";

import { imageConcurrenteA, slideFinAppA } from "./slide_media.ts";

const slides = [
  { position: 5, media_id: "m5" },
  { position: "6", media_id: "fin", fin_app: true, texte_overlay: "app Calyra" },
  { position: 7, media_id: "m7", image_concurrente: true },
];

Deno.test("slide de fin d'appli : repérée à sa position, même en chaîne", () => {
  assertEquals(slideFinAppA(slides, 6), true);
  assertEquals(slideFinAppA(slides, 5), false);
  assertEquals(slideFinAppA(slides, 7), false);
  assertEquals(slideFinAppA(null, 6), false);
});

Deno.test("image concurrente : inchangée", () => {
  assertEquals(imageConcurrenteA(slides, 7), true);
  assertEquals(imageConcurrenteA(slides, 6), false);
});
