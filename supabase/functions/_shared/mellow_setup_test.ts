import { assert, assertEquals } from "jsr:@std/assert@1";

import { champsMellowSetup, ligneFiscale, NOMS_NUMEROS_FISCAUX, SECRETS_MELLOW, TEXTES_MELLOW_SETUP_EN } from "./mellow_setup.ts";
import { proteger } from "./traduction_email.ts";

Deno.test("03/12 : le bloc « Get paid » Mellow : la ligne fiscale du pays s'ajoute aux textes à traduire", () => {
  assertEquals(champsMellowSetup("hu").fiscal, ligneFiscale("HU"));
  assertEquals(champsMellowSetup("US").fiscal, undefined);
  assertEquals(champsMellowSetup(null).titre, TEXTES_MELLOW_SETUP_EN.titre);
});

Deno.test("03/12 : jamais bot / IA / automatique ; ni Upwork ; Ruul seulement dans la ligne d'excuse", () => {
  for (const [cle, v] of Object.entries(TEXTES_MELLOW_SETUP_EN)) {
    assert(!/\b(bot|AI|automat\w*|upwork)\b/i.test(v), cle);
    if (cle !== "excuse") assert(!/\bruul\b/i.test(v), cle);
  }
});

Deno.test("03/12 : la traduction garde {email}, {ligne}, my.mellow.io, les marques et le nom local du numéro", () => {
  const valeurs: string[] = [];
  const secrets = [...SECRETS_MELLOW, ...NOMS_NUMEROS_FISCAUX];
  const inv = proteger(TEXTES_MELLOW_SETUP_EN.invitation, secrets, valeurs);
  assert(!inv.includes("{email}") && !inv.includes("Mellow"), inv);
  const fiscal = proteger(ligneFiscale("HU")!, secrets, valeurs);
  assert(!fiscal.includes("adóazonosító jel"), fiscal);
  const pas = proteger(TEXTES_MELLOW_SETUP_EN.pasDEmail, secrets, valeurs);
  assert(!pas.includes("my.mellow.io"), pas);
  assert(valeurs.includes("{email}"));
});

Deno.test("05/12 : l'excuse ne promet plus de bonus de performance", () => {
  assert(!/performance|eligible/i.test(TEXTES_MELLOW_SETUP_EN.excuse));
  assert(TEXTES_MELLOW_SETUP_EN.excuse.endsWith("kept and paid on Mellow."));
});
