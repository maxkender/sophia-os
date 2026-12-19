// Reconstitue le papier vierge d'un post de @myvocab sur vieux papier (93 k
// 7699758213033397534, 12 k 7717483085985500446) à partir de ses slides de
// mots, qui partagent EXACTEMENT le même papier (19/12) :
// 1. chaque pixel prend sa valeur la plus claire parmi ses slides (son encre
//    et ses halos sont plus sombres que le papier) ;
// 2. le fond lent du papier (ses plis, son vignetage) est estimé par blocs de
//    24 px (médiane des pixels clairs), puis lissé ;
// 3. là où toutes ses slides ont de l'encre (son mot, toujours au même
//    endroit), le grain est pris 280 à 360 px plus haut ou plus bas et posé
//    sur le fond lent du point visé : rien n'est inventé, rien ne se voit.
// Usage : node atelier/papier.mjs <id du post> <sortie.jpg> <n> <n> <n> [--zone y0,y1]
//   ou, pour sa slide de pub (une seule slide) : … <sortie.jpg> <n> --boite x,y,l,h --dy <px>
//   (ses lignes, dans la boîte, sont remplacées par son grain pris dy px plus loin,
//   ou, avec --depuis <papier.jpg>, par le grain de ce papier-là au même endroit).
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const [Z0, Z1] = opt("--zone") ? opt("--zone").split(",").map(Number) : [340, 1080];
const BOITE = opt("--boite")?.split(",").map(Number);
const DY = Number(opt("--dy") ?? 0);
const fin = args.findIndex((a) => a.startsWith("--"));
const [t, out, ...ns] = fin >= 0 ? args.slice(0, fin) : args;
const W = 1080, H = 1350;
const ds = [];
for (const n of ns) {
  const i = await loadImage(`images/source/${t}/${n}.jpg`);
  const c = createCanvas(W, H), x = c.getContext("2d");
  x.drawImage(i, 0, 0);
  ds.push(x.getImageData(0, 0, W, H).data);
}
const Lp = (d, p) => 0.3 * d[p] + 0.59 * d[p + 1] + 0.11 * d[p + 2];
// 1. le plus clair
const M = new Float32Array(W * H * 3);
for (let k = 0; k < W * H; k++) {
  let best = -1, bi = 0;
  for (let i = 0; i < ds.length; i++) { const l = Lp(ds[i], k * 4); if (l > best) { best = l; bi = i; } }
  M[k * 3] = ds[bi][k * 4]; M[k * 3 + 1] = ds[bi][k * 4 + 1]; M[k * 3 + 2] = ds[bi][k * 4 + 2];
}
const ORIG = M.slice();
const LM = (k) => 0.3 * M[k * 3] + 0.59 * M[k * 3 + 1] + 0.11 * M[k * 3 + 2];
// 2. fond lent (par blocs de 24 px : médiane des pixels clairs, lissée)
const S = 24, BW = Math.ceil(W / S), BH = Math.ceil(H / S);
function fondLent(buf) {
  const lum = (k) => 0.3 * buf[k * 3] + 0.59 * buf[k * 3 + 1] + 0.11 * buf[k * 3 + 2];
  const blocs = new Float32Array(BW * BH * 3);
  for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) {
    const px = [];
    for (let y = by * S; y < Math.min(H, by * S + S); y++) for (let x = bx * S; x < Math.min(W, bx * S + S); x++) px.push(y * W + x);
    px.sort((a, b) => lum(b) - lum(a));
    const haut = px.slice(0, Math.max(1, Math.floor(px.length * 0.6)));
    const m = haut[haut.length >> 1];
    for (let c = 0; c < 3; c++) blocs[(by * BW + bx) * 3 + c] = buf[m * 3 + c];
  }
  for (let pass = 0; pass < 2; pass++) {
    const b2 = blocs.slice();
    for (let by = 0; by < BH; by++) for (let bx = 0; bx < BW; bx++) for (let c = 0; c < 3; c++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = by + dy, xx = bx + dx; if (yy >= 0 && yy < BH && xx >= 0 && xx < BW) { s += b2[(yy * BW + xx) * 3 + c]; n++; } }
      blocs[(by * BW + bx) * 3 + c] = s / n;
    }
  }
  return (x, y, c) => {
    const fx = Math.min(BW - 1.001, Math.max(0, x / S - 0.5)), fy = Math.min(BH - 1.001, Math.max(0, y / S - 0.5));
    const x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
    const g = (xx, yy) => blocs[(yy * BW + xx) * 3 + c];
    return (g(x0, y0) * (1 - ax) + g(x0 + 1, y0) * ax) * (1 - ay) + (g(x0, y0 + 1) * (1 - ax) + g(x0 + 1, y0 + 1) * ax) * ay;
  };
}
const B = fondLent(M);
// --depuis <papier.jpg> : le grain vient d'un autre papier à elle (même post), posé sur le fond lent de celui-ci.
const DEPUIS = opt("--depuis");
let P2 = null, B2 = null;
if (DEPUIS) {
  const i = await loadImage(DEPUIS);
  const c = createCanvas(W, H), x = c.getContext("2d");
  x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, W, H).data;
  P2 = new Float32Array(W * H * 3);
  for (let k = 0; k < W * H; k++) for (let q = 0; q < 3; q++) P2[k * 3 + q] = d[k * 4 + q];
  B2 = fondLent(P2);
}
const LB = (x, y) => 0.3 * B(x, y, 0) + 0.59 * B(x, y, 1) + 0.11 * B(x, y, 2);
// 3. ses trous (encre partout), dans la zone des textes
const trou = new Uint8Array(W * H);
if (BOITE) { const [bx, by, bl, bh] = BOITE; for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bl; x++) trou[y * W + x] = 1; }
else for (let y = Z0; y < Z1; y++) for (let x = 20; x < W - 20; x++) if (LM(y * W + x) < LB(x, y) - 16) trou[y * W + x] = 1;
const tr2 = new Uint8Array(W * H);
for (let y = 3; y < H - 3; y++) for (let x = 20; x < W - 20; x++) if (trou[y * W + x]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) tr2[(y + dy) * W + x + dx] = 1;
const libre = (x, y) => y >= 0 && y < H && !tr2[y * W + x];
let n = 0, rate = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const k = y * W + x;
  if (!tr2[k]) continue;
  let fait = false;
  if (P2) { for (let c = 0; c < 3; c++) M[k * 3 + c] = B(x, y, c) + (P2[k * 3 + c] - B2(x, y, c)); n++; continue; }
  for (const dy of BOITE ? [DY, DY + 20, DY - 20] : [-300, -340, -280, -360, 300, 340, 280, 360, -420, 420]) {
    const yy = y + dy;
    if (!libre(x, yy) || yy < 20 || yy > H - 20) continue;
    const kk = yy * W + x;
    for (let c = 0; c < 3; c++) M[k * 3 + c] = B(x, y, c) + (M[kk * 3 + c] - B(x, yy, c));
    fait = true; n++; break;
  }
  if (!fait) rate++;
}
// Sa pub : un fondu de 16 px aux bords haut et bas de la boîte (pas de couture).
if (BOITE) {
  const [bx, by, bl, bh] = BOITE;
  for (const [y0, sens] of [[by - 3, 1], [by + bh + 3, -1]]) for (let i = 0; i < 16; i++) {
    const y = y0 + sens * i, a = i / 16;
    for (let x = bx - 3; x < bx + bl + 3; x++) for (let c = 0; c < 3; c++) {
      const k = y * W + x;
      M[k * 3 + c] = ORIG[k * 3 + c] * (1 - a) + M[k * 3 + c] * a;
    }
  }
}
const c = createCanvas(W, H), x = c.getContext("2d");
const img = x.createImageData(W, H);
for (let k = 0; k < W * H; k++) { for (let q = 0; q < 3; q++) img.data[k * 4 + q] = Math.max(0, Math.min(255, Math.round(M[k * 3 + q]))); img.data[k * 4 + 3] = 255; }
x.putImageData(img, 0, 0);
writeFileSync(out, c.toBuffer("image/jpeg", 95));
console.log(`${out} : ${n} pixels comblés, ${rate} sans source`);
