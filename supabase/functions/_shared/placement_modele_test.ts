/**
 * Prompt de placement « modèle » (placement_modele.ts) : repères remplis, rien
 * d'autre envoyé, une seule slide lue, garde-fous et positions d'`integrateSophia`.
 */
import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import { integrateSophia } from "./gemini.ts";
import {
  construirePromptModelePlacement,
  estModelePlacement,
  lireReponseModelePlacement,
  SANS_ANGLE,
} from "./placement_modele.ts";

const MODELE = `La slide est en {langue}.

POUR CE SLIDESHOW :
{angle}

Le slideshow (slide 1 = couverture) :
{deck}

Remplace UNE des slides {autorisees} (jamais la couverture).

Réponds UNIQUEMENT en JSON, sans bloc de code : {"position": <numéro>, "slide": "<texte>"}`;

const SLIDES = [
  { position: 1, text: "5 habits that changed my life" },
  { position: 2, text: "1. i read 10 pages a day" },
  { position: 3, text: "2. i walk 30 minutes" },
  { position: 4, text: "3. phone off at 9pm" },
  { position: 5, text: "4. i learn one new thing every morning" },
  { position: 6, text: "5. i sleep 8 hours" },
];

/** Appelle `integrateSophia` avec un Gemini simulé ; rend les prompts envoyés et le résultat. */
async function placer(
  reponses: unknown[],
  entree: { masterPrompt?: string; langue?: string; angle?: string; positionImposee?: number } = {},
) {
  const vraiFetch = globalThis.fetch;
  const vraiTimeout = globalThis.setTimeout;
  const avaitCle = Deno.env.get("GEMINI_API_KEY");
  Deno.env.set("GEMINI_API_KEY", avaitCle ?? "cle-de-test");
  const prompts: string[] = [];
  let i = 0;
  globalThis.fetch = ((_url: string, init?: RequestInit) => {
    prompts.push(JSON.parse(String(init?.body)).contents[0].parts[0].text);
    const r = reponses[Math.min(i++, reponses.length - 1)];
    const texte = typeof r === "string" ? r : JSON.stringify(r);
    return Promise.resolve(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: texte }] } }] }), { status: 200 }),
    );
  }) as typeof fetch;
  // Les reprises attendent 1,5 s, 3 s… : pas dans un test.
  globalThis.setTimeout = ((f: () => void) => vraiTimeout(f, 0)) as typeof setTimeout;
  try {
    const resultat = await integrateSophia({
      masterPrompt: entree.masterPrompt ?? MODELE,
      corrections: [{ original_text: "télécharge Sophia", corrected_text: "une appli comme Sophia" }],
      slides: SLIDES,
      caption: "my habits #routine",
      langue: entree.langue ?? "en",
      ...(entree.angle === undefined ? {} : { angle: entree.angle }),
      ...(entree.positionImposee === undefined ? {} : { positionImposee: entree.positionImposee }),
    });
    return { prompts, resultat };
  } finally {
    globalThis.fetch = vraiFetch;
    globalThis.setTimeout = vraiTimeout;
    if (avaitCle === undefined) Deno.env.delete("GEMINI_API_KEY");
  }
}

Deno.test("estModelePlacement : seul {deck} fait passer en mode modèle", () => {
  assert(estModelePlacement(MODELE));
  assert(!estModelePlacement("Tu es le rédacteur des slides Sophia."));
  assert(!estModelePlacement(""));
});

Deno.test("construirePromptModelePlacement : repères remplis en un passage, le JSON de sortie intact", () => {
  const p = construirePromptModelePlacement(MODELE + "\n{legende}\n{corrections}", {
    langue: "anglais",
    angle: "  smart girl  ",
    deck: 'Slide 2 : "texte qui cite {angle} tel quel"',
    autorisees: "4, 5, 6",
    legende: "",
    corrections: "",
  });
  assertStringIncludes(p, "La slide est en anglais.");
  assertStringIncludes(p, "POUR CE SLIDESHOW :\nsmart girl\n");
  assertStringIncludes(p, 'Slide 2 : "texte qui cite {angle} tel quel"');
  assertStringIncludes(p, "Remplace UNE des slides 4, 5, 6 (jamais la couverture).");
  assertStringIncludes(p, '{"position": <numéro>, "slide": "<texte>"}');
  assert(p.endsWith("\n(aucune)\n(aucune)"));
});

Deno.test("construirePromptModelePlacement : sans angle, un texte neutre", () => {
  const p = construirePromptModelePlacement(MODELE, {
    langue: "français", angle: " ", deck: "", autorisees: "2", legende: "", corrections: "",
  });
  assertStringIncludes(p, `POUR CE SLIDESHOW :\n${SANS_ANGLE}\n`);
});

Deno.test("lireReponseModelePlacement : JSON nu ou en bloc de code ; illisible ou vide = null", () => {
  assertEquals(lireReponseModelePlacement('{"position": 5, "slide": " 4. the Sophia app "}'), {
    position: 5,
    slide: "4. the Sophia app",
  });
  assertEquals(lireReponseModelePlacement('```json\n{"position": 4, "slide": "x"}\n```'), { position: 4, slide: "x" });
  assertEquals(lireReponseModelePlacement('{"position": 4, "slide": "  "}'), null);
  assertEquals(lireReponseModelePlacement("pas du json"), null);
});

Deno.test("integrateSophia, modèle : le prompt est le modèle rempli, sans le texte fixe du code", async () => {
  const { prompts, resultat } = await placer([{ position: 5, slide: "4. i do one lesson on the Sophia app" }], {
    angle: "smart girl",
  });
  assertEquals(prompts.length, 1);
  assertEquals(
    prompts[0],
    construirePromptModelePlacement(MODELE, {
      langue: "anglais",
      angle: "smart girl",
      deck: SLIDES.map((s) => `Slide ${s.position} : "${s.text}"`).join("\n"),
      autorisees: "4, 5, 6",
      legende: "my habits #routine",
      corrections: "",
    }),
  );
  for (const fixe of ["LANGUE DE SORTIE", "micro-apprentissage", "3 variantes", "--- SORTIE ---", "CONSIGNE PROPRE"]) {
    assert(!prompts[0].includes(fixe), fixe);
  }
  assertEquals(resultat, {
    chosenPosition: 5,
    mode: "",
    variants: ["4. i do one lesson on the Sophia app"],
    bestIndex: 0,
  });
});

Deno.test("integrateSophia, modèle : position hors zone ramenée sur la dernière permise, position imposée respectée", async () => {
  const horsZone = await placer([{ position: 2, slide: "1. the Sophia app" }]);
  assertEquals(horsZone.resultat?.chosenPosition, 6);
  const imposee = await placer([{ position: 6, slide: "1. the Sophia app" }], { positionImposee: 3 });
  assertStringIncludes(imposee.prompts[0], "Remplace UNE des slides 3 (jamais la couverture).");
  assertEquals(imposee.resultat?.chosenPosition, 3);
});

Deno.test("integrateSophia, modèle : réponse illisible ou « l'appli » hors français = nouvel essai", async () => {
  const { prompts, resultat } = await placer([
    "pas du json",
    { position: 5, slide: "4. l'appli Sophia" },
    { position: 5, slide: "4. the Sophia app" },
  ]);
  assertEquals(prompts.length, 3);
  assertEquals(resultat?.variants, ["4. the Sophia app"]);
});

Deno.test("integrateSophia, modèle : quatre échecs = null", async () => {
  const { prompts, resultat } = await placer(["pas du json"]);
  assertEquals(prompts.length, 4);
  assertEquals(resultat, null);
});

Deno.test("integrateSophia : prompt maître sans {deck} = ancien format (3 variantes)", async () => {
  const { prompts, resultat } = await placer(
    [{ chosen_position: 5, mode: "confession", variants: ["4. a", "4. b"], best: 1 }],
    { masterPrompt: "Prompt maître à règles." },
  );
  assertStringIncludes(prompts[0], "LANGUE DE SORTIE : ANGLAIS.");
  assertStringIncludes(prompts[0], "Écris 3 variantes");
  assertEquals(resultat, { chosenPosition: 5, mode: "confession", variants: ["4. a", "4. b"], bestIndex: 1 });
});
