// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA) : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle) dans
// images/source/<post>/<n>.jpg, au format de ses slides : 3:4 (une slide 4:5
// au fond uni y est posée centrée, ses bandes comblées par son fond), ramenées à
// 1080 × 1440 (ses posts font 1001 × 1334, 900 × 1200, 1080 × 1440 ou
// 1440 × 1920 : une simple mise à l'échelle), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`). Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --posts 120 --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@petalsofemily/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --posts 120 --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const ratio = img.width / img.height;
  if (Math.abs(ratio - L / H) <= 0.01) ctx.drawImage(img, 0, 0, L, H);
  else if (ratio < L / H && ratio >= L / H - 0.03) {
    // Une photo pleine page à peine plus haute que le 3:4 (988 × 1336, 16/12) :
    // rognée au centre de la poignée de rangées en trop (1,4 % de sa hauteur), rien d'inventé.
    const sh = (img.width * H) / L;
    ctx.drawImage(img, 0, (img.height - sh) / 2, img.width, sh, 0, 0, L, H);
  } else {
    // Un autre format (4:5 de 1080 × 1350 chez certains modèles, plus haut que
    // large) : sa slide entière, à pleine largeur, centrée en hauteur sur le
    // 3:4, et les deux bandes comblées par SON fond, s'il est uni sur ses bords
    // haut et bas (sinon : ignorée, on ne invente rien).
    const h = Math.round((img.height * L) / img.width);
    const fond = fondUni(img, h);
    if (h > H || !fond) {
      console.warn(`slide ${n} : ${img.width} × ${img.height}, ni 3:4 ni posable sur le 3:4 (fond pas uni) : ignorée`);
      continue;
    }
    ctx.fillStyle = fond;
    ctx.fillRect(0, 0, L, H);
    ctx.drawImage(img, 0, Math.round((H - h) / 2), L, h);
  }
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);

/** La couleur de son fond si ses 6 premières et 6 dernières rangées (à l'échelle) sont d'une seule couleur, sinon null. */
function fondUni(img: Awaited<ReturnType<typeof loadImage>>, h: number): string | null {
  const c = createCanvas(L, h);
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0, L, h);
  const d = x.getImageData(0, 0, L, h).data;
  const r0 = d[0], g0 = d[1], b0 = d[2];
  for (const y of [0, 1, 2, 3, 4, 5, h - 6, h - 5, h - 4, h - 3, h - 2, h - 1])
    for (let i = 0; i < L; i++) {
      const k = (y * L + i) * 4;
      if (Math.abs(d[k] - r0) + Math.abs(d[k + 1] - g0) + Math.abs(d[k + 2] - b0) > 18) return null;
    }
  return `rgb(${r0},${g0},${b0})`;
}
