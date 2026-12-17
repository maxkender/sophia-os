/**
 * 17/12 : le même petit logo d'appli, au même endroit, sur plusieurs slides (@proustapp, @vocabmistress) est effacé
 * partout au lieu de faire rejeter le post comme « deuxième slide promo ».
 */
import { assert, assertEquals } from "jsr:@std/assert@1";

import { lireComparaisonLogo } from "./gemini.ts";
import {
  casStickerImport,
  marquerLogoRepete,
  promoDejaPrise,
  type SlideBrut,
  slideLogoAComparer,
} from "./import_contenu.ts";
import { estLogoRepete, issueStickerEnTrop, memeEndroit, sansLignesPub } from "./nettoyage_stickers.ts";

// Le logo Proust sous chaque mot (slides 2 à 4) et l'encart MyVocab de @vocabmistress, en fractions de l'image.
const proust2 = { x0: 0.44, y0: 0.71, x1: 0.56, y1: 0.81 };
const proust3 = { x0: 0.445, y0: 0.715, x1: 0.555, y1: 0.805 };
const myvocab = { x0: 0.35, y0: 0.86, x1: 0.65, y1: 0.95 };

Deno.test("même endroit : centres à moins de 6 % et tailles proches", () => {
  assert(memeEndroit(proust2, proust3));
  // Le même logo, descendu de 10 % de l'image : pas au même endroit.
  assert(!memeEndroit(proust2, { ...proust2, y0: proust2.y0 + 0.1, y1: proust2.y1 + 0.1 }));
  // Au même endroit mais deux fois plus large : pas le même sticker.
  assert(!memeEndroit(proust2, { x0: 0.38, y0: 0.71, x1: 0.62, y1: 0.81 }));
  // Une boîte vide n'est nulle part.
  assert(!memeEndroit(proust2, { x0: 0.5, y0: 0.7, x1: 0.5, y1: 0.8 }));
});

Deno.test("logo répété : même logo, au même endroit, et petit", () => {
  assert(estLogoRepete({ memeLogo: true, boite1: proust2, boite2: proust3 }));
  assert(estLogoRepete({ memeLogo: true, boite1: myvocab, boite2: myvocab }));
  // Deux applis différentes au même endroit : deuxième slide promo, comme avant.
  assert(!estLogoRepete({ memeLogo: false, boite1: proust2, boite2: proust3 }));
  // Le même logo ailleurs sur la slide : comme avant.
  assert(!estLogoRepete({ memeLogo: true, boite1: proust2, boite2: { x0: 0.1, y0: 0.1, x1: 0.22, y1: 0.2 } }));
  // Un écran d'appli (plus de 15 % de l'image) n'est pas un petit logo.
  const ecran = { x0: 0.1, y0: 0.3, x1: 0.9, y1: 0.8 };
  assert(!estLogoRepete({ memeLogo: true, boite1: ecran, boite2: ecran }));
});

Deno.test("lignes de la pub retirées du texte, à la casse et à la ponctuation près ; le contenu reste", () => {
  const texte = "Inevitable\n/ɪnˈevɪtəbəl/\n(adj.) certain to happen; impossible to avoid.\n\"Some change was inevitable.\"\nfind more words here:";
  assertEquals(
    sansLignesPub(texte, ["Find more words here"]),
    "Inevitable\n/ɪnˈevɪtəbəl/\n(adj.) certain to happen; impossible to avoid.\n\"Some change was inevitable.\"",
  );
  assertEquals(sansLignesPub("S'emberlucoquer\nPROUST", ["Proust"]), "S'emberlucoquer");
  assertEquals(sansLignesPub("Vaguer", []), "Vaguer");
  // Une ligne de pub sur deux lignes.
  assertEquals(sansLignesPub("Mot\nMyVocab - Learn\nnew words", ["MyVocab - Learn\nnew words"]), "Mot");
});

Deno.test("réponse de la comparaison : boîtes 0-1000 → fractions ; illisible → null", () => {
  assertEquals(
    lireComparaisonLogo(
      'Voici :\n{"meme_logo": true, "boite_1": [710, 440, 810, 560], "boite_2": [715, 445, 805, 555], "lignes_pub": ["PROUST", ""]}',
    ),
    {
      memeLogo: true,
      boite1: { x0: 0.44, y0: 0.71, x1: 0.56, y1: 0.81 },
      boite2: { x0: 0.445, y0: 0.715, x1: 0.555, y1: 0.805 },
      lignesPub: ["PROUST"],
    },
  );
  assertEquals(lireComparaisonLogo('{"meme_logo": true, "boite_1": [1, 2, 3], "boite_2": [1, 2, 3, 4]}'), null);
  assertEquals(lireComparaisonLogo('{"meme_logo": "oui", "boite_1": [1, 2, 3, 4], "boite_2": [1, 2, 3, 4]}'), null);
  assertEquals(lireComparaisonLogo("pas de json"), null);
  // Une boîte à l'envers n'est pas lisible.
  assertEquals(lireComparaisonLogo('{"meme_logo": true, "boite_1": [800, 500, 700, 400], "boite_2": [1, 2, 3, 4]}'), null);
});

Deno.test("slide à laquelle comparer : un logo répété d'abord, sinon la slide promo à sticker collé", () => {
  const promo = { position: 2, sticker_pub: true, forme_pub: "sticker" };
  assertEquals(slideLogoAComparer({ position: 3 }, [{ position: 1 }, promo, { position: 3 }]), promo);
  // Ancienne lecture sans forme : un sticker collé.
  assertEquals(slideLogoAComparer({ position: 3 }, [{ position: 2, sticker_pub: true }])?.position, 2);
  const repete = { position: 2, logo_repete: true };
  assertEquals(slideLogoAComparer({ position: 4 }, [{ position: 1 }, repete, { position: 3, logo_repete: true }]), repete);
  // Un écran d'appli n'est jamais un logo à comparer : la règle d'avant.
  assertEquals(slideLogoAComparer({ position: 3 }, [{ position: 2, sticker_pub: true, forme_pub: "ecran" }]), undefined);
  // Rien avant (« remplacer » : la dernière slide a été retirée au cochage).
  assertEquals(slideLogoAComparer({ position: 2 }, [{ position: 1 }, { position: 2 }]), undefined);
});

Deno.test("un logo répété compte comme une slide déjà vue : le logo suivant est comparé, pas pris pour la promo", () => {
  const slides = [{ position: 1 }, { position: 2, logo_repete: true }, { position: 3, logo_repete: true }, { position: 4 }];
  assertEquals(casStickerImport({}, { position: 4 }, slides), { couverture: false, dejaUne: true, slidePubBanque: false });
});

Deno.test("marquer un logo répété : les deux slides le deviennent, la promo d'avant n'en est plus une", () => {
  const slides: SlideBrut[] = [
    { position: 1, raw_url: "u1", media_id: null, texte_original: "words to expand your vocabulary" },
    {
      position: 2,
      raw_url: "u2",
      media_id: null,
      texte_original: "Inevitable\n(adj.) certain to happen\nfind more words here:",
      sticker_pub: true,
      forme_pub: "sticker",
    },
    { position: 3, raw_url: "u3", media_id: null, texte_original: null },
  ];
  marquerLogoRepete(slides, slides[2], 2, "Pretentious\n(adj.) trying too hard\nfind more words here:", [
    "find more words here:",
  ]);
  assertEquals(slides[1], {
    position: 2,
    raw_url: "u2",
    media_id: null,
    texte_original: "Inevitable\n(adj.) certain to happen",
    forme_pub: "sticker",
    logo_repete: true,
  });
  assertEquals(slides[2], {
    position: 3,
    raw_url: "u3",
    media_id: null,
    texte_original: "Pretentious\n(adj.) trying too hard",
    forme_pub: "sticker",
    logo_repete: true,
  });
  // La couverture ne bouge pas.
  assertEquals(slides[0].texte_original, "words to expand your vocabulary");
});

Deno.test("sticker en trop : logo répété, slide promo de fin (MyVocab), ou rejet comme avant", () => {
  const base = { couverture: false, reference: "logo_repete" as const, logoRepete: true, promoPrise: false };
  // Le même logo au même endroit.
  assertEquals(issueStickerEnTrop(base), "logo_repete");
  // La carte MyVocab de fin, après quatre logos répétés : c'est elle, la slide promo.
  assertEquals(issueStickerEnTrop({ ...base, logoRepete: false }), "promo");
  // Un écran d'appli après des logos répétés (pas de comparaison) : la slide promo aussi.
  assertEquals(issueStickerEnTrop({ ...base, reference: null, logoRepete: null }), "promo");
  // Comparaison sans réponse : on ne prend pas le risque d'en faire la promo.
  assertEquals(issueStickerEnTrop({ ...base, logoRepete: null }), "rejeter");
  // Une vraie slide promo déjà prise (le logo Proust qui descend d'une slide à l'autre) : rejet, comme avant.
  assertEquals(issueStickerEnTrop({ ...base, reference: "promo", logoRepete: false, promoPrise: true }), "rejeter");
  // La couverture : toujours un rejet.
  assertEquals(issueStickerEnTrop({ ...base, couverture: true }), "rejeter");
});

Deno.test("slide promo déjà prise : une slide sticker_pub ou la dernière retirée au cochage ; pas un logo répété", () => {
  const slides = [{ position: 1 }, { position: 2, logo_repete: true }, { position: 3, logo_repete: true }, { position: 6 }];
  assertEquals(promoDejaPrise({}, { position: 6 }, slides), false);
  assertEquals(promoDejaPrise({}, { position: 6 }, [...slides, { position: 4, sticker_pub: true }]), true);
  assertEquals(promoDejaPrise({}, { position: 4 }, [{ position: 4, sticker_pub: true }]), false);
  assertEquals(promoDejaPrise({ fin_app_choix: "remplacer" }, { position: 6 }, slides), true);
});
