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

Deno.test("18/12 : Taïwan va sur Artura (zh-TW ou TW), la Corée reste sur Sophia, le chinois simplifié n'est pas pris", () => {
  const T = { langues: { ko: "sophia", "zh-tw": "artura" }, pays: { KR: "sophia", TW: "artura" } };
  assertEquals(applicationImposeeParMarche(T, "zh-TW", "TW"), "artura");
  assertEquals(applicationImposeeParMarche(T, "zh_TW", null), "artura");
  assertEquals(applicationImposeeParMarche(T, "en", "TW"), "artura");
  assertEquals(applicationImposeeParMarche(T, "ko", "KR"), "sophia");
  assertEquals(applicationImposeeParMarche(T, "zh", "CN"), null);
});
