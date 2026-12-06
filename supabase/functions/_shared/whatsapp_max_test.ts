import { assert, assertEquals } from "jsr:@std/assert@1";

import { corpsTexte } from "./whatsapp.ts";
import { problemesModele } from "./whatsapp_modeles_v2.ts";
import {
  associerReponse, estMax, estVendrediDix, lireCode, lireIntention, lireReglageMax, MODELE_MAX_PROBLEME, nouveauxProblemes, numerosMax,
  reglageAllume, refusTextePosteur, seuilDepuis, sensDecision, signatureProbleme, texteProbleme, texteRegle, texteVendredi,
} from "./whatsapp_max.ts";

const MAX = "+33612345678";

Deno.test("réglage : éteint par défaut, allumé seulement avec mode on", () => {
  assertEquals(lireReglageMax(null).actif, false);
  assertEquals(lireReglageMax({ mode: "off" }).actif, false);
  assertEquals(lireReglageMax({ mode: "live" }).actif, false);
  assertEquals(lireReglageMax(true).actif, false);
  const r = lireReglageMax({ mode: "on", numeros: ["0033 6 12 34 56 78", "pas un numéro"], max_par_passage: 99, modele_hors_fenetre: "os_new_issue" });
  assertEquals(r.actif, true);
  assertEquals(r.numeros, [MAX]);
  assertEquals(r.maxParPassage, 20);
  assertEquals(r.modeleHorsFenetre, "os_new_issue");
  assertEquals(r.sources, ["audit", "support"]);
  assertEquals(lireReglageMax({ mode: "on", sources: ["support", "x"] }).sources, ["support"]);
  assertEquals(reglageAllume({ mode: "on" }), true);
  assertEquals(reglageAllume({ mode: "off" }), false);
  assertEquals(reglageAllume(null), false);
});

Deno.test("expéditeur : seul le numéro de Max commande", () => {
  const numeros = numerosMax(lireReglageMax({ mode: "on" }), { mode: "live", numeros_autorises: ["33612345678"] });
  assertEquals(numeros, [MAX]);
  assert(estMax(MAX, numeros));
  assert(estMax("33612345678", numeros));
  assert(!estMax("+33698765432", numeros));
  assert(!estMax(null, numeros));
  assert(!estMax(MAX, []));
  // Les numéros du réglage passent avant ceux de whatsapp_mode.
  const propres = numerosMax(lireReglageMax({ mode: "on", numeros: ["+33698765432"] }), { numeros_autorises: [MAX] });
  assertEquals(propres, ["+33698765432"]);
  assert(!estMax(MAX, propres));
});

Deno.test("code en tête du message", () => {
  assertEquals(lireCode("P12 dis-lui que c'est payé lundi"), { code: "P12", reste: "dis-lui que c'est payé lundi" });
  assertEquals(lireCode("#p7: ok"), { code: "P7", reste: "ok" });
  assertEquals(lireCode("P3 - règle: jamais de bonus avant 12 posts"), { code: "P3", reste: "règle: jamais de bonus avant 12 posts" });
  assertEquals(lireCode("P12"), { code: "P12", reste: "" });
  assertEquals(lireCode("Paris est loin"), null);
  assertEquals(lireCode("P12x encore"), null);
  assertEquals(lireCode("pour P12 c'est ok"), null);
  assertEquals(lireCode(null), null);
});

Deno.test("réponse → problème : citation d'abord, puis code", () => {
  const a = { id: "a", code: "P1", wamid: "wamid.A" };
  const b = { id: "b", code: "P2", wamid: "wamid.B" };
  const parWamid = (w: string) => [a, b].find((p) => p.wamid === w) ?? null;
  const parCode = (c: string) => [a, b].find((p) => p.code === c) ?? null;
  // Citation : le message cité gagne, même avec un autre code dans le texte.
  assertEquals(associerReponse({ contexte: "wamid.A", texte: "P2 ok" }, parWamid, parCode)?.probleme.id, "a");
  assertEquals(associerReponse({ contexte: "wamid.A", texte: "dis-lui oui" }, parWamid, parCode)?.texte, "dis-lui oui");
  // Citation + son propre code : le code est retiré.
  assertEquals(associerReponse({ contexte: "wamid.A", texte: "P1 dis-lui oui" }, parWamid, parCode)?.texte, "dis-lui oui");
  // Pas de citation : le code.
  const r = associerReponse({ contexte: null, texte: "P2: règle: x" }, parWamid, parCode);
  assertEquals(r?.probleme.id, "b");
  assertEquals(r?.texte, "règle: x");
  // Citation d'un message qui n'est pas un problème : le code prend le relais.
  assertEquals(associerReponse({ contexte: "wamid.autre", texte: "P1 ok" }, parWamid, parCode)?.probleme.id, "a");
  // Rien : le message suit son chemin habituel.
  assertEquals(associerReponse({ contexte: "wamid.autre", texte: "salut" }, parWamid, parCode), null);
  assertEquals(associerReponse({ contexte: null, texte: "P99 ok" }, parWamid, parCode), null);
});

Deno.test("intention : règle, analyse, décision, réponse", () => {
  assertEquals(lireIntention("règle: Jamais de bonus avant 12 posts dans la semaine"), { genre: "regle", texte: "Jamais de bonus avant 12 posts dans la semaine" });
  assertEquals(lireIntention("Regle : x").genre, "regle");
  assertEquals(lireIntention("rule: never pay twice").genre, "regle");
  assertEquals(lireIntention("grok ? pourquoi il n'a rien reçu").genre, "analyse");
  assertEquals(lireIntention("pourquoi ça bloque, grok?").genre, "analyse");
  assertEquals(lireIntention("creuse").genre, "analyse");
  assertEquals(lireIntention("Creuse ce cas stp").genre, "analyse");
  assertEquals(lireIntention("ok").genre, "decision");
  assertEquals(lireIntention("Non.").genre, "decision");
  assertEquals(lireIntention("👍").genre, "decision");
  assertEquals(lireIntention("Dis-lui que le paiement part lundi").genre, "reponse");
  assertEquals(lireIntention("ok, dis-lui que le paiement part lundi").genre, "reponse");
  assertEquals(lireIntention("   ").genre, "vide");
  // « creuser » au milieu d'un mot plus long n'est pas une demande d'analyse ; « grok » sans « ? » non plus.
  assertEquals(lireIntention("on va creuser plus tard").genre, "reponse");
  assertEquals(lireIntention("grok est un outil").genre, "reponse");
  assertEquals(sensDecision("ok"), "valide");
  assertEquals(sensDecision("Oui !"), "valide");
  assertEquals(sensDecision("non"), "refuse");
  assertEquals(sensDecision("plutôt demain"), null);
});

Deno.test("règle : 1 à 500 caractères", () => {
  assertEquals(texteRegle("  Jamais   de bonus  "), "Jamais de bonus");
  assertEquals(texteRegle("   "), null);
  const longue = texteRegle("a".repeat(800))!;
  assertEquals(longue.length, 500);
  assert(longue.endsWith("…"));
});

Deno.test("dédoublonnage : un message par problème", () => {
  const c = (s: string) => ({ signature: s });
  const vus = new Set([signatureProbleme("audit", "1")]);
  const liste = [c("audit:1"), c("support:9"), c("support:9"), c("audit:2"), c("audit:3")];
  assertEquals(nouveauxProblemes(liste, vus, 5).map((x) => x.signature), ["support:9", "audit:2", "audit:3"]);
  assertEquals(nouveauxProblemes(liste, vus, 2).map((x) => x.signature), ["support:9", "audit:2"]);
  assertEquals(nouveauxProblemes(liste, new Set(liste.map((x) => x.signature)), 5), []);
  assertEquals(signatureProbleme("vendredi", "2026-11-30"), "vendredi:2026-11-30");
});

Deno.test("seuil : jamais plus de 48 h en arrière", () => {
  const t = new Date("2026-12-04T10:00:00Z");
  assertEquals(seuilDepuis(lireReglageMax({ mode: "on" }), t), "2026-12-02T10:00:00.000Z");
  assertEquals(seuilDepuis(lireReglageMax({ mode: "on", depuis: "2026-12-04T08:00:00Z" }), t), "2026-12-04T08:00:00.000Z");
  assertEquals(seuilDepuis(lireReglageMax({ mode: "on", depuis: "2026-11-01T00:00:00Z" }), t), "2026-12-02T10:00:00.000Z");
});

Deno.test("textes : code, action, comment répondre ; jamais bot / IA au posteur", () => {
  const t = texteProbleme({ code: "P12", source: "audit", type: "argent", resume: "Ioannis : semaine jamais libérée", action: "Libérer 10 $" });
  assert(t.startsWith("💸 P12 · Ioannis"));
  assert(t.includes("→ Libérer 10 $"));
  assert(t.includes("« P12 … »"));
  const v = texteVendredi("P13", { texte: "3 kills, 2 recréés", lien: "https://x/vendredi" });
  assert(v.startsWith("📅 P13 · Kill du vendredi"));
  assert(v.includes("https://x/vendredi"));
  assertEquals(refusTextePosteur("Your payment leaves on Monday."), []);
  assert(refusTextePosteur("Our bot will check it").length > 0);
  assert(refusTextePosteur("This is an automatic answer").length > 0);
  assertEquals(problemesModele(MODELE_MAX_PROBLEME), []);
});

Deno.test("réponse dans le fil : le message cité (contexte) seulement s'il est donné", () => {
  assertEquals((corpsTexte(MAX, "ok", "wamid.X") as { context?: unknown }).context, { message_id: "wamid.X" });
  assertEquals("context" in corpsTexte(MAX, "ok"), false);
});

Deno.test("vendredi : 10 h à Paris seulement", () => {
  assert(estVendrediDix({ isoJour: 5, heure: 10 }));
  assert(!estVendrediDix({ isoJour: 5, heure: 9 }));
  assert(!estVendrediDix({ isoJour: 4, heure: 10 }));
});

Deno.test("05/12 récap : réglage éteint par défaut, heures 9 h et 18 h, signatures stables", async () => {
  const { lireReglageRecap, signatureLigneRecap, signatureRecap, texteRecap, emojiProbleme } = await import("./whatsapp_max.ts");
  assertEquals(lireReglageRecap(null).actif, false);
  assertEquals(lireReglageRecap({ mode: "off" }).actif, false);
  assertEquals(lireReglageRecap({ mode: "on" }), { actif: true, heures: [9, 18], maxLignes: 20 });
  assertEquals(lireReglageRecap({ mode: "on", heures: [8, "x", 25], max_lignes: 99 }), { actif: true, heures: [8], maxLignes: 30 });
  assertEquals(signatureRecap("2026-12-05", 9), "recap:2026-12-05:9");
  assertEquals(signatureLigneRecap("d1", "pas_regle", "2026-12-05T08:00:00Z"), "recap:pas_regle:d1:2026-12-05T08:00:00Z");
  assert(signatureLigneRecap("d1", "pas_regle", "a") !== signatureLigneRecap("d1", "incertain", "a"));
  assertEquals(emojiProbleme("recap"), "🧾");
  const t = texteRecap("P40", {
    heure: 18, autres: 2, lien: "https://os.example/admin/auto/support",
    lignes: [
      { code: "P41", genre: "pas_regle", resume: "paiement · mellow · help : still not paid" },
      { code: "P42", genre: "incertain", resume: "autre · upwork · slack_salon : question sans règle" },
    ],
  });
  assert(t.startsWith("🧾 P40 · Récap support de 18 h : 4 demande(s)"));
  assert(t.indexOf("Pas réglé selon le posteur") < t.indexOf("• P41"));
  assert(t.indexOf("Le bot n'était pas sûr") < t.indexOf("• P42"));
  assert(t.includes("+ 2 autre(s)"));
  assert(t.length <= 3900);
  // Une réponse « P41 … » se lit comme pour les autres problèmes (code en tête).
  assertEquals(lireCode("P41 he was paid on Monday, check Mellow"), { code: "P41", reste: "he was paid on Monday, check Mellow" });
});
