// Usage : npm run reprendre -- <id de son post> [--remplir 1]
//
// `--remplir 1,…` : ces slides-là (ses couvertures photo en 2:3, 828 × 1270), qui ne
// sont pas en 9:16, sont mises à la hauteur de la slide et recadrées au centre
// (sa photo, rognée sur les côtés ; son texte au centre reste entier).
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
  if (Math.abs(img.width / img.height - L / H) > 0.01 && !recadre) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas en 9:16 : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (recadre) {
    // À la hauteur de la slide, rognée à gauche et à droite.
    const k = H / img.height;
    const l = img.width * k;
    ctx.drawImage(img, (L - l) / 2, 0, l, H);
  } else ctx.drawImage(img, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/siennes/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ${recadre ? "recadrée" : "ramenée"} à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/siennes/${id}/<n>.jpg (et regarde l'aperçu).`);
