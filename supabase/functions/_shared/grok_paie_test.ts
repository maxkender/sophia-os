import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import {
  CANAL_GROK_PAIE, cequeVoitOS, estPaieNonReglee, lireReglageGrokPaie, lireSolutions, nomCourt, promptSolutions, seuilGrok, semaineAttendue,
  solutionsParDefaut, texteGrokPaie,
} from "./grok_paie.ts";

Deno.test("grok paie : réglage éteint par défaut, salon #grok-paie", () => {
  assertEquals(lireReglageGrokPaie(null).actif, false);
  assertEquals(lireReglageGrokPaie({ mode: "off" }).actif, false);
  assertEquals(lireReglageGrokPaie({ mode: "on" }).canal, CANAL_GROK_PAIE);
  assertEquals(lireReglageGrokPaie({ mode: "on", max_par_passage: 50 }).maxParPassage, 20);
  const m = new Date("2026-12-05T12:00:00Z");
  assertEquals(seuilGrok(lireReglageGrokPaie({ mode: "on" }), m), "2026-12-03T12:00:00.000Z");
  assertEquals(seuilGrok(lireReglageGrokPaie({ mode: "on", depuis: "2026-12-05T09:00:00Z" }), m), "2026-12-05T09:00:00.000Z");
});

Deno.test("grok paie : seulement les demandes paiement pas réglées par le bot", () => {
  assert(estPaieNonReglee({ categorie: "paie", niveau: "max", statut: "ouvert" }));
  assert(estPaieNonReglee({ categorie: "paiement", niveau: "adrien", statut: "ouvert" }));
  assert(estPaieNonReglee({ categorie: "autre", risque: ["paiement"], niveau: "max", statut: "ouvert" }));
  assert(!estPaieNonReglee({ categorie: "paie", niveau: "bot", statut: "bot" }));
  assert(!estPaieNonReglee({ categorie: "paie", niveau: "max", statut: "resolu" }));
  assert(!estPaieNonReglee({ categorie: "paie_upwork", niveau: "max", statut: "ouvert" }));
  assert(!estPaieNonReglee({ categorie: "ruul", niveau: "max", statut: "ouvert" }));
});

Deno.test("grok paie : jamais le nom complet", () => {
  assertEquals(nomCourt("alex", "Durand"), "Alex D.");
  assertEquals(nomCourt("Sam Lee", "-"), "Sam");
  assertEquals(nomCourt(null, null), "?");
});

const donnees = {
  canal_paie: "mellow", contrat_upwork: null,
  contexte: {
    paie_semaines: [
      { semaine: "2026-11-23", statut: "ok", montant: 25, faits: 7, prevus: 7, paye_at: null },
      { semaine: "2026-11-16", statut: "ok", montant: 25, faits: 7, prevus: 7, paye_at: "2026-11-17T10:00:00Z" },
    ],
    mellow_taches: [{ semaine: "2026-11-23", statut: "erreur", montant: 25, erreur: "account not verified" }],
    ruul_lignes: [], ruul_lot_envois: [], paie_upwork: null, milestones: null,
  },
};

Deno.test("grok paie : semaine en cause, montant attendu, ce que l'OS voit", () => {
  assertEquals(semaineAttendue(donnees), { semaine: "2026-11-23", montant: "25 $", payee: null });
  const v = cequeVoitOS(donnees);
  assertEquals(v.length, 5);
  assertStringIncludes(v[0], "2026-11-23 25 $ pas payée");
  assertStringIncludes(v[1], "account not verified");
  assertStringIncludes(v[2], "aucune ligne");
  assertStringIncludes(v[3], "Contrat Upwork : aucun");
  assertStringIncludes(v[4], "sans objet");
  assertEquals(semaineAttendue({ canal_paie: null, contrat_upwork: null, contexte: {} }), { semaine: null, montant: "?", payee: null });
});

Deno.test("grok paie : toujours une ou deux solutions", () => {
  for (const canal of ["mellow", "ruul", "upwork", null]) {
    const s = solutionsParDefaut({ ...donnees, canal_paie: canal }, { semaine: "2026-11-23", montant: "25 $" });
    assert(s.length >= 1 && s.length <= 2);
  }
  assertEquals(lireSolutions('ok ["Vérifier la tâche Mellow et la recréer après l\'OK de Max.", "Répondre au posteur avec la date."]')?.length, 2);
  assertEquals(lireSolutions("[]"), null);
  assertEquals(lireSolutions("pas de json"), null);
  assertEquals(lireSolutions('["a","b","Une troisième solution assez longue","Une quatrième solution assez longue"]')?.length, 2);
  assertStringIncludes(promptSolutions({ demande: "not paid", semaine: "2026-11-23", montant: "25 $", voit: ["Paie OS : x"], canal: "mellow" }), "OK de Max");
  const t = texteGrokPaie({
    nom: "Alex D.", posteur: "p-1", demande: "I was not paid", code: null, canal: "mellow", niveau: "max", semaine: "2026-11-23",
    montant: "25 $", payee: null, voit: cequeVoitOS(donnees), solutions: [], lien: "https://os.example/admin/auto/support",
  });
  assertStringIncludes(t, "Alex D.");
  assertStringIncludes(t, "*Montant attendu* : 25 $");
  assertStringIncludes(t, "1. ");
  assertStringIncludes(t, "aucun paiement sans l'OK de Max");
});
