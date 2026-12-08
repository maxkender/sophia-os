import { assertEquals } from "jsr:@std/assert@1";

import {
  corpsRun,
  DUREE_MAX_MIN,
  ESSAIS_MAX,
  legendeDe,
  lignesDuReleve,
  postsProuves,
  pseudoTiktok,
  suiteDuRun,
} from "./releve_modeles.ts";

const MAINTENANT = "2026-12-08T15:00:00.000Z";
const item = (o: Record<string, unknown>) => ({
  id: "7580000000000000001",
  authorMeta: { name: "Amayareading" },
  isSlideshow: true,
  createTimeISO: "2026-12-01T10:00:00.000Z",
  playCount: 12_000,
  diggCount: 900,
  shareCount: 40,
  collectCount: 300,
  commentCount: 12,
  text: "things to read",
  ...o,
});

Deno.test("pseudoTiktok : sans @, en minuscules", () => {
  assertEquals(pseudoTiktok(" @@Mind.In.Motionx "), "mind.in.motionx");
  assertEquals(pseudoTiktok(null), "");
});

Deno.test("corpsRun : tout le compte, sans image ni vidéo", () => {
  const c = corpsRun("amayareading");
  assertEquals(c.profiles, ["amayareading"]);
  assertEquals(c.resultsPerPage, 1000);
  assertEquals(c.shouldDownloadSlideshowImages, false);
  assertEquals(c.shouldDownloadVideos, false);
});

Deno.test("lignesDuReleve : les posts du compte seulement, une ligne par post, comme le script", () => {
  const lignes = lignesDuReleve("page_blanche", "amayareading", [
    item({}),
    item({}), // doublon
    item({ id: "7580000000000000002", isSlideshow: false, playCount: 50_000 }),
    item({ id: "7580000000000000003", authorMeta: { name: "un.autre" } }), // repost d'un autre compte
    item({ id: "pas-un-id" }),
  ], false, MAINTENANT);
  assertEquals(lignes.length, 2);
  assertEquals(lignes[0], {
    pod: "page_blanche",
    tiktok_id: "7580000000000000001",
    compte: "amayareading",
    url: "https://www.tiktok.com/@amayareading/photo/7580000000000000001",
    publie_le: "2026-12-01T10:00:00.000Z",
    diaporama: true,
    retenu: true,
    vues: 12_000,
    likes: 900,
    partages: 40,
    enregistrements: 300,
    commentaires: 12,
    legende: "things to read",
    releve_le: MAINTENANT,
  });
  // Une vidéo : gardée, pas retenue (le podz ne refait que des diaporamas).
  assertEquals(lignes[1].url, "https://www.tiktok.com/@amayareading/video/7580000000000000002");
  assertEquals(lignes[1].retenu, false);
  assertEquals(postsProuves(lignes), 1);
  // Un podz qui refait aussi des vidéos : retenue, et prouvée.
  const avecVideos = lignesDuReleve("page_blanche", "@AmayaReading", [item({ id: "7580000000000000002", isSlideshow: false, playCount: 50_000 })], true, MAINTENANT);
  assertEquals(avecVideos[0].retenu, true);
  assertEquals(postsProuves(avecVideos), 1);
});

Deno.test("lignesDuReleve : chiffres absents à 0, date et légende absentes à null", () => {
  const [l] = lignesDuReleve("p", "amayareading", [{ id: "7580000000000000009", authorMeta: { name: "amayareading" } }], false, MAINTENANT);
  assertEquals([l.vues, l.likes, l.partages, l.enregistrements, l.commentaires], [0, 0, 0, 0, 0]);
  assertEquals([l.publie_le, l.legende, l.diaporama, l.retenu], [null, null, false, false]);
});

Deno.test("legendeDe : coupée à 500 caractères, sans demi-emoji", () => {
  assertEquals(legendeDe(""), null);
  assertEquals(Array.from(legendeDe("😀".repeat(600))!).length, 500);
  assertEquals(legendeDe("a\ud83d"), "a");
});

Deno.test("suiteDuRun : attendre, ramasser, relancer, abandonner", () => {
  const t = Date.parse(MAINTENANT);
  const il = (min: number) => new Date(t - min * 60_000).toISOString();
  assertEquals(suiteDuRun({ statut: "RUNNING", lanceLe: il(3), essais: 1, maintenant: t }), { faire: "attendre" });
  assertEquals(suiteDuRun({ statut: "TIMING-OUT", lanceLe: il(3), essais: 1, maintenant: t }), { faire: "attendre" });
  assertEquals(suiteDuRun({ statut: "SUCCEEDED", lanceLe: il(3), essais: 1, maintenant: t }), { faire: "ramasser" });
  assertEquals(suiteDuRun({ statut: "FAILED", lanceLe: il(3), essais: 1, maintenant: t }), { faire: "relancer", erreur: "run Apify FAILED" });
  assertEquals(suiteDuRun({ statut: "ABORTED", lanceLe: il(3), essais: ESSAIS_MAX, maintenant: t }), { faire: "abandonner", erreur: "run Apify ABORTED" });
  assertEquals(suiteDuRun({ statut: "RUNNING", lanceLe: il(DUREE_MAX_MIN + 1), essais: 1, maintenant: t }).faire, "abandonner");
});
