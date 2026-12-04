import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import {
  idSalonUs,
  nomSalonPlateforme,
  plateformeDuSalon,
  SALON_PAIE_MELLOW_ID,
  SALON_POSTING_HELP_ID,
  SALON_UPWORK_ID,
  SALONS_POSTEURS_TEXTE,
} from "./salons_slack.ts";

Deno.test("03/12 (option A) : Mellow → #mellow-posters, Ruul (US) → #us-payments, Upwork → #upwork-posters", () => {
  assertEquals(nomSalonPlateforme("mellow"), "#mellow-posters");
  assertEquals(nomSalonPlateforme("ruul"), "#us-payments");
  assertEquals(nomSalonPlateforme("upwork"), "#upwork-posters");
  assertStringIncludes(SALONS_POSTEURS_TEXTE, "#mellow-posters");
  assertStringIncludes(SALONS_POSTEURS_TEXTE, "#us-payments");
});

Deno.test("03/12 : l'id de #us-payments vient du réglage ; null tant qu'il n'est pas créé", () => {
  assertEquals(idSalonUs({ nom: "#us-payments", id: null }), null);
  assertEquals(idSalonUs(null), null);
  assertEquals(idSalonUs({ id: "pas un id" }), null);
  assertEquals(idSalonUs({ id: "C0US1234567" }), "C0US1234567");
  assertEquals(idSalonUs("C0US1234567"), "C0US1234567");
});

Deno.test("03/12 : la plateforme d'un salon", () => {
  assertEquals(plateformeDuSalon(SALON_PAIE_MELLOW_ID, "mellow"), "mellow");
  assertEquals(plateformeDuSalon(SALON_PAIE_MELLOW_ID), "mellow");
  assertEquals(plateformeDuSalon(SALON_PAIE_MELLOW_ID, "ruul"), "ruul");
  assertEquals(plateformeDuSalon("C0US1234567", "mellow", "C0US1234567"), "ruul");
  assertEquals(plateformeDuSalon("C0US1234567", null, null), null);
  assertEquals(plateformeDuSalon(SALON_UPWORK_ID, "mellow"), "upwork");
  assertEquals(plateformeDuSalon(SALON_POSTING_HELP_ID, "mellow"), null);
});
