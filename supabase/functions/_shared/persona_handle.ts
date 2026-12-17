/**
 * Le @ d'un compte (08/12, docs/realisme-identites.md, lot 1). Pur, sans base
 * ni réseau.
 *
 * Plus de formule (`prenom.mot123`, puis une quarantaine de formes fixes) : un
 * @ est une suite de quatre tirages au hasard, réglés sur le relevé de ~5 300
 * vrais comptes TikTok du 08/12 :
 *  1. une GRAINE : prénom, diminutif ou surnom, prénom + nom, nom seul, mot de
 *     tous les jours, syllabes inventées, deux mots, initiales ;
 *  2. zéro à trois DÉFORMATIONS : lettre doublée, voyelles retirées, c→k ou
 *     s→z (…), petit ajout (« x », « its », « just »…), mot coupé ;
 *  3. les SÉPARATEURS : aucun le plus souvent, sinon « _ » ou « . » ;
 *  4. le NOMBRE : aucun dans la moitié des @, sinon 1 ou 2 chiffres le plus
 *     souvent, presque jamais une année.
 * Jamais le thème du label : un vrai @ ne parle d'aucun sujet.
 *
 * 16/12 : les @ courts étaient presque tous pris sur TikTok (seuls 19 % des
 * recrues des comptes créés depuis le 08/12 ont pu garder le @ donné). Un @
 * fait désormais au moins 10 caractères, et sous 13 caractères il finit par 2
 * à 4 chiffres. `persona_dispo.ts` lit ensuite sa page TikTok avant de le
 * donner.
 */
import type { Genre } from "./label_theme.ts";

type Hasard = () => number;

/** TikTok refuse un @ de plus de 24 caractères. */
export const HANDLE_MAX = 24;
/**
 * 16/12 : jamais moins de 10 caractères. Sur les @ déclarés par les recrues
 * (`handles_proposes`), aucun @ de 5 ou 6 caractères n'a pu être gardé (0 sur
 * 24 : tous pris sur TikTok), un sur quatre à 7-9 caractères.
 */
export const HANDLE_MIN = 10;
/** 16/12 : sous cette longueur, un @ finit toujours par 2 à 4 chiffres (un nouveau compte en a presque toujours). */
export const HANDLE_COURT = 13;

/** Un @ que l'OS accepte (`handle_tiktok.ts`) : lettres, chiffres, points, tirets bas ; ni point au début ni à la fin. */
export const HANDLE_VALIDE = /^[a-z0-9_][a-z0-9._]*[a-z0-9_]$/;

function tirer<T>(liste: readonly T[], hasard: Hasard): T {
  return liste[Math.floor(hasard() * liste.length)]!;
}

function tirerPondere<T>(choix: readonly (readonly [number, T])[], hasard: Hasard): T {
  const total = choix.reduce((s, [p]) => s + p, 0);
  let r = hasard() * total;
  for (const [p, v] of choix) {
    r -= p;
    if (r < 0) return v;
  }
  return choix[choix.length - 1]![1];
}

/** Mots de tous les jours, en anglais, pour les deux genres. Rien qui dise un sujet. */
export const MOTS_QUOTIDIEN: readonly string[] = [
  "daily", "days", "diary", "journal", "notes", "life", "vibes", "mood", "moods", "mornings",
  "sunday", "sundays", "weekend", "club", "things", "stuff", "world", "corner", "moments", "stories",
  "pages", "hours", "coffee", "latte", "toast", "brunch", "sky", "clouds", "sun", "sunny",
  "moon", "stars", "ocean", "waves", "coast", "hills", "city", "outside", "outdoors", "air",
  "calm", "slow", "easy", "lemon", "mint", "olive", "studio", "files", "tapes", "archive",
  "playlist", "music", "sounds", "walks", "steps", "maps", "roads", "weather", "summer", "winter",
  "nights", "midnight", "sunset", "rain", "snow", "forest", "river", "garden", "pizza", "cookie",
];
/** Les mêmes, en plus, pour un compte femme. */
export const MOTS_QUOTIDIEN_F: readonly string[] = [
  "glow", "bloom", "honey", "peach", "vanilla", "matcha", "linen", "cozy", "soft", "flowers",
  "pearl", "rose", "lilac", "dreamy", "sweet", "luna", "bliss", "aura", "petal", "cherry",
];
/** Les mêmes, en plus, pour un compte homme. */
export const MOTS_QUOTIDIEN_H: readonly string[] = [
  "drive", "mode", "zone", "crew", "garage", "gear", "kicks", "tracks", "peak", "north",
  "steady", "chill", "wave", "block", "street",
];

/** Pour « deux mots » : un premier mot… */
const DEBUTS: readonly string[] = [
  "slow", "sunday", "early", "daily", "easy", "quiet", "sunny", "lazy", "morning", "weekend",
  "late", "long", "fresh", "simple", "random", "little", "golden", "happy", "lost", "sleepy",
  "rainy", "cold", "wild", "blue", "pink", "green", "night", "summer", "baby", "just",
];
/** … et un second. */
const FINS: readonly string[] = [
  "days", "diary", "notes", "club", "hours", "moods", "things", "walks", "mornings", "vibes",
  "stories", "pages", "tapes", "files", "world", "corner", "nights", "dreams", "thoughts", "era",
];

/** Petits ajouts devant le @ : anglais, courants partout sur TikTok… */
const PREFIXES: readonly string[] = ["its", "just", "hey", "im", "iam", "the", "not", "only", "simply", "ur", "x"];
/** … et dans la langue du compte, quand elle a les siens. */
const PREFIXES_PAR_LANGUE: Readonly<Record<string, readonly string[]>> = {
  fr: ["cest", "juste"],
  es: ["soy"],
  "es-419": ["soy"],
  it: ["sono"],
  pt: ["sou"],
  "pt-BR": ["sou"],
  de: ["einfach"],
  nl: ["gewoon"],
  tr: ["ben"],
  pl: ["jestem"],
};
/** Petits ajouts derrière : les « x » et « xo » sont des bises, comptes femme seulement. */
const SUFFIXES_F: readonly string[] = ["x", "xo", "xx", "z", "o", "i", "y", "a"];
const SUFFIXES_H: readonly string[] = ["z", "o", "i", "y"];

const VOYELLES = /[aeiouy]/;

/**
 * Le squelette d'un mot : sans ses voyelles après la première lettre, quatre
 * lettres au plus (« martin » → « mrtn »). Un mot qui n'y laisse qu'une lettre
 * garde ses trois premières.
 */
export function squelette(mot: string): string {
  const s = (mot[0] ?? "") + mot.slice(1).replace(/[aeiouy]/g, "");
  return s.length >= 2 ? s.slice(0, 4) : mot.slice(0, 3);
}

/** Les groupes de voyelles d'un mot, comme [début, fin] (« magdalena » → a, a, e, a). */
function groupesVoyelles(mot: string): [number, number][] {
  const out: [number, number][] = [];
  for (const m of mot.matchAll(/[aeiouy]+/g)) out.push([m.index!, m.index! + m[0].length]);
  return out;
}

/**
 * Un diminutif ou un surnom tiré d'un prénom : coupé après sa deuxième voyelle
 * (« magdalena » → « magda », « valentina » → « vale »), coupé et adouci
 * (« matteo » → « matty »), ou une syllabe redoublée (« kira » → « kiki »).
 */
/** Ce qu'un @ ou un surnom ne doit jamais contenir (grossier, ou qui le deviendrait). */
const INTERDITS = /caca|kaka|pipi|popo|pute|puta|nazi|sex|porn|fuck|shit|dick|cock|anal|merd|kurw|pizd|hitler|rape|kill/;

export function estPropre(mot: string): boolean {
  return !INTERDITS.test(mot);
}

export function tirerDiminutif(prenom: string, hasard: Hasard = Math.random): string {
  const g = groupesVoyelles(prenom);
  const coupe = (): string => {
    const fin = g[1]?.[1] ?? g[0]?.[1] ?? prenom.length;
    const c = prenom.slice(0, fin);
    return c.length >= prenom.length - 1 ? prenom.slice(0, Math.max(3, (g[0]?.[1] ?? 2) + 1)) : c;
  };
  const doux = (): string => {
    const apres = (g[0]?.[1] ?? 1);
    let base = prenom.slice(0, apres);
    while (base.length < prenom.length && !VOYELLES.test(prenom[base.length]!)) base += prenom[base.length];
    base = base.length > 5 ? base.slice(0, 4) : base;
    return base + tirer(["y", "i", "ie", "a", "o"], hasard);
  };
  const double = (): string => {
    const m = prenom.match(/[^aeiouy]+[aeiouy]/);
    const syllabe = m ? m[0].slice(-2) : prenom.slice(0, 2);
    return syllabe + syllabe;
  };
  for (let essai = 0; essai < 6; essai += 1) {
    const d = tirerPondere<() => string>([[50, coupe], [30, doux], [20, double]], hasard)();
    if (d.length >= 2 && d !== prenom && estPropre(d)) return d;
  }
  // Prénom trop court pour être coupé (« lea ») : sa première syllabe redoublée (« lele »).
  const court = prenom.slice(0, 2);
  return estPropre(court + court) ? court + court : `${prenom}y`;
}

const ATTAQUES = ["b", "d", "f", "g", "k", "l", "m", "n", "p", "r", "s", "t", "v", "z", "j", "y", "ch", "sh", "br", "kr", "tr", "st", "fl", "gr", "pr", "dr", "kl", "bl", "m", "l", "n", "r"];
const NOYAUX = ["a", "e", "i", "o", "u", "a", "e", "i", "o", "ai", "ea", "ia", "ie", "io", "ou", "y"];
const CODAS = ["", "", "", "", "n", "l", "r", "s", "x", "y", "m"];

/** Des syllabes inventées qui se prononcent (« zeyla », « mirro »), 4 à 9 lettres. */
export function tirerSyllabes(hasard: Hasard = Math.random): string {
  for (let essai = 0; essai < 20; essai += 1) {
    const n = hasard() < 0.7 ? 2 : 3;
    let s = hasard() < 0.25 ? tirer(NOYAUX, hasard) : "";
    for (let i = 0; i < n; i += 1) s += tirer(ATTAQUES, hasard) + tirer(NOYAUX, hasard);
    s += tirer(CODAS, hasard);
    if (s.length >= 4 && s.length <= 9) return s;
  }
  return "mira";
}

export interface PiecesHandle {
  prenom: string;
  diminutif: string;
  /** Le nom de famille en ASCII, déjà accordé au genre (« dabrowska »). */
  nomFamille: string;
  genre: Genre;
  langue: string;
}

export type Graine = "prenom" | "diminutif" | "prenom_nom" | "nom" | "mot" | "syllabes" | "deux_mots" | "initiales";

/** 1. La graine, en un ou deux morceaux (les séparateurs viennent au 3e tirage). */
function tirerGraine(p: PiecesHandle, hasard: Hasard): { graine: Graine; morceaux: string[] } {
  const graine = tirerPondere<Graine>([
    [25, "prenom"],
    [15, "diminutif"],
    [15, "prenom_nom"],
    [5, "nom"],
    [15, "mot"],
    [15, "syllabes"],
    [5, "deux_mots"],
    [5, "initiales"],
  ], hasard);
  const mots = p.genre === "femme" ? [...MOTS_QUOTIDIEN, ...MOTS_QUOTIDIEN_F] : [...MOTS_QUOTIDIEN, ...MOTS_QUOTIDIEN_H];
  const nom = p.nomFamille;
  const morceaux = ((): string[] => {
    switch (graine) {
      case "prenom":
        return [p.prenom];
      case "diminutif":
        return [p.diminutif];
      case "prenom_nom":
        return tirerPondere<() => string[]>([
          [4, () => [p.prenom, nom]],
          [4, () => [p.prenom, squelette(nom)]],
          [3, () => [p.prenom, nom.charAt(0)]],
          [2, () => [nom, p.prenom]],
          [1, () => [p.diminutif, nom]],
        ], hasard)();
      case "nom":
        return [nom];
      case "mot": {
        const mot = tirer(mots, hasard);
        return hasard() < 0.6 ? [mot] : hasard() < 0.5 ? [p.prenom, mot] : [mot, p.prenom];
      }
      case "syllabes":
        return [tirerSyllabes(hasard)];
      case "deux_mots":
        return [tirer(DEBUTS, hasard), tirer(FINS, hasard)];
      case "initiales":
        return [`${p.prenom.charAt(0)}${nom.charAt(0)}`, hasard() < 0.5 ? tirer(mots, hasard) : tirerSyllabes(hasard)];
    }
  })();
  return { graine, morceaux };
}

type Deformation = "doubler" | "sans_voyelles" | "substitution" | "ajout" | "coupe";

/** 2. Une déformation, sur l'un des morceaux (ou en ajoutant un petit morceau). */
function deformer(morceaux: string[], p: PiecesHandle, hasard: Hasard): string[] {
  const out = morceaux.slice();
  const i = Math.floor(hasard() * out.length);
  const m = out[i]!;
  const sorte = tirerPondere<Deformation>([
    [30, "doubler"],
    [15, "sans_voyelles"],
    [20, "substitution"],
    [25, "ajout"],
    [10, "coupe"],
  ], hasard);
  switch (sorte) {
    case "doubler": {
      const derniere = m.slice(-1);
      if (/[a-z]/.test(derniere)) out[i] = m + derniere.repeat(hasard() < 0.6 ? 1 : 2);
      break;
    }
    case "sans_voyelles":
      if (m.length >= 4) out[i] = squelette(m);
      break;
    case "substitution": {
      const regles: [RegExp, string][] = [[/c/g, "k"], [/s/g, "z"], [/i/g, "y"], [/ie$/, "y"], [/ph/g, "f"], [/y/g, "i"]];
      const possibles = regles.filter(([re]) => re.test(m));
      if (possibles.length > 0) {
        const [re, par] = tirer(possibles, hasard);
        out[i] = m.replace(re, par);
      }
      break;
    }
    case "ajout":
      if (hasard() < 0.5) {
        out.unshift(tirer([...PREFIXES, ...(PREFIXES_PAR_LANGUE[p.langue] ?? [])], hasard));
      } else {
        const j = out.length - 1;
        out[j] = out[j] + tirer(p.genre === "femme" ? SUFFIXES_F : SUFFIXES_H, hasard);
      }
      break;
    case "coupe":
      if (m.length >= 6) out[i] = m.slice(0, 3 + Math.floor(hasard() * 3));
      break;
  }
  return out;
}

/** 3. Les séparateurs entre les morceaux : aucun le plus souvent, sinon « _ » ou « . ». */
function assembler(morceaux: string[], hasard: Hasard): string {
  if (morceaux.length === 1) return morceaux[0]!;
  const sep = tirerPondere<string>([[60, ""], [20, "_"], [20, "."]], hasard);
  // Parfois un séparateur différent entre deux morceaux (« its_lena.k »).
  return morceaux.reduce((acc, m) => `${acc}${hasard() < 0.15 ? tirer(["", "_", "."], hasard) : sep}${m}`);
}

/**
 * 4. Le nombre : aucun une fois sur deux, comme chez les vrais comptes ;
 * sinon 1 ou 2 chiffres ~70 %, 3 ~14 %, 4 ~6 % (presque jamais une année),
 * 5 ou 6 ~10 %.
 * null : pas de nombre.
 */
export function tirerNombre(hasard: Hasard = Math.random): string | null {
  if (hasard() < 0.5) return null;
  const chiffres = tirerPondere<number>([[35, 1], [35, 2], [14, 3], [6, 4], [10, 5]], hasard);
  if (chiffres === 5) return String(Math.floor(hasard() * 900000) + 10000).slice(0, hasard() < 0.6 ? 5 : 6);
  for (let essai = 0; essai < 10; essai += 1) {
    const n = String(Math.floor(hasard() * 10 ** chiffres)).padStart(chiffres, "0");
    // Une année de naissance sur 4 chiffres : presque jamais chez les vrais comptes.
    if (chiffres === 4 && Number(n) >= 1985 && Number(n) <= 2012 && hasard() < 0.9) continue;
    return n;
  }
  return String(Math.floor(hasard() * 9) + 1);
}

/**
 * 16/12 : le nombre d'un @ court (moins de `HANDLE_COURT` caractères), qui le
 * rend libre sur TikTok : 2 chiffres ~40 %, 3 ~40 %, 4 ~20 % (presque jamais
 * une année de naissance).
 */
export function tirerNombreCourt(hasard: Hasard = Math.random): string {
  const chiffres = tirerPondere<number>([[40, 2], [40, 3], [20, 4]], hasard);
  for (let essai = 0; essai < 10; essai += 1) {
    const n = String(Math.floor(hasard() * 10 ** chiffres)).padStart(chiffres, "0");
    if (chiffres === 4 && Number(n) >= 1985 && Number(n) <= 2012 && hasard() < 0.9) continue;
    return n;
  }
  return String(Math.floor(hasard() * 900) + 100);
}

/**
 * La racine suivie d'un nombre, assez longue (`HANDLE_MIN`) et pas trop
 * (`HANDLE_MAX`) : le @ de secours quand rien d'autre ne passe.
 */
export function racineAvecNombre(racine: string, hasard: Hasard = Math.random): string {
  const propre = racine.replace(/[._]+$/, "");
  let nombre = String(Math.floor(hasard() * 9000) + 1000);
  while (propre.length + nombre.length < HANDLE_MIN) nombre += String(Math.floor(hasard() * 10));
  return `${propre.slice(0, HANDLE_MAX - nombre.length)}${nombre}`;
}

/** Un @ pour ces pièces, en quatre tirages. Peut déjà être pris : c'est à l'appelant de vérifier (base, puis TikTok). */
export function tirerHandle(p: PiecesHandle, hasard: Hasard = Math.random): { handle: string; graine: Graine } {
  for (let essai = 0; essai < 60; essai += 1) {
    const { graine, morceaux } = tirerGraine(p, hasard);
    let m = morceaux.map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean);
    let nombre = tirerNombre(hasard);
    let n = tirerPondere<number>([[40, 0], [35, 1], [18, 2], [7, 3]], hasard);
    // Un prénom, un nom ou un mot nu (« chloe ») est pris depuis longtemps sur
    // TikTok, et reviendrait chez nous à chaque tirage : au moins une déformation.
    if (n === 0 && !nombre && m.length === 1 && graine !== "syllabes") n = 1;
    const nu = m.join("");
    for (let k = 0; k < n; k += 1) m = deformer(m, p, hasard);
    // La déformation n'a rien changé (rien à couper, rien à remplacer) : on retire.
    if (!nombre && m.length === 1 && m[0] === nu && graine !== "syllabes") continue;
    const base = assembler(m, hasard);
    // 16/12 : un @ court est pris sur TikTok. Sous 13 caractères, il finit
    // toujours par 2 à 4 chiffres ; au-dessus, le nombre reste au hasard.
    const court = base.length + (nombre?.length ?? 0) < HANDLE_COURT;
    if (court && (!nombre || nombre.length < 2 || nombre.length > 4)) nombre = tirerNombreCourt(hasard);
    let handle = base;
    if (nombre) {
      // Le nombre après le premier morceau (« emma04.mrtn ») une fois sur dix, sinon à la fin ; toujours à la fin d'un @ court.
      if (!court && m.length > 1 && hasard() < 0.1) {
        handle = `${m[0]}${nombre}${base.slice(m[0]!.length)}`;
      } else {
        handle = `${base}${!court && hasard() < 0.1 ? "_" : ""}${nombre}`;
      }
    }
    if (!court && hasard() < 0.04 && !handle.endsWith("_")) handle += "_";
    handle = handle.replace(/\.{2,}/g, ".").replace(/^\.+|\.+$/g, "");
    if (handle.length >= HANDLE_MIN && handle.length <= HANDLE_MAX && HANDLE_VALIDE.test(handle) && estPropre(handle)) {
      return { handle, graine };
    }
  }
  return { handle: racineAvecNombre(`${p.prenom}.${p.nomFamille}`, hasard), graine: "prenom_nom" };
}
