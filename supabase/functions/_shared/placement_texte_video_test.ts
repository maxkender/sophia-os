import { assert, assertEquals } from "jsr:@std/assert@1";

import { MOTIF_CONCURRENT, motifConcurrentApplication } from "./concurrents.ts";
import {
  accrocheDuTexte,
  blocsDuTexte,
  construirePromptPlacementTexte,
  deckTexteVideo,
  estContenuVideo,
  garderAccroche,
  integrerApplicationTexte,
  lireReponsePlacementTexte,
  MODE_TEXTE_VIDEO,
  refusTexteVideo,
  variantesTexteValides,
} from "./placement_texte_video.ts";

// Le texte de la vidéo d'exemple (lu par Gemini, 0951).
const TEXTE = "my dream is a little niche\n\nwaking up early to study in a quiet library\n\nwith a coffee and a good book";
const ACCROCHE = "my dream is a little niche";

Deno.test("vidéo : reconnue par son mode de création ou son format", () => {
  assert(estContenuVideo({ creation_mode: "video" }));
  assert(estContenuVideo({ format: "video" }));
  assert(!estContenuVideo({ creation_mode: "import" }));
  assert(!estContenuVideo(null));
});

Deno.test("accroche : le premier bloc, séparé par une ligne vide", () => {
  assertEquals(blocsDuTexte(TEXTE).length, 3);
  assertEquals(accrocheDuTexte(TEXTE), ACCROCHE);
  assertEquals(accrocheDuTexte("une ligne\nsur deux lignes"), "une ligne\nsur deux lignes");
  assertEquals(accrocheDuTexte("  "), "");
  assert(garderAccroche(`${ACCROCHE}\n\nla suite`, ACCROCHE));
  assert(garderAccroche("my dream is  a little\nniche, la suite", ACCROCHE));
  assert(!garderAccroche("My dream is a little niche", ACCROCHE));
});

Deno.test("refus avant le modèle : accroche qui cite l'appli, Sophia chez une autre appli, concurrent", () => {
  const artura = motifConcurrentApplication("artura");
  assertEquals(refusTexteVideo(TEXTE, "Artura", artura), null);
  assertEquals(refusTexteVideo(TEXTE, "Sophia", MOTIF_CONCURRENT), null);
  assertEquals(refusTexteVideo("", "Sophia", MOTIF_CONCURRENT), "texte vide");
  assert(refusTexteVideo("i use Artura every day\n\nla suite", "Artura", artura));
  assert(refusTexteVideo(`${TEXTE}\n\nwith the Sophia app`, "Artura", artura));
  assert(refusTexteVideo("readup changed my life\n\nla suite", "Sophia", MOTIF_CONCURRENT));
});

Deno.test("filtres : nom présent, accroche intacte, ni Sophia chez Artura, longueur tenue", () => {
  const opts = { texte: TEXTE, langue: "en", nom: "Artura", motif: motifConcurrentApplication("artura") };
  const bonne = `${ACCROCHE}\n\nwaking up early to study in a quiet library\n\nwith a coffee and the Artura app open on a painting`;
  const sansNom = `${ACCROCHE}\n\nwaking up early\n\nwith a coffee and a good book and a painting app`;
  const accrocheTouchee = `my dream is niche\n\nwaking up early to study in a quiet library\n\nwith the Artura app`;
  const avecSophia = `${ACCROCHE}\n\nwaking up early to study\n\nwith Artura and Sophia open`;
  const tropLongue = `${ACCROCHE}\n\n${"so much more text ".repeat(20)}with the Artura app`;
  const tropCourte = `${ACCROCHE}\n\nArtura`;
  assertEquals(variantesTexteValides([bonne, sansNom, accrocheTouchee, avecSophia, tropLongue, tropCourte], opts), [
    bonne,
  ]);
  // Sophia se cite elle-même ; « l'appli » française refusée hors français.
  const optsSophia = { texte: TEXTE, langue: "en", nom: "Sophia", motif: MOTIF_CONCURRENT };
  const sophia = `${ACCROCHE}\n\nwaking up early to study in a quiet library\n\nwith a coffee and the Sophia app`;
  const calque = `${ACCROCHE}\n\nwaking up early to study in a quiet library\n\nwith a coffee and l'appli Sophia`;
  assertEquals(variantesTexteValides([sophia, calque], optsSophia), [sophia]);
});

Deno.test("prompt : langue en tête, accroche citée, consigne vidéo, ni Sophia chez Artura", () => {
  const prompt = construirePromptPlacementTexte({
    masterPrompt: "DOCTRINE ARTURA",
    texte: TEXTE,
    caption: "study",
    langue: "en",
    application: { slug: "artura", nom: "Artura" },
  });
  assert(prompt.startsWith("LANGUE DE SORTIE : "));
  assert(prompt.includes("DOCTRINE ARTURA"));
  assert(prompt.includes(`Accroche (le premier bloc) :\n"""\n${ACCROCHE}\n"""`));
  assert(prompt.includes("UNE VIDÉO, UN SEUL TEXTE"));
  assert(prompt.includes("jamais Sophia, jamais un concurrent"));
  assert(!prompt.includes("CONSIGNE PROPRE"));
  const avecAngle = construirePromptPlacementTexte({
    masterPrompt: "X",
    texte: TEXTE,
    caption: "",
    langue: "en",
    application: { slug: "sophia", nom: "Sophia" },
    angle: "parler de culture générale",
  });
  assert(avecAngle.includes("CONSIGNE PROPRE"));
  assert(avecAngle.includes("aucun concurrent"));
});

Deno.test("réponse : JSON nu ou en bloc de code, index de la meilleure suivi", () => {
  assertEquals(lireReponsePlacementTexte('```json\n{"variants":["a","b"],"best":1}\n```'), {
    variants: ["a", "b"],
    best: 1,
  });
  assertEquals(lireReponsePlacementTexte('{"variants":["a"],"best":4}'), { variants: ["a"], best: null });
  assertEquals(lireReponsePlacementTexte("pas du json"), null);
});

Deno.test("placement : relance sur une réponse invalide, garde la meilleure valable", async () => {
  const bonne = `${ACCROCHE}\n\nwaking up early to study in a quiet library\n\nwith a coffee and the Sophia app`;
  const reponses = [
    "pas du json",
    JSON.stringify({ variants: ["My dream changed", bonne], best: 1 }),
  ];
  let appels = 0;
  const r = await integrerApplicationTexte({
    masterPrompt: "X",
    texte: TEXTE,
    caption: "",
    langue: "en",
    application: { slug: "sophia", nom: "Sophia" },
  }, { attendre: () => Promise.resolve(), appeler: () => Promise.resolve(reponses[appels++] ?? "") });
  assertEquals(appels, 2);
  assertEquals(r, { mode: MODE_TEXTE_VIDEO, variants: [bonne], bestIndex: 0 });
});

Deno.test("placement : aucun appel quand l'accroche cite déjà l'appli, null après 4 essais ratés", async () => {
  let appels = 0;
  const appeler = () => {
    appels += 1;
    return Promise.resolve('{"variants":["rien"],"best":0}');
  };
  const entree = {
    masterPrompt: "X",
    caption: "",
    langue: "en",
    application: { slug: "sophia", nom: "Sophia" },
  };
  assertEquals(
    await integrerApplicationTexte({ ...entree, texte: "the Sophia app\n\nla suite" }, { appeler }),
    null,
  );
  assertEquals(appels, 0);
  assertEquals(
    await integrerApplicationTexte({ ...entree, texte: TEXTE }, { appeler, attendre: () => Promise.resolve() }),
    null,
  );
  assertEquals(appels, 4);
});

Deno.test("deck : une seule slide, marquée pub, à la position de la base", () => {
  assertEquals(deckTexteVideo([{ position: 1 }], "texte"), [
    { position: 1, texte_overlay: "texte", position_sophia: true },
  ]);
  assertEquals(deckTexteVideo([], "t")[0].position, 1);
});
