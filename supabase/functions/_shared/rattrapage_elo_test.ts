import { assertEquals } from "jsr:@std/assert@1";
import { DRAIN_COUPURES_MAX, type EloDernierRun, idPostTikTok, repriseDrainElo } from "./rattrapage_elo.ts";

Deno.test("idPostTikTok : l'ID d'un vrai lien de post, photo ou vidéo", () => {
  assertEquals(
    idPostTikTok("https://www.tiktok.com/@martina.lee.348/photo/7715153167029194006"),
    "7715153167029194006",
  );
  assertEquals(
    idPostTikTok("https://www.tiktok.com/@a.b/video/7715437176049159446?is_from_webapp=1"),
    "7715437176049159446",
  );
});

Deno.test("idPostTikTok : rien pour les liens mal collés du 9/12", () => {
  // Lien court suivi d'un bout d'URL : Apify tournait ~5 min dessus.
  assertEquals(idPostTikTok("https://vm.tiktok.com/ZN8QsMspD/www.tiktok.com/@martina.lee.348"), null);
  assertEquals(idPostTikTok("https://vm.tiktok.com/viktoriafatouma.aZN8Q4yWXB/"), null);
  // Texte des slides collé à la place du lien.
  assertEquals(idPostTikTok("Slide 1 Jeg ble forfremmet 6 ganger på 9 år  Her er hemmelighetene mine"), null);
  assertEquals(idPostTikTok(null), null);
  assertEquals(idPostTikTok(""), null);
});

const run = (x: Partial<EloDernierRun>): EloDernierRun => ({ drain: true, done: false, ...x });

Deno.test("reprise : après un lot réussi, première tentative sur l'offset suivant", () => {
  assertEquals(repriseDrainElo(run({ busy: false, offset: 166 }), 166, false), {
    offset: 166,
    essais: 1,
    saute: null,
    coupures: 0,
  });
  assertEquals(repriseDrainElo(null, 0, false).essais, 1);
});

Deno.test("reprise : un worker mort une fois sur le compte → second essai", () => {
  // Heartbeat d'avant ce correctif : busy, sans compteur d'essais.
  assertEquals(repriseDrainElo(run({ busy: true, offset: 165 }), 165, false), {
    offset: 165,
    essais: 2,
    saute: null,
    coupures: 1,
  });
});

Deno.test("reprise : mort deux fois sur le même compte → on le saute", () => {
  assertEquals(DRAIN_COUPURES_MAX, 2);
  assertEquals(repriseDrainElo(run({ busy: true, offset: 165, essais: 2 }), 165, false), {
    offset: 166,
    essais: 1,
    saute: 165,
    coupures: 2,
  });
});

Deno.test("reprise : un kick sur un autre offset, ou minuit, ne compte pas de coupure", () => {
  assertEquals(repriseDrainElo(run({ busy: true, offset: 165, essais: 2 }), 300, false).essais, 1);
  assertEquals(repriseDrainElo(run({ busy: true, offset: 0, essais: 2 }), 0, true), {
    offset: 0,
    essais: 1,
    saute: null,
    coupures: 0,
  });
});
