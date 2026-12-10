// Usage :
//   npm run image -- <nom> "<l'exercice, en anglais>" --rendu  [--post my-003] [--n 2]
//   npm run image -- <nom> "<l'exercice, en anglais>" --illus  [--post my-003] [--n 2]
//   npm run image -- <nom> "<la scène, en anglais>" --couverture [--post my-003] [--n 2]
//   npm run image -- <nom> "<la scène, en anglais>" --photo [--post my-003] [--n 2]   (une photo de téléphone sans visage ni marque, 9:16 : les tuiles des collages)
//
// Une image neuve avec Seedream v4 sur fal (0,03 $ l'image), dans le style des
// images du podz. La clé vient de l'environnement (FAL_API) et ne s'affiche
// jamais. Réencodée sans métadonnées :
// - --rendu : un rendu 3D anatomique sur fond blanc, le muscle travaillé en
//   rouge (les grilles du programme), images/exercices/<nom>.jpg, 4:3 ;
// - --illus : une illustration vectorielle douce, la même jeune femme (queue
//   de cheval brune, brassière rose, legging prune), fond blanc (les items des
//   listes), images/exercices/<nom>.jpg, 4:3 ;
// - --couverture : un selfie au miroir à la salle, le visage CACHÉ par le
//   téléphone, vêtements unis sans marque, images/photos/<nom>.jpg, 9:16.
// Avec --post, l'origine (modèle et prompt) s'écrit dans `images` du post ;
// sinon elle s'affiche, à coller dans `images` du post (`npm run livrer` l'exige).
// À REGARDER avant de s'en servir (outil Read) : texte, logo, marque sur un
// vêtement ou une machine, mains ou visage déformés, filigrane : à la
// poubelle (ou à refaire). Jamais une célébrité, jamais un visage visible
// sur une couverture.
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";

const args = process.argv.slice(2);
const [nom, sujet] = args;
const style = args.includes("--rendu") ? "rendu" : args.includes("--illus") ? "illus" : args.includes("--couverture") ? "couverture" : args.includes("--photo") ? "photo" : null;
if (!nom || !sujet || !style || !/^[a-z0-9-]{2,50}$/.test(nom)) {
  throw new Error('usage : image <nom-en-minuscules> "<en anglais>" --rendu | --illus | --couverture | --photo [--post my-003] [--n 2]');
}
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const n = Math.min(Math.max(Number(opt("--n") ?? 1) || 1, 1), 4);
const postId = opt("--post");

const PROMPTS = {
  rendu: (s: string) =>
    `Clean 3D anatomical fitness illustration on a pure white background: a female figure with smooth light grey skin and visible muscle definition ${s}. The worked muscles are highlighted in red, everything else neutral grey. Exercise-guide style render, soft studio lighting, no text, no logo, no watermark, centered with margin.`,
  illus: (s: string) =>
    `Flat vector illustration, minimal clean style with soft shading: a young woman with a dark brown high ponytail, pink sports bra and dark plum leggings, ${s}. Pastel pink and plum palette, plain white background, no text, no logo.`,
  photo: (s: string) =>
    `Realistic candid phone photo, vertical, ${s}. Natural light, slightly grainy, aesthetic. No readable text, no logos, no brand names, no lettering anywhere, no visible face.`,
  couverture: (s: string) =>
    `Realistic phone photo, mirror selfie ${s}: a young woman holds a plain phone in front of her face so her face is completely hidden, wearing plain solid sportswear, toned midriff. All clothing and equipment plain and unbranded, no lettering, no logos, no text anywhere.`,
};
const prompt = PROMPTS[style](sujet);
const taille = style === "couverture" || style === "photo" ? { width: 1152, height: 2048 } : { width: 1200, height: 900 };
const dossier = style === "couverture" || style === "photo" ? "photos" : "exercices";

const cle = process.env.FAL_API;
if (!cle) throw new Error("FAL_API manquant dans l'environnement");
const h = { Authorization: `Key ${cle}`, "content-type": "application/json" };
const r = await fetch("https://queue.fal.run/fal-ai/bytedance/seedream/v4/text-to-image", {
  method: "POST",
  headers: h,
  body: JSON.stringify({ prompt, image_size: taille, num_images: n }),
});
if (!r.ok) throw new Error(`fal : HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
const q = (await r.json()) as { status_url: string; response_url: string };
for (let i = 0; i < 90; i++) {
  await new Promise((s) => setTimeout(s, 4000));
  const st = (await (await fetch(q.status_url, { headers: h })).json()) as { status: string };
  if (st.status === "COMPLETED") break;
}
const res = (await (await fetch(q.response_url, { headers: h })).json()) as { images?: { url: string }[] };
if (!res.images?.length) throw new Error(`fal : pas d'image (${JSON.stringify(res).slice(0, 200)})`);

const racine = join(import.meta.dirname, "..");
mkdirSync(join(racine, "images", dossier), { recursive: true });
const origines: Record<string, { source: string; modele: string; prompt: string }> = {};
for (const [i, im] of res.images.entries()) {
  const img = await loadImage(Buffer.from(await (await fetch(im.url)).arrayBuffer()));
  const k = Math.min(1, 2048 / Math.max(img.width, img.height));
  const c = createCanvas(Math.round(img.width * k), Math.round(img.height * k));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const f = join("images", dossier, `${nom}${n > 1 ? `-${i + 1}` : ""}.jpg`);
  writeFileSync(join(racine, f), retirerMetadonnees(c.toBuffer("image/jpeg", 92)));
  origines[f] = { source: "généré (fal)", modele: "seedream_v4", prompt };
  console.log(f);
}

if (postId) {
  const fp = join(racine, "posts", `${postId}.json`);
  if (!existsSync(fp)) throw new Error(`posts/${postId}.json introuvable`);
  const post = JSON.parse(readFileSync(fp, "utf8"));
  post.images = { ...(post.images ?? {}), ...origines };
  writeFileSync(fp, JSON.stringify(post, null, 1) + "\n");
  console.log(`origine écrite dans posts/${postId}.json (images)`);
} else {
  console.log(`à coller dans \`images\` du post :\n${JSON.stringify(origines, null, 1)}`);
}
