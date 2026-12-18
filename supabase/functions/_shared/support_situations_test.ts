import { assert, assertEquals } from "jsr:@std/assert@1";

import { detecterCasMellow } from "./mellow_bot.ts";
import { estReactiver2eCompte, estRienPrevu, estSuppressionCompte, reponseRienPrevu, situationFixe, TEXTES_SITUATIONS, texteSuppressionCompte } from "./support_situations.ts";

const cle = (m: string) => situationFixe(m)?.cle ?? null;

Deno.test("contenu (22/11) : les 4 réponses officielles, jamais « we're checking »", () => {
  const l = situationFixe("The text doesn't make any sense, it's in a different language");
  assertEquals(l?.cle, "contenu_langue");
  assertEquals(l?.texte, "Translate it into your language as best you can and post it.");
  assert(l?.qualite && l.jourCompte && l.fermer);
  assertEquals(cle("Today's slideshow is a mix of two languages"), "contenu_langue");
  assertEquals(situationFixe("There is no text to paste for the slides today")?.texte, "That's normal, the text is already on the images, just post the photos.");
  assertEquals(cle("the text is already on the images, what should I write?"), "contenu_texte_integre");
  const vieux = situationFixe("My morning post has an issue: the images I have do not match the text.");
  assertEquals(vieux?.texte, TEXTES_SITUATIONS.texte_faux);
  assert(vieux?.texte.startsWith("Please always post the text and images you are given."));
  assert(vieux?.qualite && vieux.jourCompte);
  assertEquals(cle("I've replaced them twice. At the moment, none of the five images have any text."), "contenu_texte_faux");
  assertEquals(cle("But it is impossible to do it. The text is too long. It couldn't be pasted all."), "contenu_texte_faux");
  assertEquals(cle("On today's post I have 2 identical pictures (the last 2). Should I post the slide as it is?"), "contenu_texte_faux");
  assertEquals(cle("The images sometimes have nothing to do with the caption and sometimes are visibly worse in quality"), "contenu_texte_faux");
  assertEquals(cle("image 3 is broken"), "contenu_texte_faux");
  const p = situationFixe("Hello! I used white instead of black font in order for the text to be visible.");
  assertEquals(p?.texte, "That's fine.");
  assert(p?.qualite);
  assertEquals(cle("My profile identifies me as a teenage girl, but my posts are about men's fitness"), "contenu_hors_sujet");
});

Deno.test("son, petites libertés, commentaires", () => {
  assertEquals(cle("For my second post for today, it says “sound isn’t available”. What should I do?"), "son_indisponible");
  assertEquals(cle("Today for my first post, the sound wasnt available so I used one of the previous ones. Is that fine?"), "petite_liberte");
  assertEquals(cle("I get asked a lot in the comments about the sophia app link"), "commentaires");
  assertEquals(cle("I received this comment saying that what it's stated is not true"), "commentaires");
  assertEquals(cle("People comment that it's AI"), "commentaires");
});

Deno.test("Ruul, test de l'app, avis, nom du compte", () => {
  assertEquals(situationFixe("the ruul fee on the 10 dollars, do you send it on top?")?.texte, TEXTES_SITUATIONS.frais_ruul);
  assertEquals(cle("I would like to clarify that I am not a freelancer, and this was not a requirement"), "pas_freelance");
  assertEquals(cle("I've done one more additional work for you which is the testing the app."), "test_app");
  assertEquals(cle("Will I get a good review in upwork, if I end my contract first week"), "bon_avis");
  assertEquals(cle("Could you please change the name on my account? I've been assigned a feminine name"), "nom_compte");
});

Deno.test("handle_pris (12/12) : TikTok refuse le @ donné, ce n'est pas un changement de persona", () => {
  assertEquals(cle("Hello, i can't change name on dasboard and tik tok. It has to be the same but on the tik tok is @antonio79527, and on the dasboard is @antonio79. Can you please change the name into @antonio79527"), "handle_pris");
  assertEquals(cle("Hi, I cant change the username provided. Please advise how can I handle."), "handle_pris");
  assertEquals(cle("I was not able to get in because the name i was given was not accepted"), "handle_pris");
  assertEquals(cle("The username is already taken on TikTok"), "handle_pris");
  assertEquals(cle("Could you please change the name on my account? I've been assigned a feminine name"), "nom_compte");
  assertEquals(cle("Can I rename the persona to a male name?"), "nom_compte");
});

Deno.test("pas de faux positif", () => {
  for (const m of ["When will I be paid?", "I can't log in", "STOP", "Thanks!", "How many posts per day?", "I posted it"]) {
    assertEquals(cle(m), null, m);
  }
});

Deno.test("règles 1 et 2 : rien de prévu", () => {
  assert(estRienPrevu("Hi, it says nothing planned today"));
  assert(estRienPrevu("I haven't been assigned any tasks today. What should I do?"));
  assert(estRienPrevu("Today is meant to be my first day of posting but it says there is nothing planned"));
  assert(!estRienPrevu("I posted both posts today"));
  const base = { aujourdhui: "2026-11-23", actif: true, warmup: { pret: false, existe: true, abonnements: 3 } };
  const r = reponseRienPrevu({ ...base, cohorte: "2026-11-30" });
  assert(r.texte?.startsWith("Your first posting day was moved to Monday, November 30 because your warm-up"));
  assertEquals(r.incident, false);
  assertEquals(reponseRienPrevu({ ...base, cohorte: "2026-11-23" }), { texte: "We're checking the situation.", incident: true });
  assertEquals(reponseRienPrevu({ ...base, actif: false, cohorte: null }), { texte: null, incident: false });
});

Deno.test("tickets et 2e compte", () => {
  const b = situationFixe("I'm trying to get help directly through the Sophia app, but no matter what I ask, it keeps repeating the reply");
  assertEquals(b?.cle, "assistant_boucle");
  assert(b?.ticket && !b.fermer);
  assert(estReactiver2eCompte("Could you please reactivate my second TikTok account (Personal) in the dashboard?"));
  assert(!estReactiver2eCompte("Can I have a second account?"));
});

Deno.test("Ruul (22/11) : 2 comptes TikTok, un seul compte Ruul", () => {
  const r = situationFixe("I have two different email, to work with 2 different tiktok accounts. And i had to open account on ruul with same email that i had on sophia. But i can do just one verification on ruul");
  assertEquals(r?.cle, "ruul_deux_comptes");
  assert(r?.texte.includes("same place, your current Ruul account"));
  assertEquals(situationFixe("Do I need a second verification for my 2nd account?", { plateforme: "ruul" })?.cle, "ruul_deux_comptes");
  assertEquals(cle("Will I be paid for both accounts on Ruul?"), "ruul_deux_comptes");
  // Upwork, sans Ruul : pas cette réponse.
  assertEquals(cle("Do I need a second verification for my 2nd account?"), null);
  assertEquals(cle("the ruul fee on the 10 dollars, do you send it on top?"), "frais_ruul");
});

Deno.test("2/12 : un autre influenceur ou un filigrane sur le post : on le fait enlever", () => {
  for (const m of [
    "What should we do if other influencers—such as MINDREVA, for example—are mentioned in an image or text?",
    "There is a watermark on slide 3",
    "the image has the logo of another account",
    "there is @mindreva written on the image",
  ]) assertEquals(situationFixe(m)?.cle, "contenu_filigrane", m);
  assertEquals(situationFixe("The text is too long for the slide")?.cle, "contenu_texte_faux");
  // Le logo de notre appli sur une slide n'est pas à enlever ; poster sur un autre compte n'est pas un filigrane.
  assertEquals(situationFixe("Do I keep the Artura logo on slide 4?")?.cle === "contenu_filigrane", false);
  assertEquals(situationFixe("Can I post this on another account too?")?.cle === "contenu_filigrane", false);
});

Deno.test("2/12 : hébreu, texte caché par les icônes : la lisibilité d'abord, plus de retour de placement", () => {
  const m = "The problem is that you keep forgetting that in Hebrew, we write the other way around—from right to left. And if I put the text in the exact spot you show in the example, it will be covered and hidden by the icons on the left side";
  assertEquals(situationFixe(m)?.cle, "contenu_rtl");
  assertEquals(situationFixe("I live in Israel, when do I get paid?")?.cle === "contenu_rtl", false);
});

Deno.test("03/12 : un posteur Mellow : les mêmes situations, avec Mellow (jamais Ruul)", () => {
  const m = { plateforme: "mellow" as const };
  assertEquals(situationFixe("is there a fee on Mellow when I withdraw?", m)?.cle, "frais_mellow");
  assertEquals(situationFixe("the ruul fee on the 10 dollars, do you send it on top?", m)?.cle, "frais_mellow");
  assertEquals(situationFixe("I would like to clarify that I am not a freelancer, and this was not a requirement", m)?.cle, "pas_freelance_mellow");
  for (const k of ["frais_mellow", "mellow_deux_comptes", "pas_freelance_mellow"] as const) assert(!/ruul|up\s?work/i.test(TEXTES_SITUATIONS[k]), k);
  // Un posteur Ruul (US) garde ses réponses Ruul.
  assertEquals(situationFixe("the ruul fee on the 10 dollars, do you send it on top?", { plateforme: "ruul" })?.cle, "frais_ruul");
});

Deno.test("09/12 : « high-quality upload » : pas d'option pour les diaporamas photo", () => {
  const h = situationFixe("Where is the Turn on high-quality upload option? I can't find it");
  assertEquals(h?.cle, "haute_qualite");
  assertEquals(h?.texte, "For photo posts TikTok has no high-quality switch, so there's nothing to turn on: just check that Data Saver is off (Settings and privacy → Data Saver) and keep posting as usual.");
  assert(h?.fermer);
  for (const m of [
    "I don't see the HQ upload setting on desktop",
    "How do I change the upload quality for my slideshow?",
    "Où est l'option haute qualité ? Je ne la trouve pas",
    "No encuentro la opción de alta calidad",
    "Dove si attiva l'alta qualità?",
    "Wo kann ich die hohe Qualität aktivieren?",
    "Onde fica a opção de alta qualidade?",
    "Unde găsesc opțiunea de calitate înaltă?",
    "Yüksek kalite seçeneği nerede?",
    "Hol tudom bekapcsolni a magas minőségű feltöltést?",
    "Gde je opcija za visok kvalitet?",
  ]) assertEquals(cle(m), "haute_qualite", m);
  // Des images de mauvaise qualité restent un problème de contenu.
  assertEquals(cle("The images sometimes have nothing to do with the caption and sometimes are visibly worse in quality"), "contenu_texte_faux");
  assertEquals(cle("Thank you, the pictures look great"), null);
});

Deno.test("09/12 : salarié ou impôts : indépendant, selon les règles de son pays", () => {
  const i = situationFixe("Do I have to pay taxes myself on this money?");
  assertEquals(i?.cle, "impots_statut");
  assertEquals(i?.texte, "You work as an independent contractor, not as an employee. Declaring this income and paying any tax on it follows your country's rules and is up to you.");
  assert(i?.fermer);
  for (const m of [
    "Am I an employee or a contractor?",
    "Do I get a contract of employment?",
    "Do I need to declare this income to ANAF?",
    "Trebuie să plătesc impozit pe banii ăștia?",
    "Je dois déclarer ça aux impôts ?",
    "¿Tengo que pagar impuestos?",
    "Devo pagare le tasse?",
    "Muss ich Steuern zahlen?",
    "Preciso pagar impostos?",
    "Vergi ödemem gerekiyor mu?",
    "Kell adót fizetnem?",
    "Da li moram da platim porez?",
  ]) assertEquals(cle(m), "impots_statut", m);
  for (const p of ["mellow", "ruul", "upwork"] as const) {
    assertEquals(situationFixe("Do I pay taxes on this?", { plateforme: p })?.cle, "impots_statut", p);
  }
  // Les textes ne parlent jamais de bot, d'IA ni d'automatique.
  for (const k of ["haute_qualite", "impots_statut"] as const) assert(!/\b(bot|ai|automatic\w*)\b/i.test(TEXTES_SITUATIONS[k]), k);
});

Deno.test("09/12 : le numéro fiscal de Mellow garde sa règle (jamais la réponse impôts)", () => {
  for (const m of [
    "What is my tax number for Mellow?",
    "Mellow asks for my TIN, what do I put? I don't want to pay taxes twice",
    "Which tax ID do I enter in Mellow?",
    "Is the personas kods my tax number? Do I pay taxes with it?",
    "Ce pun la codul fiscal? E CNP-ul? Plătesc impozit?",
  ]) {
    assertEquals(situationFixe(m, { plateforme: "mellow" }), null, m);
    assertEquals(cle(m), null, m);
  }
  assertEquals(detecterCasMellow("What is my tax number for Mellow?"), "numero_fiscal");
  assertEquals(detecterCasMellow("Which tax ID do I enter in Mellow?"), "numero_fiscal");
  assertEquals(detecterCasMellow("Mellow asks for my TIN, what do I put? I don't want to pay taxes twice"), "numero_fiscal");
});

Deno.test("« Delete my account » (10/12) : chaleureux, la fin confirmée, la raison demandée", async () => {
  const { estDemandeArret } = await import("./support_regles.ts");
  for (const m of ["Please delete my account", "Hi, can you delete my account?", "I want to close my profile", "remove me from your dashboard please", "Hesabımı sil lütfen", "Quiero eliminar mi cuenta"]) {
    assert(estSuppressionCompte(m), m);
  }
  // Les messages qui ne demandent pas la suppression de son compte.
  for (const m of ["Should I delete the post with the wrong sound?", "My TikTok account was deleted", "How do I close the app?"]) {
    assert(!estSuppressionCompte(m), m);
  }
  // La fin elle-même passe toujours par la demande d'arrêt.
  assert(estDemandeArret("Please delete my account"));
  const t = texteSuppressionCompte("Your account is now closed and our collaboration ends today. Your last week will of course be paid on Monday, Dec 14.");
  assert(t.startsWith("Of course, and thank you"));
  assert(t.includes("Your account is now closed"));
  assert(t.endsWith("could you tell us in a few words why you're leaving? It really helps us improve."));
  assert(!/\b(bot|ai|automat)/i.test(t));
  // Jamais une situation fixe qui fermerait sans la vraie fin.
  assertEquals(situationFixe("Please delete my account"), null);
});
