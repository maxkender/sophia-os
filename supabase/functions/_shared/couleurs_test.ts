/**
 * 1100 : la signature de couleurs d'une image, la proximité de deux signatures et le choix de la photo par la couleur.
 */
import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  CASES_COULEURS,
  caseCouleur,
  choisirParCouleur,
  couleursDesImages,
  moyenneSignatures,
  proximiteCouleurs,
  signatureCouleurs,
  slidesPourCouleurs,
} from "./couleurs.ts";

/** Une image d'une couleur (moitié haute) et d'une autre (moitié basse), en RGBA. */
function image(haut: [number, number, number], bas = haut, largeur = 60, hauteur = 80) {
  const data = new Uint8Array(largeur * hauteur * 4);
  for (let y = 0; y < hauteur; y += 1) {
    const [r, g, b] = y < hauteur / 2 ? haut : bas;
    for (let x = 0; x < largeur; x += 1) data.set([r, g, b, 255], (y * largeur + x) * 4);
  }
  return { data, largeur, hauteur, canaux: 4 };
}

const ROUGE: [number, number, number] = [220, 30, 30];
const VERT: [number, number, number] = [30, 160, 60];
const BEIGE: [number, number, number] = [225, 205, 170];

Deno.test("une image d'une seule couleur tient dans une case, en pour mille", () => {
  const s = signatureCouleurs(image(ROUGE))!;
  assertEquals(s.length, CASES_COULEURS);
  assertEquals(s.reduce((a, b) => a + b, 0), 1000);
  assertEquals(s[caseCouleur(...ROUGE)], 1000);
});

Deno.test("deux couleurs à moitié : deux cases à 500, et le gris / noir / blanc ont leur case", () => {
  const s = signatureCouleurs(image(ROUGE, VERT))!;
  assertEquals(s[caseCouleur(...ROUGE)], 500);
  assertEquals(s[caseCouleur(...VERT)], 500);
  assertEquals(caseCouleur(0, 0, 0), 0 * 25 + 2 * 5 + 2);
  assertEquals(caseCouleur(255, 255, 255), 4 * 25 + 2 * 5 + 2);
  // Rouge vif (a > 60) : la case du bord, pas hors de l'histogramme.
  assertEquals(Math.floor((caseCouleur(255, 0, 0) % 25) / 5), 4);
});

Deno.test("une image en RGB (3 canaux) et une grande image lue un pixel sur plusieurs donnent la même signature", () => {
  const rgba = image(ROUGE, BEIGE, 1200, 1600);
  const rgb = new Uint8Array(1200 * 1600 * 3);
  for (let p = 0; p < 1200 * 1600; p += 1) rgb.set(rgba.data.subarray(p * 4, p * 4 + 3), p * 3);
  const a = signatureCouleurs(rgba)!;
  const b = signatureCouleurs({ data: rgb, largeur: 1200, hauteur: 1600, canaux: 3 })!;
  assertEquals(a, b);
  assertEquals(a[caseCouleur(...ROUGE)], 500);
});

Deno.test("image vide ou tronquée : pas de signature", () => {
  assertEquals(signatureCouleurs({ data: new Uint8Array(0), largeur: 0, hauteur: 0, canaux: 4 }), null);
  assertEquals(signatureCouleurs({ data: new Uint8Array(10), largeur: 10, hauteur: 10, canaux: 4 }), null);
});

Deno.test("proximité : 1 pour les mêmes couleurs, 0.5 pour moitié commune, 0 sans rien en commun", () => {
  const rouge = signatureCouleurs(image(ROUGE))!;
  const vert = signatureCouleurs(image(VERT))!;
  const moitie = signatureCouleurs(image(ROUGE, VERT))!;
  assertEquals(proximiteCouleurs(rouge, rouge), 1);
  assertEquals(proximiteCouleurs(rouge, vert), 0);
  assertEquals(proximiteCouleurs(rouge, moitie), 0.5);
});

Deno.test("moyenne des slides du post, sans les signatures illisibles", () => {
  const rouge = signatureCouleurs(image(ROUGE))!;
  const vert = signatureCouleurs(image(VERT))!;
  const m = moyenneSignatures([rouge, null, vert, [1, 2, 3]])!;
  assertEquals(m[caseCouleur(...ROUGE)], 500);
  assertEquals(m[caseCouleur(...VERT)], 500);
  assertEquals(moyenneSignatures([null, undefined]), null);
});

Deno.test("choix : parmi les 3 plus proches, la moins utilisée ; moins de 3 avec couleurs : rien", () => {
  const post = signatureCouleurs(image(BEIGE))!;
  const proche = signatureCouleurs(image(BEIGE))!;
  const moitie = signatureCouleurs(image(BEIGE, VERT))!;
  const loin = signatureCouleurs(image(VERT))!;
  const candidates = [
    { id: "loin_neuve", couleurs: loin, used_count: 0 },
    { id: "proche_usee", couleurs: proche, used_count: 9 },
    { id: "moitie", couleurs: moitie, used_count: 2 },
    { id: "proche", couleurs: proche, used_count: 4 },
    { id: "sans_couleurs", couleurs: null, used_count: 0 },
  ];
  // Les 3 plus proches : proche_usee, proche, moitie → la moins utilisée : moitie (jamais loin_neuve).
  assertEquals(choisirParCouleur(candidates, post)?.id, "moitie");
  // À égalité d'usage, la plus proche.
  assertEquals(
    choisirParCouleur([
      { id: "a", couleurs: moitie, used_count: 1 },
      { id: "b", couleurs: proche, used_count: 1 },
      { id: "c", couleurs: loin, used_count: 1 },
    ], post)?.id,
    "b",
  );
  assertEquals(choisirParCouleur(candidates.slice(0, 2), post), null);
  assertEquals(choisirParCouleur(candidates, null), null);
});

Deno.test("slides pour la couleur : ni elle, ni promo, ni appli vue ; les plus proches, la couverture en dernier", () => {
  const s = (position: number, extra: Record<string, unknown> = {}) => ({ position, raw_url: `u${position}`, ...extra });
  const slides = [s(1), s(2), s(3, { sticker_pub: true }), s(4), s(5), s(6), s(7, { raw_url: null })];
  assertEquals(slidesPourCouleurs(slides, 4, [5]).map((x) => x.position), [2, 6]);
  assertEquals(slidesPourCouleurs(slides, 2, [], 3).map((x) => x.position), [4, 5, 6]);
  assertEquals(slidesPourCouleurs([s(1), s(2)], 2).map((x) => x.position), [1]);
  assertEquals(slidesPourCouleurs([], 2), []);
});

Deno.test("couleurs des images : moyenne des lisibles, jamais d'erreur", async () => {
  const images: Record<string, ReturnType<typeof image> | "erreur" | null> = {
    rouge: image(ROUGE),
    vert: image(VERT),
    absente: null,
    casse: "erreur",
  };
  const deps = {
    telecharger: (url: string) => {
      if (images[url] === "erreur") return Promise.reject(new Error("réseau"));
      return Promise.resolve(images[url] ? new TextEncoder().encode(url) : null);
    },
    decoder: (octets: Uint8Array) => Promise.resolve(images[new TextDecoder().decode(octets)] as ReturnType<typeof image>),
  };
  const m = (await couleursDesImages(["rouge", "absente", "vert", "casse"], deps))!;
  assertEquals(m[caseCouleur(...ROUGE)], 500);
  assertEquals(m[caseCouleur(...VERT)], 500);
  assertEquals(await couleursDesImages(["absente", "casse"], deps), null);
  assert(proximiteCouleurs(m, signatureCouleurs(image(ROUGE))!) === 0.5);
});
