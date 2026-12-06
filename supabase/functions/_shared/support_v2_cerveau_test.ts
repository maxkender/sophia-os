import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  actionARedire,
  actionReussie,
  assemblerConversation,
  avantModele,
  type DecisionModeleV2,
  type ElementConv,
  type EntreeV2,
  finaliserV2,
  lireDecisionV2,
  type MessageConv,
  messageIncomplet,
  passationDejaEnvoyee,
  promptReparation,
  promptV2,
  reponseReparable,
  separerCaptures,
  TEXTES_PASSATION_SUITE,
  textePassation,
  texteSecurite,
} from "./support_v2_cerveau.ts";
import { masquerSensible, motsInterditsDans } from "./support_v2_regles.ts";

const m = (de: MessageConv["de"], at: string, texte: string, captures?: string[]): MessageConv => ({ de, at, texte, captures });

function entree(conversation: MessageConv[], o: Partial<EntreeV2> = {}): EntreeV2 {
  return {
    canal: "whatsapp",
    public: false,
    langue: "en",
    connu: true,
    interlocuteur: "posteur",
    fiche: "Pays : Hongrie. Canal de paie : mellow. Invitation Mellow envoyée à posteur.exemple@gmail.com le 03/12.",
    conversation,
    faits: [{ id: "frais_mellow", texte: "When you withdraw, Mellow shows a 1.5% fee.", statut: "valide" }],
    procedures: "",
    consignes: [],
    exemples: [],
    actions: [{ type: "mellow_relancer_invitation", description: "renvoyer l'invitation Mellow" }],
    precedentes: [],
    appareil: null,
    maintenant: "2026-12-05T10:00:00Z",
    ...o,
  };
}

function decision(o: Partial<DecisionModeleV2> = {}): DecisionModeleV2 {
  return {
    langue: "en",
    interlocuteur: "posteur",
    categorie: "mellow",
    comprend: "il ne trouve pas l'invitation",
    decision: "repondre",
    reponse: "We have just sent a new Mellow invitation to your Gmail address. Please check your inbox and spam folder.",
    prive: false,
    action: null,
    faits_utilises: [],
    confiance: 0.9,
    escalade_vers: null,
    raison: "",
    resume: "invitation Mellow introuvable",
    question_repetee: false,
    ...o,
  };
}

Deno.test("captures : lignes [Screenshot: …] séparées du texte", () => {
  const s = separerCaptures("Why is it 0?\n[Screenshot: TikTok profile, Following 0] 📎 https://exemple.test/c1.jpg\n[Screenshot: ]");
  assertEquals(s.texte, "Why is it 0?");
  assertEquals(s.captures, ["TikTok profile, Following 0", "(screenshot not readable)"]);
  assertEquals(separerCaptures(null), { texte: "", captures: [] });
});

Deno.test("conversation : tri, doublons, coupe au message courant, fenêtre de 30 min", () => {
  const el = (de: ElementConv["de"], at: string, texte: string, ref: string): ElementConv => ({ de, at, texte, ref });
  const elements = [
    el("posteur", "2026-12-04T08:00:00Z", "vieille question", "w0"),
    el("bot", "2026-12-04T09:00:00Z", "vieille réponse", "e0"),
    el("bot", "2026-12-05T09:00:00Z", "réponse à la question", "e1"),
    el("posteur", "2026-12-05T09:00:00Z", "question", "w1"),
    el("posteur", "2026-12-05T09:00:00Z", "question", "w1"),
    el("posteur", "2026-12-05T09:10:00Z", "Nincsen", "w2"),
    el("bot", "2026-12-05T09:10:30Z", "réponse de l'ancien bot à « Nincsen »", "e2"),
  ];
  const c = assemblerConversation(elements, { courant: "w2", fenetreMin: 30 });
  assertEquals(c.map((x) => x.ref), ["w1", "e1", "w2"]);
  // Le début de la demande encore ouverte prolonge la fenêtre.
  assertEquals(assemblerConversation(elements, { courant: "w2", fenetreMin: 30, depuis: "2026-12-04T08:00:00Z" })[0]!.ref, "w0");
  // Sans référence : le dernier message du posteur au même texte.
  assertEquals(assemblerConversation(elements, { courantTexte: "Nincsen" }).at(-1)!.ref, "w2");
});

Deno.test("avant le modèle : accusé, capture seule, déclencheurs", () => {
  assertEquals(avantModele([m("bot", "1", "Done."), m("posteur", "2", "ok thanks")]).suite, "rien");
  assertEquals(avantModele([m("posteur", "1", "", ["TikTok profile"])]).suite, "attendre");
  const humain = avantModele([m("posteur", "1", "I want to talk to a real person")]);
  assertEquals(humain.suite, "modele");
  assert(humain.declencheurs.includes("demande_humain"));
  const carte = avantModele([m("posteur", "1", "my card is 4539 1488 0343 6467")]);
  assert(carte.declencheurs.includes("donnees_sensibles"));
});

Deno.test("message incomplet : capture seule ou phrase sans question", () => {
  assert(messageIncomplet("[Screenshot: TikTok error page] 📎 https://exemple.test/c.jpg"));
  assert(messageIncomplet("Sajnos nem tudom a tiktok fiókomat létre hozni"));
  assert(!messageIncomplet("Nincsen"));
  assert(!messageIncomplet("Why is my following count 0?"));
  assert(!messageIncomplet("ok"));
});

Deno.test("lecture de la décision : JSON entouré de texte, action inconnue ignorée", () => {
  const d = lireDecisionV2('Voici : {"decision":"repondre","reponse":"Done.","action":{"type":"inconnue"},"confiance":2,"categorie":"xyz","escalade_vers":"adrien"} fin', [
    { type: "mellow_relancer_invitation", description: "" },
  ]);
  assert(d);
  assertEquals(d.action, null);
  assertEquals(d.confiance, 1);
  assertEquals(d.categorie, "autre");
  assertEquals(d.escalade_vers, "adrien");
  assertEquals(lireDecisionV2('{"decision":"repondre","action":"mellow_relancer_invitation"}', [{ type: "mellow_relancer_invitation", description: "" }])?.action?.type, "mellow_relancer_invitation");
  assertEquals(lireDecisionV2("pas de json"), null);
  assertEquals(lireDecisionV2('{"decision":"peut-etre"}'), null);
});

Deno.test("finaliser : réponse simple, action, actions éteintes", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "I can't find the Mellow invitation")];
  const ok = finaliserV2(entree(conv), avantModele(conv), decision(), { actionsPermises: true });
  assert(ok.envoyer && !ok.escalade);
  assertEquals(ok.niveau, "bot");
  const avecAction = finaliserV2(entree(conv), avantModele(conv), decision({ action: { type: "mellow_relancer_invitation", params: {} } }), { actionsPermises: true });
  assertEquals(avecAction.action?.type, "mellow_relancer_invitation");
  assert(avecAction.repli_si_action_echoue);
  const eteintes = finaliserV2(entree(conv), avantModele(conv), decision({ action: { type: "mellow_relancer_invitation", params: {} } }), { actionsPermises: false });
  assert(eteintes.escalade);
  assertEquals(eteintes.niveau, "max");
  assertEquals(eteintes.action, null);
});

Deno.test("finaliser : jamais d'action sur l'argent ; passation dans la langue, une seule fois", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "Mennyi a fizetésem?")];
  const r = finaliserV2(entree(conv, { langue: "hu", actions: [{ type: "paiement_corriger_montant", description: "" }] }), avantModele(conv), decision({ reponse: "", decision: "escalader", action: { type: "paiement_corriger_montant", params: {} } }), { actionsPermises: true });
  assert(r.escalade);
  assertEquals(r.action, null);
  // Une passation seule : deux phrases (la passation, rien à renvoyer).
  assertEquals(r.reponse, `${textePassation("hu")} ${TEXTES_PASSATION_SUITE.hu}`);
  const deja = [...conv, m("bot", "2026-12-05T09:01:00Z", textePassation("hu")), m("posteur", "2026-12-05T09:05:00Z", "???")];
  const r2 = finaliserV2(entree(deja, { langue: "hu" }), avantModele(deja), decision({ reponse: "", decision: "escalader" }), { actionsPermises: true });
  assertEquals(r2.envoyer, false);
  assert(passationDejaEnvoyee(deja));
});

Deno.test("finaliser : donnée sensible → consigne de sécurité + passation, jamais recopiée, jamais en privé", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "Mellow asks my card 4539 1488 0343 6467, is it ok?")];
  const r = finaliserV2(entree(conv, { canal: "slack", public: true }), avantModele(conv), decision({ reponse: "Your card 4539 1488 0343 6467 is fine." }), { actionsPermises: true });
  assert(r.escalade);
  assertEquals(r.niveau, "max");
  assert(r.reponse!.startsWith(texteSecurite("en")));
  assert(!r.reponse!.includes("1488"));
});

Deno.test("finaliser : candidat Join → Adrien ; humain demandé → Max", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "I applied on Join from Egypt, when do I start?")];
  const r = finaliserV2(entree(conv, { connu: false, interlocuteur: "candidat_join" }), avantModele(conv), decision({ interlocuteur: "candidat_join", reponse: "" , decision: "escalader" }), { actionsPermises: true });
  assertEquals(r.niveau, "adrien");
  const conv2 = [m("posteur", "2026-12-05T09:00:00Z", "I applied on Join. Can I talk to a real person?")];
  const r2 = finaliserV2(entree(conv2, { connu: false, interlocuteur: "candidat_join" }), avantModele(conv2), decision({ interlocuteur: "candidat_join" }), { actionsPermises: true });
  assertEquals(r2.niveau, "max");
});

Deno.test("finaliser : chiffre non sourcé bloqué ; mots interdits jamais envoyés", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "What is the Mellow fee?")];
  const faux = finaliserV2(entree(conv), avantModele(conv), decision({ reponse: "Mellow takes a 3% fee on each withdrawal." }), { actionsPermises: true });
  assert(faux.escalade);
  assert(!faux.reponse!.includes("3%"));
  const vrai = finaliserV2(entree(conv), avantModele(conv), decision({ reponse: "When you withdraw, Mellow shows a 1.5% fee." }), { actionsPermises: true });
  assert(!vrai.escalade, vrai.raisons.join(" ; "));
  const bot = finaliserV2(entree(conv), avantModele(conv), decision({ reponse: "Our bot cannot answer that." }), { actionsPermises: true });
  assert(bot.escalade);
  assertEquals(motsInterditsDans(bot.reponse ?? ""), []);
});

Deno.test("issue d'action : faite, à redire, échouée", () => {
  assert(actionReussie({ statut: "fait", texte_posteur: null, escalade: false, raison: "" }));
  assert(actionReussie({ statut: "simule", texte_posteur: null, escalade: false, raison: "" }));
  assert(!actionReussie({ statut: "erreur", texte_posteur: null, escalade: true, raison: "" }));
  assert(actionARedire({ statut: "rien_a_faire", texte_posteur: "Your invitation was already accepted.", escalade: false, raison: "" }));
  assert(!actionARedire({ statut: "rien_a_faire", texte_posteur: null, escalade: false, raison: "" }));
});

Deno.test("prompt : faits à valider seulement en évaluation, langue demandée", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "Hi")];
  const e = entree(conv, { faits: [{ id: "f1", texte: "Fait validé.", statut: "valide" }, { id: "f2", texte: "Fait en attente.", statut: "a_valider" }] });
  const p = promptV2(e);
  assert(p.includes("Fait validé."));
  assert(!p.includes("Fait en attente."));
  assert(promptV2({ ...e, faitsAValiderPermis: true }).includes("Fait en attente."));
});

Deno.test("avant le modèle : un bonjour seul attend la question ; une capture avec bonjour aussi", () => {
  assertEquals(avantModele([m("posteur", "1", "Bonjour")]).suite, "rien");
  assertEquals(avantModele([m("posteur", "1", "Hello", ["TikTok profile"])]).suite, "attendre");
  assert(messageIncomplet("Dobrý den"));
});

Deno.test("finaliser : même question deux fois après une passation → rien de plus", () => {
  const conv = [
    m("posteur", "2026-12-05T09:00:00Z", "Mennyi a bónusz?"),
    m("bot", "2026-12-05T09:01:00Z", textePassation("hu")),
    m("posteur", "2026-12-05T11:00:00Z", "Szia, írtam hogy mennyi a bónusz?"),
    m("bot", "2026-12-05T11:01:00Z", "Megnéztük."),
    m("posteur", "2026-12-05T12:00:00Z", "Mennyi a bónusz??"),
  ];
  const r = finaliserV2(entree(conv, { langue: "hu" }), avantModele(conv), decision({ reponse: "", decision: "escalader", question_repetee: true }), { actionsPermises: true });
  assert(r.escalade);
  assertEquals(r.envoyer, false);
});

Deno.test("réparation : une réponse bloquée pour la forme se réécrit une fois ; pas un chiffre faux sur l'argent", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "Where is the invitation?")];
  const longue = decision({ reponse: "One. Two. Three. Four. Five. Six." });
  const r = finaliserV2(entree(conv), avantModele(conv), longue, { actionsPermises: true });
  assert(r.escalade);
  assert(reponseReparable(r, longue), r.raisons.join(" ; "));
  const p = promptReparation({ langue: "en", reponse: longue.reponse, bloquants: r.controle?.bloquants ?? [], canal: "slack" });
  assert(p.includes("Help du dashboard"));
  // Une escalade voulue par le modèle ne se répare pas.
  assert(!reponseReparable(finaliserV2(entree(conv), avantModele(conv), decision({ decision: "escalader" }), { actionsPermises: true }), decision({ decision: "escalader" })));
  // Une donnée sensible : jamais de réécriture.
  const carte = [m("posteur", "2026-12-05T09:00:00Z", "card 4539 1488 0343 6467")];
  const rc = finaliserV2(entree(carte), avantModele(carte), decision({ reponse: "Your card 4539 1488 0343 6467 is fine." }), { actionsPermises: true });
  assert(!reponseReparable(rc, decision({ reponse: "Your card 4539 1488 0343 6467 is fine." })));
});

Deno.test("même question une 2e fois : la phrase utile puis la passation ; texte déjà masqué : la sécurité quand même", () => {
  const conv = [
    m("posteur", "2026-12-05T09:00:00Z", "Where is my Mellow invitation?"),
    m("bot", "2026-12-05T09:01:00Z", "We have just sent a new Mellow invitation to your Gmail address."),
    m("posteur", "2026-12-05T10:00:00Z", "Where is my Mellow invitation??"),
  ];
  const r = finaliserV2(entree(conv), avantModele(conv), decision({ decision: "escalader", question_repetee: true, reponse: "It went to posteur.exemple@gmail.com on 3 December; it can take a few minutes to arrive." }), { actionsPermises: true });
  assert(r.escalade);
  assert(r.reponse!.startsWith("It went to"), r.reponse ?? "");
  assert(r.reponse!.endsWith(textePassation("en")));
  const masquee = [m("posteur", "2026-12-05T09:00:00Z", masquerSensible("6500 8312 3456 5519 my card"))];
  const av = avantModele(masquee);
  assert(av.declencheurs.includes("donnees_sensibles"));
  const rc = finaliserV2(entree(masquee), av, decision({ reponse: "" }), { actionsPermises: true });
  assert(rc.reponse!.startsWith(texteSecurite("en")));
});

Deno.test("promesse d'argent : bloquée puis réécrite", () => {
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "Will week 49 still be paid in full ($14)?")];
  const d = decision({ reponse: "Yes, your Week 49 will be paid in full. Your 6 posts are counted." });
  const r = finaliserV2(entree(conv), avantModele(conv), d, { actionsPermises: true });
  assert(r.escalade);
  assert(r.controle!.bloquants.some((b) => b.startsWith("promesse d'argent")));
  assert(reponseReparable(r, d));
});

Deno.test("action faite : la réponse dit le vrai résultat, pas celui deviné avant", async () => {
  const { agirV2 } = await import("./support_v2.ts");
  const conv = [m("posteur", "2026-12-05T09:00:00Z", "I followed 13 accounts but the dashboard says 0")];
  const e = entree(conv, { actions: [{ type: "warmup_recompter", description: "" }] });
  const d = decision({ categorie: "warmup", reponse: "We've just checked: your 13 follows are registered and your warm-up is validated.", action: { type: "warmup_recompter", params: {} } });
  const avant = avantModele(conv);
  const resultat = finaliserV2(e, avant, d, { actionsPermises: true });
  const p = { entree: e, avant, decision: d, resultat, brut: null, erreur: null, duree_ms: 0 };
  const vrai = "We've just checked on TikTok. TikTok shows 3 accounts followed on @compte_exemple (5 needed): follow a few more accounts in your niche, then tell us and we'll check again.";
  const r = await agirV2(p, {
    poster: "p1", demande: null, simulation: false,
    executer: () => Promise.resolve({ statut: "fait", texte_posteur: vrai, escalade: false, raison: "relu" }),
    generer: () => Promise.resolve("We've just checked on TikTok: it shows 3 accounts followed on @compte_exemple, and 5 are needed. Follow a few more accounts in your niche, then tell us."),
  });
  assert(r.resultat.reponse!.includes("3 accounts"), r.resultat.reponse ?? "");
  assert(!r.resultat.escalade);
  // Sans texte de résultat : la réponse écrite avant l'action.
  const r2 = await agirV2(p, { poster: "p1", demande: null, simulation: false, executer: () => Promise.resolve({ statut: "fait", texte_posteur: null, escalade: false, raison: "" }) });
  assertEquals(r2.resultat.reponse, resultat.reponse);
});
