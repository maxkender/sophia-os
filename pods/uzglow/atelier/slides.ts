// Le rendu des slides du podz 67 (@uz.gllowup) : SES collages, au pixel près.
//
// Ses posts sont des collages glow-up en 9:16 (1080 × 1922) sur un blanc uni : ses photos et
// ses objets détourés, chacun avec sa légende noire. Ses polices, relevées sur ses slides :
//   - `titre` : sa couverture, des capitales droites (Archivo semi-condensée 600) ;
//   - `gras` : ses légendes et ses titres de slide, gras et italiques (Archivo semi-condensée
//     italique 850), en minuscules (« D vitamini almak ») ou en capitales (« KORTİZOL ALMAK ») ;
//   - `affiche` : son titre condensé (« PROTEİN ALMAK », Anton) ;
//   - `serif` : son titre à empattements en capitales fines (« MUTLU BİR BAĞIRSAK — », Cormorant
//     Garamond) ;
//   - `etiquette` : ses légendes droites, sans italique (« Hava temizliyci »), et sa couverture
//     droite (« KIŞIN CİLT BARİYERİ ») : Inter 600 ;
//   - `serifgras` : son titre à empattements gras (« HORMON , STRES — DÖNGÜSÜNDE », DM Serif Display) ;
//   - `tiktok` : ses titres de partie droits (« BEYİN DOSTU BESLENME VE HİDRASYON », TikTok Sans
//     Medium) ; `spartan` : son encadré gris (League Spartan 500) ; `tiktokgras` : le titre de l'article (TikTok Sans SemiBold) ; `tiktokbold` : ses collages « Aralık » (TikTok Sans Bold) ; `figtree`, `poppins5`, `poppins4`, `dejavugras`, `garamond`, `garamondgras`, `didone` : sa compilation « bu yaz için ; glowup » (uz-007) ; `italiana` (Italiana, les lettres qu'il n'a pas en Lexend), `montserrat`, `figtree8`, `figtree5`, `figtree4`, `lexend3`, `garamond4`, `lora6` : sa compilation « glowup » à 1,3 M (uz-008) ; `timesgras`, `barlow8`, `source7`, `arimo`, `intergras` : sa compilation à 1,1 M (uz-009) ; `times` et
//     `arimogras` : la page d'article qu'elle cite (Tinos, Arimo Bold).
// Une slide du post :
//   - `image` : SA slide (images/source/<son post>/<n>.jpg), ou `blanc` (son blanc uni, pour la
//     slide Calyra) avec `photos` : une photo de la banque de l'OS posée comme les siennes ;
//   - `effacer` / `fond` : son texte et son @ retirés sans IA (`npm run fond`), le rendu part du fond ;
//   - `blocs` : son texte réécrit dans chaque langue, bloc par bloc, à sa place (x : bord gauche,
//     centre ou bord droit selon `align` ; y : ligne de base de la 1re ligne), à sa taille ; « \n »
//     garde ses retours à la ligne ; un bloc trop long passe à la ligne (au plus `lignes` lignes)
//     ou rapetisse ; un bloc `suite` commence sous le précédent (son titre, puis son texte) ;
//   - `calyra` : LA slide Calyra (une seule, au milieu) : la vraie carte « calories et macros »
//     de l'appli (sa capture, libellés traduits), une colonne entourée.
// Aucune image générée : ses slides, les photos de la banque de l'OS et la vraie capture de Calyra.

import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";

export const RACINE = join(import.meta.dirname, "..");
export const L = 1080;
/** Le format de ses slides (1080 × 1922) et son blanc. */
export const H_SLIDE = 1922;
const BLANC = "#FEFEFE";

const P = (f: string) => join(RACINE, "polices", f);
GlobalFonts.registerFromPath(P("Archivo-SemiCondensed-600.ttf"), "UzTitre");
// uz-011 (le 1,2 M) : sa couverture en Sansita 800 italique, ses étiquettes TikTok (Roboto Bold), Instagram machine à écrire (Liberation Mono Bold), ses pastilles (Barlow 600), son infographie (Poppins Bold).
GlobalFonts.registerFromPath(P("Sansita-800i.ttf"), "UzSansita");
GlobalFonts.registerFromPath(P("Roboto-Bold.ttf"), "UzRobotoGras");
GlobalFonts.registerFromPath(P("LiberationMono-Bold.ttf"), "UzMono");
GlobalFonts.registerFromPath(P("Barlow-600.ttf"), "UzBarlow6");
GlobalFonts.registerFromPath(P("Poppins-Bold.ttf"), "UzPoppins7");
GlobalFonts.registerFromPath(P("Archivo-SemiCondensed-850-Italic.ttf"), "UzGras");
GlobalFonts.registerFromPath(P("Anton-Regular.ttf"), "UzAffiche");
GlobalFonts.registerFromPath(P("CormorantGaramond-Regular.ttf"), "UzSerif");
GlobalFonts.registerFromPath(P("Inter-600.ttf"), "UzEtiquette");
GlobalFonts.registerFromPath(P("DMSerifDisplay-400.ttf"), "UzSerifGras");
GlobalFonts.registerFromPath(P("TikTokSans-Medium.ttf"), "UzTiktok");
GlobalFonts.registerFromPath(P("LeagueSpartan-500.ttf"), "UzSpartan");
GlobalFonts.registerFromPath(P("TikTokSans-SemiBold.ttf"), "UzTiktokGras");
GlobalFonts.registerFromPath(P("TikTokSans-Bold.ttf"), "UzTiktokBold");
GlobalFonts.registerFromPath(P("Figtree-700.ttf"), "UzFigtree");
GlobalFonts.registerFromPath(P("Poppins-500.ttf"), "UzPoppins5");
GlobalFonts.registerFromPath(P("Poppins-400.ttf"), "UzPoppins4");
GlobalFonts.registerFromPath(P("DejaVuSerif-Bold.ttf"), "UzDejavuGras");
GlobalFonts.registerFromPath(P("EBGaramond-500.ttf"), "UzGaramond");
GlobalFonts.registerFromPath(P("EBGaramond-600.ttf"), "UzGaramondGras");
GlobalFonts.registerFromPath(P("NotoSerifDisplay-Regular.ttf"), "UzDidone");
GlobalFonts.registerFromPath(P("Italiana-400.ttf"), "UzItaliana");
GlobalFonts.registerFromPath(P("Montserrat-Regular.ttf"), "UzMontserrat");
GlobalFonts.registerFromPath(P("Figtree-800.ttf"), "UzFigtree8");
GlobalFonts.registerFromPath(P("Figtree-500.ttf"), "UzFigtree5");
GlobalFonts.registerFromPath(P("Figtree-Regular.ttf"), "UzFigtree4");
GlobalFonts.registerFromPath(P("Lexend-300.ttf"), "UzLexend3");
GlobalFonts.registerFromPath(P("EBGaramond-400.ttf"), "UzGaramond4");
GlobalFonts.registerFromPath(P("Lora-600.ttf"), "UzLora6");
GlobalFonts.registerFromPath(P("LiberationSerif-Bold.ttf"), "UzTimesGras");
GlobalFonts.registerFromPath(P("BarlowCondensed-800.ttf"), "UzBarlow8");
GlobalFonts.registerFromPath(P("SourceSans3-700.ttf"), "UzSource7");
GlobalFonts.registerFromPath(P("Arimo-Regular.ttf"), "UzArimo");
GlobalFonts.registerFromPath(P("Inter-Bold.ttf"), "UzInterGras");
GlobalFonts.registerFromPath(P("Tinos-Regular.ttf"), "UzTimes");
GlobalFonts.registerFromPath(P("Arimo-Bold.ttf"), "UzArimoGras");
GlobalFonts.registerFromPath(P("Inter-500.ttf"), "Carte");
GlobalFonts.registerFromPath(P("Inter-700.ttf"), "CarteGras");
const FAMILLES = { titre: "UzTitre", gras: "UzGras", affiche: "UzAffiche", serif: "UzSerif", etiquette: "UzEtiquette", serifgras: "UzSerifGras", tiktok: "UzTiktok", spartan: "UzSpartan", tiktokgras: "UzTiktokGras", tiktokbold: "UzTiktokBold", figtree: "UzFigtree", poppins5: "UzPoppins5", poppins4: "UzPoppins4", dejavugras: "UzDejavuGras", garamond: "UzGaramond", garamondgras: "UzGaramondGras", didone: "UzDidone", italiana: "UzItaliana, UzLexend3", montserrat: "UzMontserrat", figtree8: "UzFigtree8", figtree5: "UzFigtree5", figtree4: "UzFigtree4", lexend3: "UzLexend3", garamond4: "UzGaramond4", lora6: "UzLora6", timesgras: "UzTimesGras", barlow8: "UzBarlow8", source7: "UzSource7", arimo: "UzArimo", intergras: "UzInterGras", times: "UzTimes", arimogras: "UzArimoGras", sansita: "UzSansita", robotogras: "UzRobotoGras", mono: "UzMono", barlow6: "UzBarlow6", poppins7: "UzPoppins7" } as const;
// Ses emoji (🫠 🧿 💜) : la police couleur du système, en secours derrière chacune des nôtres.
const EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf";
const EMOJI_OK = existsSync(EMOJI) && !!GlobalFonts.registerFromPath(EMOJI, "UzEmoji");
const police = (p: keyof typeof FAMILLES, taille: number) => `${taille}px ${FAMILLES[p]}${EMOJI_OK ? ", UzEmoji" : ""}`;

const NOIR = "#0A0A0A";
const CORAIL = "#F06C5E";
const CAPTURE_CALYRA = "assets/calyra/capture-accueil.png";
const LOGO_CALYRA = "assets/calyra/logo.png";

type ParLangue = Record<string, string>;
export type Bloc = {
  police: keyof typeof FAMILLES;
  /** Bord gauche (gauche), centre (centre) ou bord droit (droite), en px. */
  x: number;
  /** Ligne de base de la 1re ligne (px) ; absente avec `suite`. */
  y?: number;
  /** Commence une ligne sous la dernière ligne du bloc précédent. */
  suite?: boolean;
  /** Taille de la police (px). */
  taille: number;
  /** `justifie` : chaque ligne d'un paragraphe (sauf la dernière) tendue à `largeur`, depuis `x`. */
  align?: "gauche" | "centre" | "droite" | "justifie";
  /** Avec `suite` : l'écart en plus entre ce bloc et le précédent (px), un blanc entre deux paragraphes. */
  ecart?: number;
  /** Largeur maximale d'une ligne (px). */
  largeur: number;
  /** Nombre de lignes au plus avant de rapetisser ; ses retours « \n » comptent. */
  lignes?: number;
  /** Interligne, en multiple de la taille ; 0,95 par défaut (le sien). */
  interligne?: number;
  /** En capitales (dans la langue). */
  capitales?: boolean;
  couleur?: string;
  /** Un contour sous la lettre (ses textes TikTok blancs cerclés de noir) : sa couleur et son épaisseur (px). */
  /** Le retrait (px) des lignes de suite d'une puce « • », et des lignes qui commencent par une tabulation. */
  retrait?: number;
  /** Les passages entre « ** » écrits dans cette famille (son « **Malzemeler:** » gras), aligné à gauche. */
  gras?: keyof typeof FAMILLES;
  /** Les passages entre « ~~ » écrits à `petit` fois la taille (son « (ortalama) » en petit après « 380 Kalori »). */
  petit?: number;
  /** L'espacement des lettres (px, négatif pour serrer : son texte TikTok). */
  espacement?: number;
  contour?: string;
  epaisseur?: number;
  /** Tourne le bloc de `rotation` degrés (sens horaire) autour de (x, y) : ses étiquettes posées en biais. */
  rotation?: number;
  /**
   * Ses étiquettes (Instagram, TikTok) : une case par ligne, centrée sur `x`, de hauteur `h`, son haut `haut` px
   * au-dessus de la ligne de base, large du texte plus `marge` de chaque côté et au moins `min[i]` (la sienne, qu'elle
   * recouvre), aux coins de rayon `rayon`. Le texte y est centré.
   */
  etiquette?: { h: number; haut: number; marge: number; min?: number[]; rayon?: number; couleur?: string };
  textes: ParLangue;
};
/** Une photo de la banque de l'OS posée sur son blanc : le cadre [x, y, l, h] et le recadrage de la photo. */
export type Photo = { src: string; cadre: [number, number, number, number]; recadrage?: [number, number, number, number] };
/** Les libellés de la carte Calyra, dans la langue du compte. */
export type Carte = { calories: string; proteines: string; lipides: string; glucides: string };
export type Slide = {
  image: string;
  fond?: string;
  effacer?: { zones: (number | string)[][]; seuil?: number; noir?: number; dilate?: number; flouter?: number[][] };
  photos?: Photo[];
  blocs?: Bloc[];
  /** La slide Calyra : la carte (x, y de son coin, largeur), la colonne entourée, ses libellés par langue. */
  calyra?: { x: number; y: number; largeur: number; colonne?: "proteines" | "glucides" | "lipides"; carte: Record<string, Carte> };
};
export type Source = { source: string; url?: string; slide?: number; banque?: string };
export type Post = {
  id: string;
  format: "remake";
  source: { url: string; vues: number; publie_le?: string; accroche: string };
  type_bleo?: "full_test" | "declinaison";
  parent_contenu_id?: string;
  remake_de?: string;
  titre: ParLangue;
  legendes: ParLangue;
  musique: { titre: string; url: string | null };
  images?: Record<string, Source>;
  notes?: string;
  slides: Slide[];
};

export function lirePost(id: string): Post {
  return JSON.parse(readFileSync(join(RACINE, "posts", `${id}.json`), "utf8")) as Post;
}
export const estSlideApp = (s: Slide) => !!s.calyra;
/** Tout le texte d'une slide dans une langue (pour les contrôles de la livraison). */
export const textesSlide = (s: Slide, langue: string) => (s.blocs ?? []).map((b) => b.textes[langue] ?? "").join("\n");
/** Les langues où le titre, la légende et chaque texte sont écrits. */
export function languesCompletes(post: Post): string[] {
  return Object.keys(post.titre).filter(
    (l) =>
      post.titre[l]?.trim() &&
      post.legendes[l]?.trim() &&
      post.slides.every((s) => (s.blocs ?? []).every((b) => b.textes[l]?.trim()) && (!s.calyra || s.calyra.carte[l])),
  );
}

const loc = (langue: string) => (langue === "pt-BR" ? "pt" : langue.slice(0, 2));
export const capitales = (s: string, langue: string) => s.toLocaleUpperCase(loc(langue));

/** Ses lignes : ses retours « \n » gardés, chaque ligne coupée à la largeur. */
function couper(ctx: SKRSContext2D, texte: string, largeur: number): string[] {
  const lignes: string[] = [];
  for (const par of texte.split("\n")) {
    let l = "";
    for (const m of par.split(/\s+/).filter(Boolean)) {
      const essai = l ? `${l} ${m}` : m;
      if (l && ctx.measureText(essai.replace(/\*\*|~~/g, "")).width > largeur) {
        lignes.push(l);
        l = m;
      } else l = essai;
    }
    lignes.push(l);
  }
  return lignes;
}

/** Un bloc écrit ; rend la ligne de base de sa dernière ligne. */
function bloc(ctx: SKRSContext2D, b: Bloc, langue: string, precedent: { y: number; pas: number } | null): { y: number; pas: number } {
  const brut = b.textes[langue];
  if (!brut?.trim()) throw new Error(`texte ${langue} manquant`);
  const texte = b.capitales ? capitales(brut, langue) : brut;
  const max = b.lignes ?? texte.split("\n").length;
  let taille = b.taille;
  let ls: string[] = [];
  let dx: number[] = [];
  // `retrait` : ses puces à retrait suspendu, les lignes de suite d'une puce (et celles qui commencent par une tabulation) décalées de `retrait` px.
  const decoupe = () => {
    if (!b.retrait) {
      ls = couper(ctx, texte, b.largeur);
      dx = ls.map(() => 0);
      return;
    }
    ls = [];
    dx = [];
    for (const par of texte.split("\n")) {
      const suite = par.startsWith("\t");
      const puce = /^\s*•/.test(par);
      couper(ctx, par, b.largeur - (suite ? b.retrait : 0)).forEach((l, k) => {
        ls.push(l);
        dx.push(suite || (puce && k > 0) ? b.retrait! : 0);
      });
    }
  };
  ctx.letterSpacing = `${b.espacement ?? 0}px`;
  for (; taille >= b.taille * 0.6; taille -= 0.5) {
    ctx.font = police(b.police, taille);
    decoupe();
    if (ls.length <= max && ls.every((l, i) => ctx.measureText(l.replace(/\*\*|~~/g, "")).width + dx[i] <= b.largeur)) break;
  }
  ctx.font = police(b.police, taille);
  const pas = taille * (b.interligne ?? 0.95);
  const y0 = b.suite && precedent ? precedent.y + Math.max(pas, precedent.pas) + (b.ecart ?? 0) : (b.y ?? 0);
  ctx.save();
  if (b.rotation) {
    ctx.translate(b.x, y0);
    ctx.rotate((b.rotation * Math.PI) / 180);
    ctx.translate(-b.x, -y0);
  }
  if (b.etiquette) {
    const e = b.etiquette;
    ctx.fillStyle = e.couleur ?? "#ffffff";
    ls.forEach((l, i) => {
      const w = Math.max(ctx.measureText(l).width + 2 * e.marge, e.min?.[i] ?? 0);
      rectArrondi(ctx, b.x - w / 2, y0 + i * pas - e.haut, w, e.h, e.rayon ?? 0);
      ctx.fill();
    });
  }
  ctx.fillStyle = b.couleur ?? NOIR;
  ctx.textAlign = b.align === "centre" ? "center" : b.align === "droite" ? "right" : "left";
  if (b.align === "justifie") {
    // La dernière ligne de chaque paragraphe reste à gauche ; les autres sont tendues à `largeur`.
    const fins = new Set<number>();
    let n = 0;
    for (const par of texte.split("\n")) {
      n += couper(ctx, par, b.largeur).length;
      fins.add(n - 1);
    }
    ls.forEach((l, i) => {
      const mots = l.split(" ");
      if (fins.has(i) || mots.length < 2) return ctx.fillText(l, b.x, y0 + i * pas);
      const libre = (b.largeur - ctx.measureText(mots.join("")).width) / (mots.length - 1);
      let x = b.x;
      for (const m of mots) {
        ctx.fillText(m, x, y0 + i * pas);
        x += ctx.measureText(m).width + libre;
      }
    });
  } else {
    if (b.contour) {
      ctx.strokeStyle = b.contour;
      ctx.lineWidth = 2 * (b.epaisseur ?? 2);
      ctx.lineJoin = "round";
      ls.forEach((l, i) => ctx.strokeText(l, b.x + dx[i], y0 + i * pas));
    }
    if (b.gras || b.petit) {
      let enGras = false;
      let enPetit = false;
      ls.forEach((l, i) => {
        let x = b.x + dx[i];
        l.split(/(\*\*|~~)/).forEach((part) => {
          if (part === "**") return void (enGras = !enGras);
          if (part === "~~") return void (enPetit = !enPetit);
          if (!part) return;
          ctx.font = police(enGras && b.gras ? b.gras : b.police, enPetit ? taille * (b.petit ?? 1) : taille);
          ctx.fillText(part, x, y0 + i * pas);
          x += ctx.measureText(part).width;
        });
      });
      ctx.font = police(b.police, taille);
    } else ls.forEach((l, i) => ctx.fillText(l, b.x + dx[i], y0 + i * pas));
  }
  ctx.restore();
  ctx.letterSpacing = "0px";
  return { y: y0 + (ls.length - 1) * pas, pas };
}

function rectArrondi(ctx: SKRSContext2D, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}

/** La carte Calyra : la vraie carte « calories et macros » de l'appli (sa capture), libellés réécrits, une colonne entourée, la pastille logo. */
async function carteCalyra(ctx: SKRSContext2D, c: NonNullable<Slide["calyra"]>, langue: string) {
  const t = c.carte[langue];
  const cap = await loadImage(readFileSync(join(RACINE, CAPTURE_CALYRA)));
  // La carte flottante de la capture (648 × 1400) : x 86-546, y 652-966.
  const cx = 86, cy = 652, cl = 460, ch = 314;
  const k = c.largeur / cl;
  const l = cl * k, h = ch * k;
  const y0 = c.y;
  ctx.save();
  ctx.translate(c.x, y0);
  ctx.shadowColor = "rgba(60,50,40,0.20)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  rectArrondi(ctx, 0, 0, l, h, 30 * k);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, 0, 0, l, h, 30 * k);
  ctx.clip();
  ctx.drawImage(cap, cx, cy, cl, ch, 0, 0, l, h);
  ctx.restore();
  const efface = (ax: number, ay: number, al: number, ah: number) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(ax * k, ay * k, al * k, ah * k);
  };
  const ecrit = (s: string, ax: number, ay: number, max: number, taille: number, centre = false) => {
    let tt = taille;
    ctx.font = `${tt * k}px Carte`;
    while (ctx.measureText(s).width > max * k && tt > 9) ctx.font = `${(tt -= 0.5) * k}px Carte`;
    ctx.fillStyle = "#5B5B5B";
    ctx.textAlign = centre ? "center" : "left";
    ctx.fillText(s, ax * k, ay * k);
    return ctx.measureText(s).width / k;
  };
  efface(182, 86, 104, 30);
  ecrit(t.calories, 232, 107, 100, 18, true);
  efface(85, 220, 108, 26);
  efface(216, 220, 96, 26);
  efface(335, 220, 122, 26);
  const fins = {
    proteines: 88 + ecrit(t.proteines, 88, 239, 104, 16.5),
    lipides: 219 + ecrit(t.lipides, 219, 239, 92, 16.5),
    glucides: 338 + ecrit(t.glucides, 338, 239, 108, 16.5),
  };
  // La colonne du conseil : entourée (ses icônes commencent à x 62, 196, 316 ; ses barres finissent à 146, 272, 408).
  const col = c.colonne ?? "proteines";
  const [gauche, droiteMin, droiteMax] = { proteines: [46, 164, 186], lipides: [180, 278, 310], glucides: [294, 412, 454] }[col];
  const droite = Math.min(droiteMax, Math.max(droiteMin, fins[col] + 8));
  ctx.strokeStyle = CORAIL;
  ctx.lineWidth = 3.4 * k;
  rectArrondi(ctx, gauche * k, 212 * k, (droite - gauche) * k, 86 * k, 16 * k);
  ctx.stroke();
  ctx.restore();
  // La pastille « Calyra » (logo et nom) posée sur le haut de la carte.
  const ph = 66 * (k / 1.15), lg = ph * 0.7;
  ctx.font = `${ph * 0.46}px CarteGras`;
  const pl = ph * 0.18 + lg + ph * 0.2 + ctx.measureText("Calyra").width + ph * 0.42;
  const px = c.x + (l - pl) / 2, py = y0 - ph * 0.5;
  ctx.save();
  ctx.translate(px, py);
  ctx.shadowColor = "rgba(60,50,40,0.18)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rectArrondi(ctx, 0, 0, pl, ph, ph / 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.save();
  rectArrondi(ctx, ph * 0.18, (ph - lg) / 2, lg, lg, lg * 0.24);
  ctx.clip();
  ctx.drawImage(await loadImage(readFileSync(join(RACINE, LOGO_CALYRA))), ph * 0.18, (ph - lg) / 2, lg, lg);
  ctx.restore();
  ctx.fillStyle = "#1F4A3B";
  ctx.textAlign = "left";
  ctx.fillText("Calyra", ph * 0.18 + lg + ph * 0.2, ph * 0.66);
  ctx.restore();
}

/** Une slide rendue dans une langue : JPEG 1080 de large à SON format (1080 × 1922 pour ses collages), sans métadonnées. */
export async function rendreSlide(_post: Post, s: Slide, langue: string): Promise<Buffer> {
  // Sa slide garde SON format (9:16, 4:5 ou carré : 1080 de large) ; la slide Calyra est en 9:16.
  const fond = s.image !== "blanc" ? await loadImage(readFileSync(join(RACINE, s.fond ?? s.image))) : null;
  const H = fond ? Math.round((fond.height * L) / fond.width) : H_SLIDE;
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = BLANC;
  ctx.fillRect(0, 0, L, H);
  if (fond) ctx.drawImage(fond, 0, 0, L, H);
  for (const p of s.photos ?? []) {
    const img = await loadImage(readFileSync(join(RACINE, p.src)));
    const [sx, sy, sl, sh] = p.recadrage ?? [0, 0, img.width, img.height];
    ctx.drawImage(img, sx, sy, sl, sh, ...p.cadre);
  }
  ctx.textBaseline = "alphabetic";
  let precedent: { y: number; pas: number } | null = null;
  for (const b of s.blocs ?? []) precedent = bloc(ctx, b, langue, precedent);
  if (s.calyra) await carteCalyra(ctx, s.calyra, langue);
  return retirerMetadonnees(c.toBuffer("image/jpeg", Number(process.env.QUALITE ?? 90)));
}
