/**
 * Deck d'une application non-Sophia : cache, refus métier, et la règle d'or —
 * ce module n'écrit JAMAIS `contenu_langues.slides` (le deck Sophia publié).
 *
 * Faux PostgREST en mémoire (tables = tableaux de lignes) qui journalise
 * chaque écriture, et fausse API Gemini qui compte ses appels : un refus
 * métier (cache, base polluée, prompt manquant) ne doit rien coûter.
 */

import { assert, assertEquals, assertRejects, assertStringIncludes } from "jsr:@std/assert@1";

import {
  analyserSophiaBase,
  assurerDeckApplication,
  finCoherente,
  poserSlideFin,
  REFUS_FIN_DEUX_PUBS,
  construireDeckPlace,
  imposeeEstConcurrente,
  motifConcurrenceRefusee,
  positionImageNeutre,
  positionPub,
  refusImageConcurrente,
} from "./deck_application.ts";
import { oublierSondeMultiApp } from "./applications_moteur.ts";
import { motifConcurrentApplication } from "./concurrents.ts";
import { ID_SOPHIA, type ApplicationMoteur } from "./multi_app.ts";
import type { SlideLangue } from "./import_contenu.ts";

type Ligne = Record<string, unknown>;

interface Ecriture {
  table: string;
  op: "insert" | "update" | "upsert";
  valeurs: Ligne;
}

interface Options {
  /** La sonde 0256 échoue (migration pas encore passée). */
  schemaAbsent?: boolean;
  /** L'insert de contenu_langues perd la course : 23505, la ligne existe déjà. */
  courseInsertion?: Ligne;
  /** La lecture des labels du contenu (pour l'angle) tombe en panne. */
  anglesEnPanne?: boolean;
  /** 1078 : la réponse de `fin_app_slide` (absente : aucune RPC de slide de fin attendue). */
  slideFin?: Ligne;
}

/**
 * Faux client Supabase : juste ce que le module utilise (select / eq / in /
 * maybeSingle / single / insert / update / upsert), sur des tables en mémoire.
 */
function fauxClient(tables: Record<string, Ligne[]>, ecritures: Ecriture[], opts: Options = {}) {
  const from = (table: string) => {
    const filtres: Array<(l: Ligne) => boolean> = [];
    let op: "select" | "insert" | "update" | "upsert" = "select";
    let valeurs: Ligne = {};
    let conflit: string[] = [];
    let tete = false;
    let mode: "liste" | "un" | "unOuRien" = "liste";

    const lignes = () => (tables[table] ??= []);

    const executer = (): { data: unknown; error: unknown } => {
      if (table === "label_applications" && opts.schemaAbsent) {
        return { data: null, error: { message: 'relation "label_applications" does not exist' } };
      }
      if (table === "contenu_labels" && opts.anglesEnPanne) {
        return { data: null, error: { message: "connexion perdue" } };
      }
      let resultat: Ligne[] = [];
      if (op === "select") {
        resultat = lignes().filter((l) => filtres.every((f) => f(l)));
      } else if (op === "insert") {
        ecritures.push({ table, op, valeurs });
        if (table === "contenu_langues" && opts.courseInsertion) {
          lignes().push({ ...opts.courseInsertion });
          return { data: null, error: { code: "23505", message: "duplicate key value" } };
        }
        const ligne = { id: crypto.randomUUID(), ...valeurs };
        lignes().push(ligne);
        resultat = [ligne];
      } else if (op === "update") {
        ecritures.push({ table, op, valeurs });
        resultat = lignes().filter((l) => filtres.every((f) => f(l)));
        for (const l of resultat) Object.assign(l, valeurs);
      } else {
        ecritures.push({ table, op, valeurs });
        const existante = lignes().find((l) => conflit.every((c) => l[c] === valeurs[c]));
        if (existante) Object.assign(existante, valeurs);
        else lignes().push({ id: crypto.randomUUID(), ...valeurs });
      }
      if (tete) return { data: null, error: null };
      if (mode === "un") {
        return resultat[0]
          ? { data: resultat[0], error: null }
          : { data: null, error: { message: "0 ligne" } };
      }
      if (mode === "unOuRien") return { data: resultat[0] ?? null, error: null };
      return { data: resultat, error: null };
    };

    const maillon = {
      select: (_colonnes?: string, o?: { head?: boolean }) => {
        tete = Boolean(o?.head);
        return maillon;
      },
      eq: (colonne: string, valeur: unknown) => {
        filtres.push((l) => l[colonne] === valeur);
        return maillon;
      },
      in: (colonne: string, valeurs: unknown[]) => {
        filtres.push((l) => valeurs.includes(l[colonne]));
        return maillon;
      },
      order: () => maillon,
      limit: () => maillon,
      insert: (v: Ligne) => {
        op = "insert";
        valeurs = v;
        return maillon;
      },
      update: (v: Ligne) => {
        op = "update";
        valeurs = v;
        return maillon;
      },
      upsert: (v: Ligne, o?: { onConflict?: string }) => {
        op = "upsert";
        valeurs = v;
        conflit = (o?.onConflict ?? "id").split(",").map((c) => c.trim());
        return maillon;
      },
      single: () => {
        mode = "un";
        return maillon;
      },
      maybeSingle: () => {
        mode = "unOuRien";
        return maillon;
      },
      then: (
        ok?: (v: { data: unknown; error: unknown }) => unknown,
        ko?: (r: unknown) => unknown,
      ) => Promise.resolve(executer()).then(ok, ko),
    };
    return maillon;
  };

  // La traduction lit le bloc des corrections natives (0630) par une RPC : aucun ici.
  const rpc = (nom: string, args: Ligne) => {
    if (nom === "fin_app_slide") {
      ecritures.push({ table: "rpc:fin_app_slide", op: "update", valeurs: args });
      return Promise.resolve({ data: opts.slideFin ?? { applicable: false }, error: null });
    }
    return Promise.resolve({ data: null, error: null });
  };
  // deno-lint-ignore no-explicit-any
  return { from, rpc } as any;
}

/**
 * Fausse API Gemini : répond selon le type de prompt (traduction, placement,
 * hashtags) et garde chaque prompt reçu.
 */
async function avecGemini<T>(fn: () => Promise<T>): Promise<{ resultat: T; prompts: string[] }> {
  const vraiFetch = globalThis.fetch;
  const avaitCle = Deno.env.get("GEMINI_API_KEY");
  const prompts: string[] = [];
  Deno.env.set("GEMINI_API_KEY", avaitCle ?? "cle-de-test");
  globalThis.fetch = ((_url: string, init?: RequestInit) => {
    const prompt: string = JSON.parse(String(init?.body)).contents[0].parts[0].text;
    prompts.push(prompt);
    let texte: string;
    if (prompt.includes("Application à placer")) {
      texte = JSON.stringify({
        chosen_position: 4,
        mode: "instructif",
        variants: ["3. die Unswipe-App hilft mir", "3. Unswipe hilft"],
        best: 0,
      });
    } else if (prompt.includes("Traduis chaque slide")) {
      const slides = [...prompt.matchAll(/^Slide (\d+) : "(.*)"$/gm)].map((m) => ({
        position: Number(m[1]),
        translated: `[de] ${m[2]}`,
      }));
      texte = JSON.stringify({ slides, hashtags: "#gewohnheiten #fokus #fyp" });
    } else {
      texte = JSON.stringify({ hashtags: "#a #b #c" });
    }
    return Promise.resolve(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: texte }] } }] }), {
        status: 200,
      }),
    );
  }) as typeof fetch;
  try {
    return { resultat: await fn(), prompts };
  } finally {
    globalThis.fetch = vraiFetch;
    if (avaitCle === undefined) Deno.env.delete("GEMINI_API_KEY");
  }
}

const UNSWIPE: ApplicationMoteur = {
  id: "00000000-0000-4000-8000-000000000003",
  slug: "unswipe",
  nom: "Unswipe",
  langues: null,
  actif: true,
};

const slide = (position: number, texte: string, pub = false): SlideLangue => ({
  position,
  texte_overlay: texte,
  position_sophia: pub,
});

const BASE_FR = [
  slide(1, "5 habitudes pour arrêter de scroller"),
  slide(2, "1. téléphone hors de la chambre"),
  slide(3, "2. notifications coupées"),
  slide(4, "3. lecture avant de dormir"),
];

/** Un contenu source français, une ligne source propre, un prompt Unswipe. */
function monde(surcharge: Partial<Record<string, Ligne[]>> = {}): Record<string, Ligne[]> {
  return {
    contenus: [{
      id: "c1",
      titre: "#digitaldetox",
      langue_source: "fr",
      compte_reference_id: null,
      structure_slides: [],
    }],
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_FR,
      slides_base: null,
      hashtags: "#fr1 #fr2 #fr3",
    }],
    contenu_langue_decks: [],
    prompts: [{ cle: "placement_unswipe", contenu: "Prompt maître Unswipe." }],
    contenu_labels: [{ contenu_id: "c1", label_id: "l1", labels: { id: "l1", slug: "clean-girl", nom: "Clean Girl" } }],
    label_applications: [{ label_id: "l1", application_id: UNSWIPE.id }],
    ...surcharge,
  };
}

/** La règle d'or, vérifiée après CHAQUE scénario. */
function aucuneEcritureDeSlides(ecritures: Ecriture[]) {
  for (const e of ecritures) {
    if (e.table !== "contenu_langues") continue;
    if (e.op === "insert") {
      // Création de la ligne langue, exactement comme le chemin Sophia.
      assertEquals(e.valeurs.slides, []);
      continue;
    }
    assert(!("slides" in e.valeurs), `contenu_langues.slides écrit : ${JSON.stringify(e.valeurs)}`);
  }
}

Deno.test("Sophia n'a rien à faire ici : erreur de programmation", async () => {
  oublierSondeMultiApp();
  const supabase = fauxClient(monde(), []);
  await assertRejects(() =>
    assurerDeckApplication(supabase, "c1", "fr", { ...UNSWIPE, id: ID_SOPHIA, slug: "sophia", nom: "Sophia" })
  );
});

Deno.test("schéma 0256 absent : échec franc, aucune lecture ni écriture de plus", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const supabase = fauxClient(monde(), ecritures, { schemaAbsent: true });
  const { resultat, prompts } = await avecGemini(() => assurerDeckApplication(supabase, "c1", "de", UNSWIPE));
  assertEquals(resultat, { statut: "echec", raison: "schéma multi-app absent" });
  assertEquals(prompts.length, 0);
  assertEquals(ecritures, []);
  oublierSondeMultiApp();
});

Deno.test("cache prêt : rendu tel quel, sans Gemini ni écriture", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const deck = [...BASE_FR.slice(0, 3), slide(4, "3. l'appli Unswipe m'aide", true)];
  const tables = monde({
    contenu_langue_decks: [{
      id: "d1",
      contenu_langue_id: "cl-fr",
      variante: "unswipe",
      statut: "pret",
      slides: deck,
      updated_at: new Date().toISOString(),
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "pret", slides: deck, hashtags: "#fr1 #fr2 #fr3" });
  assertEquals(prompts.length, 0);
  assertEquals(ecritures, []);
});

Deno.test("cache inéligible / échec récent : rendu sans recuisson", async () => {
  oublierSondeMultiApp();
  for (const statut of ["ineligible", "echec"] as const) {
    const ecritures: Ecriture[] = [];
    const tables = monde({
      contenu_langue_decks: [{
        contenu_langue_id: "cl-fr",
        variante: "unswipe",
        statut,
        raison: "motif en cache",
        slides: [],
        updated_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      }],
    });
    const { resultat, prompts } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
    );
    assertEquals(resultat, { statut, raison: "motif en cache" });
    assertEquals(prompts.length, 0);
    assertEquals(ecritures, []);
  }
});

Deno.test("cache en échec depuis plus de 24 h : recuit", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langue_decks: [{
      contenu_langue_id: "cl-fr",
      variante: "unswipe",
      statut: "echec",
      raison: "placement impossible",
      slides: [],
      updated_at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
    }],
  });
  const { resultat } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  assertEquals(tables.contenu_langue_decks.length, 1, "upsert sur la même ligne");
  assertEquals(tables.contenu_langue_decks[0].statut, "pret");
  aucuneEcritureDeSlides(ecritures);
});

/**
 * Base source « polluée » : la pub Sophia a écrasé la slide 3 avant
 * `slides_base` (le cas des ≈ 110 contenus Unswipe refusés jusqu'au 14/10).
 */
const BASE_POLLUEE = [
  slide(1, "5 habitudes pour arrêter de scroller"),
  slide(2, "1. téléphone hors de la chambre"),
  slide(3, "2. une appli de micro-apprentissage comme l'appli Sophia", true),
  slide(4, "3. lecture avant de dormir"),
  slide(5, "4. marche sans écouteurs."),
];

Deno.test("base source polluée par la pub Sophia : la slide Sophia est imposée et remplacée", async () => {
  for (const langue of ["fr", "de"]) {
    oublierSondeMultiApp();
    const ecritures: Ecriture[] = [];
    const tables = monde({
      contenu_langues: [{
        id: "cl-fr",
        contenu_id: "c1",
        langue: "fr",
        slides: BASE_POLLUEE,
        slides_base: null,
        hashtags: "#fr1 #fr2 #fr3",
      }],
    });
    const { resultat, prompts } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(tables, ecritures), "c1", langue, UNSWIPE)
    );

    assertEquals(resultat.statut, "pret", langue);
    if (resultat.statut !== "pret") return;
    // Le modèle répond 4 : la slide Sophia imposée l'emporte.
    assertEquals(resultat.slides.filter((s) => s.position_sophia).map((s) => s.position), [3]);
    assertEquals(resultat.slides[2].texte_overlay, "3. die Unswipe-App hilft mir");
    for (const s of resultat.slides) assert(!/sophia/i.test(s.texte_overlay ?? ""), s.texte_overlay ?? "");

    // Le modèle voit la slide Sophia telle quelle, pour la remplacer en entier.
    const placement = prompts.filter((p) => p.includes("Application à placer"));
    assertEquals(placement.length, 1);
    assertStringIncludes(placement[0], "La slide 3 cite une appli concurrente");
    assertStringIncludes(placement[0], "Position imposée : choisis la slide 3 UNIQUEMENT");

    const cache = tables.contenu_langue_decks[0];
    assertEquals(cache.statut, "pret");
    assertEquals((cache.placement as { positionImposee?: number }).positionImposee, 3);
    assertEquals((cache.placement as { chosenPosition: number }).chosenPosition, 3);
    // La base source (et le deck Sophia) ne sont pas touchés.
    assertEquals(tables.contenu_langues[0].slides, BASE_POLLUEE);
    aucuneEcritureDeSlides(ecritures);
  }
});

Deno.test("base polluée, langue cible : la base traduite garde la slide Sophia marquée", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_POLLUEE,
      slides_base: null,
      hashtags: "#fr",
    }],
  });
  await avecGemini(() => assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE));
  const de = tables.contenu_langues.find((l) => l.langue === "de")!;
  const baseDe = de.slides_base as SlideLangue[];
  // La slide 3 reste l'emplacement de pub pour Unswipe ET micabo (cache partagé).
  assertEquals(baseDe.filter((s) => s.position_sophia).map((s) => s.position), [3]);
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("base qui cite Sophia sans marquage, perdue par la traduction : position lue sur la source", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const source = BASE_POLLUEE.map((s) => slide(s.position, s.texte_overlay ?? ""));
  // La base allemande déjà traduite a perdu le nom (« eine App »).
  const baseDe = source.map((s) =>
    slide(s.position, `[de] ${(s.texte_overlay ?? "").replace(/l'appli Sophia/g, "eine App")}`)
  );
  const tables = monde({
    contenu_langues: [
      { id: "cl-fr", contenu_id: "c1", langue: "fr", slides: source, slides_base: null, hashtags: "#fr" },
      { id: "cl-de", contenu_id: "c1", langue: "de", slides: [], slides_base: baseDe, hashtags: "#de" },
    ],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(prompts.length, 1, "slides_base allemande déjà là : pas de traduction");
  assertStringIncludes(prompts[0], "La slide 3 cite une appli concurrente");
  assertEquals(resultat.slides.filter((s) => s.position_sophia).map((s) => s.position), [3]);
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("base polluée sans légende : les hashtags ne voient pas la slide Sophia", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_POLLUEE,
      slides_base: null,
      hashtags: null,
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  const horsPlacement = prompts.filter((p) => !p.includes("Application à placer"));
  assert(horsPlacement.length > 0, "une légende a été générée");
  for (const p of horsPlacement) assert(!/sophia/i.test(p), "la légende ne doit pas partir de la slide Sophia");
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("slide Sophia ET slide concurrente : inéligible (deux pubs), sans aucun appel modèle", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const base = [
    slide(1, "things that fixed my attention span"),
    slide(2, "1. phone out of the bedroom"),
    slide(3, "2. i installed opal to block tiktok"),
    slide(4, "3. the Sophia app teaches me something daily", true),
    slide(5, "4. morning walks"),
  ];
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(mondeEn(base), ecritures), "c1", "en", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: "une slide Sophia et une slide concurrente", cuit: true });
  assertEquals(prompts.length, 0);
});

Deno.test("analyserSophiaBase : une seule slide Sophia, hors couverture, avec du texte ailleurs", () => {
  assertEquals(analyserSophiaBase(BASE_FR), {});
  assertEquals(analyserSophiaBase(BASE_POLLUEE), { position: 3 });
  // Non marquée mais qui nomme Sophia (source qui faisait déjà sa promo).
  assertEquals(analyserSophiaBase([slide(1, "x"), slide(2, "merci SOPHIA"), slide(3, "y")]), { position: 2 });
  assertEquals(
    analyserSophiaBase([slide(1, "comment Sophia m'a rendue cultivée"), slide(2, "x")]),
    { refus: "couverture qui cite Sophia" },
  );
  assertEquals(
    analyserSophiaBase([slide(1, "x"), slide(2, "l'appli Sophia", true), slide(3, "merci Sophia")]),
    { refus: "plusieurs slides citent Sophia" },
  );
  assertEquals(
    analyserSophiaBase([slide(1, ""), slide(2, "l'appli Sophia", true)]),
    { refus: "aucun texte hors de la slide Sophia" },
  );
});

Deno.test("prompt placement_<slug> manquant : échec en cache, AUCUN appel Gemini", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({ prompts: [{ cle: "placement_sophia", contenu: "Prompt Sophia." }] });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE)
  );
  assertEquals(resultat, { statut: "echec", raison: "prompt placement_unswipe manquant", cuit: true });
  assertEquals(prompts.length, 0, "ni traduction ni placement sans prompt : jamais le texte Sophia");
  assertEquals(tables.contenu_langue_decks[0].statut, "echec");
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("cuisson en langue cible : base traduite dans slides_base, deck placé dans le cache", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde();
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE)
  );

  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(resultat.slides, [
    slide(1, "[de] 5 habitudes pour arrêter de scroller"),
    slide(2, "[de] 1. téléphone hors de la chambre"),
    slide(3, "[de] 2. notifications coupées"),
    slide(4, "3. die Unswipe-App hilft mir", true),
  ]);
  assertEquals(resultat.hashtags, "#gewohnheiten #fokus #fyp");

  // Ligne allemande créée comme Sophia, base SANS pub, slides Sophia intactes.
  const de = tables.contenu_langues.find((l) => l.langue === "de")!;
  assertEquals(de.slides, []);
  assertEquals((de.slides_base as SlideLangue[]).every((s) => !s.position_sophia), true);
  assertEquals(de.hashtags, "#gewohnheiten #fokus #fyp");
  // La ligne source est mise à l'abri (assurerSlidesBase), jamais réécrite.
  const fr = tables.contenu_langues.find((l) => l.langue === "fr")!;
  assertEquals(fr.slides, BASE_FR);
  assertEquals(fr.slides_base, BASE_FR);

  // Une traduction, un placement — sans angle de label, sans slide imposée.
  assertEquals(prompts.length, 2);
  assertStringIncludes(prompts[1], "Prompt maître Unswipe.");
  assert(!prompts[1].includes("Angle à donner"));
  assert(!prompts[1].includes("appli concurrente"));
  assert(!prompts[1].includes("Prompt Sophia"));

  const cache = tables.contenu_langue_decks[0];
  assertEquals(cache.statut, "pret");
  assertEquals(cache.langue, "de");
  assertEquals(cache.contenu_id, "c1");
  assertEquals(cache.contenu_langue_id, de.id);
  assertEquals(cache.placement, {
    mode: "instructif",
    variants: ["3. die Unswipe-App hilft mir", "3. Unswipe hilft"],
    bestIndex: 0,
    chosenPosition: 4,
    positionImposee: undefined,
    imposeeConcurrente: false,
    prompt_cle: "placement_unswipe",
  });
  aucuneEcritureDeSlides(ecritures);

  // Deuxième passage : tout vient du cache.
  oublierSondeMultiApp();
  const second = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE)
  );
  // Même deck, mais servi par le cache : rien n'a été cuit cette fois.
  const { cuit: cuitPremier, ...sansCuit } = resultat;
  assertEquals(cuitPremier, true);
  assertEquals(second.resultat, sansCuit);
  assertEquals(second.prompts.length, 0);
});

/** 8 slides, « Opal » (concurrent d'Unswipe) en slide 3 seulement. */
const BASE_OPAL = [
  slide(1, "7 habitudes pour arrêter de scroller"),
  slide(2, "1. téléphone hors de la chambre"),
  slide(3, "2. j'ai installé Opal pour bloquer TikTok"),
  slide(4, "3. notifications coupées"),
  slide(5, "4. lecture avant de dormir"),
  slide(6, "5. marche sans écouteurs."),
  slide(7, "6. carnet du soir"),
  slide(8, "7. lumière du matin"),
];

Deno.test("concurrent Unswipe en slide 3 sur 8 : position imposée 3, deck final sans « Opal »", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_OPAL,
      slides_base: null,
      hashtags: "#fr1 #fr2 #fr3",
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );

  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  // Le modèle répond 4 : la slide concurrente imposée l'emporte.
  assertEquals(resultat.slides.filter((s) => s.position_sophia).map((s) => s.position), [3]);
  assertEquals(resultat.slides[2].texte_overlay, "3. die Unswipe-App hilft mir");
  assertEquals(resultat.slides[5].texte_overlay, "5. marche sans écouteurs.");
  for (const s of resultat.slides) assert(!/opal/i.test(s.texte_overlay ?? ""), s.texte_overlay ?? "");

  // Le modèle voit la slide concurrente telle quelle, pour la remplacer.
  assertEquals(prompts.length, 1);
  assertStringIncludes(prompts[0], "La slide 3 cite une appli concurrente");
  assertStringIncludes(prompts[0], `Slide 3 : "2. j'ai installé Opal pour bloquer TikTok"`);
  assertStringIncludes(prompts[0], `Slide 6 : "5. marche sans écouteurs."`);

  const cache = tables.contenu_langue_decks[0];
  assertEquals(cache.statut, "pret");
  assertEquals((cache.placement as { positionImposee?: number }).positionImposee, 3);
  assertEquals((cache.placement as { chosenPosition: number }).chosenPosition, 3);
  // La base source (et le deck Sophia) ne sont pas touchés.
  assertEquals(tables.contenu_langues[0].slides, BASE_OPAL);
  aucuneEcritureDeSlides(ecritures);

  // Cache : un deck propre est resservi tel quel.
  oublierSondeMultiApp();
  const second = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(second.prompts.length, 0);
  assertEquals(second.resultat.statut, "pret");
});

Deno.test("concurrent perdu par la traduction : position lue sur la base source", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  // La traduction a perdu le nom de la marque partout.
  const baseDe = BASE_OPAL.map((s) =>
    slide(s.position, `[de] ${(s.texte_overlay ?? "").replace(/Opal/g, "eine App")}`)
  );
  const tables = monde({
    contenu_langues: [
      { id: "cl-fr", contenu_id: "c1", langue: "fr", slides: BASE_OPAL, slides_base: null, hashtags: "#fr" },
      { id: "cl-de", contenu_id: "c1", langue: "de", slides: [], slides_base: baseDe, hashtags: "#de" },
    ],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(prompts.length, 1, "slides_base allemande déjà là : pas de traduction");
  assertStringIncludes(prompts[0], "La slide 3 cite une appli concurrente");
  assertEquals(resultat.slides.filter((s) => s.position_sophia).map((s) => s.position), [3]);
  for (const s of resultat.slides) assert(!/opal/i.test(s.texte_overlay ?? ""), s.texte_overlay ?? "");
  aucuneEcritureDeSlides(ecritures);
});

/**
 * Le cas du stock (contenu f20f0b64, EN) : la slide 4 finit par « (i use
 * unscroll) » coupé sur deux lignes, la slide 5 porte la carte App Store
 * d'Unscroll incrustée. Nettoyée ligne par ligne, la slide 5 partait en
 * « so instead of just scrolling / honestly cured my brain rot / content worth
 * your time / Open ».
 */
const BASE_DEUX_CONCURRENTES = [
  slide(1, "things that fixed my attention span"),
  slide(2, "1. phone out of the bedroom"),
  slide(3, "2. no notifications"),
  slide(4, "3. i swapped tiktok for articles (i use\nunscroll)"),
  slide(
    5,
    "so instead of just scrolling\nyou're finally reading, using unscroll has\nhonestly cured my brain rot\n\n" +
      "unscroll: the curated internet\ncontent worth your time\nOpen",
  ),
  slide(6, "4. morning walks"),
];

/** Une ligne source anglaise, sans hashtags, pour `base`. */
function mondeEn(base: SlideLangue[]) {
  return monde({
    contenus: [{ id: "c1", titre: "#focus", langue_source: "en", compte_reference_id: null, structure_slides: [] }],
    contenu_langues: [{ id: "cl-en", contenu_id: "c1", langue: "en", slides: base, slides_base: null, hashtags: null }],
  });
}

Deno.test("deux slides concurrentes (texte d'OCR) : inéligible, en cache, sans aucun appel modèle", async () => {
  for (const langue of ["en", "de"]) {
    oublierSondeMultiApp();
    const ecritures: Ecriture[] = [];
    const tables = mondeEn(BASE_DEUX_CONCURRENTES);
    const { resultat, prompts } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(tables, ecritures), "c1", langue, UNSWIPE)
    );
    assertEquals(resultat, {
      statut: "ineligible",
      raison: "plusieurs slides citent un concurrent de l'application",
      cuit: true,
    });
    assertEquals(prompts.length, 0, "refus lu sur la base source : ni traduction ni placement");
    const cache = tables.contenu_langue_decks;
    assertEquals(cache.length, 1);
    assertEquals(cache[0].statut, "ineligible");
    aucuneEcritureDeSlides(ecritures);
  }
});

Deno.test("couverture qui cite un concurrent : inéligible (elle partait vide, sans accroche)", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const base = [
    slide(1, "how unscroll changed my screen time"),
    slide(2, "1. phone out of the bedroom"),
    slide(3, "2. no notifications"),
    slide(4, "3. morning walks"),
  ];
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(mondeEn(base), ecritures), "c1", "en", UNSWIPE)
  );
  assertEquals(resultat, {
    statut: "ineligible",
    raison: "couverture qui cite un concurrent de l'application",
    cuit: true,
  });
  assertEquals(prompts.length, 0);
});

Deno.test("slide concurrente seule à porter du texte : inéligible (le deck ne serait que la pub)", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const base = [slide(1, ""), slide(2, ""), slide(3, "i use opal")];
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(mondeEn(base), ecritures), "c1", "en", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: "aucun texte hors de la slide concurrente", cuit: true });
  assertEquals(prompts.length, 0);
});

Deno.test("traduction qui fait apparaître un second concurrent : inéligible, base de la langue en cause", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  // La base allemande déjà traduite nomme « die App Forest » en slide 4.
  const baseDe = BASE_OPAL.map((s) =>
    slide(s.position, s.position === 4 ? "3. die App Forest hilft" : `[de] ${s.texte_overlay}`)
  );
  const tables = monde({
    contenu_langues: [
      { id: "cl-fr", contenu_id: "c1", langue: "fr", slides: BASE_OPAL, slides_base: null, hashtags: "#fr" },
      { id: "cl-de", contenu_id: "c1", langue: "de", slides: [], slides_base: baseDe, hashtags: "#de" },
    ],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", UNSWIPE)
  );
  assertEquals(resultat, {
    statut: "ineligible",
    raison: "base de : plusieurs slides citent un concurrent de l'application",
    cuit: true,
  });
  assertEquals(prompts.length, 0);
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("motifConcurrenceRefusee : une seule slide concurrente, hors couverture, avec du texte ailleurs", () => {
  const motif = motifConcurrentApplication("unswipe");
  assertEquals(motifConcurrenceRefusee(BASE_OPAL, 3, motif), null);
  assertEquals(motifConcurrenceRefusee(BASE_FR, undefined, motif), null, "sans concurrent : rien à refuser");
  assertEquals(
    motifConcurrenceRefusee(BASE_DEUX_CONCURRENTES, 4, motif),
    "plusieurs slides citent un concurrent de l'application",
  );
  // Le motif de Sophia ne voit ni Opal ni Forest : la règle est celle de l'application.
  const deuxEcrans = [...BASE_OPAL.slice(0, 3), slide(4, "3. the forest app"), ...BASE_OPAL.slice(4)];
  assertEquals(motifConcurrenceRefusee(deuxEcrans, 3, motif), "plusieurs slides citent un concurrent de l'application");
  assertEquals(motifConcurrenceRefusee(deuxEcrans, undefined, motifConcurrentApplication("sophia")), null);
});

Deno.test("cache prêt qui cite un concurrent d'Unswipe : recuit", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langue_decks: [{
      id: "d1",
      contenu_langue_id: "cl-fr",
      variante: "unswipe",
      statut: "pret",
      slides: [...BASE_FR.slice(0, 2), slide(3, "2. the forest app"), slide(4, "3. l'appli Unswipe m'aide", true)],
      updated_at: new Date().toISOString(),
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  assertEquals(prompts.length, 1, "recuit : un placement");
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("course à la création de la ligne langue : on relit au lieu d'échouer", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde();
  const supabase = fauxClient(tables, ecritures, {
    courseInsertion: {
      id: "cl-de",
      contenu_id: "c1",
      langue: "de",
      slides: [],
      slides_base: [slide(1, "basis"), slide(2, "eins"), slide(3, "zwei"), slide(4, "drei")],
      hashtags: "#de",
    },
  });
  const { resultat, prompts } = await avecGemini(() => assurerDeckApplication(supabase, "c1", "de", UNSWIPE));
  assertEquals(resultat.statut, "pret");
  assertEquals(prompts.length, 1, "slides_base de la ligne cible déjà là : pas de traduction");
  if (resultat.statut === "pret") assertEquals(resultat.hashtags, "#de");
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("deck placé : une seule slide pub, jamais la couverture, jamais Sophia", () => {
  const base = BASE_FR;
  assertEquals(construireDeckPlace(base, 1, "Unswipe"), null);
  assertEquals(construireDeckPlace(base, 9, "Unswipe"), null);
  assertEquals(construireDeckPlace(base, 4, "Unswipe et Sophia"), null);
  const deck = construireDeckPlace(base, 3, "2. Unswipe coupe tout")!;
  assertEquals(deck.filter((s) => s.position_sophia).map((s) => s.position), [3]);
  assertEquals(deck[2].texte_overlay, "2. Unswipe coupe tout");
});

Deno.test("langue hors langues cibles : échec, rien de créé", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const { resultat } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(monde(), ecritures), "c1", "xx", UNSWIPE)
  );
  assertEquals(resultat, { statut: "echec", raison: "langue xx hors langues cibles" });
  assertEquals(ecritures, []);
});

/* -------------------------------------------------------------------------
 * Contenus livrés par un pod (0276) : jamais de cuisson. Seul le deck fourni
 * par le pod pour l'application est servi ; sinon inéligible, sans écrire.
 * ---------------------------------------------------------------------- */

const DECK_LIVRE_UNSWIPE = [
  { position: 1, media_id: "m-fr-1", texte_overlay: "", position_sophia: false },
  { position: 2, media_id: "m-unswipe-2", texte_overlay: "", position_sophia: true },
];

/** Contenu livré : images finies dans contenu_langues (fr), deck Unswipe fourni ou non. */
function mondeLivre(avecDeck: boolean): Record<string, Ligne[]> {
  return monde({
    contenus: [{ id: "c1", titre: "#pod", langue_source: "fr", compte_reference_id: null, structure_slides: [], livre: true }],
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: [
        { position: 1, media_id: "m-fr-1", texte_overlay: "", position_sophia: false },
        { position: 2, media_id: "m-fr-2", texte_overlay: "", position_sophia: true },
      ],
      slides_base: null,
      hashtags: "#livre #fr",
    }],
    contenu_langue_decks: avecDeck
      ? [{
        id: "d-pod",
        contenu_langue_id: "cl-fr",
        contenu_id: "c1",
        langue: "fr",
        variante: "unswipe",
        statut: "pret",
        slides: DECK_LIVRE_UNSWIPE,
        placement: { origine: "pod" },
        updated_at: new Date().toISOString(),
      }]
      : [],
  });
}

Deno.test("contenu livré avec deck Unswipe fourni : servi tel quel (media_id), sans Gemini ni écriture", async () => {
  for (const ignorerCache of [false, true]) {
    oublierSondeMultiApp();
    const ecritures: Ecriture[] = [];
    const { resultat, prompts } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(mondeLivre(true), ecritures), "c1", "fr", UNSWIPE, { ignorerCache })
    );
    assertEquals(resultat, { statut: "pret", slides: DECK_LIVRE_UNSWIPE, hashtags: "#livre #fr", cuit: false });
    assertEquals(prompts.length, 0);
    assertEquals(ecritures, []);
  }
});

Deno.test("contenu livré sans deck Unswipe : inéligible, aucune écriture (ni cache, ni ligne langue), sans Gemini", async () => {
  for (const [langue, ignorerCache] of [["fr", false], ["fr", true], ["de", false]] as const) {
    oublierSondeMultiApp();
    const ecritures: Ecriture[] = [];
    const tables = mondeLivre(false);
    const { resultat, prompts } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(tables, ecritures), "c1", langue, UNSWIPE, { ignorerCache })
    );
    assertEquals(resultat, { statut: "ineligible", raison: `contenu livré : pas de deck unswipe en ${langue}` });
    assertEquals(prompts.length, 0);
    assertEquals(ecritures, []);
    assertEquals(tables.contenu_langues.length, 1, "aucune ligne langue créée");
  }
});

Deno.test("contenu NON livré (livre: false) : chemin d'avant, cache prêt servi", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const deck = [...BASE_FR.slice(0, 3), slide(4, "3. l'appli Unswipe m'aide", true)];
  const tables = monde({
    contenus: [{ id: "c1", titre: "#digitaldetox", langue_source: "fr", compte_reference_id: null, structure_slides: [], livre: false }],
    contenu_langue_decks: [{
      contenu_langue_id: "cl-fr",
      variante: "unswipe",
      statut: "pret",
      slides: deck,
      updated_at: new Date().toISOString(),
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "pret", slides: deck, hashtags: "#fr1 #fr2 #fr3" });
  assertEquals(prompts.length, 0);
  assertEquals(ecritures, []);
});

// ---------------------------------------------------------------------------
// Angle de placement (label × application) : angle_placement.ts
// ---------------------------------------------------------------------------

const ANGLE = "insister sur le temps récupéré pour ses études";

/** Le prompt de placement parmi ceux reçus par la fausse API. */
const promptPlacement = (prompts: string[]) => prompts.find((p) => p.includes("Application à placer")) ?? "";

Deno.test("angle du label pour Unswipe : juste après le prompt maître, gardé dans le placement du deck", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    angles_placement: [
      { id: "a1", label_id: "l1", application_id: UNSWIPE.id, texte: `  ${ANGLE}\n`, statut: "actif" },
      { id: "a2", label_id: "l1", application_id: ID_SOPHIA, texte: "angle Sophia, jamais pour Unswipe", statut: "actif" },
      { id: "a3", label_id: "l1", application_id: UNSWIPE.id, texte: "angle en test, jamais la nuit", statut: "test" },
    ],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  const prompt = promptPlacement(prompts);
  assertStringIncludes(
    prompt,
    `Prompt maître Unswipe.\n\n--- CONSIGNE PROPRE À CE SLIDESHOW ---\n${ANGLE}\n`,
  );
  assert(prompt.indexOf("--- CONSIGNE PROPRE") < prompt.indexOf("--- DONNÉES ---"));
  assert(!prompt.includes("angle Sophia"), "l'angle d'une autre application ne fuit pas");
  assert(!prompt.includes("angle en test"), "un angle en test n'est jamais lu hors du test à blanc");
  const placement = tables.contenu_langue_decks[0].placement as Record<string, unknown>;
  assertEquals(placement.angle, ANGLE);
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("aucun angle pour cette application : prompt sans consigne, placement sans clé angle", async () => {
  oublierSondeMultiApp();
  for (const angles of [
    [],
    [{ id: "t", label_id: "l1", application_id: UNSWIPE.id, texte: "seulement en test", statut: "test" }],
    [{ id: "s", label_id: "l1", application_id: ID_SOPHIA, texte: "actif pour Sophia", statut: "actif" }],
  ]) {
    const angle = angles.map((a) => a.statut).join(",") || "aucun";
    const tables = monde({ angles_placement: angles });
    const { resultat, prompts } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE)
    );
    assertEquals(resultat.statut, "pret");
    const prompt = promptPlacement(prompts);
    assert(!prompt.includes("CONSIGNE PROPRE"), `angle ${JSON.stringify(angle)} : aucune consigne`);
    assertStringIncludes(prompt, "Prompt maître Unswipe.\n\n--- DONNÉES ---");
    const placement = tables.contenu_langue_decks[0].placement as Record<string, unknown>;
    assert(!("angle" in placement), "placement écrit comme avant l'angle");
  }
});

Deno.test("angle d'un label système : ignoré", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    contenu_labels: [{ contenu_id: "c1", label_id: "h", labels: { id: "h", slug: "hook", nom: "hook" } }],
    angles_placement: [{ id: "a", label_id: "h", application_id: UNSWIPE.id, texte: ANGLE, statut: "actif" }],
  });
  const { prompts } = await avecGemini(() => assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE));
  assert(!promptPlacement(prompts).includes("CONSIGNE PROPRE"));
});

Deno.test("angle actif d'un label qui ne sert plus l'application : ignoré (gardé en base)", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    // Contenu dans deux labels : l1 sert Unswipe, l2 ne la sert plus (angle gardé).
    contenu_labels: [
      { contenu_id: "c1", label_id: "l1", labels: { id: "l1", slug: "clean-girl", nom: "Clean Girl" } },
      { contenu_id: "c1", label_id: "l2", labels: { id: "l2", slug: "weird-alpha", nom: "Weird Alpha" } },
    ],
    label_applications: [{ label_id: "l1", application_id: UNSWIPE.id }, { label_id: "l2", application_id: ID_SOPHIA }],
    angles_placement: [
      { id: "a1", label_id: "l1", application_id: UNSWIPE.id, texte: ANGLE, statut: "actif" },
      { id: "a2", label_id: "l2", application_id: UNSWIPE.id, texte: "angle d'un label qui ne sert plus", statut: "actif" },
    ],
  });
  const { prompts } = await avecGemini(() => assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE));
  const prompt = promptPlacement(prompts);
  assert(prompt.includes(ANGLE), "l'angle du label qui sert est lu");
  assert(!prompt.includes("ne sert plus"), "l'angle du label qui ne sert plus ne l'est pas");
});

Deno.test("test à blanc : l'angle à essayer remplace l'angle actif, '' essaie sans angle", async () => {
  oublierSondeMultiApp();
  const enregistre = () =>
    monde({ angles_placement: [{ id: "a", label_id: "l1", application_id: UNSWIPE.id, texte: ANGLE, statut: "actif" }] });

  const brouillon = enregistre();
  const essai = await avecGemini(() =>
    assurerDeckApplication(fauxClient(brouillon, []), "c1", "fr", UNSWIPE, {
      ignorerCache: true,
      angleBrouillon: " montrer la fierté d'avoir tenu une semaine ",
    })
  );
  const prompt = promptPlacement(essai.prompts);
  assertStringIncludes(prompt, "--- CONSIGNE PROPRE À CE SLIDESHOW ---\nmontrer la fierté d'avoir tenu une semaine\n");
  assert(!prompt.includes(ANGLE), "l'angle enregistré n'est pas lu");
  assertEquals(
    (brouillon.contenu_langue_decks[0].placement as Record<string, unknown>).angle,
    "montrer la fierté d'avoir tenu une semaine",
  );

  const sansAngle = enregistre();
  const essaiVide = await avecGemini(() =>
    assurerDeckApplication(fauxClient(sansAngle, []), "c1", "fr", UNSWIPE, { ignorerCache: true, angleBrouillon: "" })
  );
  assert(!promptPlacement(essaiVide.prompts).includes("CONSIGNE PROPRE"));
});

Deno.test("lecture de l'angle en panne : deck préparé sans angle, rien ne casse", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    angles_placement: [{ id: "a", label_id: "l1", application_id: UNSWIPE.id, texte: ANGLE, statut: "actif" }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, [], { anglesEnPanne: true }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  assert(!promptPlacement(prompts).includes("CONSIGNE PROPRE"));
});

Deno.test("deck prêt en cache : un angle saisi après coup ne le recuit pas (prochaines préparations seulement)", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const deck = [...BASE_FR.slice(0, 3), slide(4, "3. l'appli Unswipe m'aide", true)];
  const tables = monde({
    angles_placement: [{ id: "a", label_id: "l1", application_id: UNSWIPE.id, texte: ANGLE, statut: "actif" }],
    contenu_langue_decks: [{
      contenu_langue_id: "cl-fr",
      variante: "unswipe",
      statut: "pret",
      slides: deck,
      updated_at: new Date().toISOString(),
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "pret", slides: deck, hashtags: "#fr1 #fr2 #fr3" });
  assertEquals(prompts.length, 0);
  assertEquals(ecritures, []);
});

Deno.test("angle imposé SANS ignorerCache (hors test à blanc) : ignoré, seul l'angle actif est lu", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    angles_placement: [
      { id: "a", label_id: "l1", application_id: UNSWIPE.id, texte: ANGLE, statut: "actif" },
      { id: "t", label_id: "l1", application_id: UNSWIPE.id, texte: "angle en test", statut: "test" },
    ],
  });
  const { prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE, { angleBrouillon: "angle en test" })
  );
  const prompt = promptPlacement(prompts);
  assertStringIncludes(prompt, ANGLE);
  assert(!prompt.includes("angle en test"), "un angle en test ne passe jamais hors du test à blanc");
});

// ---------------------------------------------------------------------------
// Image de la slide concurrente : jamais reprise (capture / logo du concurrent).
// ---------------------------------------------------------------------------

/** Structure d'un contenu importé : une image nettoyée par slide. */
const structureAvecImages = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ position: i + 1, media_id: `m${i + 1}` }));

Deno.test("slide concurrente imposée : marquée image_concurrente, placement imposeeConcurrente", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenus: [{
      id: "c1",
      titre: "#digitaldetox",
      langue_source: "fr",
      compte_reference_id: null,
      structure_slides: structureAvecImages(8),
    }],
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_OPAL,
      slides_base: null,
      hashtags: "#fr",
    }],
  });
  const { resultat } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(resultat.slides.filter((s) => s.image_concurrente).map((s) => s.position), [3]);
  const cache = tables.contenu_langue_decks[0];
  assertEquals((cache.placement as { imposeeConcurrente?: boolean }).imposeeConcurrente, true);
  assertEquals(
    (cache.slides as Array<{ position: number; image_concurrente?: boolean }>)
      .filter((s) => s.image_concurrente).map((s) => s.position),
    [3],
  );
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("slide Sophia imposée : aucune marque, son image reste reprise comme avant", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    contenus: [{
      id: "c1",
      titre: "#digitaldetox",
      langue_source: "fr",
      compte_reference_id: null,
      structure_slides: structureAvecImages(5),
    }],
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_POLLUEE,
      slides_base: null,
      hashtags: "#fr",
    }],
  });
  const { resultat } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(resultat.slides.filter((s) => s.position_sophia).map((s) => s.position), [3]);
  assert(resultat.slides.every((s) => !s.image_concurrente));
  assertEquals(
    (tables.contenu_langue_decks[0].placement as { imposeeConcurrente?: boolean }).imposeeConcurrente,
    false,
  );
});

Deno.test("slide concurrente sans autre image du contenu : inéligible, sans appel modèle", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    contenus: [{
      id: "c1",
      titre: "#digitaldetox",
      langue_source: "fr",
      compte_reference_id: null,
      // Seules la couverture et la slide concurrente ont une image.
      structure_slides: [{ position: 1, media_id: "m1" }, { position: 3, media_id: "m3" }],
    }],
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: BASE_OPAL,
      slides_base: null,
      hashtags: "#fr",
    }],
  });
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "ineligible");
  assertEquals(prompts.length, 0);
});

Deno.test("deck en cache d'avant la marque : slide concurrente retrouvée et marquée", async () => {
  oublierSondeMultiApp();
  const deck = BASE_OPAL.map((s) =>
    s.position === 3 ? slide(3, "2. l'appli Unswipe m'aide", true) : s
  );
  const avecCache = (slidesBase: SlideLangue[]) =>
    monde({
      contenus: [{
        id: "c1",
        titre: "#digitaldetox",
        langue_source: "fr",
        compte_reference_id: null,
        structure_slides: structureAvecImages(8),
      }],
      contenu_langues: [{
        id: "cl-fr",
        contenu_id: "c1",
        langue: "fr",
        slides: BASE_OPAL,
        slides_base: slidesBase,
        hashtags: "#fr",
      }],
      contenu_langue_decks: [{
        contenu_langue_id: "cl-fr",
        variante: "unswipe",
        statut: "pret",
        slides: deck,
        placement: { positionImposee: 3, chosenPosition: 3 },
        updated_at: new Date().toISOString(),
      }],
    });

  // Base qui cite le concurrent à la position imposée : marquée.
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(avecCache(BASE_OPAL), []), "c1", "fr", UNSWIPE)
  );
  assertEquals(prompts.length, 0);
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(resultat.slides.filter((s) => s.image_concurrente).map((s) => s.position), [3]);

  // Base dont la slide imposée était une slide Sophia : inchangé.
  oublierSondeMultiApp();
  const baseSophia = BASE_OPAL.map((s) =>
    s.position === 3 ? slide(3, "2. l'appli Sophia", true) : s
  );
  const sophia = await avecGemini(() =>
    assurerDeckApplication(fauxClient(avecCache(baseSophia), []), "c1", "fr", UNSWIPE)
  );
  assertEquals(sophia.resultat.statut, "pret");
  if (sophia.resultat.statut !== "pret") return;
  assertEquals(sophia.resultat.slides, deck);
});

Deno.test("positionImageNeutre / refusImageConcurrente : autre slide la plus proche, jamais la couverture", () => {
  const structure = structureAvecImages(5);
  assertEquals(positionImageNeutre(structure, 3), 2);
  assertEquals(positionImageNeutre(structure, 2), 3);
  assertEquals(positionImageNeutre(structure, 3, { exclues: new Set([2]) }), 4);
  assertEquals(positionImageNeutre(structure, 3, { utilisable: (id) => id === "m5" }), 5);
  assertEquals(positionImageNeutre([{ position: 1, media_id: "m1" }, { position: 2, media_id: "m2" }], 2), null);
  assertEquals(refusImageConcurrente(structure, 3), null);
  assertEquals(refusImageConcurrente([], 3), null, "aucune image stockée : rien à fuiter");
  assert(refusImageConcurrente([{ position: 1, media_id: "m1" }, { position: 3, media_id: "m3" }], 3));
  assertEquals(
    imposeeEstConcurrente({ positionImposee: 3, imposeeConcurrente: false }, BASE_OPAL, motifConcurrentApplication("unswipe")),
    false,
  );
  assertEquals(imposeeEstConcurrente({}, BASE_OPAL, motifConcurrentApplication("unswipe")), false);
  assertEquals(imposeeEstConcurrente({ positionImposee: 3 }, null, motifConcurrentApplication("unswipe")), true);
});

// ---------------------------------------------------------------------------
// Vidéo « fond + texte » (0951) : une seule slide, l'application va DANS le texte.
// ---------------------------------------------------------------------------

const ARTURA: ApplicationMoteur = {
  id: "00000000-0000-4000-8000-000000000005",
  slug: "artura",
  nom: "Artura",
  langues: null,
  actif: true,
};

const TEXTE_VIDEO_FR = "mon rêve est un peu niche\n\nme lever tôt pour étudier dans une bibliothèque calme";
const TEXTE_VIDEO_DE = "mein Traum ist ein bisschen nischig\n\nfrüh aufstehen, um in einer ruhigen Bibliothek zu lernen";
const PLACE_DE =
  "mein Traum ist ein bisschen nischig\n\nfrüh aufstehen, um in einer ruhigen Bibliothek zu lernen\n\nund abends ein Gemälde in der Artura-App";

function mondeVideo(texte = TEXTE_VIDEO_FR): Record<string, Ligne[]> {
  return monde({
    contenus: [{
      id: "c1",
      titre: "#study",
      langue_source: "fr",
      compte_reference_id: null,
      structure_slides: [{ position: 1, media_id: null }],
      creation_mode: "video",
    }],
    contenu_langues: [{
      id: "cl-fr",
      contenu_id: "c1",
      langue: "fr",
      slides: [slide(1, texte)],
      slides_base: null,
      hashtags: "#fr1 #fr2 #fr3",
    }],
    prompts: [{ cle: "placement_artura", contenu: "Prompt maître Artura." }],
    label_applications: [{ label_id: "l1", application_id: ARTURA.id }],
  });
}

/** Fausse API Gemini pour une vidéo : traduction d'un seul texte, placement dans le texte. */
async function avecGeminiVideo<T>(fn: () => Promise<T>): Promise<{ resultat: T; prompts: string[] }> {
  const vraiFetch = globalThis.fetch;
  const avaitCle = Deno.env.get("GEMINI_API_KEY");
  const prompts: string[] = [];
  Deno.env.set("GEMINI_API_KEY", avaitCle ?? "cle-de-test");
  globalThis.fetch = ((_url: string, init?: RequestInit) => {
    const prompt: string = JSON.parse(String(init?.body)).contents[0].parts[0].text;
    prompts.push(prompt);
    const texte = prompt.includes("UN SEUL TEXTE")
      ? JSON.stringify({ variants: ["Artura partout", PLACE_DE], best: 1 })
      : prompt.includes("Traduis chaque slide")
      ? JSON.stringify({ slides: [{ position: 1, translated: TEXTE_VIDEO_DE }], hashtags: "#lernen #fyp" })
      : JSON.stringify({ hashtags: "#a #b #c" });
    return Promise.resolve(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: texte }] } }] }), { status: 200 }),
    );
  }) as typeof fetch;
  try {
    return { resultat: await fn(), prompts };
  } finally {
    globalThis.fetch = vraiFetch;
    if (avaitCle === undefined) Deno.env.delete("GEMINI_API_KEY");
  }
}

Deno.test("vidéo : traduite dans slides_base, Artura glissée dans le texte, accroche intacte", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = mondeVideo();
  const { resultat, prompts } = await avecGeminiVideo(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", ARTURA)
  );
  assertEquals(resultat, {
    statut: "pret",
    slides: [slide(1, PLACE_DE, true)],
    hashtags: "#lernen #fyp",
    cuit: true,
  });
  // Jamais le placement des slideshows (aucune position permise sur une slide).
  assert(prompts.every((p) => !p.includes("chosen_position")));
  assert(prompts.some((p) => p.includes("UN SEUL TEXTE") && p.includes("Prompt maître Artura.")));
  aucuneEcritureDeSlides(ecritures);
  const ligneDe = tables.contenu_langues.find((l) => l.langue === "de");
  assertEquals(ligneDe?.slides_base, [slide(1, TEXTE_VIDEO_DE)]);
  const cache = tables.contenu_langue_decks[0];
  assertEquals(cache.statut, "pret");
  assertEquals((cache.placement as { mode: string }).mode, "texte_video");
});

Deno.test("vidéo : un texte qui cite Sophia n'est pas servi à Artura, sans payer le modèle", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = mondeVideo(`${TEXTE_VIDEO_FR}\n\navec l'appli Sophia`);
  const { resultat, prompts } = await avecGeminiVideo(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", ARTURA)
  );
  assertEquals(resultat, { statut: "ineligible", raison: "le texte cite Sophia", cuit: true });
  assertEquals(prompts.length, 0);
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("vidéo en cache : hashtags tirés de la base de la langue (la seule slide porte la pub)", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = mondeVideo();
  tables.contenu_langues.push({
    id: "cl-de",
    contenu_id: "c1",
    langue: "de",
    slides: [],
    slides_base: [slide(1, TEXTE_VIDEO_DE)],
    hashtags: null,
  });
  tables.contenu_langue_decks.push({
    contenu_langue_id: "cl-de",
    variante: "artura",
    statut: "pret",
    slides: [slide(1, PLACE_DE, true)],
    updated_at: new Date().toISOString(),
  });
  const { resultat, prompts } = await avecGeminiVideo(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "de", ARTURA)
  );
  assertEquals(resultat, { statut: "pret", slides: [slide(1, PLACE_DE, true)], hashtags: "#a #b #c" });
  assertEquals(prompts.length, 1);
  assertStringIncludes(prompts[0], "Bibliothek");
  assert(!prompts[0].includes("Artura"));
});

// ---------------------------------------------------------------------------
// 1078 : la slide de fin de l'application, cochée « remplacer » ou « ajouter ».
// ---------------------------------------------------------------------------

const FIN = { applicable: true, modele_id: "m-bol", variante: "telephone", media_id: "media-fin-fr", reference_url: "https://x/ref-bol.png" };

const lignesSansFin = (e: Ecriture[]) => e.filter((x) => x.table !== "rpc:fin_app_slide");

Deno.test("slide de fin : ajoutée après la dernière slide, écrite par le placement, avec l'image et l'exemple de la banque", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde();
  (tables.contenus[0] as Ligne).fin_app_choix = "remplacer";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures, { slideFin: FIN }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  // La base garde ses 4 slides (la dernière a été retirée au cochage, avant l'import), la 5e est la slide de fin.
  assertEquals(resultat.slides.map((s) => s.position), [1, 2, 3, 4, 5]);
  assertEquals(resultat.slides.slice(0, 4).map((s) => s.texte_overlay), BASE_FR.map((s) => s.texte_overlay));
  const fin = resultat.slides[4];
  assertEquals(fin.position_sophia, true);
  assertEquals(fin.fin_app, true);
  assertEquals(fin.media_id, "media-fin-fr");
  assertEquals(fin.reference_url, "https://x/ref-bol.png");
  assertStringIncludes(fin.texte_overlay ?? "", "Unswipe");
  assert(resultat.slides.slice(0, 4).every((s) => !s.position_sophia && !("media_id" in s)));
  const placement = prompts.find((p) => p.includes("Application à placer"))!;
  assertStringIncludes(placement, "La slide 5 est une slide AJOUTÉE après la dernière");
  // La RPC reçoit le contenu, l'application et la langue du deck.
  assertEquals(ecritures.find((e) => e.table === "rpc:fin_app_slide")?.valeurs, {
    p_contenu: "c1", p_application: UNSWIPE.id, p_langue: "fr",
  });
  // Le deck en cache garde la slide de fin et la trace de son modèle.
  const cache = tables.contenu_langue_decks.find((d) => d.variante === "unswipe")!;
  assertEquals((cache.placement as Ligne).slideFin, { modele_id: "m-bol", position: 5 });
  aucuneEcritureDeSlides(lignesSansFin(ecritures));
});

Deno.test("slide de fin : pas cochée « remplacer » ou « ajouter » → aucune RPC, deck d'avant", async () => {
  oublierSondeMultiApp();
  for (const choix of [null, "rien", "ecarter"]) {
    const ecritures: Ecriture[] = [];
    const tables = monde();
    (tables.contenus[0] as Ligne).fin_app_choix = choix;
    const { resultat } = await avecGemini(() =>
      assurerDeckApplication(fauxClient(tables, ecritures, { slideFin: FIN }), "c1", "fr", UNSWIPE)
    );
    assertEquals(resultat.statut, "pret");
    if (resultat.statut !== "pret") continue;
    assertEquals(resultat.slides.length, 4);
    assert(resultat.slides.every((s) => !s.fin_app));
    assert(!ecritures.some((e) => e.table === "rpc:fin_app_slide"));
  }
});

Deno.test("slide de fin : une autre slide fait encore une pub (concurrent) → inéligible, sans Gemini", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr", contenu_id: "c1", langue: "fr", hashtags: "#fr1", slides_base: null,
      slides: [...BASE_FR.slice(0, 3), slide(4, "3. j'utilise opal pour bloquer tiktok")],
    }],
  });
  (tables.contenus[0] as Ligne).fin_app_choix = "ajouter";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures, { slideFin: FIN }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: REFUS_FIN_DEUX_PUBS, cuit: true });
  assertEquals(prompts.length, 0);
});

Deno.test("slide de fin absente de la banque dans cette langue → échec sans cache ni cuisson", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde();
  (tables.contenus[0] as Ligne).fin_app_choix = "ajouter";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(
      fauxClient(tables, ecritures, { slideFin: { applicable: true, modele_id: "m-bol", erreur: "slide de fin absente en de" } }),
      "c1", "de", UNSWIPE,
    )
  );
  assertEquals(resultat, { statut: "echec", raison: "slide de fin absente en de", cuit: false });
  assertEquals(prompts.length, 0);
  assertEquals(lignesSansFin(ecritures), []);
});

Deno.test("slide de fin : un deck en cache sans elle est recuit ; avec elle, il suit l'image de la banque", async () => {
  oublierSondeMultiApp();
  const deckSansFin = [...BASE_FR.slice(0, 3), slide(4, "3. l'appli Unswipe m'aide", true)];
  const tables = monde({
    contenu_langue_decks: [{
      id: "d1", contenu_langue_id: "cl-fr", variante: "unswipe", statut: "pret", slides: deckSansFin,
      updated_at: new Date().toISOString(),
    }],
  });
  (tables.contenus[0] as Ligne).fin_app_choix = "ajouter";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, [], { slideFin: FIN }), "c1", "fr", UNSWIPE)
  );
  assert(prompts.some((p) => p.includes("Application à placer")), "recuit");
  assertEquals(resultat.statut === "pret" && resultat.slides.at(-1)?.fin_app, true);

  // Deck en cache AVEC la slide de fin : servi tel quel, l'image venant de la banque d'aujourd'hui.
  const deckAvecFin = poserSlideFin([...BASE_FR, slide(5, "une appli comme Unswipe m'aide", true)], 5, { ...FIN, variante: "telephone", media_id: "ancienne" });
  const tables2 = monde({
    contenu_langue_decks: [{
      id: "d2", contenu_langue_id: "cl-fr", variante: "unswipe", statut: "pret", slides: deckAvecFin,
      updated_at: new Date().toISOString(),
    }],
  });
  (tables2.contenus[0] as Ligne).fin_app_choix = "ajouter";
  const { resultat: r2, prompts: p2 } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables2, [], { slideFin: FIN }), "c1", "fr", UNSWIPE)
  );
  assertEquals(p2.length, 0);
  assertEquals(r2.statut === "pret" && r2.slides.at(-1)?.media_id, "media-fin-fr");
});

// ---------------------------------------------------------------------------
// 1084 : « remplacer la slide pub » — la slide de l'application prend SUR PLACE la slide pub repérée.
// ---------------------------------------------------------------------------

const BASE_PUB = [
  slide(1, "4 habitudes pour arrêter de scroller"),
  slide(2, "1. téléphone hors de la chambre"),
  slide(3, "2."),
  slide(4, "3. lecture avant de dormir"),
];

Deno.test("slide pub sur place : la slide 3 (juste « 2. » sur un écran) devient celle de l'application, avec la banque", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde({
    contenu_langues: [{ id: "cl-fr", contenu_id: "c1", langue: "fr", hashtags: "#fr1", slides_base: null, slides: BASE_PUB }],
  });
  (tables.contenus[0] as Ligne).fin_app_choix = "remplacer_pub";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures, { slideFin: { ...FIN, position: 3 } }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  // Rien d'ajouté : 4 slides, la 3e porte la pub et l'image de la banque, les autres sont intactes.
  assertEquals(resultat.slides.map((s) => s.position), [1, 2, 3, 4]);
  const pub = resultat.slides[2];
  assertEquals([pub.position_sophia, pub.fin_app, pub.media_id], [true, true, "media-fin-fr"]);
  assertStringIncludes(pub.texte_overlay ?? "", "Unswipe");
  for (const i of [0, 1, 3]) {
    assertEquals(resultat.slides[i].texte_overlay, BASE_PUB[i].texte_overlay);
    assert(!resultat.slides[i].fin_app && !resultat.slides[i].position_sophia);
  }
  const placement = prompts.find((p) => p.includes("Application à placer"))!;
  assertStringIncludes(placement, `Slide 3 : "2." (slide pub d'une autre appli ; sa nouvelle image : un plat`);
  assertStringIncludes(placement, "La slide 3 faisait la pub d'une autre appli");
  assertStringIncludes(placement, "choisis la slide 3 UNIQUEMENT");
  // Son texte n'était qu'un numéro : on garde le préfixe, la longueur ne sert pas de mesure.
  assertStringIncludes(placement, "son texte d'origine n'était qu'un numéro");
  assert(!placement.includes("AJOUTÉE après la dernière"));
  const cache = tables.contenu_langue_decks.find((d) => d.variante === "unswipe")!;
  assertEquals((cache.placement as Ligne).slideFin, { modele_id: "m-bol", position: 3 });
  aucuneEcritureDeSlides(lignesSansFin(ecritures));
});

Deno.test("slide pub sur place : la slide qui cite le concurrent est celle repérée → pas de refus « deux pubs »", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr", contenu_id: "c1", langue: "fr", hashtags: "#fr1", slides_base: null,
      slides: [...BASE_FR.slice(0, 3), slide(4, "3. j'utilise opal pour bloquer tiktok")],
    }],
  });
  (tables.contenus[0] as Ligne).fin_app_choix = "remplacer_pub";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, [], { slideFin: { ...FIN, position: 4 } }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(resultat.slides.length, 4);
  assertEquals(resultat.slides[3].fin_app, true);
  assert(resultat.slides.every((s) => !/opal/i.test(s.texte_overlay ?? "")));
  // Un vrai texte remplacé : même préfixe, même longueur à 20 % près.
  assertStringIncludes(prompts.find((p) => p.includes("Application à placer"))!, "à ±20 %");
});

Deno.test("slide pub sur place : une AUTRE slide cite encore un concurrent → inéligible, sans Gemini", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr", contenu_id: "c1", langue: "fr", hashtags: "#fr1", slides_base: null,
      slides: [...BASE_PUB.slice(0, 3), slide(4, "3. j'utilise opal pour bloquer tiktok")],
    }],
  });
  (tables.contenus[0] as Ligne).fin_app_choix = "remplacer_pub";
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, [], { slideFin: { ...FIN, position: 3 } }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: REFUS_FIN_DEUX_PUBS, cuit: true });
  assertEquals(prompts.length, 0);
});

Deno.test("slide pub sur place : position absente de la base → inéligible ; sans slide pub repérée → deck d'avant", async () => {
  oublierSondeMultiApp();
  const tables = monde();
  (tables.contenus[0] as Ligne).fin_app_choix = "remplacer_pub";
  const { resultat } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, [], { slideFin: { ...FIN, position: 9 } }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: "slide pub repérée absente de la base", cuit: true });

  // fin_app_slide rend « pas applicable » (aucune slide pub repérée) : placement normal, sans slide de banque.
  const tables2 = monde();
  (tables2.contenus[0] as Ligne).fin_app_choix = "remplacer_pub";
  const ecritures: Ecriture[] = [];
  const { resultat: r2 } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables2, ecritures, { slideFin: { applicable: false } }), "c1", "fr", UNSWIPE)
  );
  assertEquals(r2.statut, "pret");
  assert(r2.statut === "pret" && r2.slides.every((s) => !s.fin_app));
  assert(ecritures.some((e) => e.table === "rpc:fin_app_slide"), "la RPC est bien lue pour remplacer_pub");
});

Deno.test("finCoherente : la slide de fin du cache doit être à la place de la slide pub repérée", () => {
  const fin = { modele_id: "m", variante: "telephone" as const, media_id: "x", reference_url: null };
  const avecFinA = (p: number) => poserSlideFin(BASE_FR, p, fin);
  assertEquals(finCoherente(BASE_FR, null), true);
  assertEquals(finCoherente(avecFinA(4), null), false);
  assertEquals(finCoherente(BASE_FR, fin), false);
  assertEquals(finCoherente(avecFinA(4), fin), true);
  assertEquals(finCoherente(avecFinA(4), { ...fin, position: 4 }), true);
  assertEquals(finCoherente(avecFinA(4), { ...fin, position: 3 }), false);
});

// 11/12 : la slide promo lue à l'import (sticker pub) garde son texte ; c'est la position imposée du placement.
const structurePromo = (n: number, promo: number) =>
  structureAvecImages(n).map((s) => (s.position === promo ? { ...s, sticker_pub: true } : s));

Deno.test("positionPub : concurrent, sinon Sophia, sinon slide promo ; deux emplacements différents → refus", () => {
  assertEquals(positionPub(undefined, undefined, 4), { position: 4, concurrente: false });
  assertEquals(positionPub(3, undefined, undefined), { position: 3, concurrente: true });
  // La slide promo qui cite aussi le concurrent : son image a déjà été remplacée à l'import, elle reste reprise.
  assertEquals(positionPub(4, undefined, 4), { position: 4, concurrente: false });
  assertEquals(positionPub(undefined, 4, 4), { position: 4, concurrente: false });
  assertEquals(positionPub(3, undefined, 4), { refus: "une slide promo (sticker) et une autre slide de pub" });
  assertEquals(positionPub(undefined, 2, 4), { refus: "une slide promo (sticker) et une autre slide de pub" });
  assertEquals(positionPub(undefined, undefined, undefined), { position: undefined, concurrente: false });
});

Deno.test("slide promo (sticker) : position imposée du placement, son image (photo du label) reste reprise", async () => {
  oublierSondeMultiApp();
  const ecritures: Ecriture[] = [];
  const tables = monde();
  (tables.contenus[0] as Ligne).structure_slides = structurePromo(4, 4);
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, ecritures), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat.statut, "pret");
  if (resultat.statut !== "pret") return;
  assertEquals(resultat.slides.filter((s) => s.position_sophia).map((s) => s.position), [4]);
  assert(resultat.slides.every((s) => !s.image_concurrente));
  assertStringIncludes(promptPlacement(prompts), "UNIQUEMENT");
  const cache = tables.contenu_langue_decks[0];
  assertEquals((cache.placement as Ligne).positionImposee, 4);
  assertEquals((cache.placement as Ligne).imposeeConcurrente, false);
  aucuneEcritureDeSlides(ecritures);
});

Deno.test("slide promo (sticker) ET une autre slide qui cite un concurrent : inéligible (deux pubs), sans Gemini", async () => {
  oublierSondeMultiApp();
  const tables = monde({
    contenu_langues: [{
      id: "cl-fr", contenu_id: "c1", langue: "fr", hashtags: "#fr1", slides_base: null,
      slides: [...BASE_FR.slice(0, 3), slide(4, "3. j'utilise opal pour bloquer tiktok")],
    }],
  });
  (tables.contenus[0] as Ligne).structure_slides = structurePromo(4, 3);
  const { resultat, prompts } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, []), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: "une slide promo (sticker) et une autre slide de pub", cuit: true });
  assertEquals(prompts.length, 0);
});

Deno.test("slide promo (sticker) avec « ajouter » : deux pubs, inéligible ; avec « remplacer la slide pub », c'est elle", async () => {
  oublierSondeMultiApp();
  const tables = monde();
  (tables.contenus[0] as Ligne).structure_slides = structurePromo(4, 3);
  (tables.contenus[0] as Ligne).fin_app_choix = "ajouter";
  const { resultat } = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables, [], { slideFin: FIN }), "c1", "fr", UNSWIPE)
  );
  assertEquals(resultat, { statut: "ineligible", raison: REFUS_FIN_DEUX_PUBS, cuit: true });

  // Le repérage a fait passer le post en « remplacer la slide pub » sur la slide promo : la banque y prend place.
  oublierSondeMultiApp();
  const tables2 = monde({
    contenu_langues: [{ id: "cl-fr", contenu_id: "c1", langue: "fr", hashtags: "#fr1", slides_base: null, slides: BASE_PUB }],
  });
  (tables2.contenus[0] as Ligne).structure_slides = structurePromo(4, 3);
  (tables2.contenus[0] as Ligne).fin_app_choix = "remplacer_pub";
  const r2 = await avecGemini(() =>
    assurerDeckApplication(fauxClient(tables2, [], { slideFin: { ...FIN, position: 3 } }), "c1", "fr", UNSWIPE)
  );
  assertEquals(r2.resultat.statut, "pret");
  if (r2.resultat.statut !== "pret") return;
  assertEquals(r2.resultat.slides.length, 4);
  assertEquals([r2.resultat.slides[2].fin_app, r2.resultat.slides[2].media_id], [true, "media-fin-fr"]);
});
