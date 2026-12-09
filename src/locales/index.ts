import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import { fr } from "./fr";
import { en } from "./en";
import { LANGUES_POSTEUR, type LanguePosteur } from "./posteur/langues";

/**
 * Langues disponibles. Le sélecteur de langue de l'AppShell apparaît
 * automatiquement dès qu'il y a plus d'une entrée. Pour en ajouter une : créer
 * `xx.ts` sur le modèle de `fr.ts`, l'importer, et l'ajouter aux deux constantes.
 */
export const SUPPORTED_LANGUAGES = ["fr", "en"] as const;

const resources = { fr, en };

/**
 * 08/12 (Max) : les écrans posteur dans la langue des posteurs payés par Mellow (LANGUES_POSTEUR). Ces langues n'ont
 * que le sous-ensemble posteur (src/locales/posteur/<code>.ts, chargé à la demande par chargerLanguePosteur) : une clé
 * absente retombe sur l'ANGLAIS (pas le français). Elles ne sont jamais détectées (navigateur, stockage) : seul le
 * PosterLayout les choisit, pour un posteur Mellow ; tous les autres gardent la détection d'avant (fr / en).
 */
const FALLBACK = {
  default: ["fr"],
  ...Object.fromEntries(LANGUES_POSTEUR.map((l) => [l, ["en"]])),
};

/** Une langue détectée hors fr / en devient inconnue : la même résolution qu'avant (fr par défaut). */
export function langueDetectee(l: string): string {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(l.split(/[-_]/)[0].toLowerCase()) ? l : "x-inconnue";
}

void i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: FALLBACK,
    supportedLngs: [...SUPPORTED_LANGUAGES, ...LANGUES_POSTEUR],
    detection: { convertDetectedLanguage: langueDetectee },
    interpolation: { escapeValue: false },
  });

type Plat = Record<string, string>;
const FICHIERS_POSTEUR = import.meta.glob<{ default: Plat }>(["./posteur/*.ts", "!./posteur/*.test.ts", "!./posteur/langues.ts"]);

/** « a.b.c » → { a: { b: { c } } } (les fichiers posteur sont à plat). */
export function deplier(plat: Plat): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [cle, valeur] of Object.entries(plat)) {
    const parties = cle.split(".");
    let noeud = out;
    for (const p of parties.slice(0, -1)) noeud = (noeud[p] ??= {}) as Record<string, unknown>;
    noeud[parties[parties.length - 1]] = valeur;
  }
  return out;
}

/** Charge (une fois) les textes posteur d'une langue. false : pas de fichier ou erreur (l'anglais reste). */
export async function chargerLanguePosteur(l: LanguePosteur): Promise<boolean> {
  if (i18next.hasResourceBundle(l, "translation")) return true;
  const charger = FICHIERS_POSTEUR[`./posteur/${l}.ts`];
  if (!charger) return false;
  try {
    const mod = await charger();
    i18next.addResourceBundle(l, "translation", deplier(mod.default), true, true);
    return true;
  } catch {
    return false;
  }
}

export default i18next;
