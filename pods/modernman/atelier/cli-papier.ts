// Usage : npm run papier -- <id de son post>
//
// Recompose SON papier froissé sans aucun texte : images/source/<post>/papier.jpg.
// Son papier est le même sur toutes ses slides (relevé du 02/12) : chaque pixel
// est pris dans celles de ses slides où il est nu (la médiane, par luminance),
// sans IA. Ce qui le couvre est décrit dans images/source/<post>/papier.json :
// - `photos` : par slide, les boîtes de ses photos et objets (tout le rectangle) ;
// - `textes` : par slide, les boîtes de ses textes (seuls les pixels d'encre,
//   élargis de 4 px, comptent : le papier entre les lettres reste pris).
// Un pixel couvert sur toutes ses slides (son en-tête, son @, au même endroit
// partout) est refait de ses voisins (pelure d'oignon) : des traits fins.
// Écrit aussi sortie/papier/<post>.trous.jpg : les pixels refaits en rouge, à
// REGARDER avec Read, et le papier lui-même.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { diffuser, L, RACINE } from "./slides.ts";

type Boite = [number, number, number, number];
type Config = { slides: number[]; photos: Record<string, Boite[]>; textes: Record<string, Boite[]> };

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run papier -- <id de son post>");
const dossier = join(RACINE, "images", "source", id);
const fc = join(dossier, "papier.json");
if (!existsSync(fc)) throw new Error(`${fc} introuvable : décris ses photos et ses textes par slide`);
const cfg = JSON.parse(readFileSync(fc, "utf8")) as Config;

const H = 1920;
const N = L * H;
const pixels: Uint8ClampedArray[] = [];
const couvert: Uint8Array[] = [];
for (const n of cfg.slides) {
  const im = await loadImage(readFileSync(join(dossier, `${n}.jpg`)));
  if (im.width !== L || im.height !== H) throw new Error(`${n}.jpg : ${im.width} × ${im.height}, attendu ${L} × ${H}`);
  const c = createCanvas(L, H);
  const g = c.getContext("2d");
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, L, H).data;
  const m = new Uint8Array(N);
  for (const [x, y, l, h] of cfg.photos[n] ?? []) for (let j = y; j < y + h; j++) for (let i = x; i < x + l; i++) m[j * L + i] = 1;
  // Les textes : l'encre (plus sombre que son papier, colorée, ou plus blanche), élargie de 4 px.
  const encre = new Uint8Array(N);
  for (const [x, y, l, h] of cfg.textes[n] ?? [])
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + l; i++) {
        const k = (j * L + i) * 4;
        const lum = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
        const sat = Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]);
        if (lum < 205 || lum > 250 || sat > 22) encre[j * L + i] = 1;
      }
  for (let j = 0; j < H; j++)
    for (let i = 0; i < L; i++) {
      if (!encre[j * L + i]) continue;
      for (let dj = -4; dj <= 4; dj++)
        for (let di = -4; di <= 4; di++) {
          const ii = i + di, jj = j + dj;
          if (ii >= 0 && jj >= 0 && ii < L && jj < H) m[jj * L + ii] = 1;
        }
    }
  pixels.push(d);
  couvert.push(m);
}

const out = createCanvas(L, H);
const og = out.getContext("2d");
const img = og.createImageData(L, H);
const o = img.data;
const trous = new Uint8Array(N);
let nTrous = 0;
for (let q = 0; q < N; q++) {
  const k = q * 4;
  const cand: number[] = [];
  for (let s = 0; s < pixels.length; s++) if (!couvert[s][q]) cand.push(s);
  if (!cand.length) {
    trous[q] = 1;
    nTrous++;
    o[k] = pixels[pixels.length - 1][k]; o[k + 1] = pixels[pixels.length - 1][k + 1]; o[k + 2] = pixels[pixels.length - 1][k + 2];
  } else {
    const lum = (s: number) => 0.299 * pixels[s][k] + 0.587 * pixels[s][k + 1] + 0.114 * pixels[s][k + 2];
    cand.sort((a, b) => lum(a) - lum(b));
    const a = cand[(cand.length - 1) >> 1], b = cand[cand.length >> 1];
    for (let c = 0; c < 3; c++) o[k + c] = (pixels[a][k + c] + pixels[b][k + c]) / 2;
  }
  o[k + 3] = 255;
}
diffuser(o, trous.slice(), L, H);
// La diffusion laisse une tache lisse : on lui rend le grain du papier, pris au-dessus
// ou en dessous (même colonne : ses fibres verticales restent alignées), là où il est
// nu : chaque pixel refait reçoit l'écart (papier − papier flou) du pixel à (x, y + Δ).
const flou = (d: Uint8ClampedArray) => {
  const r = 5;
  const tmp = new Float32Array(N * 3), f = new Float32Array(N * 3);
  for (let j = 0; j < H; j++)
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += d[(j * L + Math.min(L - 1, Math.max(0, i))) * 4 + c];
      for (let i = 0; i < L; i++) {
        tmp[(j * L + i) * 3 + c] = s / (2 * r + 1);
        s += d[(j * L + Math.min(L - 1, i + r + 1)) * 4 + c] - d[(j * L + Math.max(0, i - r)) * 4 + c];
      }
    }
  for (let i = 0; i < L; i++)
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let j = -r; j <= r; j++) s += tmp[(Math.min(H - 1, Math.max(0, j)) * L + i) * 3 + c];
      for (let j = 0; j < H; j++) {
        f[(j * L + i) * 3 + c] = s / (2 * r + 1);
        s += tmp[(Math.min(H - 1, j + r + 1) * L + i) * 3 + c] - tmp[(Math.max(0, j - r) * L + i) * 3 + c];
      }
    }
  return f;
};
// Les pixels proches d'un trou (à 8 px) ne prêtent pas leur grain : leur flou contient la tache.
const pres = trous.slice();
for (let pass = 0; pass < 8; pass++) {
  const avant = pres.slice();
  for (let j = 1; j < H - 1; j++)
    for (let i = 1; i < L - 1; i++)
      if (!avant[j * L + i] && (avant[j * L + i - 1] || avant[j * L + i + 1] || avant[(j - 1) * L + i] || avant[(j + 1) * L + i])) pres[j * L + i] = 1;
}
const F = flou(o);
const DELTAS = [70, -70, 110, -110, 150, -150, 200, -200, 260, -260, 330, -330];
let sansGrain = 0;
for (let q = 0; q < N; q++) {
  if (!trous[q]) continue;
  const i = q % L, j = (q - i) / L;
  const dl = DELTAS.find((dd) => j + dd >= 0 && j + dd < H && !pres[(j + dd) * L + i]);
  if (dl === undefined) { sansGrain++; continue; }
  const p = (j + dl) * L + i;
  for (let c = 0; c < 3; c++) o[q * 4 + c] = o[q * 4 + c] + (o[p * 4 + c] - F[p * 3 + c]);
}
if (sansGrain) console.log(`${sansGrain} pixels refaits sans grain (aucun papier nu au-dessus ni en dessous)`);
og.putImageData(img, 0, 0);
writeFileSync(join(dossier, "papier.jpg"), retirerMetadonnees(out.toBuffer("image/jpeg", 95)));

// L'aperçu : les pixels refaits en rouge.
const ap = createCanvas(L, H);
const ag = ap.getContext("2d");
ag.drawImage(out, 0, 0);
const ad = ag.getImageData(0, 0, L, H);
for (let q = 0; q < N; q++) if (trous[q]) { ad.data[q * 4] = 255; ad.data[q * 4 + 1] = 0; ad.data[q * 4 + 2] = 0; }
ag.putImageData(ad, 0, 0);
mkdirSync(join(RACINE, "sortie", "papier"), { recursive: true });
writeFileSync(join(RACINE, "sortie", "papier", `${id}.trous.jpg`), ap.toBuffer("image/jpeg", 85));
console.log(`images/source/${id}/papier.jpg : ${nTrous} pixels refaits de leurs voisins (${((nTrous / N) * 100).toFixed(2)} %) · aperçu sortie/papier/${id}.trous.jpg`);
