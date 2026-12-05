/**
 * Deck SOPHIA d'une vidéo « fond + texte » (0951) : une seule slide.
 *
 * Le placement des slideshows n'a aucune position permise sur un deck d'une
 * slide (jamais la slide 1) ; il retombait sur `placementParDefaut`, qui
 * ÉCRASAIT le texte de la vidéo par une pub Sophia. Ici : Sophia glissée dans
 * le texte, l'accroche intacte, et jamais de repli.
 */

import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1";

import { oublierSondeMultiApp } from "./applications_moteur.ts";
import { assurerDeckPourLangue, type SlideLangue } from "./import_contenu.ts";

type Ligne = Record<string, unknown>;

/** Faux PostgREST en mémoire : ce que le chemin Sophia utilise, rien de plus. */
function fauxClient(tables: Record<string, Ligne[]>) {
  const from = (table: string) => {
    const filtres: Array<(l: Ligne) => boolean> = [];
    let op: "select" | "insert" | "update" = "select";
    let valeurs: Ligne = {};
    let mode: "liste" | "un" | "unOuRien" = "liste";
    const lignes = () => (tables[table] ??= []);
    const executer = () => {
      let resultat: Ligne[];
      if (op === "insert") {
        const ligne = { id: crypto.randomUUID(), ...valeurs };
        lignes().push(ligne);
        resultat = [ligne];
      } else {
        resultat = lignes().filter((l) => filtres.every((f) => f(l)));
        if (op === "update") for (const l of resultat) Object.assign(l, valeurs);
      }
      if (mode === "un") {
        return resultat[0] ? { data: resultat[0], error: null } : { data: null, error: { message: "0 ligne" } };
      }
      if (mode === "unOuRien") return { data: resultat[0] ?? null, error: null };
      return { data: resultat, error: null };
    };
    const maillon = {
      select: () => maillon,
      eq: (c: string, v: unknown) => {
        filtres.push((l) => l[c] === v);
        return maillon;
      },
      in: (c: string, v: unknown[]) => {
        filtres.push((l) => v.includes(l[c]));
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
      single: () => {
        mode = "un";
        return maillon;
      },
      maybeSingle: () => {
        mode = "unOuRien";
        return maillon;
      },
      then: (ok?: (v: unknown) => unknown, ko?: (r: unknown) => unknown) =>
        Promise.resolve(executer()).then(ok, ko),
    };
    return maillon;
  };
  const rpc = () => Promise.resolve({ data: null, error: null });
  // deno-lint-ignore no-explicit-any
  return { from, rpc } as any;
}

const TEXTE = "my dream is a little niche\n\nwaking up early to study in a quiet library";
const PLACE = `${TEXTE}\n\nwith a coffee and the Sophia app`;

function monde(texte: string): Record<string, Ligne[]> {
  return {
    contenus: [{
      id: "c1",
      titre: "#study",
      langue_source: "en",
      compte_reference_id: null,
      structure_slides: [{ position: 1, media_id: null }],
      pod: null,
      creation_mode: "video",
      livre: false,
    }],
    contenu_langues: [{
      id: "cl-en",
      contenu_id: "c1",
      langue: "en",
      slides: [{ position: 1, texte_overlay: texte, position_sophia: false }],
      slides_base: null,
      hashtags: "#study #fyp",
    }],
    prompts: [{ cle: "placement_sophia", contenu: "Prompt maître Sophia." }],
    contenu_labels: [],
    label_applications: [],
  };
}

async function avecGemini<T>(fn: () => Promise<T>): Promise<{ resultat: T; prompts: string[] }> {
  const vraiFetch = globalThis.fetch;
  const avaitCle = Deno.env.get("GEMINI_API_KEY");
  const prompts: string[] = [];
  Deno.env.set("GEMINI_API_KEY", avaitCle ?? "cle-de-test");
  globalThis.fetch = ((_url: string, init?: RequestInit) => {
    const prompt: string = JSON.parse(String(init?.body)).contents[0].parts[0].text;
    prompts.push(prompt);
    const texte = JSON.stringify({ variants: [PLACE], best: 0 });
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

Deno.test("vidéo, langue source : Sophia glissée dans le texte, base brute mise à l'abri", async () => {
  oublierSondeMultiApp();
  const tables = monde(TEXTE);
  const { resultat, prompts } = await avecGemini(() => assurerDeckPourLangue(fauxClient(tables), "c1", "en"));
  const attendu: SlideLangue[] = [{ position: 1, texte_overlay: PLACE, position_sophia: true }];
  assertEquals(resultat, { slides: attendu, hashtags: "#study #fyp" });
  assertEquals(prompts.length, 1);
  assert(prompts[0].includes("UN SEUL TEXTE") && prompts[0].includes("Prompt maître Sophia."));
  assert(!prompts[0].includes("chosen_position"));
  const ligne = tables.contenu_langues[0];
  assertEquals(ligne.slides_base, [{ position: 1, texte_overlay: TEXTE, position_sophia: false }]);
});

Deno.test("vidéo : placement impossible = erreur, jamais le texte de repli à la place du texte", async () => {
  oublierSondeMultiApp();
  const texte = "the Sophia app saved my year\n\nwaking up early to study";
  const tables = monde(texte);
  const { prompts } = await avecGemini(() =>
    assertRejects(() => assurerDeckPourLangue(fauxClient(tables), "c1", "en"), Error, "Sophia non placée")
  );
  assertEquals(prompts.length, 0);
  assertEquals(tables.contenu_langues[0].slides, [{ position: 1, texte_overlay: texte, position_sophia: false }]);
});
