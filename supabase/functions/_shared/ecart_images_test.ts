/**
 * 14/12 : le contrôle « même image » de Kontext rapide. Les cas de l'essai, refaits en petit : le texte effacé laisse
 * l'écart bas ; une image posée sur un fond agrandie jusqu'aux bords, ou un fond noir devenu blanc, le font passer
 * au-dessus de 25. Les JPEG sont faits ici avec jpeg-js, puis relus en lecture rapide comme en prod.
 */
import { assert, assertAlmostEquals, assertEquals } from "jsr:@std/assert@1";
import { encode } from "npm:jpeg-js@0.4.4";
import { ecartGris, ecartJpeg, flouter, redimensionner, SEUIL_ECART_KONTEXT, versGris } from "./ecart_images.ts";

const L = 360;
const H = 640;

type Peintre = (x: number, y: number) => [number, number, number];

function jpeg(peindre: Peintre, largeur = L, hauteur = H): Uint8Array {
  const data = new Uint8Array(largeur * hauteur * 4);
  for (let y = 0; y < hauteur; y += 1) {
    for (let x = 0; x < largeur; x += 1) {
      const [r, g, b] = peindre(x, y);
      const o = (y * largeur + x) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  return encode({ data, width: largeur, height: hauteur }, 90).data;
}

/** Une « photo » : dégradé, un disque et des bandes, pour qu'un déplacement se voie. */
const photo = (u: number, v: number): [number, number, number] => {
  const disque = (u - 0.5) ** 2 + (v - 0.45) ** 2 < 0.06 ? 70 : 0;
  const bandes = Math.floor(v * 8) % 2 ? 25 : 0;
  const g = 120 + 80 * u - disque + bandes;
  return [g, g * 0.9, g * 0.8];
};

/** Une photo posée au milieu d'un fond uni, le texte en dessous (comme les slides du second lot). */
const surFond = (fond: number, texte: boolean): Peintre => (x, y) => {
  const [x0, x1, y0, y1] = [36, 324, 120, 420];
  if (x >= x0 && x < x1 && y >= y0 && y < y1) return photo((x - x0) / (x1 - x0), (y - y0) / (y1 - y0));
  if (texte && y >= 460 && y < 560 && x >= 60 && x < 300 && (Math.floor(y / 12) % 2 === 0) && x % 7 < 5) return [250, 250, 250];
  return [fond, fond, fond];
};

Deno.test("même image : écart nul", () => {
  const a = jpeg(surFond(30, true));
  assertAlmostEquals(ecartJpeg(a, a)!, 0, 0.01);
});

Deno.test("le texte effacé sur le fond : écart bas, l'image est gardée", () => {
  const ecart = ecartJpeg(jpeg(surFond(30, true)), jpeg(surFond(30, false)))!;
  assert(ecart < SEUIL_ECART_KONTEXT / 2, `écart ${ecart}`);
});

Deno.test("image agrandie jusqu'aux bords : au-dessus du seuil", () => {
  const agrandie = jpeg((x, y) => photo(x / L, y / H));
  const ecart = ecartJpeg(jpeg(surFond(30, true)), agrandie)!;
  assert(ecart > SEUIL_ECART_KONTEXT, `écart ${ecart}`);
});

Deno.test("fond noir devenu blanc : au-dessus du seuil", () => {
  const ecart = ecartJpeg(jpeg(surFond(0, true)), jpeg(surFond(255, false)))!;
  assert(ecart > SEUIL_ECART_KONTEXT, `écart ${ecart}`);
});

Deno.test("une sortie à une autre taille (Kontext rend ≈ 768 × 1 360) est ramenée aux proportions de l'original", () => {
  const original = jpeg(surFond(30, false));
  const autreTaille = jpeg((x, y) => surFond(30, false)(Math.floor((x * L) / 216), Math.floor((y * H) / 384)), 216, 384);
  assert(ecartJpeg(original, autreTaille)! < 4);
});

Deno.test("pas un JPEG lisible : null", () => {
  const a = jpeg(surFond(30, true));
  assertEquals(ecartJpeg(a, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4])), null);
  assertEquals(ecartJpeg(new Uint8Array(0), a), null);
  assertEquals(ecartJpeg(a, a.subarray(0, 200)), null);
});

Deno.test("redimensionner et flouter gardent une image unie", () => {
  const unie = versGris(new Uint8Array(40 * 30 * 3).fill(100), 40, 30, 3);
  for (const [l, h] of [[180, 135], [12, 9], [40, 30]]) {
    const r = flouter(redimensionner(unie, l, h));
    assertEquals([r.largeur, r.hauteur], [l, h]);
    assert(r.data.every((v) => Math.abs(v - 100) < 1e-3));
  }
  assertEquals(ecartGris(unie, versGris(new Uint8Array(40 * 30 * 3).fill(160), 40, 30, 3)), 60);
});
