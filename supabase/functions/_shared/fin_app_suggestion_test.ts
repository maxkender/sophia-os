import { assert, assertEquals, assertRejects, assertStringIncludes } from "jsr:@std/assert@1";

import {
  descriptionApplication, lireSuggestionFin, type PostASuggerer, PROMPT_SUGGESTION_FIN, promptSuggestionFin, slidesMontrees,
  suggererFin, traiterSuggestionsFin,
} from "./fin_app_suggestion.ts";
import type { Part } from "./gemini.ts";

const slides = (n: number) => Array.from({ length: n }, (_, i) => ({ position: i + 1, url: `https://x/brut/${i + 1}.jpg` }));
const post = (id: string, n = 6): PostASuggerer => ({
  id, titre: "healthy meal inspo", labels: ["food_girl_carbs"], application: { id: "app", nom: "Calyra", slug: "calyra" },
  slides: slides(n),
});
const image = (url: string): Promise<Part> => Promise.resolve({ inline_data: { mime_type: "image/jpeg", data: url } });
const repondre = (texte: string) => (_: Part[]) => Promise.resolve([{ text: texte }] as Part[]);

Deno.test("lit la réponse du modèle, même entourée de texte ou accentuée", () => {
  assertEquals(lireSuggestionFin('{"choix":"remplacer","raison":"pub HealthMeter"}'), { choix: "remplacer", raison: "pub HealthMeter" });
  // 11/12 : la pub au milieu du diaporama.
  assertEquals(lireSuggestionFin('{"choix":"remplacer_pub","raison":"slide 4 : capture d\'une appli"}'), {
    choix: "remplacer_pub",
    raison: "slide 4 : capture d'une appli",
  });
  assertEquals(lireSuggestionFin('{"choix":"Remplacer pub","raison":"x"}')?.choix, "remplacer_pub");
  assertEquals(lireSuggestionFin('```json\n{"choix": "Écarter", "raison": "parfums"}\n```'), { choix: "ecarter", raison: "parfums" });
  assertEquals(lireSuggestionFin('{"choix":"supprimer"}'), null);
  assertEquals(lireSuggestionFin("je ne sais pas"), null);
  assertEquals(lireSuggestionFin('{"choix":'), null);
});

Deno.test("montre toutes les slides jusqu'à 8, sinon les 2 premières et les 6 dernières", () => {
  assertEquals(slidesMontrees(slides(8)).map((s) => s.position), [1, 2, 3, 4, 5, 6, 7, 8]);
  assertEquals(slidesMontrees(slides(12)).map((s) => s.position), [1, 2, 7, 8, 9, 10, 11, 12]);
  assertEquals(slidesMontrees([{ position: 2, url: null }, { position: 1, url: "u" }]).map((s) => s.position), [1]);
});

Deno.test("la consigne nomme l'application et le label, puis la légende et le format", () => {
  const p = promptSuggestionFin(PROMPT_SUGGESTION_FIN, {
    application: "Calyra", label: "food_girl_carbs", description: "Calyra compte les calories.", legende: "iced coffee recipes",
  });
  assertStringIncludes(p, "label « food_girl_carbs »");
  assertStringIncludes(p, "la slide de Calyra");
  assertStringIncludes(p, "Calyra compte les calories.");
  assertStringIncludes(p, "Légende du TikTok : « iced coffee recipes »");
  assert(p.trim().endsWith("pourquoi le sujet ne colle pas\"}"));
  assert(!p.includes("{application}"));
  assertEquals(descriptionApplication("Premier paragraphe.\n\nDeuxième."), "Premier paragraphe.");
});

Deno.test("regarde les slides et marque la dernière", async () => {
  let vu: Part[] = [];
  const s = await suggererFin(post("c1", 3), "consigne", {
    image,
    modele: (parts) => { vu = parts; return repondre('{"choix":"ajouter","raison":"un plat"}')(parts); },
  });
  assertEquals(s, { choix: "ajouter", raison: "un plat" });
  assertEquals(vu.filter((p) => p.text).map((p) => p.text), ["consigne", "Slide 1 sur 3", "Slide 2 sur 3", "Slide 3 sur 3 (DERNIÈRE)"]);
});

Deno.test("une slide du milieu illisible est signalée ; la dernière fait échouer", async () => {
  let vu: Part[] = [];
  await suggererFin(post("c1", 3), "consigne", {
    image: (url) => url.endsWith("/2.jpg") ? Promise.reject(new Error("404")) : image(url),
    modele: (parts) => { vu = parts; return repondre('{"choix":"rien","raison":"ok"}')(parts); },
  });
  assert(vu.some((p) => p.text === "Slide 2 sur 3 : image indisponible"));
  await assertRejects(
    () => suggererFin(post("c1", 3), "consigne", { image: (url) => url.endsWith("/3.jpg") ? Promise.reject(new Error("404")) : image(url), modele: repondre("{}") }),
    Error,
    "dernière slide illisible",
  );
  await assertRejects(() => suggererFin(post("c1", 3), "consigne", { image, modele: repondre("bof") }), Error, "réponse illisible");
});

Deno.test("un passage : note chaque suggestion, et l'échec d'un post sans bloquer les autres", async () => {
  const appels: { fn: string; args: Record<string, unknown> }[] = [];
  const echecs: Record<string, unknown>[] = [];
  const supabase = {
    rpc: (fn: string, args: Record<string, unknown>) => {
      appels.push({ fn, args });
      if (fn === "fin_app_suggestions_prendre") return Promise.resolve({ data: [post("c1"), post("c2")], error: null });
      return Promise.resolve({ data: { ok: true, choix: args.p_choix }, error: null });
    },
    from: (table: string) => {
      if (table === "prompts") {
        const q = { select: () => q, eq: () => q, maybeSingle: () => Promise.resolve({ data: null, error: null }) };
        return q;
      }
      return {
        update: (v: Record<string, unknown>) => ({ eq: (_c: string, id: string) => ({ is: () => { echecs.push({ id, ...v }); return Promise.resolve({ error: null }); } }) }),
      };
    },
  };
  const bilan = await traiterSuggestionsFin(supabase as never, {
    image: (url) => url.includes("c2") ? image(url) : image(url),
    modele: (parts) => {
      const legende = parts[0]?.text ?? "";
      return Promise.resolve([{ text: appels.filter((a) => a.fn === "contenu_fin_suggerer").length === 0 && legende ? '{"choix":"remplacer","raison":"pub"}' : "illisible" }]);
    },
  }, 2);
  assertEquals(bilan.pris, 2);
  assertEquals(bilan.faits + bilan.echecs, 2);
  assertEquals(appels[0], { fn: "fin_app_suggestions_prendre", args: { p_n: 2 } });
  const notees = appels.filter((a) => a.fn === "contenu_fin_suggerer");
  assertEquals(notees.length, bilan.faits);
  for (const n of notees) assertEquals(Object.keys(n.args).sort(), ["p_choix", "p_contenu", "p_raison"]);
  assertEquals(echecs.length, bilan.echecs);
  for (const e of echecs) assertStringIncludes(String(e.fin_app_suggestion_raison), "échec : ");
});

Deno.test("rien à prendre : aucun appel au modèle", async () => {
  let modele = 0;
  const supabase = { rpc: () => Promise.resolve({ data: [], error: null }) };
  const bilan = await traiterSuggestionsFin(supabase as never, { image, modele: (p) => { modele += 1; return repondre("{}")(p); } });
  assertEquals(bilan, { pris: 0, faits: 0, echecs: 0, details: [] });
  assertEquals(modele, 0);
});
