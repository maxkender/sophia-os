// Usage : npm run compte -- images/source/<post>/<n>.jpg <nom> --zone x,y,l,h
//
// Reprend une de SES images (sans IA) pour en remplacer une autre qu'on ne
// peut pas reprendre (une célébrité, une scène de film, une marque) : découpe
// le rectangle `--zone` (repère 1080 × 1350 : `npm run zones` donne les cases
// de ses images) dans sa slide, l'écrit en images/compte/<nom>.jpg (réencodée
// sans métadonnées) et note sa provenance (son post, sa slide) dans
// images/compte/index.json : recopie-la dans `images` du post
// (`{ "source": "son image", "url": …, "slide": … }`).
// Jamais une célébrité, une scène de film, une marque ni une image avec du
// texte : une statue, un tableau, une illustration, un paysage, un inconnu de dos.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const args = process.argv.slice(2);
const [source, nom] = args;
const zone = args.includes("--zone") ? args[args.indexOf("--zone") + 1].split(",").map(Number) : [];
const m = source?.match(/^images\/source\/(\d+)\/(\d+)\.jpg$/);
if (!m || !nom || !/^[a-z0-9-]{2,50}$/.test(nom) || zone.length !== 4 || zone.some((v) => !Number.isFinite(v) || v < 0)) {
  throw new Error("usage : npm run compte -- images/source/<post>/<n>.jpg <nom-en-minuscules> --zone x,y,l,h");
}
const [x, y, l, h] = zone;
if (x + l > L || y + h > H || l < 60 || h < 60) throw new Error(`--zone ${zone.join(",")} : hors de sa slide (${L} × ${H}) ou trop petite`);
const img = await loadImage(readFileSync(join(RACINE, source)));
const c = createCanvas(l, h);
c.getContext("2d").drawImage(img, x, y, l, h, 0, 0, l, h);
const dossier = join(RACINE, "images", "compte");
mkdirSync(dossier, { recursive: true });
const f = `images/compte/${nom}.jpg`;
writeFileSync(join(RACINE, f), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
const fi = join(dossier, "index.json");
const index = existsSync(fi) ? (JSON.parse(readFileSync(fi, "utf8")) as Record<string, { url: string; slide: number }>) : {};
index[f] = { url: `https://www.tiktok.com/@noah.growth/photo/${m[1]}`, slide: Number(m[2]) };
writeFileSync(fi, JSON.stringify(index, null, 1));
console.log(`${f} (${l} × ${h}) ← ${index[f].url} slide ${index[f].slide} : regarde-la avec Read`);
