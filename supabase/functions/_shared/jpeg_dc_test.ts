/**
 * 1101 : la lecture rapide des JPEG (couleur moyenne de chaque bloc 8 × 8) : base, progressif, reprises, gris ;
 * CMJN et fichiers abîmés → null. Les images : 40 × 24, quatre quarts (rouge, vert, bleu, blanc), faites avec Pillow.
 */
import { assert, assertEquals } from "jsr:@std/assert@1";
import { decoderJpegDC } from "./jpeg_dc.ts";
import { decoderPourCouleurs } from "./couleurs.ts";

const BASE_420 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAIBAQEBAQIBAQECAgICAgQDAgICAgUEBAMEBgUGBgYFBgYGBwkIBgcJBwYGCAsICQoKCgoKBggLDAsKDAkKCgr/2wBDAQICAgICAgUDAwUKBwYHCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgr/wAARCAAYACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5Dooor8LP9VAr3SvC690qon+cf7QH/mm/+5z/AN1Qoooqj/OM+X6KKK/2UP6QCv6qKKK/m36Qn/Ms/wC43/uI+q4Z/wCXv/bv/twUUUV/Np9Uf//Z";
const PROGRESSIF_420 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAIBAQEBAQIBAQECAgICAgQDAgICAgUEBAMEBgUGBgYFBgYGBwkIBgcJBwYGCAsICQoKCgoKBggLDAsKDAkKCgr/2wBDAQICAgICAgUDAwUKBwYHCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgr/wgARCAAYACgDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAAYHCf/EABgBAAMBAQAAAAAAAAAAAAAAAAEHCAUG/9oADAMBAAIQAxAAAAHIRwtVLqFujOIGccvFlMh1UFtqgttX/8QAFBABAAAAAAAAAAAAAAAAAAAAMP/aAAgBAQABBQJ//8QAHREAAQIHAAAAAAAAAAAAAAAAEAAFCEJFgYPBw//aAAgBAwEBPwFRAU3NyLZNbY//xAAaEQABBQEAAAAAAAAAAAAAAAAQAAEHRILC/9oACAECAQE/AUxkKtvkf//EABQQAQAAAAAAAAAAAAAAAAAAADD/2gAIAQEABj8Cf//EABQQAQAAAAAAAAAAAAAAAAAAADD/2gAIAQEAAT8hf//aAAwDAQACAAMAAAAQAAAAAA//xAAUEQEAAAAAAAAAAAAAAAAAAAAg/9oACAEDAQE/EFCf/8QAFBEBAAAAAAAAAAAAAAAAAAAAIP/aAAgBAgEBPxBF/8QAFBABAAAAAAAAAAAAAAAAAAAAMP/aAAgBAQABPxB//9k=";
const REPRISE_444 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAIBAQEBAQIBAQECAgICAgQDAgICAgUEBAMEBgUGBgYFBgYGBwkIBgcJBwYGCAsICQoKCgoKBggLDAsKDAkKCgr/2wBDAQICAgICAgUDAwUKBwYHCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgr/wAARCAAYACgDAREAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/90ABAAB/9oADAMBAAIRAxEAPwD5Dr8LP9VD/9D5Dr8LP9VD/9H5Dr8LP9VD/9Lzevw8/hs//9Pzevw8/hs//9T5Dr8LP9VD/9X5Dr8LP9VD/9b5Dr8LP9VD/9fzevw8/hs//9Dzevw8/hs//9H4Xr/SQ/Kz/9L4Xr/SQ/Kz/9P4Xr/SQ/Kz/9T9wKAP/9X9wKAP/9k=";
const GRIS = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAIBAQEBAQIBAQECAgICAgQDAgICAgUEBAMEBgUGBgYFBgYGBwkIBgcJBwYGCAsICQoKCgoKBggLDAsKDAkKCgr/wAALCAAYACgBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/APkOiivdKK8Loor3Sivl+iiv6qKK/9k=";
const CMJN = "/9j/7gAOQWRvYmUAZAAAAAAA/9sAQwACAQEBAQECAQEBAgICAgIEAwICAgIFBAQDBAYFBgYGBQYGBgcJCAYHCQcGBggLCAkKCgoKCgYICwwLCgwJCgoK/8AAFAgAGAAoBEMRAE0RAFkRAEsRAP/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/aAA4EQwBNAFkASwAAPwD9IK/Hevx3r9/KKKKKKKKK/lXr+giveKKKKKK/qor+fevB6KKKKKKKKK/lXr+giveKKKKKK6ivxvr+jCiiiiiiiiiv7IK/rQr6gooooor/2Q==";

const decodeBase64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

const ROUGE = [200, 30, 30];
const VERT = [30, 160, 60];
const BLEU = [40, 60, 200];
const BLANC = [240, 240, 240];

function proche(img: NonNullable<ReturnType<typeof decoderJpegDC>>, x: number, y: number, attendu: number[], ecart = 25) {
  const o = (y * img.largeur + x) * 3;
  const lu = [...img.data.subarray(o, o + 3)];
  assert(lu.every((v, i) => Math.abs(v - attendu[i]) <= ecart), `bloc ${x},${y} : ${lu} au lieu de ${attendu}`);
}

for (const [nom, b64] of [["base 4:2:0", BASE_420], ["progressif 4:2:0", PROGRESSIF_420], ["reprises 4:4:4", REPRISE_444]]) {
  Deno.test(`JPEG ${nom} : une image 8 fois plus petite, aux bonnes couleurs`, () => {
    const img = decoderJpegDC(decodeBase64(b64))!;
    assertEquals([img.largeur, img.hauteur, img.canaux, img.data.length], [5, 3, 3, 45]);
    proche(img, 0, 0, ROUGE);
    proche(img, 1, 1, ROUGE); // (2, 1) partage sa couleur avec le vert en 4:2:0 (blocs de couleur de 16 × 16)
    proche(img, 4, 0, VERT);
    proche(img, 0, 2, BLEU);
    proche(img, 4, 2, BLANC);
  });
}

Deno.test("JPEG en gris : trois canaux égaux", () => {
  const img = decoderJpegDC(decodeBase64(GRIS))!;
  assertEquals([img.largeur, img.hauteur], [5, 3]);
  const o = 0;
  assertEquals(img.data[o], img.data[o + 1]);
  assertEquals(img.data[o + 1], img.data[o + 2]);
  assert(img.data[(2 * 5 + 4) * 3] > 220, "le blanc reste clair");
});

Deno.test("CMJN, fichier coupé ou pas un JPEG : null, jamais d'erreur", () => {
  assertEquals(decoderJpegDC(decodeBase64(CMJN)), null);
  const base = decodeBase64(BASE_420);
  assertEquals(decoderJpegDC(base.subarray(0, 300)), null);
  assertEquals(decoderJpegDC(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])), null);
  assertEquals(decoderJpegDC(new Uint8Array(0)), null);
  const abime = base.slice();
  abime.fill(0xff, 400, 420);
  decoderJpegDC(abime); // ne lève pas
});

Deno.test("décodage pour les couleurs : JPEG en lecture rapide, format inconnu → null", async () => {
  const img = await decoderPourCouleurs(decodeBase64(BASE_420));
  assertEquals([img?.largeur, img?.hauteur], [5, 3]);
  assertEquals(await decoderPourCouleurs(new TextEncoder().encode("RIFF....WEBP")), null);
});
