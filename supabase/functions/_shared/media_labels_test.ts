/** 11/12 : une image dont la description parle de texte ne remplace jamais une slide. */
import { assertEquals } from "jsr:@std/assert@1";

import { captionAvecTexte } from "./media_labels.ts";

Deno.test("photo de remplacement : les images décrites comme du texte sont écartées", () => {
  for (
    const c of [
      'The image is a poem titled "The Art of Becoming Unbothered: The Approval Trap".',
      'The image is a slide from a book titled "The Art of Becoming Unbothered".',
      "The image is a black square with white text on it.",
      "The image is a text-based graphic with a red background and white text.",
      "The image is a screenshot of an Instagram post by Lidia Mera.",
      "The image is a black and white graphic with a quote written in Portuguese.",
      'The image shows a living room with a quote on the wall that reads "Success isolates.',
      "The image is a page from a journal.",
    ]
  ) assertEquals(captionAvecTexte(c), true, c);
});

Deno.test("photo de remplacement : les vraies photos restent (livre, carnet, texture, peinture)", () => {
  for (
    const c of [
      "The image shows a young woman sitting on a couch, reading a book.",
      "The image shows a wooden table with a black notebook and a black coffee cup on it.",
      "The image is a close-up of a tree trunk with a textured surface.",
      'The image is a painting titled "This is The Night Watch, painted by Rembrandt in 1642".',
      "The image shows a bowl of mixed nuts on a white blanket.",
      "The image is a black and white photograph of a young woman lying on the floor.",
      null,
      "",
    ]
  ) assertEquals(captionAvecTexte(c), false, String(c));
});
