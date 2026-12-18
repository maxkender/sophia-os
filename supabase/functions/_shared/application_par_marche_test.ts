import { assertEquals } from "jsr:@std/assert";
import { applicationImposeeParMarche } from "./application_par_marche.ts";

const R = { langues: { ko: "sophia" }, pays: { KR: "sophia" } };

Deno.test("le coréen va sur Sophia", () => {
  assertEquals(applicationImposeeParMarche(R, "ko", "KR"), "sophia");
  assertEquals(applicationImposeeParMarche(R, "ko-KR", null), "sophia");
  assertEquals(applicationImposeeParMarche(R, "en", "KR"), "sophia");
});

Deno.test("les autres marchés ne sont pas touchés", () => {
  assertEquals(applicationImposeeParMarche(R, "fr", "FR"), null);
  assertEquals(applicationImposeeParMarche(null, "ko", "KR"), null);
  assertEquals(applicationImposeeParMarche({ langues: "x" }, "ko", null), null);
});
