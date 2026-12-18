import { describe, expect, it } from "vitest";

import { en } from "../en";
import CLES from "./cles.json";
import { LANGUES_POSTEUR, langueEcransPosteur } from "./langues";

type Arbre = { [k: string]: string | Arbre };

function aplatir(o: Arbre, prefixe = "", out: Record<string, string> = {}): Record<string, string> {
  for (const [k, v] of Object.entries(o)) {
    const cle = prefixe ? `${prefixe}.${k}` : k;
    if (typeof v === "string") out[cle] = v;
    else aplatir(v, cle, out);
  }
  return out;
}

const EN = aplatir(en.translation as Arbre);
const FICHIERS = import.meta.glob<{ default: Record<string, string> }>(["./*.ts", "!./*.test.ts", "!./langues.ts"], { eager: true });
const PLURIEL = /_(zero|one|two|few|many|other)$/;

/** La clé anglaise d'une clé traduite : elle-même, ou pour un pluriel propre à la langue (_few, _many…) son _other. */
function cleAnglaise(cle: string): string | null {
  if (EN[cle] !== undefined) return cle;
  const base = cle.replace(PLURIEL, "");
  if (base !== cle && EN[`${base}_other`] !== undefined) return `${base}_other`;
  return null;
}

const variables = (s: string) => [...new Set([...s.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]))].sort();
// Ni bot, ni IA, ni « automatique » (sauf si l'anglais le dit déjà).
// Bornes Unicode : « botão » (bouton, en portugais) n'est pas « bot ».
// Coréen et chinois (17/12) : pas d'espaces entre les mots, donc sans bornes (봇 couvre aussi 로봇, « robot »).
const INTERDIT_MOTS = /(?<!\p{L})(bot|бот)(?!\p{L})|automat|automaat|αυτόματ|автомат|봇|인공지능|자동|机器人|人工智能|自动|機器人|人工智慧|自動/iu;
const INTERDIT_SIGLES = /(?<!\p{L})(AI|A\.I\.|IA|KI|YZ|ΤΝ|ИИ)(?!\p{L})/u;
const interdit = (s: string) => INTERDIT_MOTS.test(s) || INTERDIT_SIGLES.test(s);

describe("écrans posteur dans la langue des posteurs Mellow (08/12)", () => {
  it("chaque langue a son fichier", () => {
    for (const l of LANGUES_POSTEUR) expect(FICHIERS[`./${l}.ts`], l).toBeDefined();
  });

  for (const l of LANGUES_POSTEUR) {
    describe(l, () => {
      const textes = FICHIERS[`./${l}.ts`]?.default ?? {};

      it("chaque clé existe en anglais", () => {
        const inconnues = Object.keys(textes).filter((k) => cleAnglaise(k) === null);
        expect(inconnues).toEqual([]);
      });

      it("les {{variables}} sont celles de l'anglais", () => {
        const fausses = Object.entries(textes)
          .filter(([k, v]) => {
            const ref = cleAnglaise(k);
            if (!ref) return false;
            // Un pluriel peut omettre {{count}} (« une photo »), comme l'anglais au singulier.
            const attendu = variables(EN[ref]).filter((x) => !(PLURIEL.test(k) && x === "count"));
            const trouve = variables(v).filter((x) => !(PLURIEL.test(k) && x === "count"));
            return JSON.stringify(attendu) !== JSON.stringify(trouve);
          })
          .map(([k]) => k);
        expect(fausses).toEqual([]);
      });

      it("pas de texte vide, ni bot / IA / automatique", () => {
        const fautives = Object.entries(textes)
          .filter(([k, v]) => !v.trim() || (interdit(v) && !interdit(EN[cleAnglaise(k) ?? ""] ?? "")))
          .map(([k]) => k);
        expect(fautives).toEqual([]);
      });

      it("chaque pluriel traduit a toutes les formes de la langue (sinon i18next repasse en anglais)", () => {
        const formes = new Intl.PluralRules(l).resolvedOptions().pluralCategories;
        const bases = new Set(Object.keys(textes).filter((k) => PLURIEL.test(k)).map((k) => k.replace(PLURIEL, "")));
        const manquantes = [...bases].flatMap((b) => formes.filter((f) => textes[`${b}_${f}`] === undefined).map((f) => `${b}_${f}`));
        expect(manquantes).toEqual([]);
      });

      it("les clés traduites sont dans le périmètre posteur (scripts/i18n-posteur-keys.ts)", () => {
        const perimetre = new Set(CLES as string[]);
        const hors = Object.keys(textes).filter((k) => !perimetre.has(k) && !perimetre.has(`${k.replace(PLURIEL, "")}_other`));
        expect(hors).toEqual([]);
      });
    });
  }

  it("langue des écrans : les langues traduites et le français ; sinon l'anglais (null)", () => {
    expect(langueEcransPosteur("hu")).toBe("hu");
    expect(langueEcransPosteur("pt-BR")).toBe("pt");
    expect(langueEcransPosteur("nb")).toBe("no");
    expect(langueEcransPosteur("sr")).toBe("sr");
    expect(langueEcransPosteur("fr")).toBe("fr");
    expect(langueEcransPosteur("en")).toBeNull();
    expect(langueEcransPosteur("ko")).toBe("ko");
    expect(langueEcransPosteur("ko-KR")).toBe("ko");
    for (const z of ["zh", "zh-cn", "zh-hans", "zh_CN", "zh-SG"]) expect(langueEcransPosteur(z), z).toBe("zh");
    // 18/12 : le chinois traditionnel (Taïwan, Hong Kong, Macao, zh-Hant) a son fichier.
    for (const z of ["zh-TW", "zh_tw", "zh-Hant", "zh-Hant-TW", "zh-HK", "zh-MO"]) expect(langueEcransPosteur(z), z).toBe("zh-TW");
    expect(langueEcransPosteur("nl")).toBeNull();
    expect(langueEcransPosteur(null)).toBeNull();
  });
});
