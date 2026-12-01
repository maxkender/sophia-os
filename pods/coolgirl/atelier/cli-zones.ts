// Usage :
//   npm run zones -- images/source/<post>/<n>.jpg     (ses cartes blanches et ses textes repérés, sur une grille)
//   npm run zones -- <id du post> <n>                   (les zones du post posées sur sa slide)
//
// 1. Sur une de SES slides (1080 × 1350) : repère ses CARTES blanches
//    arrondies (zone `carte`, avec la taille de ses puces estimée) et ses
//    textes blancs posés sur la photo (zones `titre` ou `texte` à trier), les
//    propose en JSON et écrit l'aperçu sortie/zones/<post>_<n>.jpg : la slide,
//    une grille tous les 100 px, les zones en bleu. À REGARDER avec Read.
// 2. Sur un post : rend la slide n en langue source avec ses zones tracées.
// Règle : la zone d'une carte serre sa carte (la nôtre la recouvre, au moins
// aussi grande) ; celle d'un texte sur la photo serre son texte (10 à 15 px
// autour) et ne couvre jamais un objet blanc ou brillant de la photo.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { LANGUE_SOURCE } from "./api.ts";
import { H, L, lirePost, RACINE, rendreSlide } from "./slides.ts";

const args = process.argv.slice(2);
const dossier = join(RACINE, "sortie", "zones");
mkdirSync(dossier, { recursive: true });

function grille(ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>) {
  ctx.lineWidth = 1;
  ctx.font = "18px sans-serif";
  for (let x = 100; x < L; x += 100) {
    ctx.strokeStyle = "rgba(255,0,0,0.45)";
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    ctx.fillStyle = "#ff2020"; ctx.fillText(String(x), x + 3, 18);
  }
  for (let y = 100; y < H; y += 100) {
    ctx.strokeStyle = "rgba(255,0,0,0.45)";
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(L, y); ctx.stroke();
    ctx.fillStyle = "#ff2020"; ctx.fillText(String(y), 3, y - 3);
  }
}

if (args.length === 2 && /^cg-\d+$/.test(args[0])) {
  const post = lirePost(args[0]);
  const n = Number(args[1]);
  const s = post.slides[n - 1];
  if (!s) throw new Error(`${args[0]} : pas de slide ${n}`);
  const img = await loadImage(await rendreSlide(post, s, LANGUE_SOURCE));
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  grille(ctx);
  ctx.lineWidth = 3;
  for (const z of s.zones) {
    ctx.strokeStyle = (z.type === "artura" || z.artura) ? "#1FA35B" : z.type === "image" ? "#FF8A00" : "#1E6BFF";
    ctx.strokeRect(...z.box);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = "24px sans-serif";
    ctx.fillText(`${z.id} ${z.type}`, z.box[0] + 4, z.box[1] - 6);
  }
  const f = join(dossier, `${args[0]}_${n}.jpg`);
  writeFileSync(f, c.toBuffer("image/jpeg", 85));
  console.log(`aperçu : ${f.replace(`${RACINE}/`, "")}`);
  process.exit(0);
}

const f = args[0];
if (!f) throw new Error("usage : npm run zones -- images/source/<post>/<n>.jpg | <id du post> <n>");
const img = await loadImage(readFileSync(join(RACINE, f)));
if (img.width !== L || img.height !== H) throw new Error(`${f} : ${img.width} × ${img.height}, attendu ${L} × ${H}`);
const c = createCanvas(L, H);
const ctx = c.getContext("2d");
ctx.drawImage(img, 0, 0);
const d = ctx.getImageData(0, 0, L, H).data;
const lum = (x: number, y: number) => {
  const i = (y * L + x) * 4;
  return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
};
// Ses cartes : de grandes taches presque blanches et peu saturées.
const blancCarte = (x: number, y: number) => {
  const i = (y * L + x) * 4;
  return d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 12;
};
const Q = 8;
const QW = Math.ceil(L / Q), QH = Math.ceil(H / Q);
const plein = new Uint8Array(QW * QH);
for (let cy = 0; cy < QH; cy++)
  for (let cx = 0; cx < QW; cx++) {
    let n = 0, t = 0;
    for (let y = cy * Q; y < Math.min(H, cy * Q + Q); y++) for (let x = cx * Q; x < Math.min(L, cx * Q + Q); x++) { t++; if (blancCarte(x, y)) n++; }
    plein[cy * QW + cx] = n > t * 0.55 ? 1 : 0;
  }
const vuC = new Uint8Array(QW * QH);
const cartes: { id: string; type: "carte"; box: [number, number, number, number]; taille: number }[] = [];
for (let i = 0; i < plein.length; i++) {
  if (!plein[i] || vuC[i]) continue;
  const pile = [i];
  vuC[i] = 1;
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
  while (pile.length) {
    const k = pile.pop()!;
    const cx = k % QW, cy = Math.floor(k / QW);
    x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); n++;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= QW || ny >= QH) continue;
        const j = ny * QW + nx;
        if (plein[j] && !vuC[j]) { vuC[j] = 1; pile.push(j); }
      }
  }
  let w = (x1 - x0 + 1) * Q, h = (y1 - y0 + 1) * Q;
  if (w < 200 || h < 150 || n * Q * Q < w * h * 0.45) continue;
  // Ses bords au pixel près : la première colonne (ou rangée) en grande partie blanche, au milieu de la carte.
  const colBlanche = (x: number, ya: number, yb: number) => { let k = 0; for (let y = ya; y < yb; y++) if (blancCarte(x, y)) k++; return k > (yb - ya) * 0.6; };
  const rangBlanc = (y: number, xa: number, xb: number) => { let k = 0; for (let x = xa; x < xb; x++) if (blancCarte(x, y)) k++; return k > (xb - xa) * 0.6; };
  const ya = y0 * Q + Math.round(h * 0.3), yb = y0 * Q + Math.round(h * 0.7), xa = x0 * Q + Math.round(w * 0.3), xb = x0 * Q + Math.round(w * 0.7);
  let gx = x0 * Q - Q; while (gx < x0 * Q + Q && !colBlanche(Math.max(0, gx), ya, yb)) gx++;
  let dx = (x1 + 1) * Q + Q; while (dx > (x1 + 1) * Q - Q && !colBlanche(Math.min(L - 1, dx), ya, yb)) dx--;
  let hy = y0 * Q - Q; while (hy < y0 * Q + Q && !rangBlanc(Math.max(0, hy), xa, xb)) hy++;
  let by = (y1 + 1) * Q + Q; while (by > (y1 + 1) * Q - Q && !rangBlanc(Math.min(H - 1, by), xa, xb)) by--;
  gx = Math.max(0, gx); hy = Math.max(0, hy); dx = Math.min(L - 1, dx); by = Math.min(H - 1, by);
  w = dx - gx + 1; h = by - hy + 1;
  // Sa taille de puce : le pas entre ses lignes de texte sombre (autocorrélation du profil), divisé par 1,47.
  const profil: number[] = [];
  for (let y = hy; y <= by; y++) {
    let sombre = 0;
    for (let x = gx + 20; x < dx - 20; x++) {
      const k = (y * L + x) * 4;
      if (d[k] + d[k + 1] + d[k + 2] < 450) sombre++;
    }
    profil.push(sombre);
  }
  const moy = profil.reduce((a, b) => a + b, 0) / profil.length;
  const corr: number[] = [];
  for (let p = 0; p <= 70; p++) {
    let s = 0;
    for (let i = 0; i + p < profil.length; i++) s += (profil[i] - moy) * (profil[i + p] - moy);
    corr.push(p < 22 ? -Infinity : s / (profil.length - p));
  }
  // Le plus petit pas presque aussi corrélé que le meilleur (pas un multiple de son pas).
  const max = Math.max(...corr);
  let pas = 36;
  for (let p = 23; p < 70; p++) if (corr[p] >= max * 0.7 && corr[p] >= corr[p - 1] && corr[p] >= corr[p + 1]) { pas = p; break; }
  cartes.push({ id: `c${cartes.length + 1}`, type: "carte", box: [gx, hy, w, h], taille: Math.round((pas / 1.47) * 2) / 2 });
}
const dansCarte = (x: number, y: number) => cartes.some((c) => x >= c.box[0] - 6 && x <= c.box[0] + c.box[2] + 6 && y >= c.box[1] - 6 && y <= c.box[1] + c.box[3] + 6);
for (const c of cartes) console.log(`${c.id} carte ${c.box.join(",")} · puces ≈ ${c.taille} px`);

// Cases de 8 px : « texte blanc » quand quelques pixels presque blancs y côtoient du nettement plus sombre.
const P = 8;
const CW = Math.ceil(L / P), CH = Math.ceil(H / P);
const txt = new Uint8Array(CW * CH);
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++) {
    let blancs = 0, sombres = 0, n = 0;
    for (let y = cy * P; y < Math.min(H, cy * P + P); y++)
      for (let x = cx * P; x < Math.min(L, cx * P + P); x++) {
        const v = lum(x, y);
        n++;
        if (dansCarte(x, y)) continue;
        if (v > 238) blancs++;
        else if (v < 200) sombres++;
      }
    if (blancs > n * 0.08 && blancs < n * 0.6 && sombres > n * 0.25) txt[cy * CW + cx] = 1;
  }
// Regroupe en lignes (cases voisines, trous de 3 cases au plus), puis en blocs.
const vu = new Uint8Array(CW * CH);
type B = { x0: number; y0: number; x1: number; y1: number; n: number };
const blocs: B[] = [];
for (let i = 0; i < txt.length; i++) {
  if (!txt[i] || vu[i]) continue;
  const pile = [i];
  vu[i] = 1;
  const b: B = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 };
  while (pile.length) {
    const k = pile.pop()!;
    const cx = k % CW, cy = Math.floor(k / CW);
    b.x0 = Math.min(b.x0, cx); b.x1 = Math.max(b.x1, cx); b.y0 = Math.min(b.y0, cy); b.y1 = Math.max(b.y1, cy); b.n++;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
        const j = ny * CW + nx;
        if (txt[j] && !vu[j]) { vu[j] = 1; pile.push(j); }
      }
  }
  const w = (b.x1 - b.x0 + 1) * P, h = (b.y1 - b.y0 + 1) * P;
  // Une ligne de texte : large et basse, assez de cases.
  if (b.n >= 6 && w >= 60 && h <= 140 && w > h * 1.6) blocs.push(b);
}
const zones = blocs.map((b, i) => {
  const m = 12;
  const x = Math.max(0, b.x0 * P - m), y = Math.max(0, b.y0 * P - m);
  return { id: `t${i + 1}`, type: "texte", box: [x, y, Math.min(L, (b.x1 + 1) * P + m) - x, Math.min(H, (b.y1 + 1) * P + m) - y] as [number, number, number, number] };
});
console.log(JSON.stringify([...cartes, ...zones]));
for (const z of zones) console.log(`${z.id} ${z.box.join(",")} (à vérifier : un titre, un texte, un « by @… » à masquer, ou un faux repérage)`);
grille(ctx);
ctx.lineWidth = 3;
ctx.strokeStyle = "#1E6BFF";
for (const z of [...cartes, ...zones]) {
  ctx.strokeRect(...z.box);
  ctx.fillStyle = "#1E6BFF";
  ctx.font = "24px sans-serif";
  ctx.fillText(z.id, z.box[0] + 4, z.box[1] - 6);
}
const sortie = join(dossier, `${basename(dirname(f))}_${basename(f, ".jpg")}.jpg`);
writeFileSync(sortie, c.toBuffer("image/jpeg", 85));
console.log(`aperçu : ${sortie.replace(`${RACINE}/`, "")}`);
