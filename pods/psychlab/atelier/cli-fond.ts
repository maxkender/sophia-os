// Usage : npm run fond -- <nom> <slide> [<slide> …] [--secours <slide> …] [--zone x,y,l,h] [--elargir 3]
//   ex. npm run fond -- livres images/source/7560793699752348950/{2,3,4,5}.jpg --secours images/source/7556716656752397590/{2,3,4,5,6,7}.jpg
//       npm run fond -- couverture-1 images/source/7560793699752348950/1.jpg --secours images/source/7562870516273483030/1.jpg images/source/7561848911275494678/1.jpg --zone 150,860,790,190
//
// SA photo de fond, sans son texte, SANS IA. Ses slides partagent leurs fonds :
// la même photo de vieux livres pour tous les points d'un post, le même collage
// pour plusieurs couvertures, chaque fois avec son texte à un autre endroit.
// Pour chaque pixel, on garde la moyenne de ses slides où il n'y a pas de texte
// (ses lettres blanches : nettement plus claires que l'autre slide la plus
// sombre en ce point, élargies de 3 px). Là où toutes les slides principales
// ont une lettre, on prend ses slides `--secours` (le même fond dans un autre
// post : recalées toutes seules, échelle et décalage, sur les pixels autour
// de la zone), puis, s'il reste un trou, ses voisins (diffusion).
// --zone : seuls les pixels de cette zone sont refaits ; ailleurs, la première
// slide reste telle quelle (une couverture : son collage au pixel près).
// Écrit :
// - images/fond/<nom>.jpg : son fond propre (1080 × 1920) ;
// - images/fond/<nom>.json : les slides d'où il vient, leurs recalages, les pixels refaits ;
// - sortie/fond/<nom>.jpg : l'aperçu, pixels de secours en bleu, trous en rouge. À REGARDER.
// Au rendu, une zone `efface: "fond"` (avec `fond: "images/fond/<nom>.jpg"`)
// reprend ce fond tel quel sous le texte : un fond propre, jamais un reste de
// son texte.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const nom = args[0];
const zoneArg = opt("--zone");
const ELARGIR = Number(opt("--elargir") ?? 3); // marge autour de ses lettres, en px (3 par défaut ; plus si des points clairs restent)
const iS = args.indexOf("--secours");
const fin = (i: number) => {
  const j = args.findIndex((a, k) => k > i && a.startsWith("--"));
  return j < 0 ? args.length : j;
};
const principales = args.slice(1, fin(0)).filter(Boolean);
const secours = iS >= 0 ? args.slice(iS + 1, fin(iS)).filter(Boolean) : [];
if (!nom || !/^[a-z0-9-]+$/.test(nom) || !principales.length || principales.length + secours.length < 2) {
  throw new Error("usage : npm run fond -- <nom> <slide> [<slide> …] [--secours <slide> …] [--zone x,y,l,h]");
}
const zone = (zoneArg?.split(",").map(Number) ?? [0, 0, L, H]) as [number, number, number, number];
if (zone.length !== 4 || zone.some((v) => !Number.isFinite(v))) throw new Error("--zone x,y,l,h");
const [ZX, ZY, ZL, ZH] = zone;
const dansZone = (x: number, y: number) => x >= ZX && y >= ZY && x < ZX + ZL && y < ZY + ZH;

type Px = Uint8ClampedArray;
async function charger(f: string): Promise<Awaited<ReturnType<typeof loadImage>>> {
  const im = await loadImage(join(RACINE, f));
  if (im.width !== L || im.height !== H) throw new Error(`${f} : ${im.width} × ${im.height}, attendu ${L} × ${H} (npm run source)`);
  return im;
}
function pixels(im: Awaited<ReturnType<typeof loadImage>>, s = 1, dx = 0, dy = 0): Px {
  const c = createCanvas(L, H);
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(im, dx, dy, L * s, H * s);
  return g.getImageData(0, 0, L, H).data;
}
const lumi = (d: Px, q: number) => 0.299 * d[q * 4] + 0.587 * d[q * 4 + 1] + 0.114 * d[q * 4 + 2];

const ref = await charger(principales[0]);
const P = await Promise.all(principales.map(async (f) => pixels(await charger(f))));

// Recaler une slide de secours sur la première : échelle s et décalage (dx, dy), sur un anneau
// de 160 px autour de la zone (hors de ses lettres claires), d'abord au quart, puis au pixel.
const A = P[0];
/** L'écart moyen entre la première et la slide B posée à l'échelle s, décalée de (dx, dy) (B brute, sans canvas). */
function ecart(B: Px, s: number, dx: number, dy: number, pas: number): number {
  let e = 0, n = 0;
  const x0 = Math.max(0, ZX - 160), y0 = Math.max(0, ZY - 160), x1 = Math.min(L, ZX + ZL + 160), y1 = Math.min(H, ZY + ZH + 160);
  for (let y = y0; y < y1; y += pas)
    for (let x = x0; x < x1; x += pas) {
      const bx = Math.round((x - dx) / s), by = Math.round((y - dy) / s);
      if (bx < 0 || by < 0 || bx >= L || by >= H) continue;
      const a = lumi(A, y * L + x), b = lumi(B, by * L + bx);
      if (a > 200 || b > 200) continue;
      e += Math.abs(a - b);
      n++;
    }
  return n > 500 ? e / n : 1e9;
}
async function recaler(f: string): Promise<{ s: number; dx: number; dy: number; e: number }> {
  const im = await charger(f);
  // Déjà calée (le même cadre, à la compression près) : on garde telle quelle.
  const e0 = ecart(pixels(im), 1, 0, 0, 3);
  if (e0 < 6) return { s: 1, dx: 0, dy: 0, e: e0 };
  // Au quart : une copie réduite de la première et de la slide, puis la grille (s, dx, dy).
  const K = 4, l = L / K, h = H / K;
  const petit = (src: Awaited<ReturnType<typeof loadImage>>, s: number, dx: number, dy: number) => {
    const c = createCanvas(l, h);
    const g = c.getContext("2d");
    g.drawImage(src, dx / K, dy / K, (L * s) / K, (H * s) / K);
    return g.getImageData(0, 0, l, h).data;
  };
  const a4 = petit(ref, 1, 0, 0);
  const lu = (d: Px, q: number) => 0.299 * d[q * 4] + 0.587 * d[q * 4 + 1] + 0.114 * d[q * 4 + 2];
  const b4 = petit(im, 1, 0, 0);
  const x0 = Math.max(0, (ZX - 160) / K) | 0, y0 = Math.max(0, (ZY - 160) / K) | 0;
  const x1 = Math.min(l, (ZX + ZL + 160) / K) | 0, y1 = Math.min(h, (ZY + ZH + 160) / K) | 0;
  let best = { s: 1, dx: 0, dy: 0, e: 1e9 };
  for (let s = 0.9; s <= 1.12; s += 0.0025)
    for (let dx = -40; dx <= 40; dx++)
      for (let dy = -40; dy <= 40; dy++) {
        let e = 0, n = 0;
        for (let y = y0; y < y1; y += 2)
          for (let x = x0; x < x1; x += 2) {
            const bx = Math.round((x - dx) / s), by = Math.round((y - dy) / s);
            if (bx < 0 || by < 0 || bx >= l || by >= h) continue;
            const va = lu(a4, y * l + x), vb = lu(b4, by * l + bx);
            if (va > 200 || vb > 200) continue;
            e += Math.abs(va - vb);
            n++;
          }
        if (n > 200 && e / n < best.e) best = { s, dx: dx * K, dy: dy * K, e: e / n };
      }
  // Au pixel, autour du meilleur.
  const brute = pixels(im);
  let fin = { ...best, e: 1e9 };
  for (let s = best.s - 0.003; s <= best.s + 0.003; s += 0.0005)
    for (let dx = best.dx - 5; dx <= best.dx + 5; dx++)
      for (let dy = best.dy - 5; dy <= best.dy + 5; dy++) {
        const e = ecart(brute, s, dx, dy, 3);
        if (e < fin.e) fin = { s, dx, dy, e };
      }
  return fin;
}
const recalages: { slide: string; s: number; dx: number; dy: number; ecart: number }[] = [];
const S: Px[] = [];
for (const f of secours) {
  const r = await recaler(f);
  recalages.push({ slide: f, s: Number(r.s.toFixed(4)), dx: r.dx, dy: r.dy, ecart: Number(r.e.toFixed(2)) });
  console.log(`${f} : recalée (échelle ${r.s.toFixed(4)}, décalage ${r.dx}, ${r.dy}) · écart moyen ${r.e.toFixed(2)}`);
  S.push(pixels(await charger(f), r.s, r.dx, r.dy));
}

const tous = [...P, ...S];
const N = L * H;
// Son texte sur chaque slide : plus clair de 22 que la plus sombre des autres en ce point, et clair ; élargi de 3 px.
function masque(i: number): Uint8Array {
  const d = tous[i];
  const m = new Uint8Array(N);
  for (let y = ZY; y < ZY + ZH; y++)
    for (let x = ZX; x < ZX + ZL; x++) {
      const q = y * L + x;
      if (d[q * 4 + 3] < 255) { m[q] = 1; continue; }
      let min = 1e9;
      for (let j = 0; j < tous.length; j++) if (j !== i && tous[j][q * 4 + 3] === 255) min = Math.min(min, lumi(tous[j], q));
      const v = lumi(d, q);
      if (v > 120 && v > min + 22) m[q] = 1;
    }
  for (let pass = 0; pass < ELARGIR; pass++) {
    const a = m.slice();
    for (let y = Math.max(1, ZY); y < Math.min(H - 1, ZY + ZH); y++)
      for (let x = Math.max(1, ZX); x < Math.min(L - 1, ZX + ZL); x++) {
        const q = y * L + x;
        if (!a[q] && (a[q - 1] || a[q + 1] || a[q - L] || a[q + L] || a[q - L - 1] || a[q - L + 1] || a[q + L - 1] || a[q + L + 1])) m[q] = 1;
      }
  }
  return m;
}
const M = tous.map((_, i) => masque(i));

const out = new Uint8ClampedArray(N * 4);
const etat = new Uint8Array(N); // 0 : ses slides principales, 1 : secours, 2 : trou
let nSecours = 0, nTrous = 0;
for (let q = 0; q < N; q++) {
  const x = q % L, y = (q / L) | 0;
  out[q * 4 + 3] = 255;
  if (!dansZone(x, y)) {
    for (let c = 0; c < 3; c++) out[q * 4 + c] = P[0][q * 4 + c];
    continue;
  }
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < P.length; i++) if (!M[i][q]) { r += P[i][q * 4]; g += P[i][q * 4 + 1]; b += P[i][q * 4 + 2]; n++; }
  if (!n) {
    for (let i = 0; i < S.length; i++) if (!M[P.length + i][q]) { r += S[i][q * 4]; g += S[i][q * 4 + 1]; b += S[i][q * 4 + 2]; n++; }
    if (n) { etat[q] = 1; nSecours++; }
  }
  if (!n) { etat[q] = 2; nTrous++; continue; }
  out[q * 4] = r / n; out[q * 4 + 1] = g / n; out[q * 4 + 2] = b / n;
}
// Les trous : la moyenne de leurs voisins connus, de proche en proche.
const trou = new Uint8Array(N);
for (let q = 0; q < N; q++) if (etat[q] === 2) trou[q] = 1;
for (let tour = 0, reste = nTrous; reste > 0 && tour < 200; tour++) {
  const maj: [number, number, number, number][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const q = y * L + x;
      if (!trou[q]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= L || yy >= H) continue;
          const k = yy * L + xx;
          if (trou[k]) continue;
          r += out[k * 4]; g += out[k * 4 + 1]; b += out[k * 4 + 2]; n++;
        }
      if (n) maj.push([q, r / n, g / n, b / n]);
    }
  for (const [q, r, g, b] of maj) { out[q * 4] = r; out[q * 4 + 1] = g; out[q * 4 + 2] = b; trou[q] = 0; }
  reste -= maj.length;
  if (!maj.length) break;
}

const c = createCanvas(L, H);
const ctx = c.getContext("2d");
const img = ctx.createImageData(L, H);
img.data.set(out);
ctx.putImageData(img, 0, 0);
mkdirSync(join(RACINE, "images", "fond"), { recursive: true });
writeFileSync(join(RACINE, "images", "fond", `${nom}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
writeFileSync(
  join(RACINE, "images", "fond", `${nom}.json`),
  JSON.stringify({ nom, slides: principales, secours: recalages, zone, pixels_secours: nSecours, pixels_refaits: nTrous, le: new Date().toISOString().slice(0, 10) }, null, 1) + "\n",
);
// L'aperçu : les pixels venus du secours en bleu, les trous refaits en rouge, la zone en jaune.
for (let q = 0; q < N; q++) {
  if (etat[q] === 1) { img.data[q * 4] = 40; img.data[q * 4 + 1] = 120; img.data[q * 4 + 2] = 255; }
  if (etat[q] === 2) { img.data[q * 4] = 255; img.data[q * 4 + 1] = 30; img.data[q * 4 + 2] = 30; }
}
ctx.putImageData(img, 0, 0);
if (zoneArg) {
  ctx.strokeStyle = "#ffd200";
  ctx.lineWidth = 2;
  ctx.strokeRect(ZX, ZY, ZL, ZH);
}
mkdirSync(join(RACINE, "sortie", "fond"), { recursive: true });
writeFileSync(join(RACINE, "sortie", "fond", `${nom}.jpg`), c.toBuffer("image/jpeg", 85));
console.log(`images/fond/${nom}.jpg : ${principales.length} slide(s), ${nSecours} pixels du secours, ${nTrous} pixels refaits de leurs voisins · aperçu sortie/fond/${nom}.jpg (À REGARDER)`);
