import { assert, assertEquals } from "jsr:@std/assert@1";

import { epurerJpeg, lireDepotFinApp } from "./fin_app.ts";

const seg = (marqueur: number, contenu: number[]) => [0xff, marqueur, (contenu.length + 2) >> 8, (contenu.length + 2) & 0xff, ...contenu];
const ascii = (t: string) => [...t].map((c) => c.charCodeAt(0));
const JFIF = seg(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const DQT = seg(0xdb, new Array(65).fill(2));
const SOS = seg(0xda, [1, 1, 0, 0, 0x3f, 0]);
/** Les données de l'image : un 0xFF bourré (0xFF 0x00) et un RST, qui ne sont pas des marqueurs à couper. */
const DONNEES = [...new Array(1500).fill(1), 0xff, 0x00, 7, 0xff, 0xd3, 9];
const EOI = [0xff, 0xd9];
const image = (...parties: number[][]) => new Uint8Array(parties.flat());
const PROPRE = image([0xff, 0xd8], JFIF, DQT, SOS, DONNEES, EOI);
const JPEG = btoa(String.fromCharCode(...PROPRE));
const depot = (o: Record<string, unknown> = {}) =>
  lireDepotFinApp({ cle: "tel-bol-saumon", photo: "bol-saumon", variante: "telephone", langue: "fr", jpeg_base64: JPEG, ...o });

Deno.test("dépôt de la slide de fin : lu et contrôlé", () => {
  const d = depot();
  assert(!("erreur" in d));
  assertEquals([d.cle, d.photo, d.variante, d.langue], ["tel-bol-saumon", "bol-saumon", "telephone", "fr"]);
  assertEquals(d.octets, PROPRE);
  assert(!("erreur" in depot({ langue: "reference" })));
  assert(!("erreur" in depot({ langue: "es-419", variante: "carte" })));
});

Deno.test("dépôt de la slide de fin : refusé quand la clé, la variante, la langue ou l'image ne vont pas", () => {
  for (const o of [
    { cle: "Tel Bol" }, { cle: "ab" }, { variante: "affiche" }, { langue: "xx" }, { photo: "" },
    { jpeg_base64: "pas du base64 !" }, { jpeg_base64: btoa("PNG".repeat(500)) },
    { jpeg_base64: btoa(String.fromCharCode(0xff, 0xd8, ...new Array(2000).fill(1))) },
    { jpeg_base64: btoa(String.fromCharCode(...image([0xff, 0xd8], JFIF, DQT, SOS, DONNEES))) },
  ]) {
    assert("erreur" in depot(o), JSON.stringify(o));
  }
});

Deno.test("dépôt de la slide de fin : l'image perd ses Content Credentials, son EXIF et tout ce qui n'est pas l'image", () => {
  const ADOBE = seg(0xee, [...ascii("Adobe"), 0, 100, 0, 0, 0, 0, 1]);
  const signee = image(
    [0xff, 0xd8],
    JFIF,
    seg(0xe1, [...ascii("Exif"), 0, 0, 1, 2, 3]),
    seg(0xe1, ascii("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>")),
    seg(0xe2, [...ascii("ICC_PROFILE"), 0, 1, 1, 9, 9]),
    seg(0xeb, [...ascii("JP"), 0, 1, ...ascii("jumbc2pa"), 4, 5, 6]),
    seg(0xe0, [...ascii("JFXX"), 0, 0x10, 1, 2]),
    seg(0xfe, ascii("made with an AI")),
    ADOBE,
    DQT,
    [0xff, 0xff], // remplissage avant un marqueur
    SOS,
    DONNEES,
    EOI,
    ascii("trailer apres la fin"),
  );
  const propre = epurerJpeg(signee)!;
  assertEquals(propre, image([0xff, 0xd8], JFIF, ADOBE, DQT, SOS, DONNEES, EOI));
  assertEquals(epurerJpeg(propre), propre);
  const d = lireDepotFinApp({ cle: "tel-bol-saumon", photo: "bol-saumon", variante: "telephone", langue: "fr", jpeg_base64: btoa(String.fromCharCode(...signee)) });
  assert(!("erreur" in d));
  assertEquals(d.octets, propre);
});
