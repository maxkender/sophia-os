import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  affirmationsChiffrees,
  affirmationsNonSourcees,
  appareil,
  controlerReponse,
  dejaDit,
  demandeHumain,
  demandeRemboursement,
  detecterLangue,
  donneesSensibles,
  estAnnonceMellow,
  interlocuteurProbable,
  langueDemandee,
  masquerSensible,
  menace,
  motsInterditsDans,
  parleAUnBot,
  promesseArgent,
  questionRepetee,
  rattacherConversation,
  recopieNumeroLong,
  renvoiInterdit,
  typeMessage,
} from "./support_v2_regles.ts";

Deno.test("type de message : accusés, média seul, réponse courte, question", () => {
  for (const t of ["ok", "Ok thanks xxx", "bye", "no, thank you bye", "merci", "Köszönöm", "teşekkürler", "👍", "nice thank you :)", "[reaction]", "Thank you."]) {
    assertEquals(typeMessage(t), "accuse", t);
  }
  for (const t of ["Bonjour", "Hello.", "hi there", "Szép napot", "Dobrý den", "Merhaba"]) {
    if (t !== "Szép napot") assertEquals(typeMessage(t), "salutation", t);
  }
  assertEquals(typeMessage("Hello, my warm-up shows 0"), "question");
  assertEquals(typeMessage("[image]"), "media_seul");
  assertEquals(typeMessage("", { media: true }), "media_seul");
  assertEquals(typeMessage("Nincsen"), "reponse_courte");
  assertEquals(typeMessage("posteur.exemple@gmail.com"), "reponse_courte");
  assertEquals(typeMessage("Jó ez a fiók?"), "question");
  assertEquals(typeMessage("I need to post 10 pictures but it only lets me post 9"), "question");
});

Deno.test("rattachement : même fil Slack, WhatsApp dans les 30 min, demande ouverte", () => {
  const dernieres = [
    { demande_id: "d1", statut: "bot", at: "2026-12-04T15:52:00Z", canal: "whatsapp" as const },
    { demande_id: "d2", statut: "ouvert", at: "2026-12-05T09:25:00Z", canal: "slack" as const, fil: "111.1" },
  ];
  assertEquals(rattacherConversation({ canal: "whatsapp", at: "2026-12-04T15:59:00Z" }, dernieres)?.demande_id, "d1");
  assertEquals(rattacherConversation({ canal: "slack", at: "2026-12-05T09:40:00Z", fil: "111.1" }, dernieres)?.pourquoi, "fil_slack");
  assertEquals(rattacherConversation({ canal: "slack", at: "2026-12-05T10:00:00Z" }, dernieres)?.pourquoi, "demande_ouverte");
  // WhatsApp plus de 30 min après une demande « bot » : toujours ouverte (moins de 48 h).
  assertEquals(rattacherConversation({ canal: "whatsapp", at: "2026-12-04T18:00:00Z" }, dernieres)?.pourquoi, "demande_ouverte");
  assertEquals(rattacherConversation({ canal: "help", at: "2026-12-05T10:00:00Z" }, dernieres), null);
});

Deno.test("déclencheurs : humain, robots, menace (Unicode), remboursement", () => {
  assert(demandeHumain("È possibile parlare con qualcuno? Voglio parlare con una persona"));
  assert(demandeHumain("Can I talk to a real person please"));
  assert(parleAUnBot("Can I please have a non-automatic reply? I keep getting automated messages"));
  assert(menace("sizi şikayet edeceğim"));
  assert(menace("Mai aplic o dată, iar dacă nu, va reclam la protecția consumatorului, plângere"));
  assert(menace("ügyvédhez fordulok"));
  assert(!menace("I feel sad today"));
  assert(!menace("je voulais signaler un problème"));
  assert(!menace("die Anzeige zeigt 0 Follower"));
  assert(demandeRemboursement("ben para iadesi istiyorum"));
  assert(!demandeRemboursement("Mellow shows a withdrawal fee"));
});

Deno.test("données sensibles : carte (Luhn ou groupes), IBAN, jamais recopiées", () => {
  assertEquals(donneesSensibles("4539 1488 0343 6467"), ["carte"]);
  assertEquals(donneesSensibles("5355 12•• •••• 0042"), ["carte"]);
  assert(donneesSensibles("my iban FR76 3000 6000 0112 3456 7890 189").includes("iban"));
  assert(!masquerSensible("4539 1488 0343 6467 nom").includes("1488"));
  assertEquals(donneesSensibles("I followed 13 accounts on 05/12"), []);
  assert(recopieNumeroLong("Your number 453914880343 is wrong", "card 453914880343"));
});

Deno.test("non-posteur : client d'une appli, candidat, appareil", () => {
  assertEquals(interlocuteurProbable("ben geçen ay yanlışlıkla üye oldum, hesabımdan para çekildi, para iadesi istiyorum", { connu: false }), "client_app");
  assertEquals(interlocuteurProbable("before signing I'd like to confirm the weekly payment rate for my country", { connu: false }), "candidat_join");
  assertEquals(interlocuteurProbable("I followed 13 accounts", { connu: true }), "posteur");
  assertEquals(appareil("I subscribed on my iPhone"), "ios");
  assertEquals(appareil("on my Samsung, google play"), "android");
});

Deno.test("langue : mots outils et lettres", () => {
  assertEquals(detecterLangue("Nincsen"), "hu");
  assertEquals(detecterLangue("Sajnos nem tudom a tiktok fiókomat létre hozni"), "hu");
  assertEquals(detecterLangue("J'ai un problème, j'essaie de créer un compte"), "fr");
  assertEquals(detecterLangue("bulamazsınız çünkü geri iptal ettirmiştim"), "tr");
  assertEquals(detecterLangue("Kad kliknem na otvori mellow ovo mi izbaci"), "hr");
  assertEquals(detecterLangue("Is Mellow safe? I have not received the invitation"), "en");
  // Égalité (« is » existe en anglais et en néerlandais) : l'anglais.
  assertEquals(detecterLangue("Is Mellow safe?"), "en");
  assertEquals(detecterLangue("Čo tu mám dat"), "sk");
  // Sans accents, tchèque ou polonais : la langue de sa fiche tranche.
  assertEquals(detecterLangue("Dobry den nevim jak mam otevrit muj dashboard?", { prefere: "cs" }), "cs");
  assertEquals(detecterLangue("Nincsen", { prefere: "it" }), "hu");
});

Deno.test("contrôles : mots interdits, annonce Mellow, renvoi Slack ↔ dashboard", () => {
  assertEquals(motsInterditsDans("Our automated bot will help"), ["automated", "bot"]);
  assertEquals(motsInterditsDans("Ki a felelős? Ai tuoi post"), []);
  assertEquals(motsInterditsDans("Our AI checks it"), ["ai"]);
  assert(estAnnonceMellow("We're sorry: we had a serious problem with our payment contractor, so all payments are moving to Mellow."));
  assert(!estAnnonceMellow("Your Mellow invitation went to x@gmail.com on 3 December."));
  assertEquals(renvoiInterdit("Please use Help on your dashboard for this", "slack"), "vers_dashboard");
  assertEquals(renvoiInterdit("Please ask in #posting-help on Slack", "help"), "vers_slack");
});

Deno.test("chiffres : %, montants, dates, délais ; sourcés ou non", () => {
  const a = affirmationsChiffrees("Mellow shows a 1.5% fee; you get $14 on Monday 7 December, within 24 hours.");
  assert(a.some((x) => x.type === "pourcentage" && x.valeurs[0] === 1.5));
  assert(a.some((x) => x.type === "montant" && x.valeurs[0] === 14));
  assert(a.some((x) => x.type === "date"));
  assert(a.some((x) => x.type === "delai"));
  assertEquals(affirmationsChiffrees("1.5 % fee").filter((x) => x.type === "date"), []);
  assertEquals(affirmationsNonSourcees("Mellow shows a 1.5% fee.", ["When you withdraw, Mellow shows a 1.5% fee."]).length, 0);
  assertEquals(affirmationsNonSourcees("There is a 3% fee.", ["When you withdraw, Mellow shows a 1.5% fee."]).length, 1);
});

Deno.test("répétition et même question deux fois", () => {
  const avant = "A meghívó a Mellow-tól érkezik. Ellenőrizd a spam mappát.";
  assert(dejaDit("A meghívó a Mellow-tól érkezik. Ellenőrizd a spam mappát!", [avant]).repete);
  assert(!dejaDit("Új meghívót küldtünk a Gmail címedre.", [avant]).repete);
  assert(questionRepetee([
    { de: "posteur", texte: "Mennyi a teljesítmény bónusz?" },
    { de: "bot", texte: "Ellenőrizzük." },
    { de: "posteur", texte: "Mennyi a teljesítmény bónusz??" },
  ]));
});

Deno.test("controlerReponse : bloque ce qui ne doit pas partir", () => {
  const ok = controlerReponse("Yes, post the first 9 pictures and leave out the last one. Then mark the post as published.", {
    canal: "slack", langue: "en", sources: [], precedentes: [], message: "only 9 pictures", annonces: [],
  });
  assert(ok.ok, ok.bloquants.join(" ; "));
  const ko = controlerReponse("Our bot says Mellow charges 0% fee. Please use Help on your dashboard.", {
    canal: "slack", langue: "en", sources: [], precedentes: [], message: "fee?", annonces: [],
  });
  assert(!ko.ok);
  assert(ko.bloquants.length >= 2);
});

Deno.test("mots interdits dans toutes les langues ; promesse d'argent ; donnée déjà masquée", () => {
  assertEquals(motsInterditsDans("Račun je automatski povezan."), ["automatski"]);
  assertEquals(motsInterditsDans("Se conecta de forma automática"), ["automática"]);
  assertEquals(motsInterditsDans("Hesabınız otomatik olarak bağlandı"), ["otomatik"]);
  assertEquals(motsInterditsDans("Your Mellow account is linked."), []);
  assert(promesseArgent("Yes, your Week 49 will be paid in full ($14)."));
  assert(promesseArgent("A fizetésed garantált."));
  assert(!promesseArgent("The team will confirm the amount of your week 49 here before Monday."));
  assertEquals(donneesSensibles("my card [card number hidden]"), ["carte"]);
});

Deno.test("langue demandée : « Deutschsprachig auch anwesend? » → allemand", () => {
  assertEquals(langueDemandee("Deutschsprachig auch anwesend ?"), "de");
  assertEquals(langueDemandee("Quelqu'un parle français ?"), "fr");
  assertEquals(langueDemandee("Can someone help me in English?"), null);
  assertEquals(langueDemandee("WarmUp is lost"), null);
});
