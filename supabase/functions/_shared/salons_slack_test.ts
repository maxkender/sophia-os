import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import {
  nomSalonPlateforme,
  plateformeDuSalon,
  SALON_PAIE_MELLOW_ID,
  SALON_PAIE_RUUL_ID,
  SALON_POSTING_HELP_ID,
  SALON_UPWORK_ID,
  SALONS_POSTEURS_TEXTE,
} from "./salons_slack.ts";

Deno.test("03/12 : chaque plateforme de paie a son salon (Mellow → #mellow-posters, Ruul US → #ruul-posters)", () => {
  assertEquals(nomSalonPlateforme("mellow"), "#mellow-posters");
  assertEquals(nomSalonPlateforme("ruul"), "#ruul-posters");
  assertEquals(nomSalonPlateforme("upwork"), "#upwork-posters");
  assertStringIncludes(SALONS_POSTEURS_TEXTE, "#mellow-posters");
});

Deno.test("03/12 : le salon de paie (renommé, même id) suit le canal de paie du posteur", () => {
  assertEquals(SALON_PAIE_MELLOW_ID, SALON_PAIE_RUUL_ID);
  assertEquals(plateformeDuSalon(SALON_PAIE_RUUL_ID, "mellow"), "mellow");
  assertEquals(plateformeDuSalon(SALON_PAIE_RUUL_ID, "ruul"), "ruul");
  assertEquals(plateformeDuSalon(SALON_PAIE_RUUL_ID), "ruul");
  assertEquals(plateformeDuSalon(SALON_UPWORK_ID, "mellow"), "upwork");
  assertEquals(plateformeDuSalon(SALON_POSTING_HELP_ID, "mellow"), null);
});
