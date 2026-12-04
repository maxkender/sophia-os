import { assertEquals, assertThrows } from "jsr:@std/assert@1";

import {
  cheminFourniValide,
  cheminSource,
  classerParDescription,
  corpsCompose,
  dureePlanMs,
  dureeTotaleMs,
  langueVideo,
  lireExtractionVideo,
  nbPlansConseille,
  planMontage,
  requeteDepuisExtraction,
  scoreDescription,
  termesRecherche,
  texteDepuisExtraction,
  urlImageCadree,
  videoUrlFal,
} from "./videos_logique.ts";

// La réponse réelle de Gemini sur la vidéo de référence (@sfia.yrl, 04/12).
const REPONSE_REFERENCE = `{
  "textes": [
    {
      "texte": "Mon rêve un peu niche, c'est d'être\\ntellement cultivé en sociologie, politique,\\nhistoire, philosophie, géopolitique,\\nlittérature et religion afin que je puisse\\ncomprendre tout ce qui se passe dans le\\nmonde et débattre avec n'importe qui\\nsans jamais être à court d'arguments",
      "debut_s": 0.0,
      "fin_s": 11.9
    }
  ],
  "nb_plans": 12,
  "duree_plan_s": 1.0,
  "ambiance": "A cozy, studious montage showcasing warm-lit desk setups, books, notebooks, and late-night study sessions.",
  "mots_cles": ["studying", "study aesthetic", "desk setup", "books and notes", "late night study", "reading"]
}`;

Deno.test("lecture Gemini : la vidéo de référence", () => {
  const e = lireExtractionVideo(REPONSE_REFERENCE);
  assertEquals(e.textes.length, 1);
  assertEquals(e.textes[0]!.texte.split("\n")[0], "Mon rêve un peu niche, c'est d'être");
  assertEquals(e.textes[0]!.fin_s, 11.9);
  assertEquals(e.nb_plans, 12);
  assertEquals(e.duree_plan_s, 1);
  assertEquals(e.mots_cles.length, 6);
  assertEquals(texteDepuisExtraction(e).endsWith("sans jamais être à court d'arguments"), true);
  assertEquals(requeteDepuisExtraction(e).startsWith("studying, study aesthetic"), true);
});

Deno.test("lecture Gemini : bloc ```json, textes vides écartés, nombres en texte", () => {
  const e = lireExtractionVideo(
    '```json\n{"textes":[{"texte":"  "},{"texte":"un","debut_s":"0,5"},{"texte":"deux"}],"nb_plans":"7.4","duree_plan_s":0,"mots_cles":[]}\n```',
  );
  assertEquals(e.textes.map((t) => t.texte), ["un", "deux"]);
  assertEquals(e.textes[0]!.debut_s, 0.5);
  assertEquals(e.nb_plans, 7);
  assertEquals(e.duree_plan_s, null);
  assertEquals(texteDepuisExtraction(e), "un\n\ndeux");
  assertEquals(requeteDepuisExtraction({ ...e, ambiance: "cozy desk" }), "cozy desk");
});

Deno.test("lecture Gemini : pas de JSON → erreur claire", () => {
  assertThrows(() => lireExtractionVideo("Je ne vois pas de texte."), Error, "pas de JSON");
  assertThrows(() => lireExtractionVideo("{ pas du json }"), Error, "JSON illisible");
});

Deno.test("rythme : durée d'un plan bornée, nombre de plans", () => {
  assertEquals(dureePlanMs(null), 1000);
  assertEquals(dureePlanMs({ duree_plan_s: 0.1 }), 300);
  assertEquals(dureePlanMs({ duree_plan_s: 1.5 }), 1500);
  assertEquals(dureePlanMs({ duree_plan_s: 60 }), 5000);
  assertEquals(nbPlansConseille({ nb_plans: 12, duree_plan_s: 1 }, 11_875), 12);
  assertEquals(nbPlansConseille({ nb_plans: null, duree_plan_s: 1.5 }, 15_000), 10);
  assertEquals(nbPlansConseille({ nb_plans: 300, duree_plan_s: 1 }, null), 40);
  assertEquals(nbPlansConseille(null, null), 12);
});

Deno.test("recherche : termes sans accents ni mots vides, préfixe de mot", () => {
  assertEquals(termesRecherche("Late-night study, desk setup, aesthetic, Études"), ["late", "night", "study", "desk", "setup", "etudes"]);
  assertEquals(scoreDescription("A girl studying at night under a desk lamp", ["study", "night", "desk"]), 3);
  // « desk » ne doit pas trouver « deskless » au milieu d'un mot… mais au début, si.
  assertEquals(scoreDescription("undesked room", ["desk"]), 0);
  assertEquals(scoreDescription(null, ["desk"]), 0);
  const classees = classerParDescription(
    [
      { id: "a", caption: "a cat on a sofa" },
      { id: "b", caption: "desk at night" },
      { id: "c", caption: "late night study desk with lamp" },
      { id: "d", caption: "night city" },
    ],
    ["late", "night", "study", "desk"],
  );
  assertEquals(classees.map((c) => [c.id, c.score]), [["c", 4], ["b", 2], ["d", 1]]);
});

Deno.test("montage : images recadrées en 1080 × 1920, à la suite, en millisecondes", () => {
  assertEquals(
    urlImageCadree("https://x.supabase.co/storage/v1/object/public/medias/propre/a b.jpg?v=3"),
    "https://x.supabase.co/storage/v1/render/image/public/medias/propre/a b.jpg?width=1080&height=1920&resize=cover&quality=90",
  );
  assertEquals(urlImageCadree("https://i.pinimg.com/736x/a.jpg"), "https://i.pinimg.com/736x/a.jpg");

  const plan = planMontage(
    [
      { media_id: "1", url: "https://x.supabase.co/storage/v1/object/public/medias/1.jpg" },
      { media_id: "2", url: "https://x.supabase.co/storage/v1/object/public/medias/2.jpg" },
      { media_id: "3", url: "https://x.supabase.co/storage/v1/object/public/medias/3.jpg" },
    ],
    1000,
  );
  assertEquals(dureeTotaleMs(plan), 3000);
  const corps = corpsCompose(plan) as { tracks: Array<{ type: string; keyframes: Array<{ url: string; timestamp: number; duration: number }> }> };
  assertEquals(corps.tracks.length, 1);
  assertEquals(corps.tracks[0]!.type, "image");
  assertEquals(corps.tracks[0]!.keyframes.map((k) => [k.timestamp, k.duration]), [[0, 1000], [1000, 1000], [2000, 1000]]);
  assertEquals(corps.tracks[0]!.keyframes[2]!.url.includes("/render/image/public/medias/3.jpg?width=1080&height=1920"), true);

  // Durée bornée, et pas de montage d'une seule image.
  assertEquals(planMontage([{ media_id: "1", url: "u" }], 10)[0]!.duree_ms, 300);
  assertThrows(() => corpsCompose(planMontage([{ media_id: "1", url: "u" }], 1000)), Error, "au moins 2");
});

Deno.test("réponse Fal : video.url ou video_url, avec ou sans data", () => {
  assertEquals(videoUrlFal({ video: { url: "a" } }), "a");
  assertEquals(videoUrlFal({ data: { video_url: "b" } }), "b");
  assertEquals(videoUrlFal({}), null);
});

Deno.test("chemins et langue", () => {
  assertEquals(cheminSource("7708106507258219808"), "videos-source/7708106507258219808.mp4");
  assertEquals(cheminSource("../x"), "videos-source/x.mp4");
  assertEquals(cheminFourniValide("fonds-video/bruts/abc.mp4"), true);
  assertEquals(cheminFourniValide("fonds-video/bruts/../propre/x.mp4"), false);
  assertEquals(cheminFourniValide("propre/abc.mp4"), false);
  assertEquals(cheminFourniValide("fonds-video/bruts/abc.jpg"), false);
  assertEquals(langueVideo("FR"), "fr");
  assertEquals(langueVideo("pt-br"), "pt-BR");
  assertEquals(langueVideo("xx"), null);
  assertEquals(langueVideo(""), null);
});
