// Usage : npm run fond -- <objet du Met> [--recadrage x,y,l,h] [--voir] [--3x4]
//
// Prend une œuvre du DOMAINE PUBLIC au Metropolitan Museum of Art (Open
// Access, CC0 ; l'API publique collectionapi.metmuseum.org, sans clé) et en
// fait un fond de slide : images/fonds/met-<objet>.jpg, en 4:5 (1080 × 1350),
// réencodé sans métadonnées. Elle, @swannapp, prend les siennes au Met, au
// Rijksmuseum, au Louvre (gravures de Boilly, Daumier, Hogarth, Rowlandson,
// portraits) ; le sépia assombri est posé au rendu (slides.ts).
//
// Sans --recadrage : le plus grand 4:5 au centre de l'image. Avec : le
// rectangle [x, y, l, h] en pixels de l'image ORIGINALE (sa taille s'affiche),
// élargi au 4:5 autour de son centre. --voir : écrit seulement
// sortie/fonds/<objet>.jpg (l'œuvre entière, réduite, avec sa taille) pour
// choisir le cadre. Note la provenance affichée dans `images` du post.
//
// Chercher : https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&isPublicDomain=true&limit=40&q=<mots>
// (la v1 de la recherche est retirée), puis /public/collection/v1/objects/<objet>.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { L, RACINE, regleHauteur } from "./slides.ts";
import * as slides from "./slides.ts";

const args = process.argv.slice(2);
// --3x4 : un fond 1080 × 1440 (ses posts en 3:4) au lieu de son 4:5.
regleHauteur(args.includes("--3x4") ? 1440 : 1350);
const H = slides.H;
const objet = Number(args[0]);
if (!Number.isInteger(objet) || objet <= 0) throw new Error("usage : npm run fond -- <objet du Met> [--recadrage x,y,l,h] [--voir]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);

const r = await fetch(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${objet}`);
if (!r.ok) throw new Error(`Met ${objet} : HTTP ${r.status}`);
const o = (await r.json()) as { isPublicDomain?: boolean; primaryImage?: string; title?: string; artistDisplayName?: string; objectDate?: string; objectURL?: string };
if (!o.isPublicDomain) throw new Error(`Met ${objet} : pas dans le domaine public (Open Access) : prends-en une autre`);
if (!o.primaryImage) throw new Error(`Met ${objet} : pas d'image`);
const im = await fetch(o.primaryImage);
if (!im.ok) throw new Error(`Met ${objet} : image HTTP ${im.status}`);
const img = await loadImage(Buffer.from(await im.arrayBuffer()));
console.log(`Met ${objet} : ${o.artistDisplayName || "anonyme"}, « ${o.title} » (${o.objectDate}) · ${img.width} × ${img.height}`);

if (args.includes("--voir")) {
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = createCanvas(Math.round(img.width * k), Math.round(img.height * k));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  mkdirSync(join(RACINE, "sortie", "fonds"), { recursive: true });
  writeFileSync(join(RACINE, "sortie", "fonds", `${objet}.jpg`), c.toBuffer("image/jpeg", 85));
  console.log(`sortie/fonds/${objet}.jpg (réduite ×${k.toFixed(3)} : divise les pixels par ${k.toFixed(3)} pour --recadrage)`);
  process.exit(0);
}

// Le cadre : le rectangle demandé (ou toute l'image), élargi au 4:5 autour de son centre, gardé dans l'image.
let [x, y, l, h] = (opt("--recadrage")?.split(",").map(Number) ?? [0, 0, img.width, img.height]) as number[];
if ([x, y, l, h].some((v) => !Number.isFinite(v)) || l <= 0 || h <= 0) throw new Error("--recadrage x,y,l,h (pixels de l'image originale)");
const cx = x + l / 2, cy = y + h / 2;
if (l / h > L / H) h = (l * H) / L;
else l = (h * L) / H;
if (l > img.width) { l = img.width; h = (l * H) / L; }
if (h > img.height) { h = img.height; l = (h * L) / H; }
x = Math.min(Math.max(0, cx - l / 2), img.width - l);
y = Math.min(Math.max(0, cy - h / 2), img.height - h);
if (l < L * 0.6) console.warn(`cadre de ${Math.round(l)} px de large : agrandi ×${(L / l).toFixed(2)}, regarde s'il reste net`);

const c = createCanvas(L, H);
const ctx = c.getContext("2d");
ctx.imageSmoothingQuality = "high";
ctx.drawImage(img, x, y, l, h, 0, 0, L, H);
mkdirSync(join(RACINE, "images", "fonds"), { recursive: true });
const chemin = `images/fonds/met-${objet}.jpg`;
writeFileSync(join(RACINE, chemin), retirerMetadonnees(c.toBuffer("image/jpeg", 92)));
console.log(`${chemin} (cadre ${Math.round(x)},${Math.round(y)},${Math.round(l)},${Math.round(h)})`);
console.log(
  `Provenance, dans \`images\` du post :\n  "${chemin}": ${JSON.stringify({ source: "met", objet, titre: o.title, artiste: o.artistDisplayName || "anonyme", date: o.objectDate, url: o.objectURL ?? `https://www.metmuseum.org/art/collection/search/${objet}` })}`,
);
