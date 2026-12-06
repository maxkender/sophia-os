// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme le podz 40 : « l'idée est de
// scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg (écrites par
// `npm run veille`, en taille réelle) dans images/source/<post>/<n>.jpg, au
// format de ses slides (1080 × 1350 ; ses posts en 1116 × 1396, même 4:5, y
// sont ramenés par une simple mise à l'échelle), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`). Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@corpseprize/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  // Ses posts roses (« gift ideas », « date ideas ») font 1080 × 1268 : on les
  // complète en haut et en bas avec SON fond (la couleur médiane de ses coins),
  // sans toucher à son image ni la mettre à l'échelle.
  const courte = img.width === L && img.height < H && img.height >= H * 0.9;
  if (!courte && Math.abs(img.width / img.height - L / H) > 0.01) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas son format 4:5 : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (courte) {
    const t = createCanvas(img.width, img.height);
    const tc = t.getContext("2d");
    tc.drawImage(img, 0, 0);
    const px: number[][] = [];
    for (const [x, y] of [[4, 4], [img.width - 5, 4], [4, img.height - 5], [img.width - 5, img.height - 5], [img.width / 2, 4], [img.width / 2, img.height - 5]]) {
      const d = tc.getImageData(Math.round(x), Math.round(y), 1, 1).data;
      px.push([d[0], d[1], d[2]]);
    }
    const med = (k: number) => px.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    ctx.fillStyle = `rgb(${med(0)}, ${med(1)}, ${med(2)})`;
    ctx.fillRect(0, 0, L, H);
    ctx.drawImage(img, 0, Math.round((H - img.height) / 2));
  } else ctx.drawImage(img, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${courte ? ` (${img.width} × ${img.height} complétée à ${L} × ${H} avec son fond, ${Math.round((H - img.height) / 2)} px en haut)` : img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
