// Usage : npm run zones -- images/siennes/<post>/<n>.jpg   (ses textes repérés, sur une grille)
//         npm run zones -- <fg-NNN> <n> [langue]          (les zones du post tracées sur la slide rendue)
//
// Propose les zones d'une de SES slides (fond lavande uni) : ses blocs de texte
// (`titre` quand les lignes sont grandes, `texte` sinon) et ses images
// (`image ?` : ses illustrations, à garder ; sa case d'appli → `calyra`).
// Imprime les zones en JSON (à recopier dans le post, puis à corriger : une
// pastille rose devient `pastille`, un nom d'exercice `item`) et écrit
// l'aperçu sortie/zones/<post>_<n>.jpg (textes en bleu, images en orange,
// une grille tous les 100 px) À REGARDER avec Read.
// Règle : une zone de texte ne touche jamais une illustration ni un trait de
// séparation ; elle prend la place libre autour de son texte (une langue plus
// longue doit y tenir).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { H, L, lirePost, RACINE, rendreSlide } from "./slides.ts";

const f = process.argv[2];
if (!f) throw new Error("usage : npm run zones -- images/siennes/<post>/<n>.jpg | <fg-NNN> <n> [langue]");
if (/^fg-\d+$/.test(f)) {
  // Les zones d'un post, tracées sur sa slide rendue (effacée et réécrite), avec la grille.
  const post = lirePost(f);
  const n = Number(process.argv[3] ?? 1);
  const s = post.slides[n - 1];
  if (!s) throw new Error(`${f} : pas de slide ${n}`);
  const rendu = await loadImage(await rendreSlide(post, s, process.argv[4] ?? "en"));
  const c = createCanvas(L, H);
  const g = c.getContext("2d");
  g.drawImage(rendu, 0, 0);
  g.font = "18px sans-serif";
  for (let x = 100; x < L; x += 100) { g.fillStyle = "rgba(255,0,0,0.35)"; g.fillRect(x, 0, 1, H); g.fillStyle = "#f00"; g.fillText(String(x), x + 3, 18); }
  for (let y = 100; y < H; y += 100) { g.fillStyle = "rgba(255,0,0,0.35)"; g.fillRect(0, y, L, 1); g.fillStyle = "#f00"; g.fillText(String(y), 3, y - 3); }
  g.lineWidth = 2;
  for (const z of s.zones) {
    g.strokeStyle = z.type === "calyra" ? "#FF8A00" : "#1E6BFF";
    g.strokeRect(...z.box);
    if (z.efface) { g.strokeStyle = "#00B050"; g.strokeRect(...z.efface); }
    g.fillStyle = g.strokeStyle;
    g.font = "20px sans-serif";
    g.fillText(z.id, z.box[0] + 3, z.box[1] + 20);
  }
  const dossier = join(RACINE, "sortie", "zones");
  mkdirSync(dossier, { recursive: true });
  const sortie = join(dossier, `${f}_${n}.jpg`);
  writeFileSync(sortie, c.toBuffer("image/jpeg", 85));
  console.log(`aperçu : ${sortie.replace(`${RACINE}/`, "")}`);
  process.exit(0);
}
const img = await loadImage(readFileSync(join(RACINE, f)));
if (img.width !== L || img.height !== H) throw new Error(`${f} : ${img.width} × ${img.height}, attendu ${L} × ${H}`);
const c = createCanvas(L, H);
const ctx = c.getContext("2d");
ctx.drawImage(img, 0, 0);
const d = ctx.getImageData(0, 0, L, H).data;
const nonBlanc = (x: number, y: number) => {
  const i = (y * L + x) * 4;
  return d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235;
};

// 1. Les images : des cases de 6 px presque pleines, regroupées en grands rectangles.
const P = 6;
const CW = Math.ceil(L / P), CH = Math.ceil(H / P);
const plein = new Uint8Array(CW * CH);
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++) {
    let n = 0, t = 0;
    for (let y = cy * P; y < Math.min(H, cy * P + P); y++) for (let x = cx * P; x < Math.min(L, cx * P + P); x++) { t++; if (nonBlanc(x, y)) n++; }
    plein[cy * CW + cx] = n / t > 0.6 ? 1 : 0;
  }
const vu = new Uint8Array(CW * CH);
type Boite = { x0: number; y0: number; x1: number; y1: number; n: number };
const images: Boite[] = [];
for (let i = 0; i < plein.length; i++) {
  if (!plein[i] || vu[i]) continue;
  const pile = [i];
  vu[i] = 1;
  const b: Boite = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 };
  while (pile.length) {
    const k = pile.pop()!;
    const cx = k % CW, cy = Math.floor(k / CW);
    b.x0 = Math.min(b.x0, cx); b.x1 = Math.max(b.x1, cx); b.y0 = Math.min(b.y0, cy); b.y1 = Math.max(b.y1, cy); b.n++;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
      const j = ny * CW + nx;
      if (plein[j] && !vu[j]) { vu[j] = 1; pile.push(j); }
    }
  }
  const lw = (b.x1 - b.x0 + 1) * P, lh = (b.y1 - b.y0 + 1) * P;
  if (lw >= 90 && lh >= 90 && b.n * P * P > lw * lh * 0.35) images.push(b);
}
const dansImage = (x: number, y: number) => images.some((b) => x >= b.x0 * P - 4 && x <= (b.x1 + 1) * P + 4 && y >= b.y0 * P - 4 && y <= (b.y1 + 1) * P + 4);

// 2. Les lignes de texte : rangées de pixels sombres hors des images.
const sombre = (x: number, y: number) => {
  const i = (y * L + x) * 4;
  // Son cadre violet fin (à 12 px du bord) ne compte pas.
  return x > 22 && x < L - 22 && y > 22 && y < H - 22 && d[i] + d[i + 1] + d[i + 2] < 620 && !dansImage(x, y);
};
type Ligne = { y0: number; y1: number; x0: number; x1: number };
const lignes: Ligne[] = [];
let cur: Ligne | null = null;
for (let y = 0; y < H; y++) {
  let x0 = -1, x1 = -1;
  for (let x = 0; x < L; x++) if (sombre(x, y)) { if (x0 < 0) x0 = x; x1 = x; }
  if (x0 >= 0) {
    if (!cur) cur = { y0: y, y1: y, x0, x1 };
    else { cur.y1 = y; cur.x0 = Math.min(cur.x0, x0); cur.x1 = Math.max(cur.x1, x1); }
  } else if (cur) {
    if (cur.y1 - cur.y0 >= 8) lignes.push(cur);
    cur = null;
  }
}
if (cur && cur.y1 - cur.y0 >= 8) lignes.push(cur);

// 3. Les blocs : lignes de même hauteur, proches.
type Bloc = { lignes: Ligne[] };
const blocs: Bloc[] = [];
for (const l of lignes) {
  const b = blocs.at(-1);
  const hl = l.y1 - l.y0;
  const prec = b?.lignes.at(-1);
  if (b && prec && l.y0 - prec.y1 < Math.max(hl, prec.y1 - prec.y0) * 1.3 && Math.abs(hl - (prec.y1 - prec.y0)) < Math.max(12, hl * 0.4)) b.lignes.push(l);
  else blocs.push({ lignes: [l] });
}
const zones = blocs.map((b, i) => {
  const x0 = Math.min(...b.lignes.map((l) => l.x0)), x1 = Math.max(...b.lignes.map((l) => l.x1));
  const y0 = b.lignes[0].y0, y1 = b.lignes.at(-1)!.y1;
  const hm = b.lignes.reduce((a, l) => a + (l.y1 - l.y0), 0) / b.lignes.length;
  const centres = b.lignes.map((l) => (l.x0 + l.x1) / 2);
  const centre = centres.every((cx) => Math.abs(cx - L / 2) < 40) && b.lignes.some((l) => l.x0 > 120);
  const type = hm > 50 ? "titre" : centre && b.lignes.length <= 2 ? "petit" : "texte";
  const m = type === "titre" ? 14 : 8;
  // Taille estimée : pas entre deux lignes / interligne du type, sinon hauteur de ligne / 0,85.
  const pasMoyen = b.lignes.length > 1 ? (b.lignes.at(-1)!.y1 - b.lignes[0].y1) / (b.lignes.length - 1) : 0;
  const taille = Math.round(pasMoyen ? pasMoyen / (type === "titre" ? 1.12 : 1.16) : hm / 0.85);
  return { id: `${type[0]}${i + 1}`, type, taille, box: [Math.max(0, x0 - m), Math.max(0, y0 - m), Math.min(L, x1 + m) - Math.max(0, x0 - m), Math.min(H, y1 + m) - Math.max(0, y0 - m)] as [number, number, number, number], ...(type === "texte" && centre ? { align: "centre" } : {}), lignes: b.lignes.length };
});
const zImages = images.map((b, i) => ({ id: `i${i + 1}`, type: "image ?", box: [b.x0 * P, b.y0 * P, (b.x1 - b.x0 + 1) * P, (b.y1 - b.y0 + 1) * P] }));

console.log(JSON.stringify([...zones.map(({ lignes, ...z }) => z), ...zImages]));
for (const z of zones) console.log(`${z.id} ${z.type} ${z.lignes} ligne(s) ${z.box.join(",")} · taille ≈ ${z.taille} px`);
for (const z of zImages) console.log(`${z.id} image ${z.box.join(",")} : son illustration, à garder (sa case d'appli → calyra)`);

// L'aperçu : une grille tous les 100 px, puis les zones.
ctx.lineWidth = 1;
ctx.font = "18px sans-serif";
for (let x = 100; x < L; x += 100) { ctx.strokeStyle = "rgba(255,0,0,0.4)"; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); ctx.fillStyle = "#f00"; ctx.fillText(String(x), x + 3, 18); }
for (let y = 100; y < H; y += 100) { ctx.strokeStyle = "rgba(255,0,0,0.4)"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(L, y); ctx.stroke(); ctx.fillStyle = "#f00"; ctx.fillText(String(y), 3, y - 3); }
ctx.lineWidth = 4;
for (const z of zones) { ctx.strokeStyle = "#1E6BFF"; ctx.strokeRect(...z.box); ctx.fillStyle = "#1E6BFF"; ctx.font = "28px sans-serif"; ctx.fillText(z.id, z.box[0] + 4, z.box[1] + 28); }
for (const z of zImages) { ctx.strokeStyle = "#FF8A00"; ctx.strokeRect(...(z.box as [number, number, number, number])); ctx.fillStyle = "#FF8A00"; ctx.font = "28px sans-serif"; ctx.fillText(z.id, z.box[0] + 6, z.box[1] + 30); }
const dossier = join(RACINE, "sortie", "zones");
mkdirSync(dossier, { recursive: true });
const sortie = join(dossier, `${basename(dirname(f))}_${basename(f, ".jpg")}.jpg`);
writeFileSync(sortie, c.toBuffer("image/jpeg", 85));
console.log(`aperçu : ${sortie.replace(`${RACINE}/`, "")}`);
