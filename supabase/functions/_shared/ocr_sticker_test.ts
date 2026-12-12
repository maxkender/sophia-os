import { assertEquals } from "jsr:@std/assert@1";

import { lireOcrImport, lireVerifEffacement } from "./gemini.ts";

Deno.test("sticker pub collé → effacé, sans texte", () => {
  assertEquals(lireOcrImport("(sticker pub)"), { texte: "", sticker: "pub", forme: "sticker" });
  assertEquals(lireOcrImport("  (Sticker Pub)\n"), { texte: "", sticker: "pub", forme: "sticker" });
});

Deno.test("11/12 : la forme de la pub — slide de pub entière, sticker collé, écran d'appli", () => {
  assertEquals(lireOcrImport("(slide pub)"), { texte: "", sticker: "pub", forme: "slide" });
  assertEquals(lireOcrImport("(ecran pub)"), { texte: "", sticker: "pub", forme: "ecran" });
  assertEquals(lireOcrImport("(Écran pub)"), { texte: "", sticker: "pub", forme: "ecran" });
  // La marque suivie de son explication.
  assertEquals(lireOcrImport("(slide pub) : page App Store"), { texte: "", sticker: "pub", forme: "slide" });
  assertEquals(lireOcrImport("(sticker pub) — icône d'appli sur la photo"), { texte: "", sticker: "pub", forme: "sticker" });
  // Une marque collée à un mot n'en est pas une.
  assertEquals(lireOcrImport("(slide pub)s are fun"), { texte: "(slide pub)s are fun", sticker: null });
});

Deno.test("pub annoncée après un début de transcription → rejet quand même", () => {
  assertEquals(lireOcrImport("When you want to become an A+ student:\n(sticker pub)"), {
    texte: "",
    sticker: "pub",
    forme: "sticker",
  });
});

Deno.test("« (sticker) » sans famille (ancienne consigne) → compté comme un sticker pub collé", () => {
  assertEquals(lireOcrImport("(sticker)"), { texte: "", sticker: "pub", forme: "sticker" });
});

Deno.test("sticker de contenu → importé, texte gardé sans la marque", () => {
  assertEquals(lireOcrImport("Read books to build durable mental models\n(sticker contenu)"), {
    texte: "Read books to build durable mental models",
    sticker: "contenu",
  });
  assertEquals(lireOcrImport("(aucun texte)\n(sticker contenu)"), { texte: "", sticker: "contenu" });
});

Deno.test("pub et contenu sur la même slide → la pub l'emporte", () => {
  assertEquals(lireOcrImport("(sticker contenu)\n(sticker pub)"), { texte: "", sticker: "pub", forme: "sticker" });
});

Deno.test("slide sans sticker : texte tel quel, « (aucun texte) » → vide", () => {
  assertEquals(lireOcrImport("  3 habits that changed my life  "), {
    texte: "3 habits that changed my life",
    sticker: null,
  });
  assertEquals(lireOcrImport("(aucun texte)"), { texte: "", sticker: null });
  assertEquals(lireOcrImport("my (sticker) collection 😍"), {
    texte: "my (sticker) collection 😍",
    sticker: null,
  });
});

Deno.test("contrôle d'un effacement : effacé seulement si la pub est partie ET l'image est la même", () => {
  assertEquals(lireVerifEffacement('{"pub_restante": false, "meme_image": true}')?.efface, true);
  assertEquals(lireVerifEffacement('```json\n{"pub_restante": true, "meme_image": true}\n```')?.efface, false);
  // Image blanche ou autre image : raté.
  assertEquals(lireVerifEffacement('{"pub_restante": false, "meme_image": false}')?.efface, false);
  // Réponse illisible : null (le modèle suivant contrôle).
  assertEquals(lireVerifEffacement("oui"), null);
  assertEquals(lireVerifEffacement('{"pub_restante": "non", "meme_image": true}'), null);
});
