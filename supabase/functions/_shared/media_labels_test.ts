/** 11/12 : une image dont la description parle de texte ne remplace jamais une slide. */
import { assertEquals } from "jsr:@std/assert@1";

import { captionAvecEcran, captionAvecTexte, mediaPropreMemeLabel, photoMemeCompte, photoRemplacante } from "./media_labels.ts";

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

Deno.test("1100 : sans description, écran / appli / logo, ou texte pub d'origine : jamais en remplacement", () => {
  const photo = "The image shows a bowl of mixed nuts on a white blanket.";
  assertEquals(photoRemplacante({ caption: photo }), true);
  assertEquals(photoRemplacante({ caption: photo, texte_pub: false }), true);
  assertEquals(photoRemplacante({ caption: photo, texte_pub: true }), false);
  assertEquals(photoRemplacante({ caption: null }), false);
  assertEquals(photoRemplacante({ caption: "   " }), false);
  assertEquals(photoRemplacante({}), false);
  for (
    const c of [
      "The image shows a hand holding a smartphone with a fitness app open.",
      "The image shows a phone screen with a notification.",
      "The image shows a laptop on a desk.",
      "The image shows the logo of a brand on a white background.",
      "The image is a collage of four photos.",
    ]
  ) {
    assertEquals(captionAvecEcran(c), true, c);
    assertEquals(photoRemplacante({ caption: c }), false, c);
  }
  // « happy » n'est pas « app », « screenplay » n'est pas « screen ».
  for (const c of ["The image shows a happy dog in a park.", "The image shows an apple pie on a table."]) {
    assertEquals(captionAvecEcran(c), false, c);
  }
});

/** Un faux client : les requêtes renvoient `medias`, les mises à jour sont notées. */
function fauxClient(medias: Array<Record<string, unknown>>, rpc?: (nom: string, args: unknown) => unknown) {
  const maj: Array<Record<string, unknown>> = [];
  const appels: Array<{ nom: string; args: unknown }> = [];
  const requete = (table: string) => {
    const q: Record<string, unknown> = {};
    const chaine = () => q;
    for (const m of ["select", "in", "eq", "neq", "like", "order", "limit"]) q[m] = chaine;
    q.update = (v: Record<string, unknown>) => {
      maj.push(v);
      return { eq: () => Promise.resolve({ error: null }) };
    };
    q.then = (ok: (r: unknown) => unknown) =>
      Promise.resolve(
        table === "contenu_labels"
          ? { data: [{ label_id: "L1", contenu_id: "C2" }] }
          : table === "media_labels"
          ? { data: medias.map((m) => ({ media_id: m.id })) }
          : { data: medias },
      ).then(ok);
    return q;
  };
  return {
    client: {
      from: requete,
      rpc: (nom: string, args: unknown) => {
        appels.push({ nom, args });
        return Promise.resolve({ data: rpc?.(nom, args) ?? null, error: null });
      },
    } as unknown as Parameters<typeof mediaPropreMemeLabel>[0],
    maj,
    appels,
  };
}

const sig = (i: number, poids = 1000) => Array.from({ length: 125 }, (_, k) => (k === i ? poids : 0));
const decrit = "The image shows a cozy bedroom with a window.";

Deno.test("1100 : photo du label — filtres, puis la moins utilisée des 3 plus proches du post", async () => {
  const medias = [
    { id: "sans_desc", url: "u0", used_count: 0, caption: null, couleurs: sig(7) },
    { id: "pub", url: "u1", used_count: 0, caption: decrit, texte_pub: true, couleurs: sig(7) },
    { id: "loin", url: "u2", used_count: 1, caption: decrit, couleurs: sig(90) },
    { id: "proche_usee", url: "u3", used_count: 8, caption: decrit, couleurs: sig(7) },
    { id: "proche", url: "u4", used_count: 5, caption: decrit, couleurs: sig(7) },
    { id: "moitie", url: "u5", used_count: 3, caption: decrit, couleurs: sig(7, 500) },
  ];
  const sansCouleurs = fauxClient(medias);
  assertEquals(
    (await mediaPropreMemeLabel(sansCouleurs.client, { contenuId: "C1", excludeMediaIds: [] }))?.id,
    "loin",
  );
  const avecCouleurs = fauxClient(medias);
  assertEquals(
    (await mediaPropreMemeLabel(avecCouleurs.client, { contenuId: "C1", excludeMediaIds: [], couleurs: sig(7) }))?.id,
    "moitie",
  );
  assertEquals(avecCouleurs.maj, [{ used_count: 4 }]);
});

Deno.test("1100 : photo du même compte — les couleurs du post vont à la RPC, seulement si lisibles", async () => {
  const f = fauxClient([], () => ({ id: "M9", url: "u9" }));
  assertEquals(await photoMemeCompte(f.client, "C1", ["A", "", "A"], sig(3)), { id: "M9", url: "u9" });
  await photoMemeCompte(f.client, "C1", [], [1, 2, 3]);
  await photoMemeCompte(f.client, "C1", []);
  assertEquals(f.appels, [
    { nom: "photo_meme_compte_choisir", args: { p_contenu: "C1", p_exclure: ["A"], p_couleurs: sig(3) } },
    { nom: "photo_meme_compte_choisir", args: { p_contenu: "C1", p_exclure: [] } },
    { nom: "photo_meme_compte_choisir", args: { p_contenu: "C1", p_exclure: [] } },
  ]);
});
