// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme le podz 40 : « l'idée est de
// scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg (écrites par
// `npm run veille`, en taille réelle) dans images/source/<post>/<n>.jpg, en
// 1080 × 1350 (ses slides, en 4:5), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`), et sa slide de méthode refaite avec Calyra. Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@theyesmethod/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  // Ses slides en 3:4 (2160 × 2880) : recadrées au centre en 4:5, une bande égale en haut et en bas (ses marges vides).
  const troisQuarts = Math.abs(img.width / img.height - 3 / 4) <= 0.01;
  // Ses slides carrées (1:1) : gardées entières, posées au centre d'un 4:5 bordé de la couleur de son coin haut gauche (son rose).
  const carre = Math.abs(img.width / img.height - 1) <= 0.01;
  if (Math.abs(img.width / img.height - L / H) > 0.01 && !troisQuarts && !carre) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, ni en 4:5, ni en 3:4, ni carrée : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (carre) {
    const p = createCanvas(1, 1).getContext("2d");
    p.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
    const [r, g, b] = p.getImageData(0, 0, 1, 1).data;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, L, H);
    ctx.drawImage(img, 0, (H - L) / 2, L, L);
  } else if (troisQuarts) {
    const h = (img.width * H) / L;
    ctx.drawImage(img, 0, (img.height - h) / 2, img.width, h, 0, 0, L, H);
  } else ctx.drawImage(img, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H}${troisQuarts ? ", recadrée du 3:4" : carre ? ", carrée bordée en 4:5" : ""})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
