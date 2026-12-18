/**
 * 08/12 (Max) : les langues des écrans posteur pour les posteurs payés par Mellow. Code = celui de Join
 * (join_candidatures.langue) : « pt » est le portugais du Brésil, « sr » le serbe en alphabet latin, « no » le norvégien
 * bokmål. 17/12 : coréen (« ko ») et chinois simplifié (« zh » ; zh-CN, zh-Hans, zh-TW… s'y ramènent). Le français
 * a déjà toutes ses clés (fr.ts) ; les autres n'ont que le sous-ensemble posteur
 * (src/locales/posteur/<code>.ts) et retombent sur l'anglais.
 */
export const LANGUES_POSTEUR = [
  "hu", "hr", "pt", "sr", "pl", "it", "es", "sk", "ro", "cs",
  "fi", "el", "lt", "lv", "bg", "tr", "de", "sv", "no", "sl", "ko", "zh",
] as const;

export type LanguePosteur = (typeof LANGUES_POSTEUR)[number];

/** Le nom de chaque langue dans la langue elle-même (le bouton « English / Magyar »). */
export const NOMS_LANGUES_POSTEUR: Readonly<Record<LanguePosteur | "fr" | "en", string>> = {
  en: "English", fr: "Français",
  hu: "Magyar", hr: "Hrvatski", pt: "Português", sr: "Srpski", pl: "Polski", it: "Italiano", es: "Español",
  sk: "Slovenčina", ro: "Română", cs: "Čeština", fi: "Suomi", el: "Ελληνικά", lt: "Lietuvių", lv: "Latviešu",
  bg: "Български", tr: "Türkçe", de: "Deutsch", sv: "Svenska", no: "Norsk", sl: "Slovenščina",
  ko: "한국어", zh: "中文",
};

/**
 * La langue des écrans d'un posteur Mellow à partir de sa langue Join : une des langues ci-dessus ou le français ;
 * sinon (anglais, langue non traduite, rien) : null, l'anglais.
 */
export function langueEcransPosteur(langueJoin: string | null | undefined): LanguePosteur | "fr" | null {
  const l = String(langueJoin ?? "").trim().toLowerCase().replace(/_/g, "-");
  if (!l) return null;
  const base = l.split("-")[0];
  const code = base === "nb" || base === "nn" ? "no" : base;
  if (code === "fr") return "fr";
  return (LANGUES_POSTEUR as readonly string[]).includes(code) ? (code as LanguePosteur) : null;
}
