// Usage :
//   npm run tableau -- --chercher "<mots anglais>" [--limite 12]   tableaux du Met (domaine public, avec image)
//   npm run tableau -- <id Met> <nom>                              télécharge le tableau dans images/tableaux/<nom>.jpg
//
// La slide Artura du podz (Adrien, 09/12 : « tu remplaces une des images par un
// tableau (genre du met) et un texte ») : un tableau du Metropolitan Museum of Art
// (Open Access, CC0 : https://metmuseum.github.io), jamais d'une image générée ni
// d'un site qui n'en a pas les droits. Il prend la place d'une de ses photos, dans
// la bande 4:3 : choisis-le dans l'esprit du post (la mer, une ville, un paysage,
// la lumière d'un soir), un format proche du 4:3 (sinon il est recadré au centre,
// `tableau.cadre` dans le post). Jamais un nu, jamais une scène violente.
// La fiche (titre, artiste, date, lien) va dans donnees/tableaux.json et dans
// `images` du post (`met`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { RACINE } from "./slides.ts";

const API = "https://collectionapi.metmuseum.org/public/collection";
const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
type ObjetMet = {
  objectID: number;
  title: string;
  artistDisplayName: string;
  objectDate: string;
  isPublicDomain: boolean;
  primaryImage: string;
  classification: string;
  objectName: string;
  objectURL: string;
};
async function objet(id: number | string): Promise<ObjetMet> {
  const r = await fetch(`${API}/v1/objects/${id}`);
  if (!r.ok) throw new Error(`Met ${id} : HTTP ${r.status}`);
  return (await r.json()) as ObjetMet;
}

if (args.includes("--chercher")) {
  const mots = opt("--chercher");
  if (!mots) throw new Error('usage : tableau --chercher "<mots>"');
  const limite = Number(opt("--limite") ?? 12);
  // /v1/search a été retiré par le Met le 1/10/2026 (HTTP 410) : /v1.1/search.
  const r = await fetch(`${API}/v1.1/search?hasImages=true&q=${encodeURIComponent(mots)}&limit=${limite * 4}`);
  if (!r.ok) throw new Error(`Met : HTTP ${r.status}`);
  // Des ids de la recherche n'ont plus de fiche (404) : ils sont sautés.
  const ids = ((await r.json()) as { objectIDs?: number[] }).objectIDs ?? [];
  let n = 0;
  for (const id of ids.slice(0, limite * 4)) {
    if (n >= limite) break;
    const o = await objet(id).catch(() => null);
    if (!o || !o.isPublicDomain || !o.primaryImage || !/painting/i.test(`${o.classification ?? ""} ${o.objectName ?? ""}`)) continue;
    console.log(`${o.objectID} · ${o.title} · ${o.artistDisplayName || "?"} · ${o.objectDate} · ${o.objectURL}`);
    n++;
  }
  if (!n) console.log("aucun tableau du domaine public avec image : d'autres mots anglais (le titre, l'artiste)");
} else {
  const [id, nom] = args;
  if (!id || !nom || !/^\d+$/.test(id) || !/^[a-z0-9-]{2,50}$/.test(nom)) throw new Error("usage : tableau <id Met> <nom-en-minuscules>");
  const o = await objet(id);
  if (!o.isPublicDomain) throw new Error(`${o.title} : pas dans le domaine public au Met, refusé`);
  if (!o.primaryImage) throw new Error(`${o.title} : pas d'image au Met`);
  const r = await fetch(o.primaryImage);
  if (!r.ok) throw new Error(`${o.primaryImage} : HTTP ${r.status}`);
  const brute = await loadImage(Buffer.from(await r.arrayBuffer()));
  // 2400 px de large au plus : assez pour la bande (1080 px), léger dans le dépôt.
  const k = Math.min(1, 2400 / brute.width);
  const c = createCanvas(Math.round(brute.width * k), Math.round(brute.height * k));
  const cx = c.getContext("2d");
  cx.imageSmoothingQuality = "high";
  cx.drawImage(brute, 0, 0, c.width, c.height);
  const octets = retirerMetadonnees(c.toBuffer("image/jpeg", 92));
  const img = { width: c.width, height: c.height };
  mkdirSync(join(RACINE, "images", "tableaux"), { recursive: true });
  writeFileSync(join(RACINE, "images", "tableaux", `${nom}.jpg`), octets);
  const fiches = join(RACINE, "donnees", "tableaux.json");
  mkdirSync(join(RACINE, "donnees"), { recursive: true });
  const f = existsSync(fiches) ? JSON.parse(readFileSync(fiches, "utf8")) : {};
  f[nom] = { musee: "The Met", id: String(o.objectID), titre: o.title, artiste: o.artistDisplayName, date: o.objectDate, url: o.objectURL, largeur: img.width, hauteur: img.height };
  writeFileSync(fiches, JSON.stringify(f, null, 1));
  console.log(`images/tableaux/${nom}.jpg · ${img.width} × ${img.height} (${(img.width / img.height).toFixed(2)} ; la bande : 1,33) · ${o.title}, ${o.artistDisplayName}, ${o.objectDate}`);
  console.log(`Dans le post : "images": { "images/tableaux/${nom}.jpg": { "source": "${o.title}, ${o.artistDisplayName} (${o.objectDate}), The Met, domaine public", "met": "${o.objectURL}" } }`);
}
