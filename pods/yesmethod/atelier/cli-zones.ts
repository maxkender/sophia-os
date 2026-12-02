// Usage :
//   npm run zones -- images/source/<post>/<n>.jpg     (ses pastilles roses repérées)
//   npm run zones -- <id du post> <n>                   (les zones du post posées sur sa slide)
//
// 1. Sur une de SES slides (1080 × 1350) : repère ses blocs de pastilles roses
//    (une pastille par ligne, collées), propose leurs zones `pastille` en JSON
//    avec une taille de texte estimée, et écrit l'aperçu sortie/zones/<post>_<n>.jpg
//    (une grille tous les 100 px, les zones en bleu). À REGARDER avec Read.
// 2. Sur un post : rend la slide n en langue source avec ses zones tracées.
// Règle : la zone d'une pastille serre son bloc rose (4 px autour) : tout ce
// qui est rose dedans est repeint, ses lettres comprises.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { LANGUE_SOURCE } from "./api.ts";
import { H, L, lirePost, RACINE, rendreSlide } from "./slides.ts";

const args = process.argv.slice(2);
const dossier = join(RACINE, "sortie", "zones");
mkdirSync(dossier, { recursive: true });
type C2 = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;
function grille(ctx: C2) {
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

if (args.length === 2 && /^ym-\d+$/.test(args[0])) {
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
    ctx.strokeStyle = z.type === "calyra" ? "#1FA35B" : "#1E6BFF";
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
const rose = (x: number, y: number) => {
  const i = (y * L + x) * 4;
  return d[i] > 215 && d[i + 2] > 160 && d[i + 1] < 215 && d[i] - d[i + 1] > 25 && d[i + 2] - d[i + 1] > 0;
};
const P = 6;
const CW = Math.ceil(L / P), CH = Math.ceil(H / P);
const cel = new Uint8Array(CW * CH);
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++) {
    let n = 0, t = 0;
    for (let y = cy * P; y < Math.min(H, cy * P + P); y++) for (let x = cx * P; x < Math.min(L, cx * P + P); x++) { t++; if (rose(x, y)) n++; }
    cel[cy * CW + cx] = n > t * 0.3 ? 1 : 0;
  }
const vu = new Uint8Array(CW * CH);
const zones: { id: string; type: "pastille"; box: [number, number, number, number]; taille: number; lignes: number }[] = [];
for (let i = 0; i < cel.length; i++) {
  if (!cel[i] || vu[i]) continue;
  const pile = [i];
  vu[i] = 1;
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
  while (pile.length) {
    const k = pile.pop()!;
    const cx = k % CW, cy = Math.floor(k / CW);
    x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); n++;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= CW || ny >= CH) continue;
        const j = ny * CW + nx;
        if (cel[j] && !vu[j]) { vu[j] = 1; pile.push(j); }
      }
  }
  if (n < 30) continue;
  const bx = Math.max(0, x0 * P - 4), by = Math.max(0, y0 * P - 4);
  const bw = Math.min(L, (x1 + 1) * P + 4) - bx, bh = Math.min(H, (y1 + 1) * P + 4) - by;
  // Les lignes : rangées de pixels sombres (ses lettres) dans le bloc.
  let lignes = 0, dedans = false, hauteurs = 0;
  let debut = 0;
  for (let y = by; y < by + bh; y++) {
    let sombre = 0;
    for (let x = bx; x < bx + bw; x++) {
      const k = (y * L + x) * 4;
      if (d[k] + d[k + 1] + d[k + 2] < 200) sombre++;
    }
    if (sombre > 2 && !dedans) { dedans = true; debut = y; lignes++; }
    else if (sombre <= 2 && dedans) { dedans = false; hauteurs += y - debut; }
  }
  const taille = lignes ? Math.round(bh / lignes / 1.4) : 0;
  zones.push({ id: `p${zones.length + 1}`, type: "pastille", box: [bx, by, bw, bh], taille, lignes });
}
console.log(JSON.stringify(zones.map(({ lignes, ...z }) => z)));
for (const z of zones) console.log(`${z.id} ${z.box.join(",")} · ${z.lignes} ligne(s) · taille ≈ ${z.taille} px`);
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
