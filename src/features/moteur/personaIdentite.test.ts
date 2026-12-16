import { describe, expect, it } from "vitest";

import { themeDuLabel, themeMotsDuLabel } from "../../../supabase/functions/_shared/label_theme";
import { formesAccentuees, nomAuFeminin, nomDeFamille, replier } from "../../../supabase/functions/_shared/persona_affichage";
import { ETUDES, VILLES } from "../../../supabase/functions/_shared/persona_bio_pieces";
import { BIO_MAX, composerBio } from "../../../supabase/functions/_shared/persona_bios";
import {
  MOTS_PAR_THEME,
  MOTS_UNIVERSELS,
  NOMS_PAR_LANGUE,
} from "../../../supabase/functions/_shared/persona_donnees";
import {
  HANDLE_COURT,
  HANDLE_MIN,
  HANDLE_VALIDE,
  estPropre,
  MOTS_QUOTIDIEN,
  MOTS_QUOTIDIEN_F,
  MOTS_QUOTIDIEN_H,
  racineAvecNombre,
  squelette,
  tirerDiminutif,
  tirerHandle,
  tirerNombre,
  tirerNombreCourt,
} from "../../../supabase/functions/_shared/persona_handle";
import { HANDLE_MAX, composerIdentite, racineHandle } from "../../../supabase/functions/_shared/persona_identite";
import { LANGUES_CIBLES } from "./langues";

/** Hasard reproductible (mulberry32). */
function hasardFixe(graine: number): () => number {
  let a = graine;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LABELS = ["alpha_male", "smart_girl", "RH", "clean_study", "psychologiefaits", "Plony", "Dorian", "clean_girl_run", "art_girl", "male_fit", null];

describe("thème des mots", () => {
  it("donne leurs propres mots aux labels d'études, de carrière, de psycho et de philo", () => {
    expect(themeMotsDuLabel("clean_study")).toBe("etude");
    expect(themeMotsDuLabel("that_girl_study")).toBe("etude");
    expect(themeMotsDuLabel("RH")).toBe("carriere");
    expect(themeMotsDuLabel("psychologiefaits")).toBe("psycho");
    expect(themeMotsDuLabel("mentalmaxxing")).toBe("psycho");
    expect(themeMotsDuLabel("Plony")).toBe("philo");
    expect(themeMotsDuLabel("alpha_male_yellow")).toBe("alpha_male");
    expect(themeMotsDuLabel("beau_smart_girl")).toBe("smart_girl");
    expect(themeMotsDuLabel("Dorian")).toBe("default");
  });

  it("donne aux labels de running (Atala) leurs mots de course, en mot entier seulement", () => {
    for (const label of ["male_run", "clean_girl_run", "white_female_run", "anxiety_run", "white_bg_run"]) {
      expect(themeMotsDuLabel(label), label).toBe("running");
    }
    expect(themeMotsDuLabel("brunch_girl")).toBe("smart_girl");
    // Le genre et la photo de profil restent ceux de la famille du label.
    expect(themeDuLabel("clean_girl_run")).toBe("clean_girl");
    expect(themeDuLabel("white_female_run")).toBe("default");
  });

  it("donne aux labels d'art (Artura) leurs mots d'art, en mot entier seulement", () => {
    for (const label of ["art_girl", "museum_girl", "painting_male", "arthistory", "artsy_clean_girl", "Renaissance"]) {
      expect(themeMotsDuLabel(label), label).toBe("art");
    }
    // « smart », « start », « party », « partner » contiennent « art » : pas de l'art.
    for (const label of ["smart_girl", "beau_smart_girl", "start_up", "party_girl", "partner"]) {
      expect(themeMotsDuLabel(label), label).not.toBe("art");
    }
    // Le running passe avant l'art.
    expect(themeMotsDuLabel("art_run")).toBe("running");
    // Les thèmes d'avant aussi : `psych_art` (label existant) garde son identité psycho.
    expect(themeMotsDuLabel("psych_art")).toBe("psycho");
    // Le genre et la photo de profil restent ceux de la famille du label.
    expect(themeDuLabel("art_girl")).toBe("smart_girl");
    expect(themeDuLabel("painting_male")).toBe("alpha_male");
  });

  it("a des mots et des bios d'art dans toutes les langues des comptes", () => {
    for (const langue of Object.keys(NOMS_PAR_LANGUE)) {
      expect(MOTS_PAR_THEME.art[langue]?.length ?? 0, langue).toBeGreaterThanOrEqual(10);
      for (const mot of MOTS_PAR_THEME.art[langue]!) expect(mot, `${langue} ${mot}`).toMatch(/^[a-z]+$/);
    }
    for (const mot of MOTS_UNIVERSELS.art) expect(mot).toMatch(/^[a-z]+$/);
    const hasard = hasardFixe(9);
    for (const langue of Object.keys(NOMS_PAR_LANGUE)) {
      for (let i = 0; i < 40; i += 1) {
        const bio = composerBio({ prenom: "lea", langue, theme: "art", annee: 2026 }, hasard);
        expect([...bio].length, bio).toBeLessThanOrEqual(BIO_MAX);
      }
    }
  });

  it("ne change pas le thème qui règle le genre et la photo de profil", () => {
    expect(themeDuLabel("clean_study")).toBe("clean_girl");
    expect(themeDuLabel("RH")).toBe("default");
  });
});


/** n identités d'une langue, sans rien de pris. */
function tirer(n: number, graine: number, langue: string, labelNom: string | null = "smart_girl", genre: "femme" | "homme" = "femme") {
  const hasard = hasardFixe(graine);
  return Array.from({ length: n }, () =>
    composerIdentite({ langue, genre, labelNom, racinesPrises: new Set(), nomsPris: new Set(), annee: 2026 }, hasard),
  );
}

const part = (liste: string[], test: (x: string) => boolean) => liste.filter(test).length / liste.length;

// 08/12 (docs/realisme-identites.md, lot 1) : le @ en quatre tirages.
describe("le @", () => {
  it("est toujours valide pour TikTok, dans chaque langue et pour chaque label", () => {
    const hasard = hasardFixe(7);
    for (const code of LANGUES_CIBLES) {
      for (const label of LABELS) {
        for (const genre of ["femme", "homme"] as const) {
          const id = composerIdentite({ langue: code, genre, labelNom: label, racinesPrises: new Set(), nomsPris: new Set(), annee: 2026 }, hasard);
          expect(id.handle, `${code} ${label} ${id.handle}`).toMatch(HANDLE_VALIDE);
          expect(id.handle.length, id.handle).toBeLessThanOrEqual(HANDLE_MAX);
          expect(id.handle.length, id.handle).toBeGreaterThanOrEqual(HANDLE_MIN);
          expect(id.handle).not.toMatch(/\.\./);
        }
      }
    }
  });

  // 16/12 : les @ courts étaient pris sur TikTok (0 sur 24 gardés à 5-6 caractères).
  it("fait au moins 10 caractères, et sous 13 finit par 2 à 4 chiffres ; presque jamais une année", () => {
    const handles = ["fr", "de", "pl", "en"].flatMap((l, i) => tirer(1000, 30 + i, l).map((x) => x.handle));
    for (const h of handles) {
      expect(h.length, h).toBeGreaterThanOrEqual(HANDLE_MIN);
      if (h.length < HANDLE_COURT) expect(h, h).toMatch(/(^|\D)\d{2,4}$/);
    }
    // Les longs gardent parfois un @ sans nombre, comme les vrais comptes.
    const longs = handles.filter((h) => h.length >= HANDLE_COURT);
    expect(part(longs, (h) => !/\d/.test(h))).toBeGreaterThan(0.08);
    expect(part(handles, (h) => h.length < HANDLE_COURT)).toBeGreaterThan(0.3);
    expect(part(handles, (h) => /(19[89]\d|200\d|201[0-2])(\D|$)/.test(h))).toBeLessThan(0.02);
  });

  it("vient des huit sortes de bases, aucune ne dominant", () => {
    const hasard = hasardFixe(3);
    const graines = new Map<string, number>();
    for (let i = 0; i < 4000; i += 1) {
      const { graine } = tirerHandle({ prenom: "magdalena", diminutif: "magda", nomFamille: "dabrowska", genre: "femme", langue: "pl" }, hasard);
      graines.set(graine, (graines.get(graine) ?? 0) + 1);
    }
    expect([...graines.keys()].sort()).toEqual(["deux_mots", "diminutif", "initiales", "mot", "nom", "prenom", "prenom_nom", "syllabes"]);
    for (const n of graines.values()) expect(n / 4000).toBeLessThan(0.35);
  });

  it("déforme, sépare et ajoute : lettres doublées, its/just, points et tirets bas, sans voyelles", () => {
    const handles = tirer(3000, 11, "fr").map((x) => x.handle);
    expect(handles.some((h) => /([a-z])\1{1,2}(\d|$|[._])/.test(h))).toBe(true);
    expect(handles.some((h) => /^(its|just|im|hey)/.test(h))).toBe(true);
    expect(part(handles, (h) => h.includes("."))).toBeGreaterThan(0.05);
    expect(part(handles, (h) => h.includes("_"))).toBeGreaterThan(0.05);
    // Le plus souvent, aucun séparateur.
    expect(part(handles, (h) => !/[._]/.test(h))).toBeGreaterThan(0.5);
  });

  it("ne parle pas du thème du label", () => {
    const motsTheme = [...MOTS_UNIVERSELS.running, ...MOTS_UNIVERSELS.art, ...MOTS_UNIVERSELS.nutrition].filter((m) => m.length >= 5);
    for (const label of ["clean_girl_run", "art_girl", "male_fit"]) {
      const handles = tirer(500, 13, "en", label).map((x) => x.handle);
      expect(part(handles, (h) => motsTheme.some((m) => h.includes(m))), label).toBeLessThan(0.03);
    }
  });

  it("est presque toujours différent : sur 2 000 comptes d'une langue, très peu de racines en double", () => {
    const racines = tirer(2000, 21, "fr").map((x) => racineHandle(x.handle));
    expect(new Set(racines).size / racines.length).toBeGreaterThan(0.88);
  });

  it("ne reprend jamais une racine de @ déjà prise, sur 800 comptes d'affilée", () => {
    const hasard = hasardFixe(19);
    const prises = new Set<string>();
    for (let i = 0; i < 800; i += 1) {
      const { handle } = composerIdentite({ langue: "fr", genre: "femme", labelNom: "smart_girl", racinesPrises: prises, nomsPris: new Set(), annee: 2026 }, hasard);
      expect(prises.has(racineHandle(handle)), handle).toBe(false);
      prises.add(racineHandle(handle));
    }
  });

  it("garde les « x » et les « xo » pour les comptes femme", () => {
    const hasard = hasardFixe(23);
    const theo = { prenom: "theo", diminutif: "teo", nomFamille: "martin", genre: "homme" as const, langue: "fr" };
    const emma = { prenom: "emma", diminutif: "emy", nomFamille: "martin", genre: "femme" as const, langue: "fr" };
    const bises = /(theo|teo|martin)(xo|xx|x)(\d|[._]|$)/;
    expect(Array.from({ length: 3000 }, () => tirerHandle(theo, hasard).handle).some((h) => bises.test(h))).toBe(false);
    expect(Array.from({ length: 3000 }, () => tirerHandle(emma, hasard).handle).some((h) => /(emma|emy)(xo|xx|x)(\d|[._]|$)/.test(h))).toBe(true);
  });

  it("ne donne jamais un @ ou un surnom grossier", () => {
    const hasard = hasardFixe(29);
    expect(estPropre("caca")).toBe(false);
    for (let i = 0; i < 300; i += 1) expect(estPropre(tirerDiminutif("capucine", hasard))).toBe(true);
    const handles = ["fr", "pl", "pt-BR"].flatMap((l, i) => tirer(1500, 70 + i, l).map((x) => x.handle));
    for (const h of handles) expect(estPropre(h), h).toBe(true);
  });

  it("a des pièces sûres : squelette, diminutif, nombre", () => {
    expect(squelette("martin")).toBe("mrtn");
    expect(squelette("lee")).toBe("lee");
    const hasard = hasardFixe(5);
    for (const prenom of ["magdalena", "kristina", "lea", "jakob", "zoe", "maximilian"]) {
      for (let i = 0; i < 50; i += 1) {
        const d = tirerDiminutif(prenom, hasard);
        expect(d, `${prenom} ${d}`).toMatch(/^[a-z]{2,}$/);
        expect(d).not.toBe(prenom);
      }
    }
    for (let i = 0; i < 500; i += 1) {
      const n = tirerNombre(hasard);
      if (n !== null) expect(n).toMatch(/^\d{1,6}$/);
      expect(tirerNombreCourt(hasard)).toMatch(/^\d{2,4}$/);
    }
    // Le @ de secours : assez long, jamais trop, sans séparateur en fin de racine.
    for (const racine of ["lea", "zoe.", "maximilianmariaschneiderova", "kim_"]) {
      const h = racineAvecNombre(racine, hasard);
      expect(h.length, h).toBeGreaterThanOrEqual(HANDLE_MIN);
      expect(h.length, h).toBeLessThanOrEqual(HANDLE_MAX);
      expect(h, h).toMatch(HANDLE_VALIDE);
      expect(h, h).toMatch(/[a-z]\d+$/);
    }
  });

  it("n'a que des mots de @ valides, sans doublon", () => {
    for (const liste of [[...MOTS_QUOTIDIEN, ...MOTS_QUOTIDIEN_F], [...MOTS_QUOTIDIEN, ...MOTS_QUOTIDIEN_H]]) {
      expect(new Set(liste).size).toBe(liste.length);
      for (const mot of liste) expect(mot).toMatch(/^[a-z0-9]{2,}$/);
    }
  });
});

// 08/12 (lot 3) : le nom affiché.
describe("le nom affiché", () => {
  it("est un seul mot le plus souvent, « Prénom Nom » rarement, jamais plus de 30 caractères", () => {
    const noms = ["fr", "en", "de", "it"].flatMap((l, i) => tirer(1000, 40 + i, l).map((x) => x.nom));
    for (const n of noms) {
      expect([...n].length, n).toBeLessThanOrEqual(30);
      expect(n.trim(), n).not.toBe("");
    }
    const mots = (n: string) => n.replace(/[^\p{L}\p{N}.'\s_-]/gu, " ").trim().split(/\s+/).filter((m) => m.length > 0 && m !== ".");
    const unMot = part(noms, (n) => mots(n).length === 1);
    expect(unMot).toBeGreaterThan(0.55);
    expect(unMot).toBeLessThan(0.75);
    const prenomNom = part(noms, (n) => /^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+$/u.test(n));
    expect(prenomNom).toBeLessThan(0.08);
    // Minuscules, emojis et reprise du @ : chacun tiré à part.
    expect(part(noms, (n) => n === n.toLowerCase() && /\p{L}/u.test(n))).toBeGreaterThan(0.15);
    expect(part(noms, (n) => /\p{Extended_Pictographic}/u.test(n))).toBeGreaterThan(0.1);
  });

  it("reprend parfois le @ tel quel", () => {
    const ids = tirer(1000, 51, "fr");
    const egaux = part(ids.map((x) => (x.nom === x.handle ? "1" : "0")), (x) => x === "1");
    expect(egaux).toBeGreaterThan(0.1);
    expect(egaux).toBeLessThan(0.3);
  });

  it("accorde le nom de famille au féminin", () => {
    expect(nomDeFamille("dabrowski", "pl", "femme")).toEqual({ affiche: "dąbrowska", ascii: "dabrowska" });
    expect(nomDeFamille("dabrowski", "pl", "homme").affiche).toBe("dąbrowski");
    expect(nomDeFamille("ruzicka", "cs", "femme").affiche).toBe("růžičková");
    expect(nomDeFamille("novak", "cs", "femme").affiche).toBe("nováková");
    expect(nomAuFeminin("georgiev", "bg")).toBe("georgieva");
    expect(nomDeFamille("horvat", "hr", "femme").affiche).toBe("horvat");
  });

  it("écrit les accents de la langue, et chaque forme accentuée vient de nos listes", () => {
    for (const [langue, jeu] of Object.entries(NOMS_PAR_LANGUE)) {
      const mots = new Set([...jeu.prenomsF, ...jeu.prenomsH, ...jeu.noms]);
      for (const forme of formesAccentuees(langue)) {
        expect(mots.has(replier(forme, langue)), `${langue} ${forme}`).toBe(true);
      }
    }
    const noms = tirer(1000, 61, "cs").map((x) => x.nom);
    expect(noms.some((n) => /[áčďéěíňóřšťúůýž]/i.test(n))).toBe(true);
  });
});

// 08/12 (lot 4) : la bio, jamais vide.
describe("la bio", () => {
  it("n'est jamais vide, et tient en 80 caractères, dans chaque langue et pour chaque thème", () => {
    const hasard = hasardFixe(9);
    for (const langue of [...Object.keys(NOMS_PAR_LANGUE), "xx"]) {
      for (const theme of ["default", "running", "art", "nutrition", "etude", "carriere", "alpha_male", "smart_girl"] as const) {
        for (let i = 0; i < 30; i += 1) {
          const bio = composerBio({ prenom: "lea", langue, theme, annee: 2026 }, hasard);
          expect(bio.trim().length, `${langue} ${theme}`).toBeGreaterThan(0);
          expect([...bio].length, bio).toBeLessThanOrEqual(BIO_MAX);
        }
      }
    }
  });

  it("assemble un à trois morceaux : phrase, centres d'intérêt, ville, emojis, études", () => {
    const hasard = hasardFixe(15);
    const bios = Array.from({ length: 2000 }, () => composerBio({ prenom: "lea", langue: "fr", theme: "default", annee: 2026 }, hasard));
    const villes = VILLES.fr!.map(([v]) => v.toLowerCase());
    expect(part(bios, (b) => villes.some((v) => b.toLowerCase().includes(v)))).toBeGreaterThan(0.08);
    expect(part(bios, (b) => ETUDES.fr!.some((e) => b.includes(e)))).toBeGreaterThan(0.05);
    expect(part(bios, (b) => !/\p{L}/u.test(b))).toBeGreaterThan(0.03);
    expect(part(bios, (b) => b.includes("\n"))).toBeGreaterThan(0.1);
    // Ni âge ni prénom.
    expect(bios.some((b) => /\b(1[89]|2\d|30)\b/.test(b))).toBe(false);
    expect(bios.some((b) => /\blea\b/i.test(b))).toBe(false);
    expect(new Set(bios).size / bios.length).toBeGreaterThan(0.7);
  });

  it("écrit la phrase dans la langue du compte et l'anglais pour une langue inconnue", () => {
    const hasard = hasardFixe(5);
    const bios = Array.from({ length: 300 }, () =>
      composerBio({ prenom: "noam", langue: "he", theme: "default", annee: 2026 }, hasard),
    );
    expect(bios.some((b) => /[֐-׿]/.test(b))).toBe(true);
    const inconnue = Array.from({ length: 300 }, () =>
      composerBio({ prenom: "ana", langue: "xx", theme: "etude", annee: 2026 }, hasard),
    );
    expect(inconnue.some((b) => b.toLowerCase().includes("library regular"))).toBe(true);
  });

  it("a des villes et des études dans toutes les langues des comptes", () => {
    for (const langue of Object.keys(NOMS_PAR_LANGUE)) {
      expect(VILLES[langue]?.length ?? 0, langue).toBeGreaterThanOrEqual(4);
      expect(ETUDES[langue]?.length ?? 0, langue).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("thème nutrition (Calyra, 29/11)", () => {
  it("reconnaît les labels de Calyra à leur mot entier, sans toucher aux labels d'avant", () => {
    for (const nom of ["classic_female_fit", "faceless_female_fit", "go_muscu_1", "male_fit"]) {
      expect(themeMotsDuLabel(nom), nom).toBe("nutrition");
    }
    // Le genre et la banque de photos ne bougent pas : seul le thème des mots change.
    expect(themeDuLabel("male_fit")).toBe("alpha_male");
    expect(themeDuLabel("classic_female_fit")).toBe("default");
    // Un morceau de mot n'est pas de la nutrition, et les labels existants gardent leur identité.
    expect(themeMotsDuLabel("outfits")).toBe("default");
    expect(themeMotsDuLabel("male_gym")).toBe("alpha_male");
    expect(themeMotsDuLabel("debloat_food_girl")).toBe("smart_girl");
    expect(themeMotsDuLabel("clean_girl_run")).toBe("running");
    expect(themeMotsDuLabel("dark_male")).toBe("alpha_male");
  });

  it("donne des bios sans régime ni kilos", () => {
    const hasard = hasardFixe(7);
    for (const code of LANGUES_CIBLES) {
      for (let i = 0; i < 40; i += 1) {
        const bio = composerBio({ prenom: "lea", langue: code, theme: "nutrition", annee: 2026 }, hasard);
        expect(bio.toLowerCase(), bio).not.toMatch(/calor|kcal|\bkg\b|diet|régime|regime|weight|poids|deficit|déficit/);
      }
    }
    const bios = Array.from({ length: 600 }, () => composerBio({ prenom: "lea", langue: "en", theme: "nutrition", annee: 2026 }, hasard).toLowerCase());
    expect(bios.some((b) => b.includes("meal prep sundays"))).toBe(true);
    expect(bios.some((b) => b.includes("iced coffee all year"))).toBe(true);
  });
});
