// Usage :
//   npm run zones -- images/source/<post>/<n>.jpg [y0]   (ses textes noirs repérés, sur une grille)
//   npm run zones -- <id du post> <n>                     (les zones du post posées sur sa slide)
//
// 1. Sur une de SES slides de repas (1080 × 1920, fond blanc) : repère ses
//    textes noirs (des pixels sombres et gris neutre) sous y0 (1000 par
//    défaut : sous le plat), ligne par ligne puis mot par mot (un écart de
//    plus de 28 px sépare deux étiquettes), avec l'étendue de leur ENCRE
//    (x0-x1, y haut-bas) : le nom du repas (la plus haute, ~80 px), sa
//    phrase (2 à 3 lignes de 35-50 px), puis les étiquettes de ses
//    ingrédients (une rangée par ligne de vignettes). Une vignette sombre
//    (chocolat, poivre) peut sortir comme une fausse ligne : à écarter.
//    Écrit l'aperçu sortie/zones/<post>_<n>.jpg : la slide, une grille tous
//    les 100 px, les lignes repérées en bleu. À REGARDER avec Read.
//    Sur sa couverture (texte blanc sur photo), mesure à l'œil sur la grille.
// 2. Sur un post : rend la slide n en langue source avec ses zones tracées
//    (sortie/zones/<id>_<n>.jpg) : la zone effacée en bleu, la zone
//    d'écriture en pointillés, pour vérifier qu'aucune zone ne mord une
//    vignette. Puis `npm run rendu -- <id> --efface` : ses textes effacés
//    sans rien réécrire, aucune trace ne doit rester.
// Règle : la zone effacée serre son encre (10 à 13 px autour) et ne touche
// jamais une vignette ; la zone d'écriture part du haut de son encre (`ecrire`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { LANGUE_SOURCE } from "./api.ts";
import { H, L, lirePost, RACINE, rendreSlide } from "./slides.ts";

const args = process.argv.slice(2);
const dossier = join(RACINE, "sortie", "zones");
mkdirSync(dossier, { recursive: true });
type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;

function grille(ctx: Ctx) {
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

if (args.length === 2 && /^rn-\d+$/.test(args[0])) {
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
    ctx.strokeStyle = z.type === "calyra" || z.type === "logo" ? "#1FA35B" : z.type === "image" ? "#FF8A00" : "#1E6BFF";
    ctx.setLineDash([]);
    ctx.strokeRect(...z.box);
    if (z.ecrire) {
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(...z.ecrire);
    }
    ctx.setLineDash([]);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = "22px sans-serif";
    ctx.fillText(`${z.id} ${z.type}`, z.box[0] + 4, z.box[1] - 6);
  }
  const f = join(dossier, `${args[0]}_${n}.jpg`);
  writeFileSync(f, c.toBuffer("image/jpeg", 85));
  console.log(`aperçu : ${f.replace(`${RACINE}/`, "")}`);
  process.exit(0);
}

const f = args[0];
if (!f) throw new Error("usage : npm run zones -- images/source/<post>/<n>.jpg [y0] | <id du post> <n>");
const y0 = Number(args[1] ?? 1000);
const img = await loadImage(readFileSync(join(RACINE, f)));
if (img.width !== L || img.height !== H) throw new Error(`${f} : ${img.width} × ${img.height}, attendu ${L} × ${H}`);
const c = createCanvas(L, H);
const ctx = c.getContext("2d");
ctx.drawImage(img, 0, 0);
const d = ctx.getImageData(0, 0, L, H).data;
// Son texte : sombre et gris neutre (ses vignettes sont en couleur).
const noir = (x: number, y: number) => {
  const k = (y * L + x) * 4;
  const mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]);
  return mx < 110 && mx - mn < 22;
};
const rangees: number[] = [];
for (let y = y0; y < H; y++) {
  let n = 0;
  for (let x = 0; x < L; x++) if (noir(x, y)) n++;
  rangees.push(n);
}
type Mot = { x0: number; x1: number };
const lignes: { y0: number; y1: number; mots: Mot[] }[] = [];
for (let j = 0; j < rangees.length; ) {
  if (rangees[j] < 2) { j++; continue; }
  let k = j;
  while (k < rangees.length && rangees[k] >= 2) k++;
  if (k - j >= 8) {
    const a = y0 + j, b = y0 + k - 1;
    const col = new Array<number>(L).fill(0);
    for (let y = a; y <= b; y++) for (let x = 0; x < L; x++) if (noir(x, y)) col[x]++;
    const mots: Mot[] = [];
    for (let x = 0; x < L; ) {
      if (!col[x]) { x++; continue; }
      let fin = x, vide = 0, i = x;
      while (i < L && vide <= 28) { if (col[i]) { fin = i; vide = 0; } else vide++; i++; }
      mots.push({ x0: x, x1: fin });
      x = i;
    }
    lignes.push({ y0: a, y1: b, mots });
  }
  j = k;
}
for (const l of lignes)
  console.log(`encre y ${l.y0}-${l.y1} (h ${l.y1 - l.y0 + 1}) : ${l.mots.map((m) => `x ${m.x0}-${m.x1} (l ${m.x1 - m.x0 + 1}, centre ${Math.round((m.x0 + m.x1) / 2)})`).join("  ")}`);
console.log("\nÀ vérifier sur l'aperçu : le nom du repas, sa phrase, les étiquettes (une fausse ligne = une vignette sombre).");
grille(ctx);
ctx.lineWidth = 2;
ctx.strokeStyle = "#1E6BFF";
for (const l of lignes) for (const m of l.mots) ctx.strokeRect(m.x0 - 3, l.y0 - 3, m.x1 - m.x0 + 6, l.y1 - l.y0 + 6);
const sortie = join(dossier, `${basename(dirname(f))}_${basename(f, ".jpg")}.jpg`);
writeFileSync(sortie, c.toBuffer("image/jpeg", 85));
console.log(`aperçu : ${sortie.replace(`${RACINE}/`, "")}`);
