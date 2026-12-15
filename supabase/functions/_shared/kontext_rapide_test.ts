import { assertEquals, assertThrows } from "jsr:@std/assert@1";
import { CONSIGNE_KONTEXT, entreeKontext } from "./kontext_rapide.ts";

Deno.test("Kontext rapide : l'image va dans le champ uri du schéma, les réglages de l'essai qu'il connaît suivent", () => {
  const schema = {
    prompt: { type: "string" },
    img_cond_path: { type: "string", format: "uri" },
    image_size: { type: "integer" },
    seed: { type: "integer" },
    output_format: { default: "jpg" },
    output_quality: { type: "integer" },
  };
  assertEquals(entreeKontext(schema, "https://x/medias/brut/1/2.jpg"), {
    prompt: CONSIGNE_KONTEXT,
    img_cond_path: "https://x/medias/brut/1/2.jpg",
    image_size: 1344,
    seed: 1412,
    output_format: "jpg",
    output_quality: 95,
  });
});

Deno.test("Kontext rapide : un schéma sans champ image lève une erreur (le moteur suivant prend la slide)", () => {
  assertThrows(() => entreeKontext({ prompt: { type: "string" } }, "https://x/a.jpg"), Error, "pas de champ image");
});
