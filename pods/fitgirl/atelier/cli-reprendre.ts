// Usage : npm run reprendre -- <id de son post> [--remplir 1]
//
// `--remplir 1,…` : ces slides-là (ses couvertures photo en 2:3, 828 × 1270), qui ne
// sont pas en 9:16, sont mises à la hauteur de la slide et recadrées au centre
// (sa photo, rognée sur les côtés ; son texte au centre reste entier).
// `--etendre` : ses slides en 4:5 (ses plannings, ses listes d'exercices, 1086 × 1448)
// sont mises à la largeur de la slide, centrées, et son fond uni est prolongé en
// haut et en bas (chaque colonne reprend la couleur de son bord, lissée), sans IA.
//
// Reprend SES slides d'un post (sans IA, comme les podz 40 à 44 : « l'idée
// est de scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle) dans
// images/siennes/<post>/<n>.jpg, en 1080 × 1920 (ses slides font 942 × 1672,
// en 9:16 : une simple mise à l'échelle), réencodées sans métadonnées. Seuls
// ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`), et sa slide d'appli refaite avec Calyra. Une slide qui n'est pas en
// 9:16 (ses plannings en 4:5) est ignorée : ce podz refait ses diaporamas en
// 9:16. Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
const iR = process.argv.indexOf("--remplir");
const etendre = process.argv.includes("--etendre");
const remplir = new Set(iR > 0 ? process.argv[iR + 1].split(",").map(Number) : []);
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run reprendre -- <id de son post> (les chiffres de https://www.tiktok.com/@fitgirlglowup/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "siennes", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const recadre = remplir.has(n) && img.width / img.height > L / H;
  const etend = etendre && img.width / img.height > L / H + 0.01;
  if (Math.abs(img.width / img.height - L / H) > 0.01 && !recadre && !etend) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas en 9:16 : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (etend) {
    const h = Math.round((img.height * L) / img.width);
    const y0 = Math.round((H - h) / 2);
    ctx.drawImage(img, 0, y0, L, h);
    // Son fond prolongé : chaque colonne reprend la médiane de ses 6 premières (ou dernières) rangées,
    // lissée sur 41 colonnes ; puis un fondu de 24 px sur la jointure.
    const bord = (y: number, sens: number) => {
      const d = ctx.getImageData(0, y, L, 6).data;
      const col = Array.from({ length: L }, (_, x) => [0, 1, 2].map((c) => [0, 1, 2, 3, 4, 5].map((j) => d[(j * L + x) * 4 + c]).sort((a, b) => a - b)[3]));
      const lisse = col.map((_, x) => [0, 1, 2].map((c) => { const v = col.slice(Math.max(0, x - 20), x + 21).map((p) => p[c]).sort((a, b) => a - b); return v[v.length >> 1]; }));
      void sens;
      return lisse;
    };
    // Son bas coupé sur une lisière d'une autre couleur (le haut d'une carte lilas, fg-015) : on remonte jusqu'à son papier
    // (la médiane de la rangée proche de celle du haut, sur 120 px au plus) et le prolongement part de là.
    // ses marges seules (12 px à gauche et à droite) : ses cartes lilas n'y vont pas, sa lisière si
    const medRang = (y: number) => { const g = ctx.getImageData(0, y, 12, 1).data, d = ctx.getImageData(L - 12, y, 12, 1).data; return [0, 1, 2].map((q) => [...Array.from({ length: 12 }, (_, x) => g[x * 4 + q]), ...Array.from({ length: 12 }, (_, x) => d[x * 4 + q])].sort((a, b) => a - b)[12]); };
    const papier = medRang(y0 + 4);
    let bas = y0 + h - 8;
    while (bas > y0 + h - 128 && medRang(bas).reduce((t, v, q) => t + Math.abs(v - papier[q]), 0) > 30) bas--;
    for (const [haut, yb] of [[true, y0 + 2], [false, bas - 6]] as const) {
      const c = bord(yb, haut ? 1 : -1);
      const ya = haut ? 0 : yb + 6, hh = haut ? y0 : H - (yb + 6);
      const zone = ctx.getImageData(0, ya, L, hh);
      // Son fond : la couleur la plus fréquente du bord (son crème). Ses coins décorés s'y fondent en 60 px.
      let fond = [0, 1, 2].map((q) => c.map((p) => p[q]).sort((u, v) => u - v)[L >> 1]);
      if (!haut) {
        // Son bas : la couleur de ses marges (son papier) ; une colonne d'une autre couleur (une carte coupée) ne s'y prolonge pas.
        fond = medRang(yb);
        for (const p of c) if (p.reduce((t, v, q) => t + Math.abs(v - fond[q]), 0) > 30) p.splice(0, 3, ...fond);
      }
      for (let j = 0; j < hh; j++) {
        const dist = haut ? hh - 1 - j : j;
        const a = Math.max(0, 1 - dist / 60);
        for (let x = 0; x < L; x++) { for (let q = 0; q < 3; q++) zone.data[(j * L + x) * 4 + q] = Math.round(fond[q] + (c[x][q] - fond[q]) * a); zone.data[(j * L + x) * 4 + 3] = 255; }
      }
      ctx.putImageData(zone, 0, ya);
    }
  } else if (recadre) {
    // À la hauteur de la slide, rognée à gauche et à droite.
    const k = H / img.height;
    const l = img.width * k;
    ctx.drawImage(img, (L - l) / 2, 0, l, H);
  } else ctx.drawImage(img, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/siennes/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ${etend ? "étendue" : recadre ? "recadrée" : "ramenée"} à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/siennes/${id}/<n>.jpg (et regarde l'aperçu).`);
