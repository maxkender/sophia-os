import { assert, assertEquals } from "jsr:@std/assert@1";
import { ANNONCE_ESPACEMENT_EN, remplirEspacement, repereIntact } from "./espacement.ts";

Deno.test("espacement : le texte dit 1 h, le brouillon, la validation, sans parler de bot", () => {
  const t = ANNONCE_ESPACEMENT_EN.corps;
  assert(t.includes("at least 1 hour apart") && t.includes("draft") && t.includes("can't be validated"));
  assert(!/\b(bot|AI|automat)/i.test(t + ANNONCE_ESPACEMENT_EN.objet));
  assert(t.endsWith("— the Vik Studios team"));
});

Deno.test("espacement : remplissage du prénom et repère", () => {
  assertEquals(remplirEspacement("Hi {prenom},", "Ana Maria"), "Hi Ana,");
  assertEquals(remplirEspacement("Hi {prenom},", null), "Hi there,");
  assert(repereIntact(ANNONCE_ESPACEMENT_EN.corps));
  assert(!repereIntact("Bonjour,"));
});
