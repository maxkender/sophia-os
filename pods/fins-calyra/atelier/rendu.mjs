// La banque de la slide de fin Calyra (1078) : pour chaque modèle (atelier/modeles.json), une image par langue de
// l'OS et une image de référence. Rendu local, sans IA, sans réseau.
//
//   npm run rendu                       tous les modèles, toutes les langues → sortie/<cle>/<langue>.jpg + reference.jpg
//   npm run rendu -- --langues fr,ar    quelques langues
//   npm run rendu -- --modeles tel-bol-saumon
//   npm run planche                     une planche de contrôle (sortie/planche-<langue>.jpg) : un modèle par case
//
// L'image n'a AUCUN texte gravé hormis l'écran de Calyra (traduit dans la langue) : le texte de la pub est écrit par
// l'OS dans chaque langue et posé par le créateur, comme sur la référence (un exemple en anglais, en haut).
// Le logo et le nom « calyra » de l'en-tête de l'appli sont effacés (demande du 10/12 : « sans le logo calyra »).
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const SORTIE = join(RACINE, "sortie");
export const W = 1080;
export const H = 1920;

export const LIBELLES = JSON.parse(readFileSync(join(RACINE, "atelier/libelles.json"), "utf8"));
export const MODELES = JSON.parse(readFileSync(join(RACINE, "atelier/modeles.json"), "utf8")).modeles;
export const LANGUES = Object.keys(LIBELLES);

// Polices : TikTok Sans (latin, grec, cyrillique) ; Noto Sans découpée aux seuls caractères de l'écran pour le
// japonais, le coréen, l'arabe et l'hébreu (licences OFL dans polices/).
const POLICES = join(RACINE, "polices");
GlobalFonts.registerFromPath(join(POLICES, "TikTokSans-Regular.ttf"), "TT");
GlobalFonts.registerFromPath(join(POLICES, "TikTokSans-SemiBold.ttf"), "TTB");
const NOTO = { ja: "ja", ko: "ko", ar: "ar", he: "he" };
for (const l of Object.values(NOTO)) {
  GlobalFonts.registerFromPath(join(POLICES, `NotoSans-${l}-400Regular.ttf`), `Noto-${l}`);
  GlobalFonts.registerFromPath(join(POLICES, `NotoSans-${l}-600SemiBold.ttf`), `Noto-${l}-B`);
}

/** Les polices de l'écran pour une langue : texte et gras. */
function policesDe(langue) {
  const n = NOTO[langue];
  return n ? { texte: `Noto-${n}`, gras: `Noto-${n}-B` } : { texte: "TT", gras: "TTB" };
}

const police = (g, nom, t) => { g.font = `${t}px "${nom}"`; };

const capBrute = await loadImage(join(RACINE, "atelier/capture-accueil.png"));

/**
 * La capture de l'accueil de Calyra, ses libellés réécrits dans la langue (mêmes positions que
 * pods/louaannee/atelier/slides.ts) et son logo effacé.
 */
export function captureCalyra(langue) {
  const t = LIBELLES[langue];
  if (!t) throw new Error(`langue sans libellés : ${langue}`);
  const P = policesDe(langue);
  const c = createCanvas(capBrute.width, capBrute.height);
  const g = c.getContext("2d");
  g.drawImage(capBrute, 0, 0);
  // Efface une zone avec la couleur médiane des lignes juste au-dessus et au-dessous (fond uni de l'appli).
  const efface = (x, y, l, h) => {
    const px = [];
    for (const yy of [y - 2, y + h + 1]) {
      const d = g.getImageData(x, yy, l, 1).data;
      for (let i = 0; i < l; i++) px.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    }
    const med = (k) => px.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(px.length / 2)];
    g.fillStyle = `rgb(${med(0)},${med(1)},${med(2)})`;
    g.fillRect(x, y, l, h);
  };
  // Écrit un libellé, réduit jusqu'à tenir dans `max`, ancré au centre ou à gauche. L'écran garde sa mise en page
  // (icônes à gauche, dates de gauche à droite) en arabe et en hébreu : seuls les mots changent, comme dans les pods.
  const ecrit = (s, x, base, taille, nom, couleur, centre, max) => {
    let tt = taille;
    police(g, nom, tt);
    while (g.measureText(s).width > max && tt > 8) police(g, nom, (tt -= 0.5));
    g.fillStyle = couleur;
    const w = g.measureText(s).width;
    g.fillText(s, centre ? x - w / 2 : x, base);
  };
  efface(262, 500, 116, 24);
  ecrit(t.mois, 320, 518, 17, P.gras, "#2A2A2A", true, 150);
  efface(150, 539, 340, 22);
  const xs = [172, 221, 271, 320, 370, 420, 469];
  // Du lundi au dimanche, au-dessus des dates (26 janvier → 1er février 2026).
  t.jours.forEach((j, i) => ecrit(j, xs[i], 555, 16.5, P.gras, "#2A2A2A", true, 46));
  efface(280, 742, 76, 20);
  ecrit(t.calories, 317, 757, 15, P.texte, "#5B5B5B", true, 110);
  efface(173, 872, 72, 22);
  ecrit(t.proteines, 174, 889, 14.5, P.texte, "#5B5B5B", false, 92);
  efface(305, 872, 52, 22);
  ecrit(t.lipides, 306, 889, 14.5, P.texte, "#5B5B5B", false, 80);
  efface(423, 872, 62, 22);
  ecrit(t.glucides, 424, 889, 14.5, P.texte, "#5B5B5B", false, 80);
  efface(134, 1005, 160, 22);
  ecrit(t.micronutriments, 136, 1022, 17.5, P.gras, "#1E1E1E", false, 250);
  efface(418, 1006, 58, 18);
  ecrit(t.voir_tout, 446, 1020, 12.5, P.texte, "#6A6A6A", true, 54);
  efface(210, 1079, 68, 20);
  // Jusqu'à l'icône « i » qui le suit (x ≈ 288).
  ecrit(t.calcium, 212, 1094, 15.5, P.gras, "#1E1E1E", false, 72);
  // Les libellés de la barre du bas (trop petits pour être traduits lisiblement) : effacés.
  efface(130, 1181, 375, 13);
  // Sans le logo Calyra (l'icône et « calyra » de l'en-tête de l'appli).
  efface(130, 417, 140, 46);
  return c;
}

/** Le téléphone : la capture entière (cadre compris), penchée, avec son ombre. */
const CAP = { x: 77, y: 336, l: 477, h: 933 };
function telephone(g, cap, [x, y, l, h], rotation) {
  const k = Math.min(l / CAP.l, h / CAP.h);
  const w = CAP.l * k, hh = CAP.h * k;
  g.save();
  g.translate(x + l / 2, y + h / 2);
  g.rotate((rotation * Math.PI) / 180);
  g.shadowColor = "rgba(40,50,70,0.22)";
  g.shadowBlur = 50;
  g.shadowOffsetY = 26;
  g.drawImage(cap, CAP.x, CAP.y, CAP.l, CAP.h, -w / 2, -hh / 2, w, hh);
  g.restore();
}

/** La carte : le bloc des calories et des macros de l'écran, seul, aux coins arrondis. */
const CARTE = { x: 86, y: 652, l: 460, h: 314 };
function carte(g, cap, cx, cy, echelle, rotation) {
  const w = CARTE.l * echelle, h = CARTE.h * echelle;
  g.save();
  g.translate(cx, cy);
  g.rotate((rotation * Math.PI) / 180);
  g.shadowColor = "rgba(20,30,40,0.30)";
  g.shadowBlur = 60;
  g.shadowOffsetY = 28;
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, 22 * echelle);
  g.fillStyle = "#fff";
  g.fill();
  g.shadowColor = "transparent";
  g.clip();
  g.drawImage(cap, CARTE.x, CARTE.y, CARTE.l, CARTE.h, -w / 2, -h / 2, w, h);
  g.restore();
}

const photos = new Map();
async function fond(g, photo) {
  if (!photos.has(photo)) photos.set(photo, await loadImage(join(RACINE, "photos", `${photo}.jpg`)));
  const im = photos.get(photo);
  const k = Math.max(W / im.width, H / im.height);
  const w = im.width * k, h = im.height * k;
  g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
}

/** L'image d'un modèle dans une langue (sans texte de pub). */
export async function imageModele(modele, langue) {
  const c = createCanvas(W, H);
  const g = c.getContext("2d");
  await fond(g, modele.photo);
  const cap = captureCalyra(langue);
  if (modele.variante === "telephone") telephone(g, cap, [250, 470, 580, 950], modele.rotation ?? 4);
  else if (modele.variante === "carte") carte(g, cap, W / 2, 1000, 1.75, modele.rotation ?? -3);
  else throw new Error(`variante inconnue : ${modele.variante}`);
  return c;
}

/** Le texte d'exemple de la référence : en anglais, là où le créateur pose le sien (en haut, au-dessus de l'écran). */
export const EXEMPLE = "i finally track every meal\nwith the Calyra app";

function texteTikTok(g, s, cy, taille) {
  const lignes = s.split("\n");
  police(g, "TTB", taille);
  const lh = taille * 1.22;
  const y0 = cy - ((lignes.length - 1) * lh) / 2;
  lignes.forEach((l, i) => {
    const w = g.measureText(l).width;
    const x = (W - w) / 2, y = y0 + i * lh + taille * 0.35;
    g.save();
    g.lineWidth = taille * 0.16;
    g.strokeStyle = "rgba(0,0,0,0.9)";
    g.lineJoin = "round";
    g.strokeText(l, x, y);
    g.restore();
    g.fillStyle = "#fff";
    g.fillText(l, x, y);
  });
}

/** La référence d'un modèle : son image anglaise avec le texte d'exemple posé comme le fera le créateur. */
export async function referenceModele(modele) {
  const c = await imageModele(modele, "en");
  texteTikTok(c.getContext("2d"), EXEMPLE, 300, 62);
  return c;
}

const jpeg = (c) => c.toBuffer("image/jpeg", 90);

async function main() {
  const args = process.argv.slice(2);
  const valeur = (nom) => {
    const i = args.indexOf(nom);
    return i >= 0 ? (args[i + 1] ?? "").split(",").filter(Boolean) : null;
  };
  const langues = valeur("--langues") ?? LANGUES;
  const cles = valeur("--modeles");
  const modeles = cles ? MODELES.filter((m) => cles.includes(m.cle)) : MODELES;
  for (const l of langues) if (!LIBELLES[l]) throw new Error(`langue inconnue : ${l}`);
  mkdirSync(SORTIE, { recursive: true });

  if (args.includes("--planche")) {
    // Un modèle par case, dans chaque langue demandée : pour relire l'écran traduit d'un coup d'œil.
    const vw = 360, vh = 640, m = 16, col = 6;
    for (const l of langues) {
      const rangs = Math.ceil(modeles.length / col);
      const p = createCanvas(col * (vw + m) + m, rangs * (vh + m) + m);
      const g = p.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, p.width, p.height);
      for (const [i, mo] of modeles.entries()) {
        const im = await imageModele(mo, l);
        g.drawImage(im, m + (i % col) * (vw + m), m + Math.floor(i / col) * (vh + m), vw, vh);
      }
      writeFileSync(join(SORTIE, `planche-${l}.jpg`), p.toBuffer("image/jpeg", 82));
      console.log(`planche ${l}`);
    }
    return;
  }

  let n = 0;
  for (const mo of modeles) {
    const dossier = join(SORTIE, mo.cle);
    mkdirSync(dossier, { recursive: true });
    writeFileSync(join(dossier, "reference.jpg"), jpeg(await referenceModele(mo)));
    for (const l of langues) {
      writeFileSync(join(dossier, `${l}.jpg`), jpeg(await imageModele(mo, l)));
      n += 1;
    }
    console.log(`${mo.cle} : ${langues.length} langue(s) + référence`);
  }
  console.log(`${n} image(s) dans ${SORTIE}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
