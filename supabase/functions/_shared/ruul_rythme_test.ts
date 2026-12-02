import { assert, assertEquals } from "jsr:@std/assert@1";

import { ANNONCE_RYTHME_EN, dateLisible, remplirRythme, reperesIntacts, sansGras, variablesRythmeWhatsApp } from "./ruul_rythme.ts";

Deno.test("2/12 : l'annonce du rythme Ruul se remplit par posteur", () => {
  const t = remplirRythme(ANNONCE_RYTHME_EN.corps, { prenom: "Ana Maria", semaines: 6, date: "2027-01-11", montant: 60, langue: "en" });
  assert(t.startsWith("Hi Ana,"));
  assert(t.includes("every 6 weeks"));
  assert(t.includes("Monday, January 11, about $60"));
  assert(!/\{(prenom|semaines|date|montant)\}/.test(t));
  assert(!/\b(bot|AI|automat)/i.test(t));
});

Deno.test("2/12 : date dans la langue, repères vérifiés, gras retiré pour l'email", () => {
  assertEquals(dateLisible("2027-01-11", "fr"), "lundi 11 janvier");
  assertEquals(dateLisible("2027-01-11", "xx-inconnu"), dateLisible("2027-01-11", "en"));
  assert(reperesIntacts(ANNONCE_RYTHME_EN.corps));
  assertEquals(reperesIntacts("Hola {prenom}, cada {semanas}"), false);
  assertEquals(sansGras("**A** b **c**"), "A b c");
});

Deno.test("2/12 : les variables du modèle WhatsApp (anglais)", () => {
  assertEquals(variablesRythmeWhatsApp({ prenom: "Ana Maria", semaines: 6, date: "2027-01-11", montant: 60 }),
    ["Ana", "6", "Monday, January 11", "60"]);
  assertEquals(variablesRythmeWhatsApp({ prenom: null, semaines: 8, date: "2027-02-01", montant: 59.5 })[0], "there");
});
