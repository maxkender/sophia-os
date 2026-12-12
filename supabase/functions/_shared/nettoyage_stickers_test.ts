import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1";

import {
  decisionStickerImport,
  avecReprise,
  enParallele,
  ligneScan,
  motifRejetSticker,
  motifRetrait,
  positionSlidePromo,
  slidesAvecImage,
  sansSlidesRetirees,
  verdictStickersImport,
  statutApresAnalyse,
  tierProtege,
  titreCourt,
  type SlideAnalysee,
} from "./nettoyage_stickers.ts";

Deno.test("tier A, S, S+ protégés — Sophia ou une autre application", () => {
  assert(tierProtege(["A"]));
  assert(tierProtege(["s+"]));
  assert(tierProtege(["C", null, "S"]));
  assert(!tierProtege(["B", "C", "D"]));
  assert(!tierProtege([null, undefined]));
  assert(!tierProtege([]));
});

Deno.test("motif de retrait avec ou sans label", () => {
  assertEquals(motifRetrait("RH"), "Sticker pub (nettoyage stickers du label RH) — retiré");
  assertEquals(motifRetrait(null), "Sticker pub (nettoyage stickers) — retiré");
});

Deno.test("slides lues : image brute sinon de référence, dans l'ordre, sans les vides", () => {
  assertEquals(
    slidesAvecImage([
      { position: 2, raw_url: "b" },
      { position: 1, reference_url: "a" },
      { position: 3 },
    ]),
    [{ position: 1, url: "a" }, { position: 2, url: "b" }],
  );
  assertEquals(slidesAvecImage(null), []);
});

const slide = (position: number, sticker: SlideAnalysee["sticker"], erreur?: string): SlideAnalysee => ({
  position,
  url: `u${position}`,
  sticker,
  ...(erreur ? { erreur } : {}),
});

Deno.test("une slide illisible n'est jamais « propre » : nouvel essai, puis erreur", () => {
  const slides = [slide(1, null), slide(2, null, "Téléchargement média 429")];
  assertEquals(statutApresAnalyse(slides, 1), { statut: "a_analyser", erreur: "slide 2 : Téléchargement média 429" });
  assertEquals(statutApresAnalyse(slides, 3).statut, "erreur");
});

Deno.test("une pub suffit, même avec une slide illisible ; sticker de contenu = propre", () => {
  assertEquals(statutApresAnalyse([slide(1, null, "x"), slide(2, "pub")], 1).statut, "pub");
  assertEquals(statutApresAnalyse([slide(1, "contenu"), slide(2, null)], 1), { statut: "propre", erreur: null });
});

Deno.test("lignes du journal", () => {
  const t = titreCourt("  #reading   #smart ", "abcdef1234");
  assertEquals(t, "#reading #smart");
  assertEquals(titreCourt(null, "abcdef1234"), "abcdef12");
  assertEquals(ligneScan(t, "pub", [slide(1, null), slide(2, "pub"), slide(4, "pub")], null), "✗ PUB slides 2, 4 — #reading #smart");
  assertEquals(ligneScan(t, "propre", [], null), "✓ #reading #smart");
  assertEquals(ligneScan(t, "erreur", [], "slide 2 : 503"), "⚠ #reading #smart — erreur : slide 2 : 503");
});

Deno.test("reprise : rejoue les échecs de téléchargement, pas les autres", async () => {
  let n = 0;
  const sansAttente = () => Promise.resolve();
  const r = await avecReprise(() => {
    n += 1;
    return n < 3 ? Promise.reject(new Error("Téléchargement média 429 (https://…)")) : Promise.resolve("ok");
  }, 3, sansAttente);
  assertEquals([r, n], ["ok", 3]);

  let m = 0;
  await assertRejects(() =>
    avecReprise(() => {
      m += 1;
      return Promise.reject(new Error("gemini: requête invalide"));
    }, 3, sansAttente)
  );
  assertEquals(m, 1);
});

Deno.test("en parallèle : résultats dans l'ordre, concurrence bornée", async () => {
  let enCours = 0;
  let max = 0;
  const r = await enParallele([1, 2, 3, 4, 5], 2, async (x) => {
    enCours += 1;
    max = Math.max(max, enCours);
    await new Promise((res) => setTimeout(res, 5));
    enCours -= 1;
    return x * 10;
  });
  assertEquals(r, [10, 20, 30, 40, 50]);
  assertEquals(max, 2);
});

Deno.test("sticker à l'import (11/12) : slide de pub retirée, sticker effacé, écran remplacé ; jamais la couverture ni deux", () => {
  const base = { couverture: false, dejaUne: false };
  assertEquals(decisionStickerImport({ ...base, sticker: null }), "garder");
  assertEquals(decisionStickerImport({ ...base, sticker: "contenu" }), "garder");
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "slide" }), "retirer");
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "sticker" }), "effacer");
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "ecran" }), "remplacer");
  // Lecture sans forme (avant le 11/12) : un sticker collé.
  assertEquals(decisionStickerImport({ ...base, sticker: "pub" }), "effacer");
  // Jamais la couverture, même une slide de pub entière.
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "slide", couverture: true }), "rejeter");
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", couverture: true }), "rejeter");
  // Une seule slide promo GARDÉE par TikTok ; les slides de pub entières partent toutes.
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "sticker", dejaUne: true }), "rejeter");
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "ecran", dejaUne: true }), "rejeter");
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "slide", dejaUne: true }), "retirer");
  // « Remplacer la slide pub » : la slide de pub entière reste, la slide de la banque prend sa place.
  assertEquals(decisionStickerImport({ ...base, sticker: "pub", forme: "slide", slidePubBanque: true }), "remplacer");
});

Deno.test("slides retirées : les autres renumérotées de 1 à n, dans l'ordre, images inchangées", () => {
  const slides = [
    { position: 3, raw_url: "c" },
    { position: 1, raw_url: "a" },
    { position: 2, raw_url: "b" },
    { position: 4, raw_url: "d" },
    { position: 5, raw_url: "e" },
  ];
  assertEquals(sansSlidesRetirees(slides, new Set([2, 4])), [
    { position: 1, raw_url: "a" },
    { position: 2, raw_url: "c" },
    { position: 3, raw_url: "e" },
  ]);
  assertEquals(sansSlidesRetirees(slides, new Set()).map((s) => s.raw_url), ["a", "b", "c", "d", "e"]);
});

Deno.test("slide promo d'un contenu : la première marquée hors couverture", () => {
  assertEquals(positionSlidePromo(null), undefined);
  assertEquals(positionSlidePromo([{ position: 1 }, { position: 2 }]), undefined);
  assertEquals(positionSlidePromo([{ position: 1 }, { position: 2 }, { position: 3, sticker_pub: true }]), 3);
  assertEquals(
    positionSlidePromo([{ position: 1 }, { position: 4, sticker_pub: true }, { position: 2, sticker_pub: true }]),
    2,
  );
  // La couverture n'est jamais la slide promo.
  assertEquals(positionSlidePromo([{ position: 1, sticker_pub: true }, { position: 2 }]), undefined);
  assertEquals(positionSlidePromo([{ position: 1, sticker_pub: "oui" }, { position: 2 }]), undefined);
});

Deno.test("verdict à blanc : slides de pub retirées, une slide promo gardée ; couverture ou deux gardées : rejet", () => {
  type S = { position: number; sticker: "pub" | "contenu" | null; forme?: "slide" | "sticker" | "ecran" };
  const s = (p: number, sticker: S["sticker"] = null, forme?: S["forme"]): S => ({ position: p, sticker, ...(forme ? { forme } : {}) });
  assertEquals(verdictStickersImport([s(1), s(2, "contenu")]), { rejete: false, promo: null, retirees: [] });
  assertEquals(verdictStickersImport([s(1), s(2), s(3, "pub", "sticker")]), { rejete: false, promo: 3, retirees: [] });
  assertEquals(verdictStickersImport([s(1, "pub", "slide"), s(2)]), { rejete: true, promo: null, retirees: [] });
  assertEquals(verdictStickersImport([s(1), s(2, "pub", "sticker"), s(3, "pub", "ecran")]), {
    rejete: true,
    promo: null,
    retirees: [],
  });
  // @zihin.felsefesi : deux slides de pub ajoutées (3 et 9) → retirées, le post est importé.
  assertEquals(verdictStickersImport([s(1), s(3, "pub", "slide"), s(9, "pub", "slide"), s(10)]), {
    rejete: false,
    promo: null,
    retirees: [3, 9],
  });
  assertEquals(verdictStickersImport([s(1), s(3, "pub", "slide"), s(5, "pub", "sticker")]), {
    rejete: false,
    promo: 5,
    retirees: [3],
  });
});

Deno.test("motif d'un rejet pour sticker", () => {
  assertEquals(motifRejetSticker(1, "couverture"), "Sticker pub (app, marque) sur la couverture (slide 1) — TikTok non importé");
  assertEquals(motifRejetSticker(4, "deux"), "Deuxième slide promo (sticker pub sur la slide 4) — TikTok non importé");
  assert(motifRejetSticker(3, "sans_photo").startsWith("Slide promo 3 : aucune photo du label"));
  assert(motifRejetSticker(5, "image_sujet").includes("l'image est le sujet"));
});
