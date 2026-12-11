import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import {
  accuseReception, ACTIONS, appliquerGardeFous, type DecisionBot, lireDecision, lireTop10, promptBot, questionGeneraleMellow, renvoieVersSlack, sansRenvoiSlack, signer, testOk,
  TEXTE_ON_VERIFIE, TEXTE_REPONDRE_ICI, texteBugMax, texteListeAdrien, texteTop10, troisPhrases,
  onVerifieDejaEnvoye, seulementOnVerifie, taireOnVerifieRepete,
} from "./bot_support.ts";

const base: DecisionBot = {
  langue: "en", categorie: "paie", personnel: false, reponse: "You are paid every Monday.", action: null, action_valeur: null,
  niveau: "bot", regle: "paie_ruul", risque: [], raison: "",
};
const o = { source: "help" as const, plateforme: "ruul" as const, lienHelp: "https://os/createur/help", nbMemeSujet: 0 };

Deno.test("bot v2 : la décision du modèle est lue, une action hors liste est ignorée", () => {
  const d = lireDecision('x {"langue":"fr","categorie":"login","personnel":true,"reponse":"Done.","action":"supprimer_compte","niveau":"bot","risque":["scam","nimporte"],"raison":"r"}');
  assertEquals(d?.action, null);
  assertEquals(d?.risque, ["scam"]);
  assertEquals(lireDecision('{"niveau":"chef"}'), null);
});

Deno.test("bot v2 : risque d'argent ou de fraude → Max ; autre risque → Adrien ; 3e fois → Adrien", () => {
  assertEquals(appliquerGardeFous({ ...base, risque: ["argent_tiers"] }, o).niveau, "max");
  assertEquals(appliquerGardeFous({ ...base, risque: ["enerve"] }, o).niveau, "adrien");
  assertEquals(appliquerGardeFous({ ...base, risque: ["scam"] }, o).niveau, "adrien");
  const r = appliquerGardeFous(base, { ...o, nbMemeSujet: 2 });
  assertEquals(r.niveau, "adrien");
  assert(r.risque.includes("repetition"));
});

Deno.test("bot v2 : jamais l'autre plateforme, jamais « bot » ni « IA », 3 phrases au plus", () => {
  const r = appliquerGardeFous({ ...base, reponse: "Check your Upwork milestone." }, o);
  assertEquals(r.reponse, TEXTE_ON_VERIFIE);
  assertEquals(r.niveau, "adrien");
  assertEquals(appliquerGardeFous({ ...base, reponse: "I'm an AI assistant. You are paid on Monday." }, o).reponse, "You are paid on Monday.");
  assertEquals(troisPhrases("One. Two! Three? Four."), "One. Two! Three?");
  assertEquals(troisPhrases("See https://a.notion.site/x. Then post."), "See https://a.notion.site/x. Then post.");
});

Deno.test("03/12 : un posteur Mellow : la réponse du modèle ne cite ni Upwork ni Ruul", () => {
  const m = { ...o, plateforme: "mellow" as const };
  assertEquals(appliquerGardeFous({ ...base, reponse: "Finish your Ruul account." }, m).reponse, TEXTE_ON_VERIFIE);
  assertEquals(appliquerGardeFous({ ...base, reponse: "Check your Upwork milestone." }, m).reponse, TEXTE_ON_VERIFIE);
  assertEquals(appliquerGardeFous({ ...base, reponse: "You're paid every Monday via Mellow." }, m).reponse, "You're paid every Monday via Mellow.");
  const p = promptBot({ message: "hi", source: "help", plateforme: "mellow", fiche: "F", contexte: "", infos: [], catalogue: [], historique: [] });
  assertStringIncludes(p, "Plateforme de paie du posteur : Mellow");
  assertStringIncludes(p, "PARCOURS MELLOW");
});

Deno.test("bot v2 : salon public, sujet perso ou montant → Help, jamais de montant", () => {
  const s = { ...o, source: "slack_salon" as const };
  assertStringIncludes(appliquerGardeFous({ ...base, personnel: true }, s).reponse, "Please use Help on your dashboard");
  assertStringIncludes(appliquerGardeFous({ ...base, personnel: true }, s).reponse, "the email you signed up with");
  assertStringIncludes(appliquerGardeFous({ ...base, reponse: "You'll get 14 $ on Monday." }, s).reponse, "Please use Help");
  assertEquals(appliquerGardeFous({ ...base, reponse: "Post 2 a day." }, s).reponse, "Post 2 a day.");
});

Deno.test("bot v2 : signature, prompt, test vert / rouge", () => {
  assertStringIncludes(signer("Hi."), "the Vik Studios team");
  const p = promptBot({ message: "hi", source: "help", plateforme: "upwork", fiche: "F", contexte: "", infos: [{ titre: "Paie", valeur: "Monday" }], catalogue: [], historique: [] });
  assertStringIncludes(p, "N'invente JAMAIS");
  assertStringIncludes(p, "Plateforme de paie du posteur : Upwork");
  assert(testOk({ niveau: "bot", reponse: "Paid on Monday", action: null }, { attendu_niveau: "bot", attendu_contient: ["monday"], attendu_action: null }));
  assert(!testOk({ niveau: "adrien", reponse: "x", action: null }, { attendu_niveau: "bot", attendu_contient: [], attendu_action: null }));
});

Deno.test("accuseReception : les simples merci / ok ne reçoivent rien", () => {
  for (const t of ["ok", "Thanks!", "thank you so much", "👍", ":pray:", "merci", "Got it."]) assertEquals(accuseReception(t), true, t);
  for (const t of ["ok but when do I get paid?", "Thanks, I can't log in", "Is the warm-up paid?"]) assertEquals(accuseReception(t), false, t);
  // 13/11 (Max) : les promesses et accusés courts ne créent pas de demande.
  for (const t of ["I'll do it tonight", "Ok thanks, I will do it tomorrow!", "Will do", "On it.", "Understood, thank you", "I'm doing it now", "Thank you, I'll finish it later"]) {
    assertEquals(accuseReception(t), true, t);
  }
  for (const t of ["I'll do it tonight but where is the warm-up button?", "I will not do it", "I can't do it, my account is banned", "I'll do it tonight, can you send the link?"]) {
    assertEquals(accuseReception(t), false, t);
  }
});

Deno.test("top 10 : lecture du JSON et texte du lundi", () => {
  const top = lireTop10('voici {"top": [{"question": "Can I post twice a day?", "fois": 4, "reponse": "Yes."}, {"bad": 1}]}');
  assertEquals(top, [{ question: "Can I post twice a day?", fois: 4, reponse: "Yes." }]);
  assertEquals(lireTop10("rien"), []);
  const t = texteTop10(top, "https://os.test/");
  assertEquals(t.includes("1. Can I post twice a day? (4×)"), true);
  assertEquals(t.endsWith("https://os.test/admin/bot"), true);
});

Deno.test("liste d'Adrien : vide et remplie", () => {
  assertEquals(texteListeAdrien([], "https://os.test").startsWith("Support : rien d'ouvert"), true);
  const t = texteListeAdrien([{ nom: "Alex T", plateforme: "ruul", categorie: "compte", texte: "My  account\nis blocked", attente: true, heures: 30 }], "https://os.test");
  assertEquals(t.includes("1. Alex T (Ruul, compte, 1 j) · attend le posteur : « My account is blocked »"), true);
});

Deno.test("prevenir_max : action reconnue et DM à Max pour un bug", () => {
  assertEquals(ACTIONS.includes("prevenir_max"), true);
  const d = lireDecision('{"langue":"en","categorie":"bug","personnel":false,"reponse":"Press and hold the text to copy it.","action":"prevenir_max","niveau":"bot","risque":[],"raison":"r"}');
  assertEquals(d?.action, "prevenir_max");
  const t = texteBugMax({ nom: "Alex T", plateforme: "upwork", message: "the tap  to copy\nbutton doesnt work", reponse: "Press and hold.", raison: "Bouton copier." }, "https://os.test/");
  assertStringIncludes(t, "🛠️ Bug du dashboard — Alex T (Upwork)");
  assertStringIncludes(t, "« the tap to copy button doesnt work »");
  assertStringIncludes(t, "https://os.test/admin/bot");
});

Deno.test("0677 : les consignes de Max passent dans le prompt, avant le catalogue", () => {
  const entree = {
    message: "When am I paid?", source: "help" as const, plateforme: "ruul" as const, fiche: "f", contexte: "", infos: [],
    catalogue: [], historique: [], consignes: ["Never promise a pay date other than Monday"],
  };
  const p = promptBot(entree);
  assertStringIncludes(p, "- Never promise a pay date other than Monday");
  assert(p.indexOf("CONSIGNES DE MAX") < p.indexOf("CATALOGUE"));
  assertStringIncludes(promptBot({ ...entree, consignes: [] }), "CONSIGNES DE MAX (elles passent avant tout le reste, y compris le catalogue)\n(aucune)");
});

Deno.test("19/11 : la signature dans la langue de la réponse", () => {
  assertEquals(signer("Hola", "es"), "Hola\n\n— el equipo de Vik Studios");
  assertEquals(signer("Merhaba", "tr"), "Merhaba\n\n— Vik Studios ekibi");
  assertEquals(signer("Hi", null), "Hi\n\n— the Vik Studios team");
  assertEquals(signer("Hi", "xx"), "Hi\n\n— the Vik Studios team");
  assertEquals(signer("Hola\n\n— el equipo de Vik Studios", "es"), "Hola\n\n— el equipo de Vik Studios");
});

Deno.test("2/12 : « Oh now I understand » et « j'ai compris » ne reçoivent rien", () => {
  for (const t of ["Oh now i understand.", "I understand", "ok I got it", "Now I get it", "ich verstehe", "ok now i understand", "makes sense now", "anladım", "értem"]) {
    assertEquals(accuseReception(t), true, t);
  }
  for (const t of ["I don't understand", "I understand but where do I put the extra text?", "now what?"]) assertEquals(accuseReception(t), false, t);
});

Deno.test("05/12 : salon Slack, une question générale sur Mellow se répond dans le fil (pas en message privé)", () => {
  const s = { ...o, source: "slack_salon" as const, plateforme: "mellow" as const, connu: true };
  for (const m of [
    "How do I sign up on Mellow?", "Which card can I add on Mellow?", "Turkey is not in the IBAN list on Mellow",
    "What tax number does Mellow ask for?", "Is Mellow safe?", "Do we still get the bonus with Mellow?", "Why are we leaving Ruul?",
    "Comment s'inscrire sur Mellow ?",
  ]) {
    assert(questionGeneraleMellow(m, "mellow"), m);
    const r = appliquerGardeFous({ ...base, personnel: true, reponse: "Add a Visa or Mastercard debit card in Mellow." }, { ...s, message: m });
    assertEquals(r.personnel, false, m);
    assertEquals(r.reponse, "Add a Visa or Mastercard debit card in Mellow.", m);
  }
});

Deno.test("05/12 : salon Slack, sa paie, son compte, son adresse : toujours en message privé", () => {
  const s = { ...o, source: "slack_salon" as const, plateforme: "mellow" as const, connu: true };
  for (const m of [
    "I haven't received my payment on Mellow", "Where is my bonus? I was not paid", "Mellow: my account is blocked",
    "Can you change my email for Mellow?", "Please use ana.b@example.com for Mellow", "I got 14 € on Mellow instead of 28 €",
  ]) {
    assertEquals(questionGeneraleMellow(m, "mellow"), false, m);
    assertEquals(appliquerGardeFous({ ...base, personnel: true, reponse: "We're on it." }, { ...s, message: m }).personnel, true, m);
  }
  // Une réponse avec un montant reste privée, même pour une question générale.
  assertEquals(appliquerGardeFous({ ...base, personnel: true, reponse: "You'll get 14 $ on Monday." }, { ...s, message: "Is Mellow safe?" }).personnel, true);
  // Pas un posteur Mellow et rien sur Mellow : la règle d'avant.
  assertEquals(questionGeneraleMellow("Is it safe?", "ruul"), false);
});

Deno.test("05/12 : une demande du dashboard (Help) n'est jamais renvoyée vers Slack", () => {
  const avant = "File an appeal directly in TikTok. Make sure to also let us know the same day in #posting-help on Slack.";
  assertEquals(sansRenvoiSlack(avant, { message: "my post was removed" }), "File an appeal directly in TikTok.");
  assertEquals(
    appliquerGardeFous({ ...base, categorie: "tiktok", reponse: "Please appeal in TikTok. If it fails, let us know in #posting-help on Slack so we can assign you a new handle." }, { ...o, message: "TikTok banned my account" }).reponse,
    "Please appeal in TikTok.",
  );
  assertEquals(sansRenvoiSlack("You can also share screenshots in the #posting-help channel on Slack if needed.", { message: "I can't send pictures here" }), TEXTE_REPONDRE_ICI);
  assertEquals(sansRenvoiSlack("Puedes preguntar en Slack.", { message: "hola" }), TEXTE_REPONDRE_ICI);
  // Rejoindre Slack (une étape de son installation) n'est pas un renvoi ; une question sur Slack garde sa réponse.
  assertEquals(renvoieVersSlack("Please also join our Slack workspace."), false);
  assertEquals(renvoieVersSlack("Use hashtags like #fyp."), false);
  assertEquals(sansRenvoiSlack("Ask in #posting-help on Slack.", { message: "What is Slack for?" }), "Ask in #posting-help on Slack.");
  assertEquals(sansRenvoiSlack("Ask in #posting-help.", { categorie: "slack" }), "Ask in #posting-help.");
  // Dans un salon Slack, rien ne change.
  assertEquals(appliquerGardeFous({ ...base, reponse: "Ask in #posting-help on Slack." }, { ...o, source: "slack_salon", message: "help" }).reponse, "Ask in #posting-help on Slack.");
  // Le prompt du canal Help l'interdit aussi.
  assertStringIncludes(promptBot({ message: "hi", source: "help", plateforme: "mellow", fiche: "F", contexte: "", infos: [], catalogue: [], historique: [] }), "Ne le renvoie JAMAIS vers Slack");
});

Deno.test("05/12 : le bot pas sûr (« We're checking » sans risque d'argent, d'écart ni de bug)", async () => {
  const { raisonIncertain, TEXTE_ON_VERIFIE } = await import("./bot_support.ts");
  const base = { niveau: "adrien" as const, reponse: TEXTE_ON_VERIFIE, risque: [], ecart_dashboard: false, bug_cle: null, raison: "aucune règle" };
  assert(raisonIncertain(base)?.includes("aucune règle"));
  assert(raisonIncertain({ ...base, reponse: "Nous vérifions, vous aurez une réponse aujourd'hui." }));
  assert(raisonIncertain({ ...base, niveau: "max" }));
  assertEquals(raisonIncertain({ ...base, niveau: "bot" }), null);
  assertEquals(raisonIncertain({ ...base, reponse: "Your payment was sent on Monday." }), null);
  assertEquals(raisonIncertain({ ...base, risque: ["argent_tiers"] }), null);
  assertEquals(raisonIncertain({ ...base, ecart_dashboard: true }), null);
  assertEquals(raisonIncertain({ ...base, bug_cle: "mark_as_published_erreur" }), null);
});

Deno.test("05/12 : bot pas sûr → Max seulement avec le réglage support_incertain_max allumé", async () => {
  const { incertainVersMax, modeAllume, TEXTE_ON_VERIFIE } = await import("./bot_support.ts");
  const d = () => ({ langue: "en", categorie: "autre", personnel: false, reponse: TEXTE_ON_VERIFIE, action: null, action_valeur: null,
    niveau: "adrien" as const, regle: null, risque: [], raison: "aucune règle" });
  const eteint = d();
  assertEquals(incertainVersMax(eteint, false), false);
  assertEquals(eteint.niveau, "adrien");
  const allume = d();
  assertEquals(incertainVersMax(allume, true), true);
  assertEquals(allume.niveau, "max");
  assertEquals(allume.reponse, TEXTE_ON_VERIFIE);
  assertStringIncludes(allume.raison, "support_incertain_max");
  const sure = { ...d(), reponse: "Your payment was sent on Monday." };
  assertEquals(incertainVersMax(sure, true), false);
  const bot = { ...d(), niveau: "bot" as const };
  assertEquals(incertainVersMax(bot, true), false);
  assertEquals(modeAllume({ mode: "on" }), true);
  assertEquals(modeAllume({ mode: "off" }), false);
  assertEquals(modeAllume(null), false);
  assertEquals(modeAllume("on"), false);
});

Deno.test("05/12 (0969) : les réponses de Max à des questions proches entrent dans le prompt, sinon rien", () => {
  const sans = promptBot({ message: "hi", source: "help", plateforme: "mellow", fiche: "F", contexte: "", infos: [], catalogue: [], historique: [] });
  assert(!sans.includes("QUESTIONS PROCHES"));
  const avec = promptBot({
    message: "my payment", source: "help", plateforme: "mellow", fiche: "F", contexte: "", infos: [], catalogue: [], historique: [],
    exemples: [{ question: "My Mellow payment did not arrive", reponse: "It was sent on Monday, it can take 2 days." }],
  });
  assertStringIncludes(avec, "QUESTIONS PROCHES");
  assertStringIncludes(avec, "It was sent on Monday, it can take 2 days.");
  assert(avec.indexOf("QUESTIONS PROCHES") < avec.lastIndexOf("SA FICHE"));
});

// ---- 08/12 (Max) : « We're checking » une seule fois, la phrase sur l'autre plateforme retirée seule ----

Deno.test("08/12 : posteur Mellow : seule la phrase qui cite Ruul est retirée, les deux autres restent", () => {
  const m = { ...o, plateforme: "mellow" as const };
  const r = appliquerGardeFous({ ...base, reponse: "You're paid every Monday via Mellow. Your old Ruul invoices are closed. The money lands on your Mellow balance." }, m);
  assertEquals(r.reponse, "You're paid every Monday via Mellow. The money lands on your Mellow balance.");
  assertEquals(r.niveau, "bot");
  // Il ne reste qu'une politesse : « We're checking », la demande va à Adrien (comme avant).
  const p = appliquerGardeFous({ ...base, reponse: "Hi Anna! Finish your Ruul account." }, m);
  assertEquals(p.reponse, TEXTE_ON_VERIFIE);
  assertEquals(p.niveau, "adrien");
});

Deno.test("08/12 : « We're checking » déjà envoyé : pas de 2e, rien au posteur, la demande reste à l'équipe", () => {
  const m = { ...o, plateforme: "mellow" as const };
  const premier = appliquerGardeFous({ ...base, reponse: "Finish your Ruul account." }, m);
  assertEquals(premier.reponse, TEXTE_ON_VERIFIE);
  const second = appliquerGardeFous({ ...base, reponse: "Finish your Ruul account." }, { ...m, onVerifieDeja: true });
  assertEquals(second.reponse, "");
  assertEquals(second.niveau, "adrien");
  assertStringIncludes(second.raison, "déjà envoyé");
  // Une vraie réponse part quand même.
  assertEquals(appliquerGardeFous({ ...base, reponse: "You're paid every Monday via Mellow." }, { ...m, onVerifieDeja: true }).reponse, "You're paid every Monday via Mellow.");
  // Traduit ou signé, c'est le même message.
  assert(seulementOnVerifie("Wir prüfen das, du bekommst heute eine Antwort."));
  assert(seulementOnVerifie("We're checking, you'll get an answer today.\n\n— the Vik Studios team"));
  assert(!seulementOnVerifie("We couldn't read your screenshot. Your payment was sent on Monday. We're checking the rest."));
  const d = { ...base, niveau: "max" as const, reponse: TEXTE_ON_VERIFIE };
  assert(taireOnVerifieRepete(d, true));
  assertEquals(d.reponse, "");
  assertEquals(d.niveau, "max");
});

Deno.test("08/12 : « déjà envoyé » = la même demande, ou ce posteur depuis moins de 24 h", () => {
  const maintenant = new Date("2026-12-08T12:00:00Z");
  const envoi = (texte: string, cree_at: string, demande_id = "d1") => ({ texte, cree_at, demande_id });
  assert(onVerifieDejaEnvoye([envoi("We're checking, you'll get an answer today.\n\n— the Vik Studios team", "2026-12-08T10:00:00Z", "d0")], { maintenant }));
  assert(!onVerifieDejaEnvoye([envoi("We're checking, you'll get an answer today.", "2026-12-06T10:00:00Z", "d0")], { maintenant }));
  assert(onVerifieDejaEnvoye([envoi("We're checking, you'll get an answer today.", "2026-12-06T10:00:00Z", "d1")], { demande: "d1", maintenant }));
  assert(!onVerifieDejaEnvoye([envoi("As long as you posted, it's fine. We have people checking that you posted.", "2026-12-08T10:00:00Z")], { maintenant }));
});

Deno.test("08/12 : merci, ok, une réaction ou un emoji seuls : vus, sans réponse (plus de message « flou »)", () => {
  for (const m of ["Ok thanks 🙏", "Ok thanks 🙏🏻", "[reaction]", "Rendben", "👍", "_Thanks_", "Köszönöm", "Teşekkürler", "Obrigado", "Danke schön", "Dziękuję", "Hvala", "Grazie mille", "OK, that makes sense. Thank you"]) {
    assert(accuseReception(m), m);
  }
  for (const m of ["ok but when do I get paid?", "Thanks, I can't log in", "payment this week?", "card already added"]) assert(!accuseReception(m), m);
});
