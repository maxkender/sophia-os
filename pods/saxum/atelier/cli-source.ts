// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme les podz 40 à 45 : « l'idée est
// de scrape ») : copie donnees/cache/tt_<post>_<n>.jpg (écrites par `npm run
// veille`, en taille réelle : 2160 × 2878 le plus souvent) dans
// images/source/<post>/<n>.jpg, en 1080 × 1440, réencodées sans métadonnées.
// Sa slide est une grille de quatre photos : la coupure horizontale de sa
// grille (mesurée : là où la case du haut à gauche se répète en bas à droite,
// 1440 sur 2878, 1442 sur 2882) tombe pile à y = 720, et la verticale à
// x = 540. Les deux cases d'une diagonale sont alors décalées de (540, 720)
// exactement : c'est ce qui permet d'effacer un texte en recopiant la case
// propre (zones `copie`, `npm run zones`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@project.saxum/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);

/** La coupure horizontale de sa grille : le décalage vertical où sa case du haut à gauche se répète en bas à droite. */
function coupure(img: Awaited<ReturnType<typeof loadImage>>): { y: number; ecart: number } {
  const W = img.width, Hh = img.height;
  const t = createCanvas(W, Hh);
  const g = t.getContext("2d");
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, W, Hh).data;
  const lum = (x: number, y: number) => { const k = (y * W + x) * 4; return 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]; };
  const dx = Math.round(W / 2);
  let best = { y: Math.round(Hh / 2), ecart: 1e9 };
  // Les deux diagonales : haut-gauche → bas-droite, et haut-droite → bas-gauche (l'une peut être recadrée).
  for (const sens of [1, -1])
    for (let dy = Math.round(Hh / 2) - 10; dy <= Math.round(Hh / 2) + 10; dy++) {
      let s = 0, n = 0;
      for (let y = 40; y < Hh / 2 * 0.6; y += 4)
        for (let x = 40; x < dx - 40; x += 4) {
          const xa = sens === 1 ? x : x + dx;
          s += Math.abs(lum(xa, y) - lum(xa + sens * dx, y + dy));
          n++;
        }
      if (s / n < best.ecart) best = { y: dy, ecart: s / n };
    }
  return best;
}

for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  if (Math.abs(img.width / img.height - L / H) > 0.03) throw new Error(`${f} : ${img.width} × ${img.height}, pas une de ses grilles en 3:4`);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const k = coupure(img);
  // Une grille en double (écart faible) : coupée à sa vraie ligne ; sinon (sa couverture, quatre photos différentes) au milieu.
  const y0 = k.ecart < 8 ? k.y : Math.round(img.height / 2);
  ctx.drawImage(img, 0, 0, img.width, y0, 0, 0, L, H / 2);
  ctx.drawImage(img, 0, y0, img.width, img.height - y0, 0, H / 2, L, H / 2);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg (${img.width} × ${img.height}, coupure à ${y0}${k.ecart < 8 ? `, cases en double (écart ${k.ecart.toFixed(1)})` : " : quatre photos différentes"})`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
