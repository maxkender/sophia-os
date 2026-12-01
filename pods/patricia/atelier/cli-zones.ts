// Usage :
//   npm run zones -- images/source/<post>/<n>.jpg     (ses textes repérés, sur une grille)
//   npm run zones -- <id du post> <n>                   (les zones du post posées sur sa slide)
//
// 1. Sur une de SES slides (1080 × 1920) : repère ses textes (blancs sur la
//    photo de sa couverture, noirs sur ses illustrations), en petites lignes,
//    propose leurs zones en JSON (`titre` ; à corriger : `sous` pour ses
//    répétitions, `couverture` pour sa question, `masque` pour un @) et
//    écrit l'aperçu sortie/zones/<post>_<n>.jpg : la slide, une grille tous
//    les 100 px, les zones proposées en bleu. À REGARDER avec Read.
// 2. Sur un post : rend la slide n en langue source avec ses zones tracées
//    (sortie/zones/<id>_<n>.jpg), pour vérifier qu'aucune zone ne mord un
//    plat ni ne laisse une trace de son texte.
// Règle : la zone d'un texte serre ses lettres (8 à 12 px autour) : la
// retouche ne refait que les pixels du texte, mais un trait noir de son
// illustration (un legging, des cheveux) dans la zone serait pris pour du texte.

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

if (args.length === 2 && /^pa-\d+$/.test(args[0])) {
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
    // Un texte blanc sur une photo sombre, ou un texte noir sur son fond blanc.
    let noirs = 0, clairs = 0;
    for (let y = cy * P; y < Math.min(H, cy * P + P); y++)
      for (let x = cx * P; x < Math.min(L, cx * P + P); x++) {
        const v = lum(x, y);
        if (v < 90) noirs++;
        else if (v > 230) clairs++;
      }
    if ((blancs > n * 0.08 && blancs < n * 0.6 && sombres > n * 0.25) || (noirs > n * 0.08 && noirs < n * 0.6 && clairs > n * 0.3)) txt[cy * CW + cx] = 1;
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
  return { id: `t${i + 1}`, type: "titre", box: [x, y, Math.min(L, (b.x1 + 1) * P + m) - x, Math.min(H, (b.y1 + 1) * P + m) - y] as [number, number, number, number] };
});
console.log(JSON.stringify(zones));
for (const z of zones) console.log(`${z.id} ${z.box.join(",")} (à vérifier : un nom d'exercice, ses répétitions, sa question de couverture, ou un faux repérage)`);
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
