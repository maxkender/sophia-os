// Usage :
//   npm run zones -- images/source/<post>/<n>.jpg     (ses légendes repérées, sur une grille)
//   npm run zones -- <id> <n> [langue]                  (les zones posées sur sa slide : un original
//                                                         (originaux/<id>.json) en image PROPRE, un
//                                                         ancien remake (posts/<id>.json) dans une langue)
//
// 1. Sur une de SES slides (1080 × 1920) : repère ses textes blancs posés sur
//    la photo (des pixels presque blancs, entourés de plus sombre, en petites
//    lignes), propose leurs zones en JSON (`legende` ; à corriger : `titre`
//    pour un titre gras, `masque` pour un « by @… » à effacer seulement,
//    `tiktok` avec son texte en `ancien` pour le texte de TikTok de
//    @thatgirlvaultco : élargis la zone de 10 px, le recalage fait le reste) et
//    écrit l'aperçu sortie/zones/<post>_<n>.jpg : la slide, une grille tous
//    les 100 px, les zones proposées en bleu. À REGARDER avec Read.
// 2. Sur un post : rend la slide n (en français, ou dans la langue donnée) avec ses zones tracées
//    (sortie/zones/<id>_<n>.jpg), pour vérifier qu'aucune zone ne mord un
//    plat ni ne laisse une trace de son texte.
// Règle : la zone d'une légende serre son texte (10 à 16 px autour) : la
// retouche ne refait que les pixels clairs du texte, mais un plat blanc dans
// la zone serait pris pour du texte.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { lireOriginal } from "./api.ts";
import { H, L, lirePost, RACINE, rendreSlide, type Slide } from "./slides.ts";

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

if ((args.length === 2 || args.length === 3) && /^lo-\d+$/.test(args[0])) {
  // Un original (mode texte) : son image propre ; un ancien remake : la slide dans une langue (le français par défaut).
  const original = existsSync(join(RACINE, "originaux", `${args[0]}.json`));
  const o = original ? lireOriginal(args[0]) : null;
  const post = o ? { id: o.source_id, slides: o.slides as unknown as Slide[] } : lirePost(args[0]);
  const n = Number(args[1]);
  const s = post.slides[n - 1];
  if (!s) throw new Error(`${args[0]} : pas de slide ${n}`);
  const img = await loadImage(await rendreSlide(post, s, args[2] ?? "fr", original ? "propre" : "langue"));
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  grille(ctx);
  ctx.lineWidth = 3;
  for (const z of s.zones) {
    ctx.strokeStyle = z.type === "calyra" ? "#1FA35B" : z.type === "image" ? "#FF8A00" : "#1E6BFF";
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
  return { id: `l${i + 1}`, type: "legende", box: [x, y, Math.min(L, (b.x1 + 1) * P + m) - x, Math.min(H, (b.y1 + 1) * P + m) - y] as [number, number, number, number] };
});
console.log(JSON.stringify(zones));
for (const z of zones) console.log(`${z.id} ${z.box.join(",")} (à vérifier : une légende, un titre gras, un « by @… » à masquer, ou un faux repérage)`);
grille(ctx);
ctx.lineWidth = 3;
ctx.strokeStyle = "#1E6BFF";
for (const z of zones) {
  ctx.strokeRect(...z.box);
  ctx.fillStyle = "#1E6BFF";
  ctx.font = "24px sans-serif";
  ctx.fillText(z.id, z.box[0] + 4, z.box[1] - 6);
}
const sortie = join(dossier, `${basename(dirname(f))}_${basename(f, ".jpg")}.jpg`);
writeFileSync(sortie, c.toBuffer("image/jpeg", 85));
console.log(`aperçu : ${sortie.replace(`${RACINE}/`, "")}`);
