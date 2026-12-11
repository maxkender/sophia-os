/**
 * Prompt 14, point 3 : le plan de paiement d'une ligne, avec des réponses
 * Upwork simulées. Semaine payée : lundi 2 nov. 2026 = Week 45 ; suivante 46.
 */
import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  avecJours,
  avecSemainesFixees,
  estJalonJours,
  nomJalonJours,
  periodeJalonJours,
  semaineDe,
  centimes,
  dollarsUpwork,
  ecartComptes,
  estHorsUpwork,
  type JalonUpwork,
  type LignePaieApi,
  lireJalonsContrat,
  lireReglagesPaieApi,
  nomJalonComplement,
  nomJalonSemaine,
  planDecalage,
  planPaiement,
  refusMode,
  semaineDuNom,
  semaineAVenir,
} from "./paiement.ts";
import { ajouterJours } from "./ckd.ts";

const S = "2026-11-02";
const R = lireReglagesPaieApi({ paie_api: { mode: "on" } });

function ligne(o: Partial<LignePaieApi> = {}): LignePaieApi {
  return {
    id: "l1", poster_id: "p1", poster_nom: "Ana", action: "payer", faits: 14, tarif: 14,
    montant: 14, montant_calcule: 14, retenue: 0, raison_correction: null, exclu: false, paye_at: null,
    semaine_suivante_faite_at: null, suivante_action: "financer", suivante_comptes: 1, suivante_montant: 14,
    contrat_id: "c1", ...o,
  };
}

const j = (id: string, nom: string, etat: string, sequence: number, depot: number | null = 14, paye: number | null = null): JalonUpwork =>
  ({ id, nom, etat, sequence, depot, paye });

// À l'embauche, la HM crée 4 milestones, la 1re financée.
const embauche = [j("m1", "Week 45", "Active", 1, 15), j("m2", "Week 46", "NotFunded", 2), j("m3", "Week 47", "NotFunded", 3), j("m4", "Week 48", "NotFunded", 4)];

Deno.test("montants Upwork : displayValue en dollars, rawValue en centimes ; envoi en centimes", () => {
  assertEquals(dollarsUpwork({ rawValue: "1500", displayValue: "15.00" }), 15);
  assertEquals(dollarsUpwork({ rawValue: "1100" }), 11);
  assertEquals(dollarsUpwork(null), null);
  assertEquals(centimes(14.5), "1450");
  assertEquals(semaineDuNom("Week 46 (2 acc)"), 46);
  assertEquals(semaineDuNom("Trial week:"), null);
  const lus = lireJalonsContrat({ terms: { fixedPriceTerms: [{ milestones: [
    { id: "b", description: "Week 46", state: "NotFunded", sequenceId: 2, depositAmount: { displayValue: "14.00" } },
    { id: "a", description: " Week 45 ", state: "Active", sequenceId: 1, depositAmount: { displayValue: "15.00" } },
  ] }] } });
  assertEquals(lus.map((x) => [x.id, x.nom, x.depot]), [["a", "Week 45", 15], ["b", "Week 46", 14]]);
});

Deno.test("mode : off, test (contrats listés, pas avant le 2 nov.), on (pas avant le 9 nov.)", () => {
  assert(refusMode(lireReglagesPaieApi({}), "c1", "2026-11-09")?.includes("désactivé"));
  const test = lireReglagesPaieApi({ paie_api: { mode: "test", contrats_test: ["c1"] } });
  assert(refusMode(test, "c1", "2026-11-01")?.includes("pas avant"));
  assertEquals(refusMode(test, "c1", "2026-11-02"), null);
  assert(refusMode(test, "c2", "2026-11-02")?.includes("liste de test"));
  assert(refusMode(R, "c1", "2026-11-08")?.includes("pas avant le 2026-11-09"));
  assertEquals(refusMode(R, "c2", "2026-11-09"), null);
  assertEquals(lireReglagesPaieApi({}).plafond_ligne, 30);
  assertEquals(lireReglagesPaieApi({}).plafond_jour, 5000);
});

Deno.test("Payer : approuver Week 45 (financée à 15 $ avant la suppression du +1 $), financer la Week 46 existante (jamais de doublon)", () => {
  const p = planPaiement(ligne({ montant: 15, montant_calcule: 15 }), embauche, S, R);
  assertEquals(p.statut, "pret");
  assertEquals(p.approuver, { jalon_id: "m1", nom: "Week 45", montant: 15, depot: 15, sous_paiement: null });
  // 21/11 : la Week 46 existante est renommée au nom standard (« Week 46 · 09/11–15/11 · 1 account »).
  assertEquals(p.financer, { mode: "existant", jalon_id: "m2", nom: "Week 46 · 09/11–15/11 · 1 account", montant: 14, editer: true });
  assertEquals(p.total, 29);
});

Deno.test("Payer moins : montant réduit et raison ; Week 46 absente : à créer", () => {
  const jalons = [j("m1", "Week 45", "Active", 1, 14)];
  const p = planPaiement(ligne({ action: "payer_moins", montant: 12, montant_calcule: 12, retenue: 2 }), jalons, S, R);
  assertEquals(p.statut, "pret");
  assertEquals(p.approuver?.montant, 12);
  assertEquals(p.approuver?.sous_paiement, "Missed posts: 2 $ deducted");
  assertEquals(p.financer, { mode: "creer", jalon_id: null, nom: "Week 46 · 09/11–15/11 · 1 account", montant: 14, editer: false });
});

Deno.test("Double : la Week 46 existante est renommée « (2 acc) » et passe au tarif × 2", () => {
  const p = planPaiement(
    ligne({ action: "modifier", suivante_action: "financer_double", suivante_comptes: 2, suivante_montant: 28 }),
    [j("m1", "Week 45", "Active", 1), j("m2", "Week 46", "NotFunded", 2)],
    S,
    R,
  );
  assertEquals(p.financer?.nom, nomJalonSemaine(ajouterJours(S, 7), 2));
  assert(p.financer?.nom.endsWith("· 2 accounts"));
  assertEquals(p.financer, { mode: "existant", jalon_id: "m2", nom: p.financer!.nom, montant: 28, editer: true });
});

Deno.test("Kill : approuver la dernière semaine, ne rien financer, fermer à la main ; Annuler : rembourser à la main", () => {
  const k = planPaiement(ligne({ action: "kill", suivante_action: "ne_pas_financer" }), [j("m1", "Week 45", "Active", 1)], S, R);
  assertEquals([k.statut, k.lien, k.financer, k.total], ["pret", "fermer", null, 14]);
  const a = planPaiement(ligne({ action: "annuler", montant: 0 }), [], S, R);
  assertEquals([a.statut, a.lien], ["lien", "rembourser"]);
  assertEquals(planPaiement(ligne({ action: "rien", montant: 0, faits: 0 }), [], S, R).statut, "rien");
});

Deno.test("prompt 26 : milestone financée pour une autre semaine → Needs you (rien ne part) ; sans numéro, seule : payée", () => {
  // 23/11 (point 7) : seule financée, au montant dû : prise pour la semaine due ; à un autre montant : refusée.
  const seule = planPaiement(ligne(), [j("m0", "Week 44", "Active", 1), j("m1", "Week 46", "NotFunded", 2)], S, R);
  assertEquals([seule.statut, seule.approuver?.jalon_id], ["pret", "m0"]);
  const p = planPaiement(ligne(), [j("m0", "Week 44", "Active", 1, 20), j("m1", "Week 46", "NotFunded", 2)], S, R);
  assertEquals(p.statut, "refuse");
  assert(p.raison?.includes("autre semaine"));
  const deuxAutres = planPaiement(ligne(), [j("m0", "Week 43", "Active", 1), j("m1", "Week 44", "Active", 2)], S, R);
  assertEquals(deuxAutres.statut, "refuse");
  assertEquals([semaineAVenir(48, 47), semaineAVenir(46, 47), semaineAVenir(1, 52), semaineAVenir(52, 1), semaineAVenir(null, 47)], [true, false, true, false, false]);
  const essai = planPaiement(ligne(), [j("m0", "Trial week", "Active", 1), j("m1", "Week 46", "NotFunded", 2)], S, R);
  assertEquals([essai.statut, essai.approuver?.jalon_id, essai.financer?.jalon_id], ["pret", "m0", "m1"]);
  const deuxSans = planPaiement(ligne(), [j("m0", "Trial week", "Active", 1), j("m1", "Posting", "Active", 2)], S, R);
  assertEquals(deuxSans.statut, "refuse");
});

Deno.test("garde-fous : montant inattendu, deux milestones possibles, plafond, contrat absent, tarif manquant", () => {
  const inattendu = planPaiement(ligne(), [j("m1", "Week 45", "Active", 1, 20)], S, R);
  assertEquals(inattendu.statut, "refuse");
  assert(inattendu.raison?.includes("attendu 14"));
  // Prompt 26 : Week 46 déjà financée au bon montant : Week 45 payée, rien de plus à financer ; à un autre montant : à vérifier.
  const suiteDeja = planPaiement(ligne(), [j("m1", "Week 45", "Active", 1), j("m2", "Week 46", "Active", 2)], S, R);
  assertEquals([suiteDeja.statut, suiteDeja.approuver?.jalon_id, suiteDeja.financer], ["pret", "m1", null]);
  assertEquals(planPaiement(ligne(), [j("m1", "Week 45", "Active", 1), j("m2", "Week 46", "Active", 2, 20)], S, R).statut, "refuse");
  const deux = planPaiement(ligne(), [j("m1", "Week 45", "Active", 1), j("m2", "Week 47", "Active", 2)], S, R);
  assertEquals(deux.statut, "refuse");
  // Semaine suivante déjà financée : deux financées, c'est normal ; on n'en finance pas une 3e.
  const dejaFin = planPaiement(ligne({ suivante_action: "deja_financee" }), [j("m1", "Week 45", "Active", 1), j("m2", "Week 46", "Active", 2)], S, R);
  assertEquals([dejaFin.statut, dejaFin.approuver?.jalon_id, dejaFin.financer], ["pret", "m1", null]);
  const plafond = planPaiement(ligne({ montant: 35, montant_calcule: 35 }), [j("m1", "Week 45", "Active", 1, 35)], S, R);
  assert(plafond.raison?.includes("plafond"));
  const plafondSuite = planPaiement(ligne({ suivante_action: "financer_double", suivante_montant: 40 }), [j("m1", "Week 45", "Active", 1)], S, R);
  assert(plafondSuite.raison?.includes("plafond"));
  assertEquals(planPaiement(ligne({ contrat_id: null }), embauche, S, R).statut, "refuse");
  assertEquals(planPaiement(ligne({ tarif: null }), embauche, S, R).statut, "refuse");
  assertEquals(planPaiement(ligne({ suivante_action: "a_voir" }), embauche, S, R).statut, "refuse");
  const doublon = planPaiement(ligne(), [j("m1", "Week 45", "Active", 1), j("m2", "Week 46", "NotFunded", 2), j("m3", "Week 46", "NotFunded", 3)], S, R);
  assert(doublon.raison?.includes("Week 46"));
});

Deno.test("déjà payée à la main : la ligne passe « déjà payée » avec le montant trouvé", () => {
  const p = planPaiement(ligne(), [j("m1", "Week 45", "Paid", 1, 14, 14), j("m2", "Week 46", "NotFunded", 2)], S, R);
  assertEquals([p.statut, p.montant_trouve], ["deja_payee", 14]);
  assertEquals(planPaiement(ligne(), [j("m1", "Week 44", "Paid", 1, 14, 14)], S, R).statut, "refuse");
  assertEquals(planPaiement(ligne({ paye_at: "2026-11-09T09:00:00Z" }), embauche, S, R).statut, "rien");
  assertEquals(planPaiement(ligne({ exclu: true }), embauche, S, R).statut, "rien");
});

Deno.test("prompt 21, B9 : 1re semaine du 2e compte, le reste part dans un complément (jamais plus que le calcul)", () => {
  // Week 45 financée pour un compte (14 $) ; les deux comptes ont posté : 28 $ dus.
  const p = planPaiement(
    ligne({ montant: 28, montant_calcule: 28, nb_comptes: 2, suivante_action: "financer_double", suivante_comptes: 2, suivante_montant: 28 }),
    [j("m1", "Week 45", "Active", 1, 14), j("m2", "Week 46", "NotFunded", 2)],
    S,
    R,
  );
  assertEquals(p.statut, "pret");
  assertEquals(p.approuver?.montant, 14);
  assertEquals(p.complement, { nom: nomJalonComplement(S), montant: 14 });
  assertEquals(p.total, 56);
  // Un seul compte : pas de complément, la milestone inattendue est refusée.
  assertEquals(planPaiement(ligne({ montant: 28, montant_calcule: 28 }), [j("m1", "Week 45", "Active", 1, 14)], S, R).statut, "refuse");
  // Un écart plus grand qu'un tarif + 1 $ : refusé.
  const trop = planPaiement(ligne({ montant: 30, montant_calcule: 30, nb_comptes: 2 }), [j("m1", "Week 45", "Active", 1, 10)], S, R);
  assertEquals(trop.statut, "refuse");
});

Deno.test("prompt 21, S et B7 : tarif à vérifier refusé, Legacy laissé, PaidBySystem compte comme payée", () => {
  assertEquals(planPaiement(ligne({ action: "a_verifier" }), embauche, S, R).statut, "refuse");
  assertEquals(planPaiement(ligne({ action: "legacy" }), embauche, S, R).statut, "rien");
  const p = planPaiement(ligne(), [j("m1", "Week 45", "PaidBySystem", 1, 14, 14)], S, R);
  assertEquals(p.statut, "deja_payee");
});

Deno.test("prompt 26 : 0 post et gardé : la milestone financée est renommée pour la semaine suivante, rien de payé", () => {
  const z = ligne({ action: "rien", faits: 0, montant: 0, montant_calcule: 0, suivante_action: "renommer", suivante_montant: null });
  const p = planPaiement(z, [j("m1", "Week 45 (2 acc)", "Active", 1, 28)], S, R);
  assertEquals([p.statut, p.renommer], ["renommer", { jalon_id: "m1", de: "Week 45 (2 acc)", vers: "Week 46 (2 acc)" }]);
  assertEquals([p.approuver, p.financer, p.total], [null, null, 0]);
  assertEquals(planPaiement(z, [j("m2", "Week 46", "Active", 1)], S, R).statut, "rien");
  assertEquals(planPaiement(z, [], S, R).statut, "rien");
  assertEquals(planPaiement(z, [j("m0", "Trial week", "Active", 1)], S, R).statut, "refuse");
  // Kill & don't pay : rien n'est approuvé.
  assertEquals(planPaiement(ligne({ action: "kill_sans_paie" }), embauche, S, R).statut, "rien");
});

Deno.test("0453 : plus de +1 $ ; une 1re milestone déjà financée à tarif + 1 $ est payée en entier ; la suivante au tarif", () => {
  // Offre acceptée avant la suppression : Week 45 financée à 15 $, tarif 14 $.
  const p = planPaiement(ligne(), [j("m1", "Week 45", "Active", 1, 15), j("m2", "Week 46", "NotFunded", 2, 15)], S, R);
  assertEquals([p.statut, p.approuver?.montant, p.approuver?.sous_paiement], ["pret", 15, null]);
  // La milestone non financée créée à 15 $ est corrigée à 14 $ avant d'être financée.
  assertEquals([p.financer?.montant, p.financer?.editer], [14, true]);
  // Un autre écart reste à vérifier.
  assertEquals(planPaiement(ligne(), [j("m1", "Week 45", "Active", 1, 16)], S, R).statut, "refuse");
});

Deno.test("hors Upwork : pas de contrat et comptes en France → jamais payé par l'API, rien dans Needs you", () => {
  assertEquals(estHorsUpwork(null, ["FR"]), true);
  assertEquals(estHorsUpwork(null, ["FR", "fr"]), true);
  // Une recrue sans contrat ailleurs qu'en France : à relier (Needs you), pas hors Upwork.
  assertEquals(estHorsUpwork(null, ["ES"]), false);
  assertEquals(estHorsUpwork(null, ["FR", "ES"]), false);
  assertEquals(estHorsUpwork(null, []), false);
  assertEquals(estHorsUpwork("c1", ["FR"]), false);
  const p = planPaiement(ligne({ contrat_id: null, hors_upwork: true }), [], S, R);
  assertEquals([p.statut, p.approuver, p.financer], ["rien", null, null]);
  assertEquals(planPaiement(ligne({ contrat_id: null }), [], S, R).statut, "refuse");
});

Deno.test("écart de comptes : 2 comptes actifs, Week 45 financée pour 1 compte (14 $) → affiché", () => {
  const jalons = [j("m1", "Week 45", "Active", 1, 14)];
  assertEquals(ecartComptes(14, 2, jalons, S), { comptes_actifs: 2, comptes_finances: 1, milestone: "Week 45", depot: 14 });
  assertEquals(ecartComptes(14, 2, [j("m1", "Week 45", "Active", 1, 28)], S), null);
  assertEquals(ecartComptes(14, 2, [j("m1", "Week 45 (2 acc)", "Active", 1, 28)], S), null);
  assertEquals(ecartComptes(14, 1, jalons, S), null);
  // Rien de financé pour la semaine : rien à comparer.
  assertEquals(ecartComptes(14, 2, [j("m1", "Week 45", "Paid", 1, 14)], S), null);
});

Deno.test("0515 : un milestone compté pour une autre semaine que son nom", () => {
  // « Week 45 » payée à la main pour la semaine du 26/10 (Week 44) : elle ne rend pas la semaine du 2/11 « déjà payée ».
  const fixees = new Map([["m1", "2026-10-26"]]);
  const sans = planPaiement(ligne(), [j("m1", "Week 45", "Paid", 1, 14, 14), j("m2", "Week 46", "NotFunded", 2)], S, R);
  assertEquals(sans.statut, "deja_payee");
  const avec = planPaiement(ligne(), avecSemainesFixees([j("m1", "Week 45", "Paid", 1, 14, 14), j("m2", "Week 46", "NotFunded", 2)], fixees), S, R);
  assertEquals(avec.statut, "refuse");
  assert(avec.raison?.includes("aucune milestone financée"));
  // « Week 46 » financée qui compte pour la semaine du 2/11 (Week 45) : elle est approuvée.
  const alina = avecSemainesFixees([j("m5", "Week 46", "Active", 5, 7), j("m6", "Week 47", "NotFunded", 6, 7)], new Map([["m5", "2026-11-02"]]));
  const p = planPaiement(ligne({ montant: 7, montant_calcule: 7, tarif: 7, suivante_action: "ne_pas_financer" }), alina, S, R);
  assertEquals([p.statut, p.approuver?.jalon_id], ["pret", "m5"]);
  assertEquals(semaineDe(alina[0]), 45);
  assertEquals(semaineDe(alina[1]), 47);
});

// ---------------------------------------------------------------------------------------------------------------
// 19/11 (Max) : cohorte décalée (paie_decalages) : on ne bloque plus un paiement à cause du nom de la semaine.
// Semaine payée : 9 nov. 2026 = Week 46 ; la cohorte prévue le 2/11 (Week 45) a été décalée d'une semaine.
// ---------------------------------------------------------------------------------------------------------------

const S46 = "2026-11-09";

Deno.test("19/11 : décalé d'une semaine : « Week 45 » financée compte pour la Week 46 (1er cas : Mohammad Kazemi)", () => {
  const jalons = [j("m1", "Week 45", "Submitted", 1, 15), j("m2", "Week 46", "NotFunded", 2), j("m3", "Week 47", "NotFunded", 3)];
  // Sans décalage : bloqué comme avant.
  assertEquals(planPaiement(ligne(), jalons, S46, R).statut, "refuse");
  const p = planPaiement(ligne({ decalage: { ecart: 1 } }), jalons, S46, R);
  assertEquals(p.statut, "pret");
  assertEquals(p.approuver?.jalon_id, "m1");
  // 1re semaine financée à 15 $ (offre d'avant la suppression du +1 $) : payée en entier.
  assertEquals(p.approuver?.montant, 15);
});

Deno.test("19/11 : décalé : sans « Week 45 », la première active (« Trial week ») ; deux candidates : à vérifier", () => {
  const essai = planPaiement(ligne({ decalage: { ecart: 1 } }), [j("m1", "Trial week", "Active", 1, 14), j("m2", "Week 47", "Active", 2, 14)], S46, R);
  assertEquals([essai.statut, essai.approuver?.jalon_id], ["pret", "m1"]);
  const deux = planPaiement(ligne({ decalage: { ecart: 1 } }), [j("m1", "Week 45", "Active", 1), j("m2", "Week 45", "Active", 2)], S46, R);
  assertEquals(deux.statut, "refuse");
  // Une milestone d'une semaine à venir n'est jamais prise à la place.
  const avenir = planPaiement(ligne({ decalage: { ecart: 1 } }), [j("m1", "Week 48", "Active", 1)], S46, R);
  assertEquals(avenir.statut, "refuse");
});

Deno.test("19/11 : la milestone de la semaine déjà payée à la main : jamais repayée, même avec une autre financée", () => {
  const p = planPaiement(ligne(), [j("m1", "Week 46", "Paid", 1, 14, 14), j("m2", "Week 47", "Active", 2)], S46, R);
  assertEquals(p.statut, "deja_payee");
  assertEquals(p.montant_trouve, 14);
});

Deno.test("19/11 : décalage appliqué : non financées renommées (la plus lointaine d'abord), financée comptée pour sa nouvelle semaine", () => {
  const lundis: Record<number, string> = { 46: "2026-11-09", 47: "2026-11-16", 48: "2026-11-23", 49: "2026-11-30" };
  const p = planDecalage(
    [j("m0", "Week 44", "Paid", 0, 14, 14), j("m1", "Week 45", "Active", 1, 15), j("m2", "Week 46", "NotFunded", 2), j("m3", "week 47 - TikTok", "NotFunded", 3),
      j("m4", "Trial week", "Active", 4)],
    45, 1, (n) => lundis[n],
  );
  assertEquals(p.renommer, [{ jalon_id: "m3", de: "week 47 - TikTok", vers: "Week 48 - TikTok" }, { jalon_id: "m2", de: "Week 46", vers: "Week 47" }]);
  assertEquals(p.compter, [{ jalon_id: "m1", nom: "Week 45", semaine: "2026-11-09" }]);
  // Une milestone déjà fixée à la main (0515) ne bouge pas ; un écart nul : rien.
  const fixee = planDecalage([{ ...j("m1", "Week 45", "Active", 1), semaine: 46 }], 45, 1, (n) => lundis[n]);
  assertEquals(fixee, { renommer: [], compter: [] });
  assertEquals(planDecalage([j("m2", "Week 46", "NotFunded", 2)], 45, 0, (n) => lundis[n]), { renommer: [], compter: [] });
});

Deno.test("21/11 : nom standard des milestones et doublement accepté après le financement", () => {
  assertEquals(nomJalonSemaine("2026-11-23", 1), "Week 48 · 23/11–29/11 · 1 account");
  assertEquals(nomJalonSemaine("2026-11-23", 2), "Week 48 · 23/11–29/11 · 2 accounts");
  assertEquals(nomJalonComplement("2026-11-23"), "Week 48 · 23/11–29/11 · 2nd account top-up");
  assertEquals(semaineDuNom(nomJalonSemaine("2026-11-30", 2)), 49);
});

Deno.test("09/12 : Calyra sur MK : milestone « Days » au prorata, payé avec la 1re semaine, jamais pris pour une semaine", () => {
  assertEquals(nomJalonJours("2026-12-06", "2026-12-13"), "Days 06–13/12");
  assertEquals(nomJalonJours("2026-11-28", "2026-12-06"), "Days 28/11–06/12");
  assert(estJalonJours("Days 06–13/12"));
  assert(!estJalonJours("Week 51 · 14/12–20/12 · 1 account"));
  assertEquals(semaineDuNom("Days 06–13/12"), null);
  // Semaine payée : lundi 14/12 (Week 51), suivante 52. Days financé à côté de la Week 51.
  const s = "2026-12-14";
  const js = [
    j("w51", nomJalonSemaine(s, 1), "Active", 1, 17),
    j("d", "Days 06–13/12", "Active", 2, 20),
  ];
  const l = ligne({ tarif: 17, montant: 17, montant_calcule: 17, suivante_montant: 17, jours: { nom: "Days 06–13/12", montant: 20 } });
  const base = planPaiement(l, js, s, R);
  assertEquals(base.statut, "pret");
  assertEquals(base.approuver?.jalon_id, "w51");
  const p = avecJours(base, l.jours, R);
  assertEquals(p.jours, { nom: "Days 06–13/12", montant: 20 });
  assertEquals(p.total, base.total + 20);
  // Rien ne part : les jours ne partent pas seuls.
  const rien = planPaiement(ligne({ action: "rien", faits: 0, montant: 0 }), js, s, R);
  assertEquals(avecJours(rien, l.jours, R), rien);
  // Au-dessus du plafond par ligne : à vérifier, rien ne part.
  const trop = avecJours(base, { nom: "Days 01–13/12", montant: 31 }, R);
  assertEquals(trop.statut, "refuse");
  assertEquals(trop.jours, undefined);
  // Sans jours : le plan est inchangé.
  assertEquals(avecJours(base, null, R), base);
});

Deno.test("09/12 : la période d'un « Days » lue dans son nom", () => {
  assertEquals(periodeJalonJours("Days 04–13/12", "2026-12-09"), { debut: "2026-12-04", fin: "2026-12-13" });
  assertEquals(periodeJalonJours("Days 21/11–13/12", "2026-12-09"), { debut: "2026-11-21", fin: "2026-12-13" });
  assertEquals(periodeJalonJours("Days 28/12–03/01", "2026-12-20"), { debut: "2026-12-28", fin: "2027-01-03" });
  assertEquals(periodeJalonJours("Days 28/12–03/01", "2027-01-05"), { debut: "2026-12-28", fin: "2027-01-03" });
  assertEquals(periodeJalonJours(nomJalonJours("2026-12-16", "2026-12-20"), "2026-12-21"), { debut: "2026-12-16", fin: "2026-12-20" });
  assertEquals(periodeJalonJours("Week 51 · 14/12–20/12 · 1 account", "2026-12-09"), null);
  assertEquals(periodeJalonJours("Days 31/02–03/03", "2026-12-09"), null);
});
