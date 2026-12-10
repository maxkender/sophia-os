import { assert, assertEquals } from "jsr:@std/assert@1";

import { lireDepotFinApp } from "./fin_app.ts";

const JPEG = btoa(String.fromCharCode(0xff, 0xd8, ...new Array(2000).fill(1)));
const depot = (o: Record<string, unknown> = {}) =>
  lireDepotFinApp({ cle: "tel-bol-saumon", photo: "bol-saumon", variante: "telephone", langue: "fr", jpeg_base64: JPEG, ...o });

Deno.test("dépôt de la slide de fin : lu et contrôlé", () => {
  const d = depot();
  assert(!("erreur" in d));
  assertEquals([d.cle, d.photo, d.variante, d.langue, d.octets.length], ["tel-bol-saumon", "bol-saumon", "telephone", "fr", 2002]);
  assert(!("erreur" in depot({ langue: "reference" })));
  assert(!("erreur" in depot({ langue: "es-419", variante: "carte" })));
});

Deno.test("dépôt de la slide de fin : refusé quand la clé, la variante, la langue ou l'image ne vont pas", () => {
  for (const o of [
    { cle: "Tel Bol" }, { cle: "ab" }, { variante: "affiche" }, { langue: "xx" }, { photo: "" },
    { jpeg_base64: "pas du base64 !" }, { jpeg_base64: btoa("PNG".repeat(500)) },
  ]) {
    assert("erreur" in depot(o), JSON.stringify(o));
  }
});
