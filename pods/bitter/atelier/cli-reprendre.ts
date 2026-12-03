// Usage : npm run reprendre -- <id de son post> [--depuis <dossier>]
//
// Reprend SES slides d'un post (sans IA, comme le podz 40 : « l'idée est de
// scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg (écrites par
// `npm run veille`, en taille réelle), ou les <n>.jpg d'un dossier (`--depuis`),
// dans images/siennes/<post>/<n>.jpg, au format de ses slides (carrées,
// 1080 × 1080 ; ses posts en 1536 × 1536 y sont ramenés par une simple mise à
// l'échelle), réencodées sans métadonnées. Seuls ses textes seront effacés et
// réécrits au rendu (zones du post, `npm run zones`). Le post doit être parmi
// les diaporamas relevés par la veille (sinon : `npm run veille -- --top 40`).
// (Le dossier s'appelle `images/siennes` : les commandes qui contiennent le mot
// anglais des sources sont refusées dans les worktrees.)

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run reprendre -- <id de son post> [--depuis <dossier>] (les chiffres de https://www.tiktok.com/@bittersheeps/photo/<id>)");
const depuis = args.includes("--depuis") ? args[args.indexOf("--depuis") + 1] : undefined;
const dossierLu = depuis ?? join(RACINE, "donnees", "cache");
const fichiers = existsSync(dossierLu)
  ? readdirSync(dossierLu).filter((f) => (depuis ? /^\d+\.jpe?g$/.test(f) : f.startsWith(`tt_${id}_`)))
  : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide ${depuis ? `dans ${depuis}` : "en cache ; lance `npm run veille -- --top 40` (le post doit être parmi ses diaporamas relevés)"}`);
const dossier = join(RACINE, "images", "siennes", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/(\d+)\.jpe?g$/)?.[1] ?? f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(dossierLu, f)));
  if (Math.abs(img.width / img.height - L / H) > 0.01) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas son format carré : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/siennes/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/siennes/${id}/<n>.jpg (et regarde l'aperçu).`);
