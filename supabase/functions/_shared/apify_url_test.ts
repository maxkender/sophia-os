import { assertEquals } from "jsr:@std/assert@1";

import { urlMediaApify } from "./apify.ts";

const STORE = "https://api.apify.com/v2/key-value-stores/abc/records/slideshow-image-1.jpg";

Deno.test("urlMediaApify : une adresse signée garde sa signature, le token s'ajoute à côté", () => {
  assertEquals(urlMediaApify(`${STORE}?signature=XyZ`, "tok"), `${STORE}?signature=XyZ&token=tok`);
});

Deno.test("urlMediaApify : sans paramètre, le token est le premier", () => {
  assertEquals(urlMediaApify(STORE, "tok"), `${STORE}?token=tok`);
});

Deno.test("urlMediaApify : jamais de token hors d'Apify, ni sans token", () => {
  const tiktok = "https://v16.tiktokcdn.com/video.mp4?a=1";
  assertEquals(urlMediaApify(tiktok, "tok"), tiktok);
  assertEquals(urlMediaApify(`${STORE}?signature=XyZ`, null), `${STORE}?signature=XyZ`);
  assertEquals(urlMediaApify(`${STORE}?signature=XyZ`, ""), `${STORE}?signature=XyZ`);
});

Deno.test("urlMediaApify : un token déjà là est remplacé, pas doublé", () => {
  assertEquals(urlMediaApify(`${STORE}?token=vieux&signature=S`, "tok"), `${STORE}?token=tok&signature=S`);
});
