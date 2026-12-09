/**
 * Le NOM AFFICHÉ d'un compte (08/12, docs/realisme-identites.md, lot 3). Pur,
 * sans base ni réseau.
 *
 * Les listes de persona_donnees.ts sont en ASCII (ce sont des morceaux de @).
 * Ici :
 *  - les formes accentuées, pour le nom affiché seulement (« lea » → « Léa ») ;
 *  - l'accord du nom de famille au féminin, là où la langue l'exige
 *    (« dabrowski » → « Dąbrowska ») : le @ prend aussi la forme féminine,
 *    repliée en ASCII (« dabrowska ») ;
 *  - la forme du nom affiché, tirée au hasard selon le relevé des vrais
 *    comptes du 08/12 : un seul mot ~65 %, deux mots ~25 % (« Prénom Nom »
 *    ~5 % seulement), trois ~10 %. La casse, les emojis et la décoration sont
 *    tirés à part.
 */
import type { Genre } from "./label_theme.ts";

type Hasard = () => number;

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

/**
 * Replie une forme accentuée en ASCII comme le font nos listes : l'allemand
 * écrit « ü » en « ue » (mueller), le reste perd ses accents (ø → o, ł → l,
 * đ → dj, ı → i).
 */
export function replier(s: string, langue: string): string {
  let t = s.toLowerCase();
  if (langue === "de") t = t.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
  t = t.replace(/đ/g, "dj").replace(/ł/g, "l").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ı/g, "i").replace(/ß/g, "ss");
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/**
 * Les prénoms et noms de nos listes qui portent des accents, écrits comme dans
 * leur langue (en minuscules). Ce qui n'est pas ici s'écrit sans accent. Un
 * test vérifie que chaque forme se replie sur un mot des listes de sa langue.
 */
const ACCENTUES: Readonly<Record<string, string>> = {
  fr: "raphaël noé timéo clément éliott théo léo léa chloé inès zoé océane élise maëlle anaïs salomé clémence lefèvre",
  de: "müller schröder krüger",
  it: "nicolò",
  es: "álvaro adrián rubén víctor raúl nicolás iván héctor óscar darío martín lucía maría inés rocío garcía martínez lópez sánchez fernández gómez díaz álvarez",
  "es-419": "sebastián matías benjamín joaquín nicolás tomás agustín julián andrés martín esteban lucía sofía salomé gonzález rodríguez pérez ramírez martínez lópez garcía sánchez jiménez hernández guzmán",
  pt: "joão tomás simão gonçalo lourenço andré inês constança bárbara gonçalves",
  "pt-BR": "vinícius otávio benício joão andré heloísa cecília letícia lívia vitória araújo",
  cs: "tomáš lukáš matěj ondřej jiří vojtěch štěpán kryštof antonín václav tadeáš matyáš šimon eliška kateřina natálie adéla kristýna markéta klára amálie sára rozálie novák novotný dvořák černý procházka kučera veselý horák němec pokorný hájek král jelínek růžička beneš sedláček doležal",
  sk: "tobiáš šimon tomáš lukáš matúš ľuboš štefan marián kristián natália terézia sára tímea saša viktória katarína mária horváth kováč tóth baláž szabó molnár németh kráľ polák hudák kováčik kučera gajdoš šimko mikuš sýkora",
  hu: "bálint máté dávid balázs tamás gábor márton zoltán péter lászló istván dániel márk noél olivér áron kristóf gergő andrás jános mihály ákos barnabás richárd zsófia nóra réka dóra jázmin boglárka viktória flóra noémi tímea ágnes éva sára zoé kovács tóth szabó horváth molnár németh takács juhász mészáros oláh rácz",
  pl: "mikołaj stanisław michał paweł łukasz wiśniewski wójcik kamiński zieliński szymański woźniak kozłowski dąbrowski król",
  ro: "ștefan ionuț răzvan cătălin dragoș mădălina cătălina",
  tr: "miraç ömer göktuğ oğuz yiğit eylül ayşe büşra nazlı öykü pınar tuğçe yağmur yılmaz çelik şahin yıldız yıldırım öztürk aydın özdemir doğan kılıç çetin koç özkan şimşek",
  sv: "lindström",
  da: "sørensen jørgensen møller",
  hr: "kovačić babić marić jurić kovač knežević vidović božić tomić pavlović bošnjak blažević grgić matić petrović vuković perić radić",
  sl: "žan anže žiga blaž gašper andraž primož tomaž aljaž neža špela urška tjaša maruša živa kavčič košir zupančič potočnik žagar",
  sr: "đorđe uroš miloš dušan vukašin maša nataša anđela nađa jovanović petrović nikolić ilić đorđević popović stojanović marković pavlović stanković milošević kostić stefanović mitić lazić živković simić ristić tomić savić",
  fi: "väinö mäkinen mäkelä hämäläinen järvinen",
  et: "märten mäe mägi pärn põder",
  lt: "žygimantas jokūbas austėja kamilė luknė ugnė miglė urtė eglė rugilė viltė adelė elzė saulė smiltė rūta indrė dovilė stankevičius žukauskas balčiūnas žilinskas juška",
  lv: "dāvis mārtiņš jānis artūrs niklāvs kārlis matīss jēkabs pēteris māris katrīna elīna līga kristīne bērziņš kalniņš ozoliņš liepiņš krūmiņš eglītis zariņš āboliņš vītols lācis rozītis pētersons kalējs grīnbergs lūsis",
};

const ACCENTS: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map(
  Object.entries(ACCENTUES).map(([langue, mots]) => [
    langue,
    new Map(mots.split(" ").map((m) => [replier(m, langue), m])),
  ]),
);

/** Les formes accentuées d'une langue (pour les tests). */
export function formesAccentuees(langue: string): string[] {
  return (ACCENTUES[langue] ?? "").split(" ").filter(Boolean);
}

/** La forme d'un mot de nos listes telle qu'on l'écrit dans un nom affiché (en minuscules). */
export function accentuer(mot: string, langue: string): string {
  return ACCENTS.get(langue)?.get(mot) ?? mot;
}

/**
 * Le nom de famille au féminin, sur sa forme accentuée. Seules les langues où
 * il change : pl, cs, sk, bg, ru, lt, lv, el. Les autres (hr, sr, sl, hu…) le
 * gardent tel quel.
 */
export function nomAuFeminin(nom: string, langue: string): string {
  const n = nom;
  switch (langue) {
    case "pl":
      return n.replace(/(sk|ck|dzk)i$/, "$1a");
    case "cs":
    case "sk": {
      if (/ý$/.test(n)) return n.replace(/ý$/, "á");
      if (langue === "cs" && /ec$/.test(n)) return n.replace(/ec$/, "cová");
      if (langue === "cs" && /ek$/.test(n)) return n.replace(/ek$/, "ková");
      if (/[ao]$/.test(n)) return n.replace(/[ao]$/, "ová");
      return `${n}ová`;
    }
    case "bg":
    case "ru":
      if (/(ov|ev|in)$/.test(n)) return `${n}a`;
      return n.replace(/skiy?$/, "skaya");
    case "lt":
      if (/ius$/.test(n)) return n.replace(/ius$/, "iūtė");
      if (/us$/.test(n)) return n.replace(/us$/, "utė");
      if (/[iy]s$/.test(n)) return n.replace(/[iy]s$/, "ytė");
      if (/as$/.test(n)) return n.replace(/as$/, "aitė");
      if (/a$/.test(n)) return n.replace(/a$/, "aitė");
      return n;
    case "lv":
      if (/ņš$/.test(n)) return n.replace(/ņš$/, "ņa");
      if (/ons$/.test(n)) return n.replace(/ons$/, "one");
      if (/is$/.test(n)) return n.replace(/is$/, "e");
      if (/s$/.test(n)) return n.replace(/s$/, "a");
      return n;
    case "el":
      if (/os$/.test(n)) return n.replace(/os$/, "ou");
      if (/as$/.test(n)) return n.replace(/as$/, "a");
      if (/is$/.test(n)) return n.replace(/is$/, "i");
      return n;
    default:
      return n;
  }
}

/** Le nom de famille d'une personne : forme affichée (accentuée, accordée) et forme du @ (ASCII). */
export function nomDeFamille(nomListe: string, langue: string, genre: Genre): { affiche: string; ascii: string } {
  const accentue = accentuer(nomListe, langue);
  const affiche = genre === "femme" ? nomAuFeminin(accentue, langue) : accentue;
  return { affiche, ascii: replier(affiche, langue).replace(/[^a-z0-9]/g, "") };
}

function majuscule(mot: string, langue: string): string {
  if (!mot) return mot;
  const premiere = langue === "tr" ? mot.charAt(0).toLocaleUpperCase("tr") : mot.charAt(0).toUpperCase();
  return premiere + mot.slice(1);
}

/** Emojis d'un nom affiché : rien qui parle d'un sujet. */
export const EMOJIS_NOM: readonly string[] = [
  "✨", "🤍", "🖤", "💫", "🌙", "☁️", "🫶", "🌷", "🦋", "🍒", "🎀", "🌿", "⭐", "🔥", "💛", "💙", "🤎", "✌️",
  "🫧", "🌸", "🌻", "🍓", "🌊", "☀️", "🐚", "🍋", "🌈", "🪐", "🧿", "😴", "🙃", "👀", "🐸", "🐻", "🍀",
];
const EMOJIS_NOM_F: readonly string[] = ["🎀", "🌷", "🦋", "🍒", "🌸", "💗", "🩷", "🧸"];
const DECOS: readonly string[] = ["|", "•", "~", "✦", "⋆", "♡"];

export interface PieceNom {
  prenom: string;
  prenom2: string;
  diminutif: string;
  nomListe: string;
  handle: string;
  langue: string;
  genre: Genre;
  /** Mots de tous les jours, pour « prénom + mot ». */
  mots: readonly string[];
}

/** Le nom affiché, tiré au hasard. 30 caractères au plus (limite TikTok). */
export function tirerNomAffiche(p: PieceNom, hasard: Hasard = Math.random): string {
  const prenom = accentuer(p.prenom, p.langue);
  const prenom2 = accentuer(p.prenom2, p.langue);
  const nom = nomDeFamille(p.nomListe, p.langue, p.genre).affiche;
  const initiale = `${nom.charAt(0)}.`;
  const etire = prenom + prenom.slice(-1).repeat(hasard() < 0.7 ? 1 : 2);

  // Le @ lui-même : tel quel, sans casse ni décoration (c'est ce que font les vrais comptes).
  const forme = tirerPondere<() => string[] | "handle">([
    // Un seul mot (~65 %).
    [29, () => [prenom]],
    [20, () => "handle"],
    [10, () => [p.diminutif]],
    [6, () => [etire]],
    // Deux mots (~25 %).
    [5, () => [prenom, nom]],
    [10, () => [prenom, initiale]],
    [4, () => [prenom, prenom2]],
    [2, () => [nom, prenom]],
    [4, () => [prenom, tirer(p.mots, hasard)]],
    // Trois mots (~10 %).
    [6, () => [prenom, prenom2, nom]],
    [4, () => [prenom, prenom2, initiale]],
  ], hasard)();
  if (forme === "handle") return p.handle;

  const casse = tirerPondere<(m: string, i: number) => string>([
    [30, (m) => m.toLowerCase()],
    [55, (m) => majuscule(m, p.langue)],
    [3, (m) => (p.langue === "tr" ? m.toLocaleUpperCase("tr") : m.toUpperCase())],
    [12, (m, i) => (i === 0 ? majuscule(m, p.langue) : m.toLowerCase())],
  ], hasard);
  const mots = forme.filter(Boolean).map(casse);

  let texte = mots.join(" ");
  if (hasard() < 0.15) {
    const deco = tirer(DECOS, hasard);
    texte = mots.length > 1 && hasard() < 0.6
      ? `${mots[0]} ${deco} ${mots.slice(1).join(" ")}`
      : tirerPondere<() => string>([
        [5, () => `${texte} ${deco}`],
        [3, () => `${deco} ${texte} ${deco}`],
        [2, () => (deco === "~" ? `~${texte}~` : `${deco} ${texte}`)],
      ], hasard)();
  }
  if (hasard() < 0.25) {
    const pool = p.genre === "femme" ? [...EMOJIS_NOM, ...EMOJIS_NOM_F] : EMOJIS_NOM;
    const e = tirer(pool, hasard) + (hasard() < 0.2 ? tirer(pool, hasard) : "");
    texte = hasard() < 0.8 ? `${texte} ${e}` : `${e} ${texte}`;
  }
  return [...texte].length <= 30 ? texte : majuscule(prenom, p.langue);
}
