/**
 * 1078 : un post importé dans un label dont la slide de fin est allumée naît « à cocher » (le pipeline l'attend) ;
 * sinon, comme avant. Décidé AVANT l'insertion (un contenu inséré `pending` pourrait être pris par un worker).
 */
import { assertEquals, assertRejects } from "jsr:@std/assert@1";

import {
  casStickerImport,
  CHOIX_FIN_EFFACE,
  finAppACocher,
  slideDeLaBanque,
  slidesPartagees,
  statutImportInitial,
} from "./import_contenu.ts";

Deno.test("statut d'un contenu qui (re)naît : trop court → done ; slide de fin → a_cocher ; sinon pending", () => {
  assertEquals(statutImportInitial(true, true), "done");
  assertEquals(statutImportInitial(true, false), "done");
  assertEquals(statutImportInitial(false, true), "a_cocher");
  assertEquals(statutImportInitial(false, false), "pending");
});

function client(
  lignes: Array<{ label_id: string; fin_app: boolean }>,
  panne = false,
  regles: Record<string, string | null> = {},
) {
  const appels: string[][] = [];
  return {
    appels,
    // deno-lint-ignore no-explicit-any
    supabase: {
      from: (table: string) => {
        if (table === "comptes_reference") {
          let id = "";
          const c = {
            select: () => c,
            eq: (_c: string, v: string) => { id = v; appels.push([`compte:${v}`]); return c; },
            maybeSingle: () =>
              Promise.resolve(
                panne
                  ? { data: null, error: { message: "connexion perdue" } }
                  : { data: id in regles ? { fin_app_choix: regles[id] } : null, error: null },
              ),
          };
          return c;
        }
        assertEquals(table, "label_applications");
        let ids: string[] = [];
        let fin: boolean | null = null;
        const m = {
          select: () => m,
          in: (_c: string, v: string[]) => { ids = v; appels.push(v); return m; },
          eq: (_c: string, v: boolean) => { fin = v; return m; },
          limit: () => m,
          then: (ok: (r: unknown) => unknown) =>
            Promise.resolve(
              panne
                ? { data: null, error: { message: "connexion perdue" } }
                : { data: lignes.filter((l) => ids.includes(l.label_id) && l.fin_app === fin), error: null },
            ).then(ok),
        };
        return m;
      },
    } as any,
  };
}

Deno.test("finAppACocher : vrai dès qu'un label du contenu a la slide de fin allumée", async () => {
  const c = client([{ label_id: "louaannee", fin_app: true }, { label_id: "autre", fin_app: false }]);
  assertEquals(await finAppACocher(c.supabase, ["autre"]), false);
  assertEquals(await finAppACocher(c.supabase, new Set(["autre", "louaannee"])), true);
  // Sans label : aucune lecture.
  assertEquals(await finAppACocher(c.supabase, []), false);
  assertEquals(c.appels.length, 2);
});

Deno.test("finAppACocher : lecture en panne → lève (l'import est retenté), jamais « pas à cocher »", async () => {
  await assertRejects(() => finAppACocher(client([], true).supabase, ["louaannee"]), Error, "Slide de fin des labels");
});

Deno.test("finAppACocher (1084) : une règle de compte suffit, même sans label à l'interrupteur allumé", async () => {
  const c = client([{ label_id: "male_fit", fin_app: false }], false, { gymtips: "remplacer_pub", autre: null });
  assertEquals(await finAppACocher(c.supabase, ["male_fit"], "gymtips"), true);
  assertEquals(await finAppACocher(c.supabase, [], "gymtips"), true);
  assertEquals(await finAppACocher(c.supabase, ["male_fit"], "autre"), false);
  assertEquals(await finAppACocher(c.supabase, ["male_fit"], "inconnu"), false);
  // Règle posée : les labels ne sont pas relus.
  assertEquals(c.appels.filter((a) => !a[0].startsWith("compte:")).length, 2);
  await assertRejects(() => finAppACocher(client([], true).supabase, ["male_fit"], "gymtips"), Error, "Règle de fin du compte");
});

Deno.test("réimport : le choix de fin est effacé (ses slides reviennent toutes), et le repérage de la slide pub", () => {
  assertEquals(CHOIX_FIN_EFFACE, {
    fin_app_choix: null, fin_app_choisi_le: null, fin_app_choisi_par: null, fin_app_retiree: null, fin_app_modele: null,
    fin_app_position: null, fin_app_vision: null,
  });
});

Deno.test("sticker à l'import (11/12) : couverture, et deuxième slide promo selon le choix de fin", () => {
  const slides = [{ position: 1 }, { position: 2 }, { position: 3, sticker_pub: true }, { position: 4 }];
  // La couverture.
  assertEquals(casStickerImport({}, { position: 1 }, slides), { couverture: true, dejaUne: true, slidePubBanque: false });
  // Une autre slide est déjà la slide promo : deuxième.
  assertEquals(casStickerImport({}, { position: 4 }, slides), { couverture: false, dejaUne: true, slidePubBanque: false });
  // La première slide promo du post.
  assertEquals(casStickerImport({}, { position: 3 }, slides), { couverture: false, dejaUne: false, slidePubBanque: false });
  assertEquals(casStickerImport({ fin_app_choix: "ajouter" }, { position: 2 }, [{ position: 1 }, { position: 2 }]), {
    couverture: false,
    dejaUne: false,
    slidePubBanque: false,
  });
  // « remplacer » : la dernière slide, retirée au cochage, faisait déjà la pub.
  assertEquals(casStickerImport({ fin_app_choix: "remplacer" }, { position: 2 }, [{ position: 1 }, { position: 2 }]), {
    couverture: false,
    dejaUne: true,
    slidePubBanque: false,
  });
  // « remplacer la slide pub » (1084) : chaque slide qui montre l'appli concurrente perd son image, aucune n'est de trop ;
  // une slide qui n'est que de la pub reste (la banque prend sa place) au lieu de sortir du post.
  assertEquals(casStickerImport({ fin_app_choix: "remplacer_pub" }, { position: 4 }, slides), {
    couverture: false,
    dejaUne: false,
    slidePubBanque: true,
  });
});

Deno.test("fin d'import : le texte quitte les slides, la marque de la slide promo reste (placement de minuit)", () => {
  const slides = [
    { position: 1, raw_url: "r1", media_id: "m1", texte_original: "hook" },
    { position: 4, raw_url: "r4", reference_url: "ref4", media_id: "m4", texte_original: "promo", tentatives: 2, sticker_pub: true },
  ];
  assertEquals(slidesPartagees(slides), [
    { position: 1, media_id: "m1", raw_url: "r1", reference_url: "r1" },
    { position: 4, media_id: "m4", raw_url: "r4", reference_url: "ref4", sticker_pub: true },
  ]);
});

Deno.test("1100 : la slide que la banque remplace (« remplacer la slide pub », repérage fait) prend une photo, sans effacement", () => {
  const vision = { fait: true, pub: 4, source: "sticker", montrent: [4], raison: "", essais: 1 };
  assertEquals(slideDeLaBanque({ fin_app_choix: "remplacer_pub", fin_app_vision: vision }, 4), true);
  assertEquals(slideDeLaBanque({ fin_app_choix: "remplacer_pub", fin_app_vision: vision }, 3), false);
  assertEquals(slideDeLaBanque({ fin_app_choix: "remplacer", fin_app_vision: vision }, 4), false);
  assertEquals(slideDeLaBanque({ fin_app_choix: "ajouter", fin_app_vision: vision }, 4), false);
  assertEquals(slideDeLaBanque({ fin_app_choix: "remplacer_pub", fin_app_vision: { fait: false, essais: 1 } }, 4), false);
  assertEquals(slideDeLaBanque({ fin_app_choix: "remplacer_pub", fin_app_vision: { ...vision, pub: null } }, 4), false);
  assertEquals(slideDeLaBanque(null, 4), false);
});
