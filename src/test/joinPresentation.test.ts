// apps/join : la présentation avant le formulaire (24/11) — 4 écrans depuis le 09/12 (8 avant), texte tapé ligne par ligne (les lignes
// « 1. … » en vraie liste), vue une fois par session, textes dans toutes les langues sans montant ni mot interdit ; la frise
// de l'écran 3 jusqu'au lundi de départ (le premier lundi à 7 jours ou plus).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  CLES_PRESENTATION, decouperCorps, ETAPES_FRISE, ligneTapee, longueurTape, lundiDeDepart, lundiSuivant, marquerPresentationVue,
  NB_ECRANS, pasEcriture, presentationVue, texteTape,
} from "../../apps/join/src/presentation";
import { NOMS_LANGUES } from "../../apps/join/src/langues";

const DOSSIER = join(__dirname, "../../apps/join/src/locales");
const langues = readdirSync(DOSSIER).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
const dico = (l: string): Record<string, string> => JSON.parse(readFileSync(join(DOSSIER, `${l}.json`), "utf8"));

describe("présentation de apps/join", () => {
  it("tape le titre puis le texte, caractère par caractère", () => {
    expect(texteTape("Hi", "Ça va", 0)).toEqual({ titre: "", corps: "", fini: false });
    expect(texteTape("Hi", "Ça va", 1)).toEqual({ titre: "H", corps: "", fini: false });
    expect(texteTape("Hi", "Ça va", 3)).toEqual({ titre: "Hi", corps: "Ç", fini: false });
    expect(texteTape("Hi", "Ça va", longueurTape("Hi", "Ça va"))).toEqual({ titre: "Hi", corps: "Ça va", fini: true });
    expect(texteTape("Hi", "Ça va", Number.POSITIVE_INFINITY).fini).toBe(true);
  });

  it("écrit 2 à 3 fois plus vite qu'avant (2 caractères / 30 ms), en 3 secondes au plus par écran", () => {
    expect(pasEcriture(0)).toBe(5);
    expect(pasEcriture(200)).toBe(5);
    for (const total of [300, 650, 900, 1500]) {
      expect(pasEcriture(total)).toBeGreaterThanOrEqual(5);
      expect(Math.ceil(total / pasEcriture(total)) * 30).toBeLessThanOrEqual(3000);
    }
  });

  it("découpe le texte en lignes et en vraie liste numérotée, tapées dans l'ordre", () => {
    const corps = "Chaque jour :\n1. Ouvrir.\n2. Publier.\nC'est tout.";
    const blocs = decouperCorps(corps);
    expect(blocs.map((b) => (b.liste ? b.lignes.map((l) => l.texte) : b.ligne.texte))).toEqual([
      "Chaque jour :", ["Ouvrir.", "Publier."], "C'est tout.",
    ]);
    // Les positions suivent le texte tapé : « 1. » et les retours à la ligne comptent.
    const liste = blocs[1];
    if (!liste.liste) throw new Error("liste attendue");
    expect([...corps].slice(liste.lignes[1].debut, liste.lignes[1].debut + 8).join("")).toBe("Publier.");
    expect(ligneTapee(liste.lignes[0], 0)).toBe("");
    expect(ligneTapee(liste.lignes[0], liste.lignes[0].debut + 3)).toBe("Ouv");
    expect(ligneTapee(liste.lignes[0], Number.POSITIVE_INFINITY)).toBe("Ouvrir.");
  });

  it("est vue une fois par session, même sans stockage", () => {
    const m = new Map<string, string>();
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as Storage;
    expect(presentationVue(s)).toBe(false);
    marquerPresentationVue(s);
    expect(presentationVue(s)).toBe(true);
    const casse = { getItem: () => { throw new Error("bloqué"); }, setItem: () => { throw new Error("bloqué"); } } as unknown as Storage;
    expect(presentationVue(casse)).toBe(false);
    expect(() => marquerPresentationVue(casse)).not.toThrow();
    expect(presentationVue(null)).toBe(false);
  });

  it("a ses 4 écrans dans toutes les langues, sans montant ni mot interdit, avec les mêmes listes", () => {
    expect(NB_ECRANS).toBe(4);
    expect(langues.sort()).toEqual(Object.keys(NOMS_LANGUES).sort());
    // 09/12 : + les 6 étapes de la frise, le détail du premier post, l'exemple de compte et la phrase d'engagement.
    expect(CLES_PRESENTATION).toHaveLength(10 + 2 * NB_ECRANS + ETAPES_FRISE + 3);
    const listes = (d: Record<string, string>) => Array.from({ length: NB_ECRANS }, (_, i) =>
      decouperCorps(d[`onb.${i + 1}.body`]).map((b) => (b.liste ? b.lignes.length : 0)).join());
    for (const l of langues) {
      const d = dico(l);
      for (const cle of CLES_PRESENTATION) {
        expect(d[cle], `${l} · ${cle}`).toBeTruthy();
        // 09/12 (Max) : jamais de montant dans la présentation (la paie dépend du pays), ni dans la FAQ.
        if (/^onb\.\d\./.test(cle) || /^faq\.11\./.test(cle)) {
          expect(d[cle], `${l} · ${cle}`).not.toMatch(/[$€]|\b(AI|IA)\b|\b[Bb]ots?\b|[Aa]utomati/);
        }
      }
      // Pas de liste numérotée tapée : depuis le 09/12, la suite est une frise (onb.3.s1 à s6), pas une liste du texte.
      expect(listes(d), l).toEqual(listes(dico("en")));
      for (const cle of ["faq.11.q", "faq.11.a", "pay.pick"]) {
        expect(d[cle], `${l} · ${cle}`).toBeTruthy();
        expect(d[cle], `${l} · ${cle}`).not.toMatch(/[$€]|USD|EUR/);
      }
      expect(d["onb.progress"]).toContain("{n}");
      expect(d["onb.progress"]).toContain("{total}");
      // 09/12 (Max) : honnêtes sur le compte TikTok (il appartient à Vik Studios) et le nom du studio en clair.
      expect(d["onb.2.body"], l).toContain("Vik Studios");
    }
    expect(listes(dico("en"))).toEqual(["0,0", "0,0", "0,0", "0"]);
  });

  it("donne le lundi de départ : le premier lundi à 7 jours ou plus (heure de Paris)", () => {
    // Mercredi 9 décembre 2026 → lundi 21 décembre (l'exemple de Max).
    expect(lundiDeDepart(new Date("2026-12-09T10:00:00Z"))).toBe("2026-12-21");
    // Un lundi : le lundi d'après (7 jours pile).
    expect(lundiDeDepart(new Date("2026-12-14T10:00:00Z"))).toBe("2026-12-21");
    // Dimanche 13 à 23:30 heure de Paris (22:30 UTC) : encore dimanche, lundi 21 ; une heure plus tard, lundi 14 : lundi 21.
    expect(lundiDeDepart(new Date("2026-12-13T22:30:00Z"))).toBe("2026-12-21");
    expect(lundiDeDepart(new Date("2026-12-13T23:30:00Z"))).toBe("2026-12-21");
    // Samedi 12 : lundi 14 trop proche (2 jours), lundi 21 (9 jours).
    expect(lundiDeDepart(new Date("2026-12-12T10:00:00Z"))).toBe("2026-12-21");
    expect(lundiDeDepart(new Date("2026-12-15T10:00:00Z"))).toBe("2026-12-28");
    for (let j = 0; j < 14; j++) {
      const maintenant = new Date(Date.UTC(2027, 0, 1 + j, 12));
      const lundi = new Date(`${lundiDeDepart(maintenant)}T12:00:00Z`);
      expect(lundi.getUTCDay()).toBe(1);
      const ecart = (lundi.getTime() - maintenant.getTime()) / 86_400_000;
      expect(ecart).toBeGreaterThanOrEqual(7);
      expect(ecart).toBeLessThan(14);
    }
    expect(lundiSuivant("2026-12-09")).toBe("2026-12-14");
    expect(lundiSuivant("2026-12-14")).toBe("2026-12-21");
  });
});
