import { assertEquals, assertRejects } from "jsr:@std/assert@1";
import { oublierSondeMultiApp } from "./applications_moteur.ts";
import { ID_SOPHIA } from "./multi_app.ts";
import { NOTE_ORIGINAL_POD } from "./pertinence_apps.ts";
import {
  applicationsDesLanguesLivrees,
  applicationsHorsSophia,
  AUTO_VALIDATION_HEURES,
  BANQUE_PODZ,
  CHEMIN_POD,
  controlerImageBanque,
  contenusLivresHorsApplication,
  contenusLivresHorsLangue,
  deckLivre,
  deckLivreApplication,
  deckLivrePret,
  decksApplicationDepuisBase,
  decksApplicationsDepuisBase,
  ecarterApplicationLivraison,
  ecrireDecksApplications,
  estSlideApp,
  fusionnerDecksApps,
  languesDeckLivre,
  livraisonsAutoValidables,
  metadonneesJpeg,
  NOTE_TIER_POD,
  ouvrirApplicationsOriginal,
  pertinenceOriginalApplication,
  LEGENDE_A_ECARTER,
  LEGENDE_A_ECARTER_PERSONNES,
  motifDebutDeMot,
  motsCherches,
  PODS_AVEC_PREUVE,
  prochainJour,
  rangsApplicationsLivraison,
  rapportApplicationsLivraison,
  resumeDecksApps,
  sha256Hex,
  type SlideDeposee,
  type SlideEnvoyee,
  slugSlideApp,
  verifierDecksApplications,
  verifierDepot,
  verifierMarquesApplications,
  verifierOriginal,
  verifierPreuve,
  verifierVideo,
} from "./pods.ts";
import { oublierSondeTiersApplication } from "./tiers_application.ts";

Deno.test("deckLivrePret : toutes les slides doivent avoir leur image", () => {
  assertEquals(deckLivrePret([]), false);
  assertEquals(deckLivrePret(null), false);
  assertEquals(deckLivrePret([{ position: 1, media_id: "a" }, { position: 2, media_id: null }]), false);
  assertEquals(deckLivrePret([{ position: 1, media_id: "a" }, { position: 2, media_id: "b" }]), true);
});

Deno.test("metadonneesJpeg : repère EXIF, ICC, C2PA, commentaires ; ignore JFIF", () => {
  const seg = (m: number, n = 4) => [0xff, m, 0, n + 2, ...new Array(n).fill(0)];
  const jpeg = (...segs: number[][]) => new Uint8Array([0xff, 0xd8, ...segs.flat(), 0xff, 0xda, 0, 2]);
  assertEquals(metadonneesJpeg(jpeg(seg(0xe0))), []);
  assertEquals(metadonneesJpeg(jpeg(seg(0xe0), seg(0xe1), seg(0xe2), seg(0xeb), seg(0xfe))), ["0xe1", "0xe2", "0xeb", "0xfe"]);
  assertEquals(metadonneesJpeg(new Uint8Array([0x89, 0x50])), null);
});

Deno.test("controlerImageBanque : JPEG vertical sans métadonnées, légende en anglais", () => {
  // Un en-tête JPEG : APP0 (JFIF), éventuellement d'autres segments, le SOF0 qui porte
  // hauteur puis largeur, et le début des données (SOS).
  const sof = (l: number, h: number) => [0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, l >> 8, l & 255, 3, ...new Array(9).fill(0)];
  const jpeg = (l: number, h: number, ...segs: number[][]) =>
    new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 6, 0, 0, 0, 0, ...segs.flat(), ...sof(l, h), 0xff, 0xda, 0, 2]);
  const legende = "a red oni demon watching a samurai under a blue sky";
  assertEquals(controlerImageBanque(jpeg(1080, 1920), legende), []);
  assertEquals(controlerImageBanque(jpeg(1080, 1920, [0xff, 0xeb, 0, 4, 0, 0]), legende), [
    "métadonnées 0xeb : réencode l'image sans métadonnées (ni C2PA, ni XMP, ni EXIF)",
  ]);
  assertEquals(controlerImageBanque(jpeg(1920, 1080), legende), ["format 1920×1080 : image verticale 9:16 attendue"]);
  assertEquals(controlerImageBanque(jpeg(540, 960), legende), [`540 px de large (${BANQUE_PODZ.largeurMin} au moins)`]);
  assertEquals(controlerImageBanque(jpeg(1080, 1920), "oni"), [
    "legende : décris l'image en anglais, en 3 mots au moins (elle sert à images --cherche)",
  ]);
  assertEquals(controlerImageBanque(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), legende), ["pas un JPEG"]);
  const lourd = new Uint8Array(BANQUE_PODZ.octetsMax + 1);
  lourd.set(jpeg(1080, 1920));
  assertEquals(controlerImageBanque(lourd, legende)[0], `image de 4.0 Mo (${BANQUE_PODZ.octetsMax / 1_000_000} Mo au plus)`);
});

Deno.test("verifierDepot : langue source, slide de l'app, positions uniques", () => {
  const s = (position: number, position_sophia = false) => ({ position, position_sophia, jpeg_base64: "" });
  assertEquals(verifierDepot({ fr: { slides: [s(1), s(2, true)] } }, "fr"), []);
  assertEquals(verifierDepot({}, "fr"), ["aucun deck"]);
  assertEquals(verifierDepot({ de: { slides: [s(1, true)] } }, "fr"), ["pas de deck dans la langue source (fr)"]);
  assertEquals(verifierDepot({ fr: { slides: [s(1), s(1, true)] } }, "fr"), ["fr : positions en double"]);
  assertEquals(verifierDepot({ fr: { slides: [s(1)] } }, "fr"), ["fr : aucune slide de l'app"]);
});

Deno.test("verifierDepot (label hors Sophia) : une slide de l'application, jamais la couverture", () => {
  const s = (position: number, app?: "app" | "sophia") => ({
    position,
    jpeg_base64: "",
    ...(app === "app" ? { position_app: true } : {}),
    ...(app === "sophia" ? { position_sophia: true } : {}),
  });
  assertEquals(verifierDepot({ en: { slides: [s(1), s(2, "app")] } }, "en", "application"), []);
  // `position_sophia` reste l'alias de la slide de l'app.
  assertEquals(verifierDepot({ en: { slides: [s(1), s(2, "sophia")] } }, "en", "application"), []);
  assertEquals(
    verifierDepot({ en: { slides: [s(1), s(2)] } }, "en", "application"),
    ["en : 0 slide(s) de l'app (une seule attendue)"],
  );
  assertEquals(
    verifierDepot({ en: { slides: [s(1), s(2, "app"), s(3, "app")] } }, "en", "application"),
    ["en : 2 slide(s) de l'app (une seule attendue)"],
  );
  assertEquals(
    verifierDepot({ en: { slides: [s(1, "app"), s(2)] } }, "en", "application"),
    ["en : la slide de l'app ne peut pas être la couverture"],
  );
  // Le chemin Sophia ne lit toujours que `position_sophia`.
  assertEquals(verifierDepot({ en: { slides: [s(1), s(2, "app")] } }, "en"), ["en : aucune slide de l'app"]);
});

Deno.test("decksApplicationDepuisBase : mêmes images, triées, la slide de l'app marquée", () => {
  const d = decksApplicationDepuisBase("unswipe", {
    en: {
      hashtags: "#a",
      slides: [
        { position: 2, media_id: "m2", url: "u2", app: true },
        { position: 1, media_id: "m1", url: null, app: false },
      ],
    },
    fr: { hashtags: "", slides: [{ position: 1, media_id: "f1", url: "v1", app: false }, { position: 2, media_id: "f2", url: "v2", app: true }] },
  });
  assertEquals(d, {
    unswipe: {
      en: {
        hashtags: "#a",
        slides: [
          { position: 1, media_id: "m1", url: null, position_sophia: false },
          { position: 2, media_id: "m2", url: "u2", position_sophia: true },
        ],
      },
      fr: {
        hashtags: "",
        slides: [
          { position: 1, media_id: "f1", url: "v1", position_sophia: false },
          { position: 2, media_id: "f2", url: "v2", position_sophia: true },
        ],
      },
    },
  });
});

Deno.test("applicationsHorsSophia : null dès que le label sert Sophia (ou n'a pas de ligne)", () => {
  assertEquals(applicationsHorsSophia([], "sophia-id"), null);
  assertEquals(applicationsHorsSophia(["sophia-id"], "sophia-id"), null);
  assertEquals(applicationsHorsSophia(["sophia-id", "unswipe-id"], "sophia-id"), null);
  assertEquals(applicationsHorsSophia(["unswipe-id"], "sophia-id"), ["unswipe-id"]);
  assertEquals(applicationsHorsSophia(["micabo-id", "unswipe-id"], "sophia-id"), ["micabo-id", "unswipe-id"]);
});

Deno.test("verifierDepot : accepte une variante régionale, refuse un code mal formé", () => {
  const s = (position: number, position_sophia = false) => ({ position, position_sophia, jpeg_base64: "" });
  // Le test « deux lettres » refusait tout deck brésilien ou latino-américain.
  assertEquals(verifierDepot({ "pt-BR": { slides: [s(1), s(2, true)] } }, "pt-BR"), []);
  assertEquals(verifierDepot({ "es-419": { slides: [s(1), s(2, true)] } }, "es-419"), []);
  assertEquals(
    verifierDepot({ "pt-br": { slides: [s(1), s(2, true)] } }, "pt-br"),
    ["langue invalide : pt-br"],
  );
  assertEquals(
    verifierDepot({ "pt-BRA": { slides: [s(1), s(2, true)] } }, "pt-BRA"),
    ["langue invalide : pt-BRA"],
  );
});

Deno.test("sha256Hex", async () => {
  assertEquals(await sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

Deno.test("verifierOriginal : positions, images, une slide Sophia, inspiration, aucune autre appli", () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  const ref = (n: number) => `https://abc.supabase.co/storage/v1/object/public/medias/brut/7667/${n}.jpg`;
  const ok = [1, 2, 3, 4, 5, 6].map((p) => ({
    position: p,
    media_id: id(p),
    texte_overlay: `slide ${p}`,
    reference_url: ref(p),
    texte_sophia: p === 5 ? "a micro-learning app like the Sophia app" : undefined,
  }));
  const avec = (i: number, champ: Record<string, unknown>) => ok.map((s, k) => (k === i ? { ...s, ...champ } : s));
  assertEquals(verifierOriginal(ok), []);
  assertEquals(verifierOriginal(ok.slice(0, 3)).length > 0, true);
  assertEquals(verifierOriginal(avec(5, { position: 7 })).length > 0, true);
  assertEquals(verifierOriginal(avec(5, { media_id: id(1) })), ["même image utilisée deux fois"]);
  assertEquals(verifierOriginal(avec(5, { texte_overlay: "i use the sophia app" })).length, 1);
  assertEquals(verifierOriginal(avec(5, { texte_overlay: "the vent now app helped" })).length, 1);
  assertEquals(verifierOriginal(avec(4, { texte_overlay: "adapté à l'offre avec turboresume" })).length, 1);
  assertEquals(verifierOriginal(avec(4, { texte_overlay: "je mets mes cours dans bycat" })).length, 1);
  assertEquals(verifierOriginal(avec(4, { texte_overlay: "i practice on elqo.app every day" })).length, 1);
  assertEquals(verifierOriginal(avec(4, { texte_overlay: "j'apprends avec Micabo" })).length, 1);
  assertEquals(verifierOriginal(avec(0, { texte_overlay: "x".repeat(121) })).length, 1);
  assertEquals(verifierOriginal(avec(5, { texte_overlay: " " })), ["#6 : texte vide"]);
  assertEquals(verifierOriginal(avec(4, { texte_sophia: null })), ["0 slide(s) Sophia (une seule attendue)"]);
  assertEquals(verifierOriginal(avec(3, { texte_sophia: "the Sophia app" })).length, 1);
  assertEquals(verifierOriginal(avec(4, { texte_sophia: "a micro-learning app" })).length, 1);
  assertEquals(verifierOriginal(avec(2, { reference_url: "https://p16.tiktokcdn.com/x.jpg" })).length, 1);
  // Slides d'origine envoyées par le podz lui-même (podz 42 et 52, mode texte).
  const refPod = "https://abc.supabase.co/storage/v1/object/public/medias/pods/remakes_saxum/references/sx-002/3.jpg";
  assertEquals(verifierOriginal(avec(2, { reference_url: refPod })), []);
  assertEquals(verifierOriginal(avec(2, { reference_url: refPod.replace("/references/", "/personas/") })).length, 1);
  assertEquals(verifierOriginal(avec(2, { reference_url: refPod.replace("3.jpg", "../x.jpg") })).length, 1);
  assertEquals(verifierOriginal(avec(2, { reference_url: refPod.replace(".jpg", ".png") })).length, 1);
});

Deno.test("verifierOriginal : un label sans Sophia (pod 12) n'a aucune slide d'appli, le reste ne change pas", () => {
  const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  const ref = (n: number) => `https://abc.supabase.co/storage/v1/object/public/medias/brut/7667/${n}.jpg`;
  const base = [1, 2, 3, 4, 5, 6].map((p) => ({ position: p, media_id: id(p), texte_overlay: `slide ${p}`, reference_url: ref(p) }));
  const sansSophia = { sophia: false };
  assertEquals(verifierOriginal(base, sansSophia), []);
  assertEquals(verifierOriginal(base), ["0 slide(s) Sophia (une seule attendue)"]);
  assertEquals(verifierOriginal(base, { sophia: true }), ["0 slide(s) Sophia (une seule attendue)"]);
  const avecSophia = base.map((s) => (s.position === 6 ? { ...s, texte_sophia: "a micro-learning app like the Sophia app" } : s));
  assertEquals(verifierOriginal(avecSophia), []);
  assertEquals(verifierOriginal(avecSophia, sansSophia), [
    "1 slide(s) Sophia : le label ne sert pas Sophia, l'OS place l'appli de chaque compte (aucune attendue)",
  ]);
  // Le texte de base ne cite toujours aucune appli : micabo et UnSwipe sont placés par l'OS.
  const avec = (champ: Record<string, unknown>) => base.map((s) => (s.position === 4 ? { ...s, ...champ } : s));
  assertEquals(verifierOriginal(avec({ texte_overlay: "i put my notes in micabo" }), sansSophia), ["#4 : mention d'appli interdite"]);
  assertEquals(verifierOriginal(avec({ texte_overlay: "unswipe blocks my reels" }), sansSophia), ["#4 : mention d'appli interdite"]);
  assertEquals(verifierOriginal(avec({ texte_overlay: "i make my flashcards on Quizlet" }), sansSophia), ["#4 : mention d'appli interdite"]);
  assertEquals(verifierOriginal(avec({ texte_overlay: "Penman... best app out there" }), sansSophia), ["#4 : mention d'appli interdite"]);
  assertEquals(verifierOriginal(base.slice(0, 3), sansSophia), ["3 slides (4 à 10 attendues)"]);
  // Mode texte (podz 42 et 52) : UNE slide d'appli marquée, jamais la couverture.
  const slot = (p: number) => base.map((s) => (s.position === p ? { ...s, slide_app: true } : s));
  assertEquals(verifierOriginal(slot(6), sansSophia), []);
  assertEquals(verifierOriginal(slot(1), sansSophia), ["#1 : la slide d'appli ne peut pas être la couverture"]);
  assertEquals(verifierOriginal(slot(6).map((s) => (s.position === 5 ? { ...s, slide_app: true } : s)), sansSophia), ["2 slides d'appli (une au plus)"]);
  assertEquals(verifierOriginal(avecSophia.map((s) => (s.position === 3 ? { ...s, slide_app: true } : s))), [
    "1 slide(s) d'appli : un label qui sert Sophia met sa version Sophia dans texte_sophia",
  ]);
  // Son texte de base reste sans appli : l'OS y écrit la pub.
  assertEquals(verifierOriginal(slot(6).map((s) => (s.position === 6 ? { ...s, texte_overlay: "i use the calyra app" } : s)), sansSophia), ["#6 : mention d'appli interdite"]);
});

Deno.test("PODS_AVEC_PREUVE : pods 4, 5, 7, 8, 9 et 12 seulement", () => {
  assertEquals([...PODS_AVEC_PREUVE].sort(), [
    "originaux_alpha_male",
    "originaux_alpha_yellow",
    "originaux_beau_smart_girl",
    "originaux_clean_study",
    "originaux_rh",
    "originaux_smart_girl",
  ]);
});

Deno.test("verifierPreuve : 200 k vues en 30 jours suffisent ; sinon des contenus du label à faire mesurer par l'OS", () => {
  const jour = "2026-10-15";
  const tiktok = (vues: number, publie_le: string, url = "https://www.tiktok.com/@stonemag.co/video/7689427930929319176") => ({
    type: "tiktok",
    url,
    vues,
    publie_le,
  });
  const os = { type: "os", contenu_id: "2A9D2D47-9EBA-4122-BBBA-49A09BA8A933" };
  const preuve = (...references: unknown[]) => ({ schema: "N skills that'll make you dangerously X in your 20s", references });

  assertEquals(verifierPreuve(preuve(tiktok(1_300_000, "2026-09-25")), jour), { erreurs: [], tiktokSuffit: true, contenusOs: [] });
  // Pile 30 jours : encore valable ; 31 : trop vieux. Sous 200 k : ne suffit pas.
  assertEquals(verifierPreuve(preuve(tiktok(200_000, "2026-09-15")), jour).tiktokSuffit, true);
  assertEquals(verifierPreuve(preuve(tiktok(900_000, "2026-09-14")), jour).tiktokSuffit, false);
  assertEquals(verifierPreuve(preuve(tiktok(199_999, "2026-10-10")), jour).tiktokSuffit, false);
  // Un contenu du label : rien ne suffit encore, l'OS recalcule son r (uuid en minuscules, sans doublon).
  assertEquals(verifierPreuve(preuve(os, os, tiktok(5_000, "2026-10-01")), jour), {
    erreurs: [],
    tiktokSuffit: false,
    contenusOs: ["2a9d2d47-9eba-4122-bbba-49a09ba8a933"],
  });

  assertEquals(verifierPreuve(null, jour).erreurs.length, 2);
  assertEquals(verifierPreuve({ schema: " ", references: [tiktok(300_000, "2026-10-01")] }, jour).erreurs, [
    "preuve : schéma d'accroche manquant",
  ]);
  assertEquals(verifierPreuve(preuve(tiktok(300_000, "2026-10-16")), jour).erreurs, ["preuve #1 : date de publication dans le futur"]);
  assertEquals(verifierPreuve(preuve(tiktok(300_000, "16/10/2026")), jour).erreurs.length, 1);
  const lienFaux = verifierPreuve(preuve(tiktok(300_000, "2026-10-01", "https://tiktok.com/x")), jour);
  assertEquals(lienFaux.erreurs, ["preuve #1 : lien TikTok invalide"]);
  assertEquals(lienFaux.tiktokSuffit, false);
  assertEquals(verifierPreuve(preuve(tiktok(-3, "2026-10-01")), jour).erreurs, ["preuve #1 : vues invalides"]);
  assertEquals(verifierPreuve(preuve({ type: "os", contenu_id: "2a9d2d47" }), jour).erreurs.length, 1);
  assertEquals(verifierPreuve(preuve({ type: "instagram" }), jour).erreurs.length, 1);
  assertEquals(verifierPreuve(preuve(...Array(7).fill(os)), jour).erreurs.length, 1);
});

/** Client minimal : `from(table)` → filtres eq/in appliqués sur des lignes fixes. */
function faux(tables: Record<string, Record<string, unknown>[]>) {
  return {
    from(table: string) {
      let lignes = tables[table] ?? [];
      const q = {
        select: () => q,
        eq: (c: string, v: unknown) => ((lignes = lignes.filter((l) => l[c] === v)), q),
        in: (c: string, vs: unknown[]) => ((lignes = lignes.filter((l) => vs.includes(l[c]))), q),
        // Pagination keyset (lireTout) : gt / order / limit.
        gt: (c: string, v: unknown) => ((lignes = lignes.filter((l) => String(l[c]) > String(v))), q),
        order: (c: string) => ((lignes = [...lignes].sort((a, b) => String(a[c]).localeCompare(String(b[c])))), q),
        limit: (n: number) => ((lignes = lignes.slice(0, n)), q),
        then: (ok: (r: { data: unknown; error: null }) => unknown) => Promise.resolve(ok({ data: lignes, error: null })),
      };
      return q;
    },
  };
}

Deno.test("contenusLivresHorsLangue : retire les livrés sans deck complet dans la langue", async () => {
  const sb = faux({
    contenus: [
      { id: "a", livre: true },
      { id: "b", livre: true },
      { id: "c", livre: false },
    ],
    contenu_langues: [
      { contenu_id: "a", langue: "en", slides: [{ position: 1, media_id: "m1" }] },
      { contenu_id: "b", langue: "en", slides: [{ position: 1, media_id: null }] },
      { contenu_id: "a", langue: "fr", slides: [{ position: 1, media_id: "m2" }] },
      { contenu_id: "b", langue: "fr", slides: [{ position: 1, media_id: "m3" }] },
    ],
  });
  assertEquals([...(await contenusLivresHorsLangue(sb, "en"))], ["b"]);
  assertEquals([...(await contenusLivresHorsLangue(sb, "fr"))], []);
  assertEquals([...(await contenusLivresHorsLangue(sb, "de"))].sort(), ["a", "b"]);
});

Deno.test("verifierVideo : chemins du pod, textes, comptes uniques", () => {
  const c = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
  const item = (n: number) => ({
    compte_id: c(n),
    reaction_path: `pods/reactions_ugc/reactions/hook-01/${c(n)}.mp4`,
    texte_ecran: "je pourrais EMBRASSER la personne qui m'a montré ça",
    legende: "#culture #apprendre #astuce",
  });
  assertEquals(verifierVideo("reactions_ugc", [item(1), item(2)]), []);
  assertEquals(verifierVideo("reactions_ugc", []), ["aucun compte"]);
  assertEquals(verifierVideo("reactions_ugc", [item(1), item(1)]), ["même compte deux fois"]);
  assertEquals(verifierVideo("reactions_ugc", [{ ...item(1), reaction_path: "autre/x.mp4" }]).length, 1);
  assertEquals(verifierVideo("reactions_ugc", [{ ...item(1), texte_ecran: " " }]).length, 1);
});

Deno.test("prochainJour : demain au plus tôt, puis le lendemain de la dernière vidéo", () => {
  assertEquals(prochainJour(null, "2026-10-06"), "2026-10-07");
  assertEquals(prochainJour("2026-10-01", "2026-10-06"), "2026-10-07");
  assertEquals(prochainJour("2026-10-09", "2026-10-06"), "2026-10-10");
  assertEquals(prochainJour("2026-12-31", "2026-12-30"), "2027-01-01");
});

Deno.test("CHEMIN_POD : personas, réactions et sources seulement", () => {
  const id = "00000000-0000-4000-8000-000000000001";
  assertEquals(CHEMIN_POD.test(`personas/${id}.jpg`), true);
  assertEquals(CHEMIN_POD.test(`reactions/hook-01/${id}.mp4`), true);
  assertEquals(CHEMIN_POD.test(`../propre/x.jpg`), false);
  assertEquals(CHEMIN_POD.test(`reactions/hook-01/${id}.mov`), false);
  assertEquals(CHEMIN_POD.test(`sources/hook-01/reaction.mp4`), true);
  assertEquals(CHEMIN_POD.test(`sources/hook-01/${id}.jpg`), true);
  assertEquals(CHEMIN_POD.test(`sources/hook-01/autre.mp4`), false);
  assertEquals(CHEMIN_POD.test(`sources/../x/reaction.mp4`), false);
  assertEquals(CHEMIN_POD.test(`references/sx-002/3.jpg`), true);
  assertEquals(CHEMIN_POD.test(`references/sx-002/12.jpg`), true);
  assertEquals(CHEMIN_POD.test(`references/sx-002/3.png`), false);
  assertEquals(CHEMIN_POD.test(`references/../x/3.jpg`), false);
  assertEquals(CHEMIN_POD.test(`references/sx-002/autre.jpg`), false);
});

// ---------------------------------------------------------------------------
// Decks d'application livrés (0276)
// ---------------------------------------------------------------------------

Deno.test("verifierDecksApplications : slug, langue Sophia, positions, une slide de l'app hors couverture", () => {
  const img = (position: number, app = false) => ({ position, position_app: app, jpeg_base64: "x" });
  const rep = (position: number) => ({ position, reprendre: true });
  const langues = new Set(["fr", "en"]);
  const positions = new Map([["fr", [1, 2, 3]], ["en", [1, 2, 3]]]);
  const pubs = new Map([["fr", [3]]]);
  const ok = { unswipe: { fr: { slides: [rep(1), img(2, true), rep(3)] } } };
  const v = (d: unknown, p: Map<string, number[]> = positions) =>
    verifierDecksApplications(d as Parameters<typeof verifierDecksApplications>[0], langues, p);
  assertEquals(v(ok), []);
  assertEquals(v(undefined), []);
  // position_sophia vaut alias de position_app.
  assertEquals(v({ unswipe: { fr: { slides: [rep(1), { position: 2, position_sophia: true, jpeg_base64: "x" }, rep(3)] } } }), []);
  assertEquals(v({ "Un Swipe": { fr: ok.unswipe.fr } }), ["application invalide : Un Swipe"]);
  assertEquals(v({ sophia: { fr: ok.unswipe.fr } }).length, 1);
  assertEquals(v({ unswipe: {} }), ["unswipe : aucun deck"]);
  assertEquals(v({ unswipe: { de: ok.unswipe.fr } }), ["unswipe de : pas de deck Sophia dans cette langue"]);
  assertEquals(v({ unswipe: { fra: ok.unswipe.fr } }), ["unswipe : langue invalide : fra"]);
  assertEquals(v({ unswipe: { fr: { slides: [] } } }), ["unswipe fr : deck vide"]);
  assertEquals(v({ unswipe: { fr: { slides: [rep(1), img(1, true), rep(3)] } } }).includes("unswipe fr : positions en double"), true);
  assertEquals(v({ unswipe: { fr: { slides: [rep(1), img(2), rep(3)] } } }), [
    "unswipe fr : 0 slide(s) de l'app (une seule attendue)",
  ]);
  assertEquals(v({ unswipe: { fr: { slides: [rep(1), img(2, true), img(3, true)] } } }), [
    "unswipe fr : 2 slide(s) de l'app (une seule attendue)",
  ]);
  assertEquals(v({ unswipe: { fr: { slides: [img(1, true), rep(2), rep(3)] } } }), [
    "unswipe fr : la slide de l'app ne peut pas être la couverture",
  ]);
  assertEquals(v({ unswipe: { fr: { slides: [rep(1), img(2, true)] } } }), [
    "unswipe fr : positions 1,2 au lieu de celles du deck Sophia (1,2,3)",
  ]);
  assertEquals(v({ unswipe: { fr: { slides: [rep(1), { position: 2, position_app: true, reprendre: true }, rep(3)] } } }), [
    "unswipe fr #2 : la slide de l'app doit être une image (pas reprendre)",
  ]);
  assertEquals(v({ unswipe: { fr: { slides: [{ position: 1 }, img(2, true), rep(3)] } } }), [
    "unswipe fr #1 : image manquante (jpeg_base64 ou reprendre)",
  ]);
  // Reprendre la slide Sophia : ce serait la pub Sophia dans le deck Unswipe.
  assertEquals(verifierDecksApplications(ok, langues, positions, pubs), ["unswipe fr #3 : reprendrait la slide Sophia"]);
  // Langue sans positions connues : pas de comparaison.
  assertEquals(v(ok, new Map()), []);
  assertEquals(estSlideApp({ position_app: true }), true);
  assertEquals(estSlideApp({ position_sophia: true }), true);
  assertEquals(estSlideApp({}), false);
});

type L = Record<string, unknown>;
interface Ecrit {
  table: string;
  op: "update" | "upsert";
  valeurs: unknown;
  options?: { onConflict?: string; ignoreDuplicates?: boolean };
}

/** Faux PostgREST à état, qui journalise les écritures. */
function fauxEtat(tables: Record<string, L[]>, ecrits: Ecrit[]) {
  return {
    from(table: string) {
      const filtres: Array<(l: L) => boolean> = [];
      let op: "select" | "update" | "upsert" = "select";
      let valeurs: unknown = null;
      let options: Ecrit["options"];
      let mode: "liste" | "un" = "liste";
      const lignes = () => (tables[table] ??= []);
      const executer = () => {
        if (op === "select") {
          const r = lignes().filter((l) => filtres.every((f) => f(l)));
          return mode === "un" ? { data: r[0] ?? null, error: null } : { data: r, error: null };
        }
        ecrits.push({ table, op, valeurs, options });
        if (op === "update") {
          for (const l of lignes().filter((l) => filtres.every((f) => f(l)))) Object.assign(l, valeurs);
        } else {
          const cles = (options?.onConflict ?? "id").split(",");
          const v = valeurs as L;
          const ex = lignes().find((l) => cles.every((c) => l[c] === v[c]));
          if (ex && !options?.ignoreDuplicates) Object.assign(ex, v);
          if (!ex) lignes().push({ ...v });
        }
        return { data: null, error: null };
      };
      const q = {
        select: () => q,
        limit: () => q,
        // Pagination keyset (lireTout) : sans effet sur ces petits jeux de lignes, triés à la main.
        order: () => q,
        gt: (c: string, v: unknown) => (filtres.push((l) => String(l[c]) > String(v)), q),
        eq: (c: string, v: unknown) => (filtres.push((l) => l[c] === v), q),
        in: (c: string, vs: unknown[]) => (filtres.push((l) => vs.includes(l[c])), q),
        update: (v: unknown) => ((op = "update"), (valeurs = v), q),
        upsert: (v: unknown, o?: Ecrit["options"]) => ((op = "upsert"), (valeurs = v), (options = o), q),
        maybeSingle: () => ((mode = "un"), q),
        single: () => ((mode = "un"), q),
        then: (ok: (r: unknown) => unknown, ko?: (e: unknown) => unknown) => Promise.resolve(executer()).then(ok, ko),
      };
      return q;
    },
  };
}

const UNSWIPE_APP = { id: "app-unswipe", slug: "unswipe" };
const deckApp = (statut: string, slides: L[]) => ({ contenu_id: "c1", langue: "fr", variante: "unswipe", statut, slides });

Deno.test("deckLivreApplication : deck pret fourni par le pod, tel quel, sans écriture", async () => {
  const ecrits: Ecrit[] = [];
  const slides = [
    { position: 1, media_id: "m1", texte_overlay: "", position_sophia: false },
    { position: 2, media_id: "m2u", texte_overlay: "", position_sophia: true },
  ];
  const sb = fauxEtat({
    contenu_langue_decks: [deckApp("pret", slides)],
    contenu_langues: [{ contenu_id: "c1", langue: "fr", hashtags: " #a #b " }],
  }, ecrits);
  assertEquals(await deckLivreApplication(sb, "c1", "fr", UNSWIPE_APP), { statut: "pret", slides, hashtags: "#a #b", cuit: false });
  assertEquals(await deckLivreApplication(sb, "c1", "en", UNSWIPE_APP), {
    statut: "ineligible",
    raison: "contenu livré : pas de deck unswipe en en",
  });
  assertEquals(ecrits, []);
});

Deno.test("deckLivreApplication : deck incomplet ou non prêt → inéligible", async () => {
  for (const ligne of [deckApp("pret", [{ position: 1, media_id: null }]), deckApp("echec", [{ position: 1, media_id: "m" }])]) {
    const sb = fauxEtat({ contenu_langue_decks: [ligne], contenu_langues: [] }, []);
    assertEquals((await deckLivreApplication(sb, "c1", "fr", UNSWIPE_APP)).statut, "ineligible");
  }
});

Deno.test("contenusLivresHorsApplication : retire les livrés sans deck de CETTE application prêt dans la langue", async () => {
  const sb = faux({
    contenus: [
      { id: "a", livre: true },
      { id: "b", livre: true },
      { id: "c", livre: true },
      { id: "d", livre: false },
    ],
    contenu_langue_decks: [
      { contenu_id: "a", langue: "fr", variante: "unswipe", statut: "pret", slides: [{ position: 1, media_id: "m" }] },
      { contenu_id: "b", langue: "fr", variante: "unswipe", statut: "pret", slides: [{ position: 1, media_id: null }] },
      { contenu_id: "c", langue: "fr", variante: "autre", statut: "pret", slides: [{ position: 1, media_id: "m" }] },
      { contenu_id: "c", langue: "en", variante: "unswipe", statut: "pret", slides: [{ position: 1, media_id: "m" }] },
    ],
  });
  assertEquals([...(await contenusLivresHorsApplication(sb, "fr", UNSWIPE_APP))].sort(), ["b", "c"]);
  assertEquals([...(await contenusLivresHorsApplication(sb, "en", UNSWIPE_APP))].sort(), ["a", "b"]);
});

function mondeValidation() {
  return {
    applications: [{ id: "app-unswipe", slug: "unswipe" }] as L[],
    contenu_langues: [{ id: "cl-fr", contenu_id: "c1", langue: "fr" }] as L[],
    contenu_langue_decks: [] as L[],
    contenu_pertinences: [] as L[],
    contenu_tiers_application: [] as L[],
    contenu_application_tier_etat: [] as L[],
    media_library: [{ id: "m1" }, { id: "m2u" }] as L[],
  };
}
const LIVRAISON = {
  id: "liv-1",
  decks_applications: {
    unswipe: {
      fr: {
        hashtags: "#pod",
        slides: [
          { position: 2, media_id: "m2u", url: "u2", position_sophia: true },
          { position: 1, media_id: "m1", url: "u1", position_sophia: false },
        ],
      },
    },
  },
};

Deno.test("ecrireDecksApplications : deck pret origine pod, réserve éligible (note 60), rang B sans écraser", async () => {
  oublierSondeTiersApplication();
  const ecrits: Ecrit[] = [];
  const tables = mondeValidation();
  // Rang déjà vécu pour Unswipe : jamais écrasé (ignoreDuplicates).
  tables.contenu_tiers_application.push({ contenu_id: "c1", application_id: "app-unswipe", tier: "S" });
  const sb = fauxEtat(tables, ecrits);
  const slugs = await ecrireDecksApplications(sb, "c1", LIVRAISON, { tierForce: null, pertinenceScore: 32.4, pod: "page_blanche" });
  assertEquals(slugs, ["unswipe"]);
  const [deck] = tables.contenu_langue_decks;
  assertEquals(deck.contenu_langue_id, "cl-fr");
  assertEquals(deck.application_id, "app-unswipe");
  assertEquals(deck.variante, "unswipe");
  assertEquals(deck.statut, "pret");
  assertEquals(deck.raison, null);
  assertEquals(deck.slides, [
    { position: 1, media_id: "m1", texte_overlay: "", position_sophia: false },
    { position: 2, media_id: "m2u", texte_overlay: "", position_sophia: true },
  ]);
  assertEquals(deck.placement, { origine: "pod", pod: "page_blanche", livraison_id: "liv-1", hashtags_pod: "#pod" });
  const [p] = tables.contenu_pertinences;
  assertEquals([p.eligible, p.note, p.score, p.prompt_cle], [true, 60, 50, "pod"]);
  const tiers = ecrits.find((e) => e.table === "contenu_tiers_application")!;
  assertEquals(tiers.options, { onConflict: "contenu_id,application_id", ignoreDuplicates: true });
  assertEquals((tiers.valeurs as L).tier, "B");
  assertEquals((tiers.valeurs as L).passages_prevus, 2);
  assertEquals(tables.contenu_tiers_application[0].tier, "S");
  assertEquals(tables.media_library.every((m) => m.contenu_id === "c1"), true);
  // Jamais le deck Sophia.
  assertEquals(ecrits.some((e) => e.table === "contenu_langues"), false);
  oublierSondeTiersApplication();
});

Deno.test("ecrireDecksApplications : rang imposé A → note 70, tier A ; pertinence haute gardée", async () => {
  oublierSondeTiersApplication();
  const tables = mondeValidation();
  await ecrireDecksApplications(fauxEtat(tables, []), "c1", LIVRAISON, { tierForce: "A", pertinenceScore: 88, pod: "page_blanche" });
  assertEquals([tables.contenu_pertinences[0].note, tables.contenu_pertinences[0].score], [70, 88]);
  assertEquals([tables.contenu_tiers_application[0].tier, tables.contenu_tiers_application[0].passages_prevus], ["A", 4]);
  oublierSondeTiersApplication();
});

Deno.test("ecrireDecksApplications : label hors Sophia → le rang calculé (tierApp) va à l'application", async () => {
  oublierSondeTiersApplication();
  const tables = mondeValidation();
  await ecrireDecksApplications(fauxEtat(tables, []), "c1", LIVRAISON, {
    tierForce: null,
    pertinenceScore: 91,
    pod: "remakes_mentalapp",
    tierApp: "A",
  });
  assertEquals([tables.contenu_pertinences[0].note, tables.contenu_pertinences[0].score], [70, 91]);
  assertEquals([tables.contenu_tiers_application[0].tier, tables.contenu_tiers_application[0].passages_prevus], ["A", 4]);
  // Rang imposé par l'admin : il passe aussi par `tierApp` (la validation le lui donne).
  const t2 = mondeValidation();
  await ecrireDecksApplications(fauxEtat(t2, []), "c1", LIVRAISON, { tierForce: "C", pertinenceScore: 91, pod: "p", tierApp: "C" });
  assertEquals(t2.contenu_tiers_application[0].tier, "C");
  oublierSondeTiersApplication();
});

Deno.test("ecrireDecksApplications : rien à écrire sans decks ; lève si la langue manque au contenu", async () => {
  const ecrits: Ecrit[] = [];
  const opts = { tierForce: null, pertinenceScore: 0, pod: "p" };
  assertEquals(await ecrireDecksApplications(fauxEtat(mondeValidation(), ecrits), "c1", { id: "x" }, opts), []);
  assertEquals(ecrits, []);
  const tables = mondeValidation();
  tables.contenu_langues = [];
  await assertRejects(() => ecrireDecksApplications(fauxEtat(tables, []), "c1", LIVRAISON, opts));
});

// ---------------------------------------------------------------------------
// Originaux ouverts aux autres applications du label
// ---------------------------------------------------------------------------

Deno.test("pertinenceOriginalApplication : note d'un original (B), seul le sujet décide hors Sophia", () => {
  assertEquals(NOTE_ORIGINAL_POD, NOTE_TIER_POD.B);
  assertEquals(pertinenceOriginalApplication("app-unswipe", 50), { note: 60, eligible: true });
  assertEquals(pertinenceOriginalApplication("app-unswipe", 49), { note: 60, eligible: false });
  assertEquals(pertinenceOriginalApplication(ID_SOPHIA, 0), { note: 60, eligible: true });
});

function mondeOriginal() {
  return {
    label_applications: [
      { label_id: "l1", application_id: ID_SOPHIA },
      { label_id: "l1", application_id: "app-unswipe" },
      { label_id: "l1", application_id: "app-micabo" },
      { label_id: "l-sophia", application_id: ID_SOPHIA },
    ] as L[],
    applications: [
      { id: ID_SOPHIA, slug: "sophia" },
      { id: "app-unswipe", slug: "unswipe" },
      { id: "app-micabo", slug: "micabo" },
    ] as L[],
    prompts: [
      { cle: "pertinence_unswipe", contenu: "P UNSWIPE" },
      { cle: "pertinence_micabo", contenu: "P MICABO" },
    ] as L[],
    // Ligne de la campagne de rattrapage : note des vues (27,5), inéligible.
    contenu_pertinences: [
      { contenu_id: "c1", application_id: "app-unswipe", score: 55, note: 27.5, eligible: false, raison: "campagne", prompt_cle: "pertinence_unswipe" },
    ] as L[],
    contenu_tiers_application: [] as L[],
    contenu_application_tier_etat: [] as L[],
    passages: [] as L[],
  };
}

Deno.test("ouvrirApplicationsOriginal : score repris sans appel, sinon noté ; rang B pour l'éligible seulement", async () => {
  oublierSondeMultiApp();
  oublierSondeTiersApplication();
  const tables = mondeOriginal();
  const ecrits: Ecrit[] = [];
  const appels: unknown[] = [];
  const noter = (i: unknown) => (appels.push(i), Promise.resolve({ score: 40, reason: "hors sujet" }));
  const r = await ouvrirApplicationsOriginal(
    fauxEtat(tables, ecrits),
    "c1",
    "l1",
    { accroche: "hook", legende: "légende", pod: "originaux_weird_alpha" },
    noter,
  );
  assertEquals(r, [
    { slug: "micabo", score: 40, eligible: false, repris: false },
    { slug: "unswipe", score: 55, eligible: true, repris: true },
  ]);
  assertEquals(appels, [{ caption: "légende", hookText: "hook", instructions: "P MICABO" }]);
  const unswipe = tables.contenu_pertinences.find((l) => l.application_id === "app-unswipe")!;
  assertEquals([unswipe.score, unswipe.note, unswipe.eligible, unswipe.raison, unswipe.prompt_cle], [55, 60, true, "campagne", "pertinence_unswipe"]);
  const micabo = tables.contenu_pertinences.find((l) => l.application_id === "app-micabo")!;
  assertEquals([micabo.score, micabo.note, micabo.eligible, micabo.raison, micabo.prompt_cle], [40, 60, false, "hors sujet", "pertinence_micabo"]);
  // Jamais de ligne Sophia.
  assertEquals(tables.contenu_pertinences.some((l) => l.application_id === ID_SOPHIA), false);
  assertEquals(tables.contenu_tiers_application.map((l) => [l.application_id, l.tier, l.passages_prevus]), [["app-unswipe", "B", 2]]);
  const rang = ecrits.find((e) => e.table === "contenu_tiers_application")!;
  assertEquals(rang.options, { onConflict: "contenu_id,application_id", ignoreDuplicates: true });

  // Rejouer : tout est repris, aucun appel.
  const r2 = await ouvrirApplicationsOriginal(fauxEtat(tables, []), "c1", "l1", { accroche: "", legende: "", pod: "p" }, noter);
  assertEquals(r2.map((x) => [x.slug, x.repris]), [["micabo", true], ["unswipe", true]]);
  assertEquals(appels.length, 1);
  oublierSondeMultiApp();
  oublierSondeTiersApplication();
});

Deno.test("ouvrirApplicationsOriginal : label Sophia seul, ou application sans prompt → rien", async () => {
  oublierSondeMultiApp();
  oublierSondeTiersApplication();
  const ecrits: Ecrit[] = [];
  const noter = () => Promise.reject(new Error("appel inattendu"));
  const texte = { accroche: "a", legende: "l", pod: "p" };
  assertEquals(await ouvrirApplicationsOriginal(fauxEtat(mondeOriginal(), ecrits), "c2", "l-sophia", texte, noter), []);
  const sansPrompt = mondeOriginal();
  sansPrompt.prompts = [];
  assertEquals(await ouvrirApplicationsOriginal(fauxEtat(sansPrompt, ecrits), "c2", "l1", texte, noter), []);
  assertEquals(ecrits, []);
  oublierSondeMultiApp();
  oublierSondeTiersApplication();
});

// ---------------------------------------------------------------------------
// Validation automatique des podz sûrs
// ---------------------------------------------------------------------------

Deno.test("livraisonsAutoValidables : podz sûr et actif, délai écoulé, ni vidéo ni échec, la plus ancienne d'abord", () => {
  assertEquals(AUTO_VALIDATION_HEURES, 12);
  const pods = [
    { slug: "sur", actif: true, auto_validation: true, auto_validation_heures: 12 },
    { slug: "vite", actif: true, auto_validation: true, auto_validation_heures: 2 },
    { slug: "defaut", actif: true, auto_validation: true, auto_validation_heures: null },
    { slug: "manuel", actif: true, auto_validation: false, auto_validation_heures: 12 },
    { slug: "pause", actif: false, auto_validation: true, auto_validation_heures: 12 },
  ];
  const maintenant = new Date("2026-10-21T12:00:00Z");
  const l = (id: string, pod: string, heures: number, autre: Record<string, unknown> = {}) => ({
    id,
    pod,
    type: "original",
    statut: "a_valider",
    depose_le: new Date(maintenant.getTime() - heures * 3_600_000).toISOString(),
    auto_erreur: null as string | null,
    ...autre,
  });
  const livraisons = [
    l("trop-tot", "sur", 11.9),
    l("pile", "sur", 12),
    l("vieille", "sur", 30),
    l("manuel", "manuel", 30),
    l("pause", "pause", 30),
    l("vite", "vite", 3),
    l("video", "sur", 30, { type: "video" }),
    l("echec", "sur", 30, { auto_erreur: "déjà rejetee" }),
    l("rejetee", "sur", 30, { statut: "rejetee" }),
    l("sans-date", "sur", 30, { depose_le: null }),
    l("defaut", "defaut", 12.5),
  ];
  assertEquals(livraisonsAutoValidables(pods, livraisons, maintenant).map((x) => x.id), ["vieille", "defaut", "pile", "vite"]);
  assertEquals(livraisonsAutoValidables([], livraisons, maintenant), []);
});

Deno.test("motsCherches : 3 lettres au moins, 5 mots au plus, sans caractères de filtre", () => {
  assertEquals(motsCherches("Desk  laptop, a"), ["desk", "laptop"]);
  assertEquals(motsCherches("café%_ (night)"), ["café", "night"]);
  assertEquals(motsCherches("one two three four five six seven"), ["one", "two", "three", "four", "five"]);
  assertEquals(motsCherches("  "), []);
});

Deno.test("LEGENDE_A_ECARTER : une personne entière, du texte ou un collage, jamais une main seule", () => {
  const ecartee = (caption: string) => new RegExp(LEGENDE_A_ECARTER, "i").test(caption);
  assertEquals(ecartee("The image shows a young woman sitting at a desk with a notebook and a pen."), true);
  assertEquals(ecartee("The image shows a person sitting at a desk with their head in their hands."), true);
  assertEquals(ecartee("The image shows a Man in a suit holding a glass of whiskey."), true);
  assertEquals(ecartee("The image shows a woman's face reflected in a mirror."), true);
  assertEquals(ecartee("The image is a collage of three photos."), true);
  assertEquals(ecartee('The image shows a dimly lit room with a quote that reads "keep going".'), true);
  assertEquals(ecartee("The image shows a person's hand holding a pen and writing in an open notebook."), false);
  assertEquals(ecartee("The image shows a person's legs and feet standing on a bed of fallen leaves."), false);
  assertEquals(ecartee("The image shows a desk with a laptop, a notebook, and a white mug on it."), false);
  assertEquals(ecartee("The image shows handwritten notes next to a menu and a human body model."), false);
});

Deno.test("motifDebutDeMot : le mot en début de mot (Postgres \\m), rien d'autre", () => {
  assertEquals(motifDebutDeMot("man"), "\\mman");
  assertEquals(motifDebutDeMot("running"), "\\mrunning");
  assertEquals(motifDebutDeMot("man's"), "\\mman's");
  assertEquals(motifDebutDeMot("a.*b"), "\\mab");
});

Deno.test("LEGENDE_A_ECARTER_PERSONNES : une fille entière oui, un visage mis en avant ou du texte non", () => {
  const ecartee = (caption: string) => new RegExp(LEGENDE_A_ECARTER_PERSONNES, "i").test(caption);
  assertEquals(ecartee("The image shows a young woman jogging on a path with a beautiful view of the ocean at sunset."), false);
  assertEquals(ecartee("The image shows a young woman lying on her stomach on a bed, reading a book."), false);
  assertEquals(ecartee("The image shows a woman's face reflected in a mirror."), true);
  assertEquals(ecartee("The image is a selfie of a young girl running on a path in a park."), true);
  assertEquals(ecartee("The image shows a young actress smiling at the camera."), true);
  assertEquals(ecartee('The image shows a dimly lit room with a quote that reads "keep going".'), true);
  assertEquals(ecartee("The image is a collage of three photos."), true);
});

// ---------------------------------------------------------------------------
// Variante régionale → langue de base, pour les contenus livrés seulement
// ---------------------------------------------------------------------------

Deno.test("languesDeckLivre : la variante régionale d'abord, puis sa langue de base, jamais l'inverse", () => {
  assertEquals(languesDeckLivre("pt-BR"), ["pt-BR", "pt"]);
  assertEquals(languesDeckLivre("es-419"), ["es-419", "es"]);
  assertEquals(languesDeckLivre("fr"), ["fr"]);
  assertEquals(languesDeckLivre("pt"), ["pt"]);
});

const ok = (m: string) => [{ position: 1, media_id: m, texte_overlay: "", position_sophia: false }];

Deno.test("contenusLivresHorsLangue : un deck portugais sert un compte brésilien, pas l'inverse", async () => {
  const sb = faux({
    contenus: [
      { id: "pt-seul", livre: true },
      { id: "br-seul", livre: true },
    ],
    contenu_langues: [
      { contenu_id: "pt-seul", langue: "pt", slides: ok("m1") },
      { contenu_id: "br-seul", langue: "pt-BR", slides: ok("m2") },
    ],
  });
  assertEquals([...(await contenusLivresHorsLangue(sb, "pt-BR"))], []);
  // Un compte portugais n'a pas droit au deck brésilien.
  assertEquals([...(await contenusLivresHorsLangue(sb, "pt"))], ["br-seul"]);
});

Deno.test("deckLivre : la variante exacte si elle est prête, sinon la langue de base, légende comprise", async () => {
  const exacte = faux({
    contenu_langues: [
      { contenu_id: "c1", langue: "pt", slides: ok("m-pt"), hashtags: "#pt" },
      { contenu_id: "c1", langue: "pt-BR", slides: ok("m-br"), hashtags: "#br" },
    ],
  });
  assertEquals(await deckLivre(exacte, "c1", "pt-BR"), { slides: ok("m-br"), hashtags: "#br" });

  // Le deck brésilien est incomplet : on sert le portugais, AVEC ses hashtags.
  const repli = faux({
    contenu_langues: [
      { contenu_id: "c1", langue: "pt", slides: ok("m-pt"), hashtags: " #pt " },
      { contenu_id: "c1", langue: "pt-BR", slides: [{ position: 1, media_id: null }], hashtags: "#br" },
    ],
  });
  assertEquals(await deckLivre(repli, "c1", "pt-BR"), { slides: ok("m-pt"), hashtags: "#pt" });

  // Rien dans aucune des deux : échec franc, comme avant.
  const rien = faux({ contenu_langues: [{ contenu_id: "c1", langue: "fr", slides: ok("m"), hashtags: "" }] });
  await assertRejects(() => deckLivre(rien, "c1", "pt-BR"), Error, "pas de deck en pt-BR");
});

Deno.test("deckLivreApplication : repli sur la langue de base, et la légende suit la langue SERVIE", async () => {
  const ecrits: Ecrit[] = [];
  const sb = fauxEtat({
    contenu_langue_decks: [{ contenu_id: "c1", langue: "es", variante: "unswipe", statut: "pret", slides: ok("m-es") }],
    contenu_langues: [
      { contenu_id: "c1", langue: "es", hashtags: "#es" },
      { contenu_id: "c1", langue: "es-419", hashtags: "#latam" },
    ],
  }, ecrits);
  // Des images espagnoles avec des hashtags latinos ne seraient pas le deck du pod.
  assertEquals(await deckLivreApplication(sb, "c1", "es-419", UNSWIPE_APP), {
    statut: "pret",
    slides: ok("m-es"),
    hashtags: "#es",
    cuit: false,
  });
  assertEquals(ecrits, []);
});

Deno.test("contenusLivresHorsApplication : le deck de base de CETTE application couvre la variante régionale", async () => {
  const sb = faux({
    contenus: [{ id: "a", livre: true }],
    contenu_langue_decks: [{ contenu_id: "a", langue: "es", variante: "unswipe", statut: "pret", slides: ok("m") }],
  });
  assertEquals([...(await contenusLivresHorsApplication(sb, "es-419", UNSWIPE_APP))], []);
  assertEquals([...(await contenusLivresHorsApplication(sb, "pt-BR", UNSWIPE_APP))], ["a"]);
});

Deno.test("deckLivreApplication : la variante exacte prime sur la base, et un refus nomme la langue DEMANDÉE", async () => {
  const sb = fauxEtat({
    contenu_langue_decks: [
      { contenu_id: "c1", langue: "es", variante: "unswipe", statut: "pret", slides: ok("m-es") },
      { contenu_id: "c1", langue: "es-419", variante: "unswipe", statut: "pret", slides: ok("m-latam") },
    ],
    contenu_langues: [
      { contenu_id: "c1", langue: "es", hashtags: "#es" },
      { contenu_id: "c1", langue: "es-419", hashtags: "#latam" },
    ],
  }, []);
  assertEquals(await deckLivreApplication(sb, "c1", "es-419", UNSWIPE_APP), {
    statut: "pret",
    slides: ok("m-latam"),
    hashtags: "#latam",
    cuit: false,
  });
  // Ni pt-BR ni pt : le refus parle de la langue du compte, pas de la dernière essayée.
  assertEquals(await deckLivreApplication(sb, "c1", "pt-BR", UNSWIPE_APP), {
    statut: "ineligible",
    raison: "contenu livré : pas de deck unswipe en pt-BR",
  });
});

// ---------------------------------------------------------------------------
// Labels hors Sophia de plusieurs applications (24/11 : Atala et Artura)
// ---------------------------------------------------------------------------

/** Une slide déposée, marquée (ou non) par `position_app`. */
const sm = (position: number, position_app?: unknown, extra: Record<string, unknown> = {}) =>
  ({
    position,
    jpeg_base64: "",
    ...(position_app === undefined ? {} : { position_app }),
    ...extra,
  }) as SlideDeposee;
const ATALA_ARTURA = ["artura", "atala"];

Deno.test("verifierDepot (label multi-applications) : une slide par application, marquée de son slug", () => {
  const ok = [sm(1), sm(2), sm(3, "atala"), sm(4), sm(5, "artura"), sm(6)];
  assertEquals(verifierDepot({ en: { slides: ok } }, "en", ATALA_ARTURA), []);
  // L'ordre des slides n'importe pas, ni celui des applications.
  assertEquals(verifierDepot({ en: { slides: [...ok].reverse() } }, "en", ["atala", "artura"]), []);
  // Chaque langue est contrôlée, la langue source reste obligatoire.
  assertEquals(
    verifierDepot({ en: { slides: ok }, fr: { slides: [sm(1), sm(2, "atala")] } }, "en", ATALA_ARTURA),
    ["fr : 0 slide(s) artura (une seule attendue)"],
  );
  assertEquals(verifierDepot({ fr: { slides: ok } }, "en", ATALA_ARTURA), ["pas de deck dans la langue source (en)"]);
});

Deno.test("verifierMarquesApplications : true ambigu, slug inconnu, couverture, doublon, absence", () => {
  const v = (slides: SlideDeposee[]) => verifierMarquesApplications("en", slides, ATALA_ARTURA);
  assertEquals(v([sm(1), sm(2, true), sm(3, "artura")]), [
    'en #2 : position_app: true ambigu, le label sert artura, atala : mets le slug de l\'application (position_app: "artura")',
    "en : 0 slide(s) atala (une seule attendue)",
  ]);
  assertEquals(v([sm(1), sm(2, "atala", { position_sophia: false }), sm(3, undefined, { position_sophia: true }), sm(4, "artura")]), [
    'en #3 : position_sophia ambigu, le label sert artura, atala : marque la slide position_app: "<slug>"',
  ]);
  assertEquals(v([sm(1), sm(2, "atala"), sm(3, "unswipe"), sm(4, "artura")]), [
    "en #3 : position_app « unswipe » : le label ne sert pas cette application (artura, atala)",
  ]);
  assertEquals(v([sm(1), sm(2, "Atala"), sm(3, "artura")]), [
    "en #2 : position_app « Atala » : le label ne sert pas cette application (artura, atala)",
    "en : 0 slide(s) atala (une seule attendue)",
  ]);
  assertEquals(v([sm(1, "atala"), sm(2), sm(3, "artura")]), ["en : la slide atala ne peut pas être la couverture"]);
  // La couverture est la plus petite position, pas forcément la 1.
  assertEquals(v([sm(3, "artura"), sm(4, "atala"), sm(5)]), ["en : la slide artura ne peut pas être la couverture"]);
  assertEquals(v([sm(1), sm(2, "atala"), sm(3, "atala"), sm(4, "artura")]), ["en : 2 slide(s) atala (une seule attendue)"]);
  // Deux applications sur la même slide : impossible, une slide ne porte qu'un slug.
  assertEquals(v([sm(1), sm(2, ["atala", "artura"])]), [
    'en #2 : une slide ne porte qu\'une application (position_app: "<slug>")',
    "en : 0 slide(s) artura (une seule attendue)",
    "en : 0 slide(s) atala (une seule attendue)",
  ]);
  assertEquals(v([sm(1), sm(2, 7), sm(3, "atala"), sm(4, "artura")]), ["en #2 : position_app invalide (slug attendu : artura, atala)"]);
  assertEquals(v([sm(1), sm(2, "atala")]), ["en : 0 slide(s) artura (une seule attendue)"]);
});

Deno.test("verifierDepot (label d'une application, slug connu) : true comme avant, son slug aussi, jamais un autre", () => {
  const d = (slides: SlideDeposee[]) => ({ en: { slides } });
  // Exactement les réponses du mode « application » d'avant.
  for (
    const slides of [
      [sm(1), sm(2, true)],
      [sm(1), sm(2, undefined, { position_sophia: true })],
      [sm(1), sm(2)],
      [sm(1), sm(2, true), sm(3, true)],
      [sm(1, true), sm(2)],
      [sm(1), sm(2, true), sm(3, "")],
    ]
  ) {
    assertEquals(verifierDepot(d(slides), "en", ["atala"]), verifierDepot(d(slides), "en", "application"));
  }
  assertEquals(verifierDepot(d([sm(1), sm(2, "atala")]), "en", ["atala"]), []);
  assertEquals(verifierDepot(d([sm(1), sm(2, "artura")]), "en", ["atala"]), [
    "en #2 : position_app « artura » : le label ne sert que atala",
  ]);
});

/** Deck d'une langue tel qu'envoyé au stockage pour un label Atala + Artura. */
const envoye = (langue: string) => ({
  hashtags: `#${langue}`,
  slides: [
    { position: 3, media_id: `${langue}3`, url: `u-${langue}3`, app: true, application: "atala" },
    { position: 1, media_id: `${langue}1`, url: null, app: false, application: null },
    { position: 2, media_id: `${langue}2`, url: `u-${langue}2`, app: false, application: null },
    { position: 4, media_id: `${langue}4`, url: `u-${langue}4`, app: true, application: "artura" },
  ] as SlideEnvoyee[],
});

Deno.test("decksApplicationsDepuisBase : une variante par application, mêmes images, seule SA slide marquée", () => {
  const d = decksApplicationsDepuisBase(ATALA_ARTURA, { en: envoye("en"), fr: envoye("fr") });
  assertEquals(Object.keys(d).sort(), ["artura", "atala"]);
  for (const langue of ["en", "fr"]) {
    const images = (slug: string) => d[slug][langue].slides.map((s) => s.media_id);
    assertEquals(images("atala"), [`${langue}1`, `${langue}2`, `${langue}3`, `${langue}4`]);
    assertEquals(images("artura"), images("atala"));
    assertEquals(d.atala[langue].slides.filter((s) => s.position_sophia).map((s) => s.position), [3]);
    assertEquals(d.artura[langue].slides.filter((s) => s.position_sophia).map((s) => s.position), [4]);
    assertEquals(d.atala[langue].hashtags, `#${langue}`);
  }
  // Rien d'autre que les champs d'une variante livrée.
  assertEquals(d.artura.en.slides[0], { position: 1, media_id: "en1", url: null, position_sophia: false });
});

Deno.test("decksApplicationsDepuisBase : une seule application, exactement decksApplicationDepuisBase", () => {
  const base = {
    en: {
      hashtags: "#a",
      slides: [
        { position: 2, media_id: "m2", url: "u2", app: true, application: null },
        { position: 1, media_id: "m1", url: null, app: false, application: null },
      ] as SlideEnvoyee[],
    },
  };
  assertEquals(decksApplicationsDepuisBase(["unswipe"], base), decksApplicationDepuisBase("unswipe", base));
  // `position_app: "atala"` sur un label Atala seul : la slide marquée est la sienne.
  const parSlug = {
    en: {
      hashtags: "",
      slides: [
        { position: 1, media_id: "m1", url: null, app: false },
        { position: 2, media_id: "m2", url: null, app: true, application: "atala" },
      ] as SlideEnvoyee[],
    },
  };
  assertEquals(decksApplicationsDepuisBase(["atala"], parSlug).atala.en.slides.map((s) => s.position_sophia), [false, true]);
});

Deno.test("slugSlideApp : le slug d'une slide marquée d'une chaîne, sinon null", () => {
  assertEquals(slugSlideApp({ position_app: "artura" }), "artura");
  assertEquals(slugSlideApp({ position_app: true }), null);
  assertEquals(slugSlideApp({ position_app: "" }), null);
  assertEquals(slugSlideApp({}), null);
  // Une slide marquée d'un slug reste une slide d'appli pour les contrôles d'avant.
  assertEquals(estSlideApp({ position_app: "atala" }), true);
});

Deno.test("fusionnerDecksApps / resumeDecksApps : redépôt d'une langue, par application, les autres gardées", () => {
  const avant = decksApplicationsDepuisBase(ATALA_ARTURA, { en: envoye("en"), fr: envoye("fr") });
  const redepot = decksApplicationsDepuisBase(ATALA_ARTURA, { fr: envoye("fr2") });
  const fusion = fusionnerDecksApps(avant, redepot);
  assertEquals(resumeDecksApps(fusion), { artura: ["en", "fr"], atala: ["en", "fr"] });
  assertEquals(fusion.atala.fr.slides.map((s) => s.media_id), ["fr21", "fr22", "fr23", "fr24"]);
  assertEquals(fusion.artura.en, avant.artura.en);
  // Livraison « langues » sans rien d'avant : les deux applications, la seule langue.
  assertEquals(resumeDecksApps(fusionnerDecksApps(null, redepot)), { artura: ["fr"], atala: ["fr"] });
  assertEquals(resumeDecksApps(null), {});
});

const noteApp = (slug: string, pertinence: number, elo: number) => ({ slug, pertinence, raison: `r-${slug}`, elo });
const SEUIL = { tierForce: null, original: false, seuil: 54 } as const;

Deno.test("rangsApplicationsLivraison : le rang de chaque application depuis SA note, la meilleure pour la livraison", () => {
  const r = rangsApplicationsLivraison([noteApp("artura", 30, 51.234), noteApp("atala", 80, 63.456)], SEUIL);
  assertEquals(r.rangs.map((x) => [x.slug, x.note, x.tier]), [["artura", 51.23, null], ["atala", 63.46, "B"]]);
  assertEquals(r.retenues.map((x) => x.slug), ["atala"]);
  assertEquals(r.meilleure?.slug, "atala");
  // Toutes au-dessus : chacune SON rang.
  const deux = rangsApplicationsLivraison([noteApp("artura", 90, 72), noteApp("atala", 70, 58)], SEUIL);
  assertEquals(deux.rangs.map((x) => x.tier), ["A", "C"]);
  assertEquals(deux.meilleure?.slug, "artura");
  // Aucune : la livraison est écartée.
  const aucune = rangsApplicationsLivraison([noteApp("artura", 10, 40), noteApp("atala", 12, 41)], SEUIL);
  assertEquals([aucune.retenues.length, aucune.meilleure?.tier], [0, null]);
  // Rang imposé (« Tout valider en B », validation automatique) : toutes, même sous le seuil.
  assertEquals(rangsApplicationsLivraison(aucune.rangs, { ...SEUIL, tierForce: "B" }).rangs.map((x) => x.tier), ["B", "B"]);
  // Original en images finies (pas de post source) : le rang d'un original pour chacune.
  assertEquals(rangsApplicationsLivraison(aucune.rangs, { ...SEUIL, original: true }).rangs.map((x) => x.tier), ["B", "B"]);
  // À égalité, la première.
  assertEquals(rangsApplicationsLivraison([noteApp("artura", 60, 60), noteApp("atala", 60, 60)], SEUIL).meilleure?.slug, "artura");
});

Deno.test("rapportApplicationsLivraison : servies, rang de chacune, écartées, sans variante", () => {
  const { rangs } = rangsApplicationsLivraison([noteApp("artura", 30, 50), noteApp("atala", 80, 71)], SEUIL);
  assertEquals(rapportApplicationsLivraison(rangs, ["micabo"]), {
    applications: ["atala"],
    par_application: {
      artura: { pertinence: 30, elo: 50, tier: null, passages: 0 },
      atala: { pertinence: 80, elo: 71, tier: "A", passages: 4 },
    },
    ecartees: ["artura"],
    sans_deck: ["micabo"],
  });
  const toutes = rangsApplicationsLivraison(rangs, { ...SEUIL, tierForce: "B" }).rangs;
  assertEquals(Object.keys(rapportApplicationsLivraison(toutes)), ["applications", "par_application"]);
});

Deno.test("applicationsDesLanguesLivrees : les nouvelles langues vont aux seules applications que le post sert", () => {
  const pertinences = new Map([
    ["atala", { eligible: true, score: 77 }],
    ["artura", { eligible: false, score: 30 }],
  ]);
  assertEquals(applicationsDesLanguesLivrees(["artura", "atala", "micabo"], pertinences), {
    servies: [{ slug: "atala", score: 77 }],
    ignorees: ["artura", "micabo"],
  });
});

function mondeMultiApp() {
  return {
    applications: [{ id: "app-atala", slug: "atala" }, { id: "app-artura", slug: "artura" }] as L[],
    contenu_langues: [{ id: "cl-en", contenu_id: "c1", langue: "en" }] as L[],
    contenu_langue_decks: [] as L[],
    contenu_pertinences: [] as L[],
    contenu_tiers_application: [] as L[],
    contenu_application_tier_etat: [] as L[],
    media_library: ["en1", "en2", "en3", "en4"].map((id) => ({ id })) as L[],
  };
}

Deno.test("validation multi-applications : chaque application SA variante, SA pertinence et SON rang", async () => {
  oublierSondeTiersApplication();
  const tables = mondeMultiApp();
  const sb = fauxEtat(tables, []);
  const decksApps = decksApplicationsDepuisBase(ATALA_ARTURA, { en: envoye("en") });
  const { rangs } = rangsApplicationsLivraison([noteApp("artura", 88, 72), noteApp("atala", 66, 61)], SEUIL);
  // Le chemin de `valider` : une écriture par application, sur SA seule variante.
  for (const r of rangs) {
    await ecrireDecksApplications(
      sb,
      "c1",
      { id: "liv-t", decks_applications: { [r.slug]: decksApps[r.slug] } },
      { tierForce: null, pertinenceScore: r.pertinence, pod: "originaux_tracey", tierApp: r.tier },
    );
  }
  const deck = (slug: string) => tables.contenu_langue_decks.find((d) => d.variante === slug)!;
  const slideApp = (slides: unknown) =>
    (slides as { position: number; position_sophia: boolean }[]).filter((s) => s.position_sophia).map((s) => s.position);
  assertEquals([deck("atala").application_id, slideApp(deck("atala").slides)], ["app-atala", [3]]);
  assertEquals([deck("artura").application_id, slideApp(deck("artura").slides)], ["app-artura", [4]]);
  const p = (id: string) => tables.contenu_pertinences.find((l) => l.application_id === id)!;
  assertEquals([p("app-atala").score, p("app-atala").note, p("app-atala").eligible], [66, 60, true]);
  assertEquals([p("app-artura").score, p("app-artura").note, p("app-artura").eligible], [88, 70, true]);
  const t = (id: string) => tables.contenu_tiers_application.find((l) => l.application_id === id)!;
  assertEquals([t("app-atala").tier, t("app-artura").tier], ["B", "A"]);
  oublierSondeTiersApplication();
});

Deno.test("ecarterApplicationLivraison : application sous le seuil, non éligible avec sa note, ni deck ni rang", async () => {
  const tables = mondeMultiApp();
  const ecrits: Ecrit[] = [];
  const { rangs } = rangsApplicationsLivraison([noteApp("artura", 30, 50.5)], SEUIL);
  await ecarterApplicationLivraison(fauxEtat(tables, ecrits), "c1", "app-artura", rangs[0], { pod: "originaux_tracey", seuil: 54 });
  assertEquals(ecrits.map((e) => e.table), ["contenu_pertinences"]);
  const [ligne] = tables.contenu_pertinences;
  assertEquals(
    [ligne.application_id, ligne.score, ligne.note, ligne.eligible, ligne.prompt_cle],
    ["app-artura", 30, 50.5, false, "pertinence_artura"],
  );
  assertEquals(ligne.raison, "livraison pod originaux_tracey : note 50.5 < 54 (pertinence 30 : r-artura)");
  assertEquals(tables.contenu_langue_decks, []);
});
