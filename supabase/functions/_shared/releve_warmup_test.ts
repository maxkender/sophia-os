import { assertEquals } from "jsr:@std/assert@1";
import { type CompteARelever, comptesAReleverCePassage, type LigneReleve, type ProfilLu, releverParLots } from "./releve_warmup.ts";

const profil = (abonnements: number | null, existe: boolean | null = true): ProfilLu => ({
  existe, creeLe: null, abonnements, likes: 0, abonnes: 0, videos: 0, erreur: existe === null ? "page sans données" : null,
});

const comptes = (n: number): CompteARelever[] =>
  Array.from({ length: n }, (_, i) => ({ compte_id: `c${i}`, handle: `compte_test_${i}` }));

Deno.test("chaque lot est enregistré tout de suite (une coupure ne perd pas les lots déjà lus)", async () => {
  const enregistres: LigneReleve[][] = [];
  const bilan = await releverParLots({
    comptes: comptes(10),
    dejaLus: new Set(),
    lire: () => Promise.resolve(profil(5)),
    enregistrer: (l) => { enregistres.push(l); return Promise.resolve(); },
    parallele: 4,
    budgetMs: 60_000,
  });
  assertEquals(enregistres.map((l) => l.length), [4, 4, 2]);
  assertEquals(bilan.comptes, 10);
  assertEquals(bilan.restants, 0);
});

Deno.test("le passage s'arrête au budget et dit combien il en reste pour le suivant", async () => {
  let t = 0;
  const enregistres: LigneReleve[] = [];
  const bilan = await releverParLots({
    comptes: comptes(20),
    dejaLus: new Set(),
    lire: () => { t += 10_000; return Promise.resolve(profil(0)); },
    enregistrer: (l) => { enregistres.push(...l); return Promise.resolve(); },
    parallele: 4,
    budgetMs: 100_000,
    maintenant: () => t,
  });
  // 4 lectures de 10 s par lot : 40 s, 80 s, 120 s → le 4e lot n'est pas commencé.
  assertEquals(enregistres.length, 12);
  assertEquals(bilan.comptes, 12);
  assertEquals(bilan.restants, 8);
});

Deno.test("les comptes déjà relevés récemment sont sautés", () => {
  const liste = comptesAReleverCePassage(comptes(5), new Set(["c1", "c3"]));
  assertEquals(liste.map((c) => c.compte_id), ["c0", "c2", "c4"]);
});

Deno.test("le bilan compte existants, introuvables et illisibles, et garde les follows lus", async () => {
  const lus = [profil(7), profil(null, false), profil(null, null)];
  const enregistres: LigneReleve[] = [];
  const bilan = await releverParLots({
    comptes: comptes(3),
    dejaLus: new Set(),
    lire: (h) => Promise.resolve(lus[Number(h.split("_").pop())]!),
    enregistrer: (l) => { enregistres.push(...l); return Promise.resolve(); },
    parallele: 4,
    budgetMs: 60_000,
  });
  assertEquals([bilan.existent, bilan.introuvables, bilan.illisibles], [1, 1, 1]);
  assertEquals(enregistres[0]!.abonnements, 7);
  assertEquals(bilan.deja, 0);
});
