/**
 * 1084 : « remplacer la slide pub ». Le repérage (texte d'abord, vision ensuite), la lecture de la réponse du modèle
 * et le remplacement des images des slides qui montrent une appli, sur un faux client en mémoire.
 */
import { assert, assertEquals, assertRejects, assertStringIncludes } from "jsr:@std/assert@1";

import {
  CHOIX_REPERAGE,
  decisionSlidePub,
  ESSAIS_VISION_PUB,
  finApresReperage,
  imageAEffacer,
  lireVisionSlidePub,
  PROMPT_SLIDE_PUB,
  promptSlidePub,
  regarderSlidesPub,
  reperageFait,
  reperagerSlidePub,
  type SlideImport,
  slidesMontreesPub,
} from "./fin_app_slide_pub.ts";
import type { Part } from "./gemini.ts";

const image = (url: string): Promise<Part> => Promise.resolve({ inline_data: { mime_type: "image/jpeg", data: url } });
const repondre = (texte: string) => (_: Part[]) => Promise.resolve([{ text: texte }] as Part[]);

Deno.test("lit la réponse : numéros valides, jamais la couverture comme pub, la pub hors de « montrent »", () => {
  const pos = [1, 2, 3, 4, 5, 6];
  assertEquals(lireVisionSlidePub('{"pub": 5, "montrent": [3, 5, 9], "raison": "écran verrouillé JournAI"}', pos), {
    pub: 5, montrent: [3], raison: "écran verrouillé JournAI",
  });
  assertEquals(lireVisionSlidePub('```json\n{"pub": null, "montrent": [], "raison": "rien"}\n```', pos), {
    pub: null, montrent: [], raison: "rien",
  });
  // La couverture n'est jamais la slide pub : son image part, son texte (l'accroche) reste.
  assertEquals(lireVisionSlidePub('{"pub": 1, "montrent": ["4"]}', pos), { pub: null, montrent: [1, 4], raison: "" });
  assertEquals(lireVisionSlidePub('{"pub": 12, "montrent": "4"}', pos), { pub: null, montrent: [], raison: "" });
  assertEquals(lireVisionSlidePub("je ne sais pas", pos), null);
  assertEquals(lireVisionSlidePub('{"montrent": [2]}', pos), null);
});

Deno.test("décision : le texte d'abord, la vision sinon ; la slide pub part toujours avec les images à remplacer", () => {
  const vision = { pub: 6, montrent: [3], raison: "" };
  assertEquals(decisionSlidePub(4, vision), { pub: 4, source: "texte", montrent: [3, 4, 6] });
  assertEquals(decisionSlidePub(undefined, vision), { pub: 6, source: "vision", montrent: [3, 6] });
  assertEquals(decisionSlidePub(4, null), { pub: 4, source: "texte", montrent: [4] });
  assertEquals(decisionSlidePub(undefined, { pub: null, montrent: [], raison: "" }), { pub: null, source: null, montrent: [] });
});

Deno.test("décision (11/12) : la slide promo de l'import passe après le texte et avant la vision, son image part", () => {
  const vision = { pub: 6, montrent: [3], raison: "" };
  assertEquals(decisionSlidePub(undefined, vision, 5), { pub: 5, source: "sticker", montrent: [3, 5, 6] });
  assertEquals(decisionSlidePub(4, vision, 5), { pub: 4, source: "texte", montrent: [3, 4, 5, 6] });
  assertEquals(decisionSlidePub(undefined, null, 5), { pub: 5, source: "sticker", montrent: [5] });
});

Deno.test("après le repérage : la slide de la banque sur place pour « remplacer la slide pub », et pour « ajouter » avec une pub sûre", () => {
  assertEquals([...CHOIX_REPERAGE].sort(), ["ajouter", "remplacer", "remplacer_pub"]);
  assertEquals(finApresReperage("remplacer_pub", { pub: 4, source: "vision" }), { position: 4 });
  assertEquals(finApresReperage("remplacer_pub", { pub: null, source: null }), { position: null });
  // « ajouter » + une slide qui fait la pub d'une autre appli : la slide de la banque prend sa place.
  assertEquals(finApresReperage("ajouter", { pub: 5, source: "sticker" }), { position: 5, converti: "ajouter" });
  assertEquals(finApresReperage("ajouter", { pub: 3, source: "texte" }), { position: 3, converti: "ajouter" });
  // La vision seule ne change pas le choix : l'image part, la slide de la banque s'ajoute à la fin.
  assertEquals(finApresReperage("ajouter", { pub: 3, source: "vision" }), { position: null });
  // « remplacer » a déjà retiré la dernière slide : rien sur place.
  assertEquals(finApresReperage("remplacer", { pub: 3, source: "texte" }), { position: null });
  assertEquals(finApresReperage(null, { pub: 3, source: "texte" }), { position: null });
});

Deno.test("la consigne nomme l'application, puis la légende et le format ; 20 slides au plus", () => {
  const p = promptSlidePub(PROMPT_SLIDE_PUB, { application: "Calyra", legende: "gym tips" });
  assertStringIncludes(p, "remplacée par une slide de Calyra");
  assertStringIncludes(p, "Légende du TikTok : « gym tips »");
  assert(!p.includes("{application}"));
  assert(p.trim().endsWith("pourquoi il n'y en a pas\"}"));
  const slides = Array.from({ length: 24 }, (_, i) => ({ position: i + 1, url: `u${i + 1}` }));
  const montrees = slidesMontreesPub(slides).map((s) => s.position);
  assertEquals(montrees.length, 20);
  assertEquals(montrees.slice(0, 4), [1, 2, 3, 8]);
});

Deno.test("regarde les slides avec leur texte lu ; une image indisponible est signalée, toutes : échec", async () => {
  let vu: Part[] = [];
  const v = await regarderSlidesPub(
    [{ position: 1, url: "a", texte: "gym tips" }, { position: 2, url: "b", texte: "5." }, { position: 3, url: "c" }],
    "consigne",
    {
      image: (url) => url === "c" ? Promise.reject(new Error("404")) : image(url),
      modele: (parts) => { vu = parts; return repondre('{"pub": 2, "montrent": [], "raison": "écran"}')(parts); },
    },
  );
  assertEquals(v.pub, 2);
  assertEquals(vu.filter((p) => p.text).map((p) => p.text), [
    "consigne", "Slide 1 (texte lu : « gym tips »)", "Slide 2 (texte lu : « 5. »)", "Slide 3 : image indisponible",
  ]);
  await assertRejects(
    () => regarderSlidesPub([{ position: 1, url: "a" }], "c", { image: () => Promise.reject(new Error("x")), modele: repondre("{}") }),
    Error,
    "slides illisibles",
  );
});

// Faux client : la RPC de l'application de fin, celle des photos, et les mises à jour du contenu.
function monde(opts: { photos?: Record<string, string[]>; typeCompte?: string | null } = {}) {
  const maj: Record<string, unknown>[] = [];
  const demandes: { type: string; exclure: string[] }[] = [];
  const stock = Object.fromEntries(Object.entries(opts.photos ?? { bouffe: ["p1", "p2", "p3"], label: ["l1"] })
    .map(([k, v]) => [k, [...v]]));
  // deno-lint-ignore no-explicit-any
  const supabase: any = {
    rpc: (nom: string, args: Record<string, unknown>) => {
      if (nom === "fin_app_application") return Promise.resolve({ data: "app-calyra", error: null });
      if (nom === "fin_app_photo_choisir") {
        const type = String(args.p_type);
        const exclure = args.p_exclure as string[];
        demandes.push({ type, exclure });
        const id = (stock[type] ?? []).find((x) => !exclure.includes(x));
        if (id) stock[type] = stock[type].filter((x) => x !== id);
        return Promise.resolve({ data: id ? { id, url: `https://x/${id}.jpg` } : null, error: null });
      }
      throw new Error(`rpc inattendue ${nom}`);
    },
    from: (table: string) => {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: () =>
          Promise.resolve({
            data: table === "applications"
              ? { id: "app-calyra", nom: "Calyra", slug: "calyra" }
              : table === "comptes_reference"
              ? { fin_app_photo: opts.typeCompte ?? null }
              : null,
            error: null,
          }),
        update: (v: Record<string, unknown>) => {
          maj.push(v);
          return { eq: () => Promise.resolve({ error: null }) };
        },
      };
      return q;
    },
  };
  return { supabase, maj, demandes };
}

const slidesGym = (): SlideImport[] => [
  { position: 1, raw_url: "u1", media_id: null, texte_original: "gym tips for beginners" },
  { position: 2, raw_url: "u2", media_id: "deja", texte_original: "1. eat protein" },
  { position: 3, raw_url: "u3", media_id: null, texte_original: "2. get these apps" },
  { position: 4, raw_url: "u4", media_id: null, texte_original: "3. track with JournAI" },
  { position: 5, raw_url: "u5", media_id: null, texte_original: "4. sleep 8 hours" },
];

Deno.test("repérage : la slide qui cite JournAI, et l'icône vue par la vision ; leurs images prennent une photo de repas", async () => {
  const { supabase, maj, demandes } = monde({ typeCompte: "bouffe" });
  const poses: [number, string][] = [];
  const slides = slidesGym();
  const r = await reperagerSlidePub(supabase, { id: "c1", compte_reference_id: "gymtips", titre: "gym", fin_app_choix: "remplacer_pub" }, slides, {
    imagesOrigine: false,
  }, {
    vision: { image, modele: repondre('{"pub": 4, "montrent": [3], "raison": "capture JournAI"}') },
    poserMedia: (p, m) => { poses.push([p, m]); return Promise.resolve(); },
  });
  assert(reperageFait(r));
  assertEquals([r.pub, r.source, r.montrent], [4, "texte", [3, 4]]);
  assertEquals(poses, [[3, "p1"], [4, "p2"]]);
  assertEquals(slides.map((s) => s.media_id), [null, "deja", "p1", "p2", null]);
  // Jamais deux fois la même photo, ni une photo déjà dans le post.
  assertEquals(demandes.map((d) => [d.type, d.exclure]), [["bouffe", ["deja"]], ["bouffe", ["deja", "p1"]]]);
  assertEquals(maj.at(-1)?.fin_app_position, 4);
  assertEquals((maj.at(-1)?.fin_app_vision as { remplacees: unknown }).remplacees, [
    { position: 3, media_id: "p1", type: "bouffe" },
    { position: 4, media_id: "p2", type: "bouffe" },
  ]);
});

Deno.test("repérage : écran verrouillé sans nom (« 5. ») trouvé par la vision ; plus de photo du type → une du label", async () => {
  const { supabase, maj } = monde({ typeCompte: "bouffe", photos: { bouffe: [], label: ["l1"] } });
  const slides = slidesGym().map((s) => s.position === 4 ? { ...s, texte_original: "5." } : s);
  const r = await reperagerSlidePub(supabase, { id: "c1", compte_reference_id: "gymtips", fin_app_choix: "remplacer_pub" }, slides, { imagesOrigine: false }, {
    vision: { image, modele: repondre('{"pub": 4, "montrent": [], "raison": "écran verrouillé"}') },
    poserMedia: () => Promise.resolve(),
  });
  assert(reperageFait(r));
  assertEquals([r.pub, r.source], [4, "vision"]);
  assertEquals(r.remplacees, [{ position: 4, media_id: "l1", type: "label" }]);
  assertEquals(maj.at(-1)?.fin_app_position, 4);
});

Deno.test("repérage : la vision échoue → essai noté et repris ; au dernier essai, le texte seul décide", async () => {
  const echec = { image, modele: () => Promise.reject(new Error("503")) };
  const { supabase, maj } = monde();
  const contenu = { id: "c1", compte_reference_id: null, fin_app_choix: "remplacer_pub", fin_app_vision: null as unknown };
  const r1 = await reperagerSlidePub(supabase, contenu, slidesGym(), { imagesOrigine: false }, {
    vision: echec, poserMedia: () => Promise.resolve(),
  });
  assertEquals(r1, { fait: false, essais: 1, erreur: "503" });
  assertEquals(maj.at(-1), { fin_app_vision: r1 });

  contenu.fin_app_vision = { fait: false, essais: ESSAIS_VISION_PUB - 1, erreur: "503" };
  const r2 = await reperagerSlidePub(supabase, contenu, slidesGym(), { imagesOrigine: true }, {
    vision: echec, poserMedia: () => { throw new Error("aucune image ne doit partir"); },
  });
  assert(reperageFait(r2));
  assertEquals([r2.pub, r2.source, r2.essais, r2.erreur, r2.remplacees], [4, "texte", ESSAIS_VISION_PUB, "503", undefined]);
  assertEquals(maj.at(-1)?.fin_app_position, 4);
});

Deno.test("repérage : ni texte ni vision → pas de slide pub (placement normal), aucune image remplacée", async () => {
  const { supabase, maj } = monde();
  const slides = slidesGym().map((s) => ({ ...s, texte_original: s.texte_original?.replace(/JournAI/, "a notebook") }));
  const r = await reperagerSlidePub(supabase, { id: "c1", fin_app_choix: "remplacer_pub" }, slides, { imagesOrigine: false }, {
    vision: { image, modele: repondre('{"pub": null, "montrent": [], "raison": "que des photos de salle"}') },
    poserMedia: () => { throw new Error("aucune image ne doit partir"); },
  });
  assert(reperageFait(r));
  assertEquals([r.pub, r.montrent, r.raison], [null, [], "que des photos de salle"]);
  assertEquals(maj.at(-1)?.fin_app_position, null);
});

Deno.test("repérage (11/12) : « ajouter » avec une slide promo (sticker) passe en « remplacer la slide pub » sur elle", async () => {
  const { supabase, maj } = monde({ typeCompte: "bouffe" });
  const slides = slidesGym().map((s) =>
    s.position === 4 ? { ...s, texte_original: "3. my favourite tracker", sticker_pub: true } : s
  );
  const r = await reperagerSlidePub(supabase, { id: "c1", compte_reference_id: "x", fin_app_choix: "ajouter" }, slides, {
    imagesOrigine: false,
  }, {
    vision: { image, modele: repondre('{"pub": null, "montrent": [], "raison": "rien vu"}') },
    poserMedia: () => Promise.resolve(),
  });
  assert(reperageFait(r));
  assertEquals([r.pub, r.source, r.converti, r.montrent], [4, "sticker", "ajouter", [4]]);
  assertEquals(r.remplacees, [{ position: 4, media_id: "p1", type: "bouffe" }]);
  assertEquals(maj.at(-1)?.fin_app_position, 4);
  assertEquals(maj.at(-1)?.fin_app_choix, "remplacer_pub");
});

Deno.test("repérage (11/12) : « ajouter » et une pub vue par la vision seule → l'image part, le choix reste", async () => {
  const { supabase, maj } = monde();
  const slides = slidesGym().map((s) => ({ ...s, texte_original: s.texte_original?.replace(/JournAI/, "a notebook") }));
  const r = await reperagerSlidePub(supabase, { id: "c1", fin_app_choix: "ajouter" }, slides, { imagesOrigine: false }, {
    vision: { image, modele: repondre('{"pub": 3, "montrent": [], "raison": "écran de téléphone"}') },
    poserMedia: () => Promise.resolve(),
  });
  assert(reperageFait(r));
  assertEquals([r.pub, r.source, r.converti], [3, "vision", undefined]);
  assertEquals(r.remplacees?.map((x) => x.position), [3]);
  assertEquals(maj.at(-1)?.fin_app_position, null);
  assert(!("fin_app_choix" in (maj.at(-1) ?? {})));
});

Deno.test("repérage (11/12) : « remplacer » → les images qui montrent une appli partent, rien sur place", async () => {
  const { supabase, maj } = monde();
  const r = await reperagerSlidePub(supabase, { id: "c1", fin_app_choix: "remplacer" }, slidesGym(), { imagesOrigine: false }, {
    vision: { image, modele: repondre('{"pub": 4, "montrent": [3], "raison": "capture JournAI"}') },
    poserMedia: () => Promise.resolve(),
  });
  assert(reperageFait(r));
  assertEquals([r.pub, r.source, r.converti, r.montrent], [4, "texte", undefined, [3, 4]]);
  assertEquals(maj.at(-1)?.fin_app_position, null);
  assert(!("fin_app_choix" in (maj.at(-1) ?? {})));
});

Deno.test("11/12 : l'appli s'efface (sticker collé, appli vue par la vision) ; un écran ou une slide de pub prend une photo", () => {
  assert(imageAEffacer({ sticker_pub: true, forme_pub: "sticker" }));
  assert(imageAEffacer({}));
  assert(!imageAEffacer({ sticker_pub: true, forme_pub: "ecran" }));
  assert(!imageAEffacer({ sticker_pub: true, forme_pub: "slide" }));
  // Slide promo lue avant le 11/12 (sans forme) : une photo, comme avant.
  assert(!imageAEffacer({ sticker_pub: true }));
});

Deno.test("repérage à l'import (11/12) : les slides à effacer sont notées, sans photo ; l'écran d'appli prend une photo", async () => {
  const { supabase, maj, demandes } = monde({ typeCompte: "bouffe" });
  const poses: [number, string][] = [];
  const slides = slidesGym().map((s) =>
    s.position === 4 ? { ...s, sticker_pub: true, forme_pub: "sticker" as const } : s.position === 5
      ? { ...s, sticker_pub: true, forme_pub: "ecran" as const }
      : s
  );
  const r = await reperagerSlidePub(supabase, { id: "c1", compte_reference_id: "gymtips", fin_app_choix: "remplacer_pub" }, slides, {
    imagesOrigine: false,
    effacer: true,
  }, {
    vision: { image, modele: repondre('{"pub": 4, "montrent": [3, 5], "raison": "capture JournAI"}') },
    poserMedia: (p, m) => { poses.push([p, m]); return Promise.resolve(); },
  });
  assert(reperageFait(r));
  assertEquals(r.pub, 4);
  // 3 (vue par la vision) s'efface ; 4 (sticker collé, mais la banque prend sa place : 14/12, 1101) et 5 (l'écran
  // prend toute l'image) prennent une photo.
  assertEquals(r.a_effacer, [3]);
  assertEquals(poses, [[4, "p1"], [5, "p2"]]);
  assertEquals(demandes.length, 2);
  assertEquals(r.remplacees, [
    { position: 4, media_id: "p1", type: "bouffe" },
    { position: 5, media_id: "p2", type: "bouffe" },
  ]);
  assertEquals((maj.at(-1)?.fin_app_vision as { a_effacer?: number[] }).a_effacer, [3]);
});

Deno.test("repérage à l'import (1101) : « remplacer » → la slide pub reste dans le post, son sticker s'efface", async () => {
  const { supabase } = monde({ typeCompte: "bouffe" });
  const poses: [number, string][] = [];
  const slides = slidesGym().map((s) => s.position === 4 ? { ...s, sticker_pub: true, forme_pub: "sticker" as const } : s);
  const r = await reperagerSlidePub(supabase, { id: "c1", compte_reference_id: "gymtips", fin_app_choix: "remplacer" }, slides, {
    imagesOrigine: false,
    effacer: true,
  }, {
    vision: { image, modele: repondre('{"pub": 4, "montrent": [3], "raison": "capture JournAI"}') },
    poserMedia: (p, m) => { poses.push([p, m]); return Promise.resolve(); },
  });
  assert(reperageFait(r));
  assertEquals(r.a_effacer, [3, 4]);
  assertEquals(poses, []);
});
