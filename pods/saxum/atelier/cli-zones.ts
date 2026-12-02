// Usage :
//   npm run zones -- images/source/<post>/<n>.jpg
//   npm run zones -- images/source/<post>/<n>.jpg --ancien "Glow up tips for white guys"
//   npm run zones -- <sx-NNN> <n>
//
// 1. Sur une de SES slides (1080 × 1440, `npm run source`) : dit si ses
//    cases sont en double (haut-gauche = bas-droite, haut-droite = bas-gauche,
//    décalées de 540 × 720 : l'écart moyen, < 6 = la même photo) et repère ses
//    textes (blanc cerclé de noir) : une bande par ligne, avec sa boîte.
//    Aperçu sortie/zones/<post>-<n>.jpg avec une grille tous les 60 px : À
//    REGARDER (un texte peut mordre une photo claire).
// 2. --ancien "<son texte>" : mesure son texte (taille, espacement, centre,
//    ligne de base) en le redessinant en TikTok Sans Medium sur sa ligne :
//    c'est le champ `ancien` d'une zone de texte de sa couverture (là où
//    aucune copie propre n'existe). L'aperçu montre le masque en rouge.
// 3. <sx-NNN> <n> : trace les zones du post sur sa slide rendue en anglais.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { lirePost, masqueAncien, police, RACINE, rendreSlide, STYLE, H, L } from "./slides.ts";
import { POLICE } from "./polices.ts";

const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
mkdirSync(join(RACINE, "sortie", "zones"), { recursive: true });

if (/^sx-\d+$/.test(args[0] ?? "")) {
  const post = lirePost(args[0]);
  const n = Number(args[1] ?? 1);
  const s = post.slides[n - 1];
  if (!s) throw new Error(`${args[0]} : pas de slide ${n}`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.drawImage(await loadImage(await rendreSlide(post, s, "en")), 0, 0);
  const couleurs: Record<string, string> = { legende: "#00E5FF", petit: "#7CFF6B", copie: "#FFB000", flou: "#FF3B3B", efface: "#C77DFF", image: "#FFFFFF" };
  ctx.lineWidth = 3;
  ctx.font = "22px sans-serif";
  for (const z of s.zones) {
    ctx.strokeStyle = couleurs[z.type] ?? "#FFF";
    ctx.strokeRect(...z.box);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillText(`${z.id} (${z.type})`, z.box[0] + 4, z.box[1] + 22);
  }
  const f = join(RACINE, "sortie", "zones", `${args[0]}-${n}.jpg`);
  writeFileSync(f, c.toBuffer("image/jpeg", 88));
  console.log(f.replace(`${RACINE}/`, ""));
  process.exit(0);
}

const chemin = args[0];
if (!chemin || chemin.startsWith("--")) throw new Error('usage : npm run zones -- images/source/<post>/<n>.jpg [--ancien "<son texte>"] | <sx-NNN> <n>');
const img = await loadImage(join(RACINE, chemin));
if (img.width !== L || img.height !== H) throw new Error(`${chemin} : ${img.width} × ${img.height}, attendu ${L} × ${H} (npm run source)`);
const c = createCanvas(L, H);
const ctx = c.getContext("2d");
ctx.drawImage(img, 0, 0);
const d = ctx.getImageData(0, 0, L, H).data;
const lum = (x: number, y: number) => { const k = (y * L + x) * 4; return 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]; };
const blanc = (x: number, y: number) => { const k = (y * L + x) * 4; return Math.min(d[k], d[k + 1], d[k + 2]) > 215; };

// 1. Ses cases en double ?
const ecart = (x0: number, dx: number) => {
  let s = 0, n = 0;
  for (let y = 20; y < 600; y += 3) for (let x = x0 + 20; x < x0 + 520; x += 3) { s += Math.abs(lum(x, y) - lum(x + dx, y + 720)); n++; }
  return s / n;
};
const e1 = ecart(0, 540), e2 = ecart(540, -540);
console.log(`cases en double : haut-gauche/bas-droite ${e1.toFixed(1)}${e1 < 6 ? " (la même photo)" : ""} · haut-droite/bas-gauche ${e2.toFixed(1)}${e2 < 6 ? " (la même photo)" : ""}`);

// Ses textes : des pixels blancs bordés de noir à moins de 5 px.
const texte = new Uint8Array(L * H);
for (let y = 5; y < H - 5; y++)
  for (let x = 5; x < L - 5; x++) {
    if (!blanc(x, y)) continue;
    let noir = false;
    for (let k = 2; k <= 5 && !noir; k++) noir = lum(x - k, y) < 70 || lum(x + k, y) < 70 || lum(x, y - k) < 70 || lum(x, y + k) < 70;
    if (noir) texte[y * L + x] = 1;
  }
const parRangee = Array.from({ length: H }, (_, y) => texte.subarray(y * L, (y + 1) * L).reduce((a, v) => a + v, 0));
const bandes: { y0: number; y1: number; x0: number; x1: number }[] = [];
for (let y = 0; y < H; y++) {
  if (parRangee[y] < 25) continue;
  const b = bandes[bandes.length - 1];
  if (b && y - b.y1 <= 6) b.y1 = y;
  else bandes.push({ y0: y, y1: y, x0: L, x1: 0 });
}
for (const b of bandes) {
  // La boîte : les colonnes où ses pixels de texte sont nombreux.
  const col = new Array(L).fill(0);
  for (let y = b.y0; y <= b.y1; y++) for (let x = 0; x < L; x++) col[x] += texte[y * L + x];
  const xs = col.flatMap((v, x) => (v >= 2 ? [x] : []));
  b.x0 = xs[0] ?? 0;
  b.x1 = xs[xs.length - 1] ?? 0;
}
const vraies = bandes.filter((b) => b.y1 - b.y0 >= 12 && b.x1 - b.x0 >= 80);
for (const b of vraies) console.log(`texte : x ${b.x0}–${b.x1} (centre ${((b.x0 + b.x1) / 2).toFixed(0)}), y ${b.y0}–${b.y1} (${b.y1 - b.y0 + 1} px)`);

// 2. --ancien : son texte redessiné, mesuré.
const ancien = opt("--ancien");
let masque: ReturnType<typeof masqueAncien> | null = null;
if (ancien) {
  const b = vraies.find((v) => v.y0 >= Number(opt("--y") ?? 0)) ?? vraies[0];
  if (!b) throw new Error("aucun texte repéré");
  const m = createCanvas(L, H);
  const g = m.getContext("2d");
  const note = (taille: number, espace: number, x: number, base: number) => {
    g.clearRect(0, 0, L, H);
    police(g, POLICE.moyen, taille, espace);
    const w = g.measureText(ancien).width;
    g.fillStyle = "#000";
    g.fillText(ancien, x - w / 2, base);
    const X0 = Math.max(0, b.x0 - 30), Y0 = Math.max(0, b.y0 - 30), W = Math.min(L, b.x1 + 30) - X0, Hh = Math.min(H, b.y1 + 30) - Y0;
    const a = g.getImageData(X0, Y0, W, Hh).data;
    let dedans = 0, nd = 0, dehors = 0, nh = 0;
    for (let j = 0; j < Hh; j++)
      for (let i = 0; i < W; i++) {
        const v = a[(j * W + i) * 4 + 3] > 128;
        const t = texte[(Y0 + j) * L + X0 + i] || blanc(X0 + i, Y0 + j);
        if (v) { nd++; if (t) dedans++; } else if (t && texte[(Y0 + j) * L + X0 + i]) { nh++; dehors++; }
      }
    return dedans / Math.max(1, nd) - dehors / Math.max(1, nd + nh);
  };
  let best = { s: -1e9, taille: 0, espace: 0, x: 0, base: 0 };
  const cx = (b.x0 + b.x1) / 2;
  for (let taille = 36; taille <= 80; taille += 1)
    for (let espace = -0.07; espace <= 0.021; espace += 0.01) {
      police(g, POLICE.moyen, taille, espace);
      const m2 = g.measureText(ancien);
      // Sa boîte : la largeur de ses lettres (sans leur contour, ~0,08 de la taille de chaque côté).
      const largeur = b.x1 - b.x0 - 2 * 0.06 * taille;
      if (Math.abs(m2.width - largeur) > 40) continue;
      const base = b.y1 - 0.06 * taille - m2.actualBoundingBoxDescent;
      const s = note(taille, espace, cx, base);
      if (s > best.s) best = { s, taille, espace, x: cx, base };
    }
  for (let taille = best.taille - 1; taille <= best.taille + 1; taille += 0.25)
    for (let espace = best.espace - 0.01; espace <= best.espace + 0.0101; espace += 0.0025)
      for (let x = best.x - 4; x <= best.x + 4; x += 1)
        for (let base = best.base - 4; base <= best.base + 4; base += 1) {
          const s = note(taille, espace, x, base);
          if (s > best.s) best = { s, taille, espace, x, base };
        }
  const r = { texte: ancien, taille: +best.taille.toFixed(2), x: Math.round(best.x), base: Math.round(best.base), espace: +best.espace.toFixed(4) };
  console.log(`ancien : ${JSON.stringify(r)}  (score ${best.s.toFixed(3)} ; 1 = ses lettres exactement)`);
  masque = masqueAncien(r, STYLE.legende.contour);
}

// L'aperçu : la grille, ses textes repérés, le masque de son texte en rouge.
ctx.strokeStyle = "rgba(255,0,255,0.35)";
ctx.lineWidth = 1;
ctx.font = "16px sans-serif";
ctx.fillStyle = "#ff00ff";
for (let x = 0; x <= L; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); ctx.fillText(String(x), x + 2, 14); }
for (let y = 0; y <= H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(L, y); ctx.stroke(); ctx.fillText(String(y), 2, y - 2); }
ctx.strokeStyle = "#00E5FF";
ctx.lineWidth = 2;
for (const b of vraies) ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
if (masque) {
  const m = ctx.getImageData(masque.X, masque.Y, masque.W, masque.H);
  for (let i = 0; i < masque.W * masque.H; i++) if (masque.masque[i]) { m.data[i * 4] = 255; m.data[i * 4 + 1] = Math.round(m.data[i * 4 + 1] * 0.4); m.data[i * 4 + 2] = Math.round(m.data[i * 4 + 2] * 0.4); }
  ctx.putImageData(m, masque.X, masque.Y);
}
const f = join(RACINE, "sortie", "zones", `${basename(dirname(chemin))}-${basename(chemin, ".jpg")}.jpg`);
writeFileSync(f, c.toBuffer("image/jpeg", 88));
console.log(f.replace(`${RACINE}/`, ""));
