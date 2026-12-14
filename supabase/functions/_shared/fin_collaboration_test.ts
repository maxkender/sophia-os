import { assert, assertEquals } from "jsr:@std/assert@1";

import { estDemandePosteur, lignePaiement, raisonFixe, texteCompteArrete, texteDeuxiemeCompte, texteFin } from "./fin_collaboration.ts";
import type { EtatReel } from "./support_regles.ts";

const etat = (p: Partial<EtatReel>): EtatReel => ({
  actif: false, canal_paie: "upwork", cohorte: null, comptes: [], comptes_actifs: 0, warmup: null, posts_aujourdhui: null,
  posts_semaine: null, arret: null, contrat_upwork: null, ruul: null, paie: [], upwork_exception: null, ...p,
});

Deno.test("raisons internes en clair, jamais de code", () => {
  assertEquals(raisonFixe("ckd:absent"), "posts were missing");
  assertEquals(raisonFixe("ckd:premiere_semaine"), "the first week of posts was not completed");
  assertEquals(raisonFixe("Kill immédiat : STOP jamais posté"), "no post was ever published");
  assertEquals(raisonFixe("Arrêt Portugal 02/11"), null);
  assertEquals(raisonFixe(null), null);
});

Deno.test("arrêt demandé par le posteur", () => {
  assertEquals(estDemandePosteur("je_ne_veux_plus", null), true);
  assertEquals(estDemandePosteur("manuel", "Contract ended by freelancer on 5 Nov 2026"), true);
  assertEquals(estDemandePosteur("kill_samedi", null), false);
});

Deno.test("page de fin : kill avec la dernière semaine due (Upwork)", () => {
  const e = etat({ paie: [{ semaine: "2026-11-16", total: 14, statut: "a_payer", action: "payer", paye_at: null }] });
  const t = texteFin(e, "kill", "2026-11-21T10:00:00Z", "posts were missing");
  assertEquals(t.split("\n"), [
    "Your collaboration with Vik Studios ended on 21 Nov.",
    "Reason: Posts were missing.",
    "Payment: 14 $ for the week of 16 Nov, paid on Monday 23 Nov via Upwork.",
    "You no longer need to post. Thank you for your work.",
  ]);
});

Deno.test("page de fin : à sa demande, déjà payé (Ruul)", () => {
  const e = etat({ canal_paie: "ruul", paie: [{ semaine: "2026-11-09", total: 7, statut: "paye", paye_at: "2026-11-16T10:00:00Z" }] });
  assertEquals(texteFin(e, "demande", "2026-11-18", null).split("\n")[0], "Your contract ended at your request on 18 Nov.");
  assertEquals(lignePaiement(e), "your last week has already been paid.");
  assertEquals(lignePaiement(etat({})), "there is no payment due for your last weeks.");
  // 02/12 (Max) : Ruul, semaine due : avec le prochain paiement, jamais « paid on Monday ».
  const due = etat({ canal_paie: "ruul", paie: [{ semaine: "2026-11-16", total: 14, statut: "a_payer", paye_at: null }] });
  assertEquals(lignePaiement(due), "14 $ for the week of 16 Nov, paid via Ruul with your next payment.");
});

Deno.test("bandeau : un compte désactivé, l'autre continue, tarif 1 compte", () => {
  assertEquals(
    texteCompteArrete({ handle: "run.anna", le: "2026-11-21T10:00:00Z", raison: "posts were missing", autre: "study.anna", montant: 14 }),
    "One of your accounts (@run.anna) was deactivated on 21 Nov because posts were missing. You keep posting on @study.anna as usual. From next week, you are paid the 1-account rate again: 14 $ per week.",
  );
});

Deno.test("bandeau du 2e compte : quel compte, quel label, quand il démarre, ce qu'il gagne en plus", () => {
  assertEquals(
    texteDeuxiemeCompte({ handle: "leevi.voima242", label: "classic_study", lundi: "2026-11-23", tarif: 10 }),
    "Good news: @leevi.voima242 is doing great, so you get a 2nd TikTok account in the \"classic_study\" style. It is on your dashboard now: " +
      "create it and do its warm-up from today to Sunday. It starts posting on Monday 23 Nov. From that week you are paid for 2 accounts: +10 $ per week (20 $ per week in total).",
  );
  assertEquals(
    texteDeuxiemeCompte({ handle: null, label: null, lundi: "2026-11-23", tarif: null }).endsWith("It starts posting on Monday 23 Nov. From that week you are paid for 2 accounts."),
    true,
  );
});

Deno.test("2e compte validé le jeudi (22/11) : Ruul → payé sur le même compte Ruul", () => {
  const t = texteDeuxiemeCompte({ handle: "x", label: null, lundi: "2026-11-30", tarif: 7, canal: "ruul" });
  assert(t.includes("no new Ruul account or verification needed."));
  // 02/12 (Max) : minimum de 50 € par paiement chez Ruul : avec 2 comptes, payé plus souvent.
  assert(t.endsWith("so you are paid more often."));
  assert(!texteDeuxiemeCompte({ handle: "x", label: null, lundi: "2026-11-30", tarif: 7, canal: "upwork" }).includes("Ruul"));
});

Deno.test("page de fin : coupé pour les vues en cours de semaine, la semaine est payée", () => {
  const e = etat({ paie: [{ semaine: "2026-11-30", total: 14, statut: "paye", action: "payer", paye_at: "2026-12-07T10:00:00Z" }] });
  const t = texteFin(e, "kill", "2026-12-12T17:00:00Z", "the account wasn't getting views");
  assertEquals(t.split("\n")[2], "Payment: the week of 7 Dec is paid as usual, on Monday 14 Dec via Upwork.");
  // Posts manquants : rien de promis.
  assertEquals(texteFin(e, "kill", "2026-12-12T17:00:00Z", "posts were missing").split("\n")[2], "Payment: your last week has already been paid.");
  // Semaine déjà calculée : la ligne habituelle.
  const e2 = etat({ paie: [{ semaine: "2026-12-07", total: 10, statut: "a_payer", action: "payer", paye_at: null }] });
  assertEquals(texteFin(e2, "kill", "2026-12-12T17:00:00Z", "the account wasn't getting views").split("\n")[2], "Payment: 10 $ for the week of 7 Dec, paid on Monday 14 Dec via Upwork.");
});
