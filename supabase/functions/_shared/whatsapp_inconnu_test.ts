import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import { promptBot, TEXTE_ON_VERIFIE } from "./bot_support.ts";
import { type CandidatJoin, candidatTexte, type DemandeNumero, extraireEmails, motifExact, suiteSansPosteur } from "./whatsapp_inconnu.ts";

const HIER = "2026-12-05T10:00:00Z";
const escaladee: DemandeNumero = { id: "d-max", niveau: "max", statut: "ouvert", cree_at: HIER };
const parBot: DemandeNumero = { id: "d-bot", niveau: "bot", statut: "bot", cree_at: HIER };

Deno.test("extraireEmails : l'adresse citée, en minuscules, entre crochets ou dans une phrase, sans doublon", () => {
  assertEquals(extraireEmails("Sure! the email I used to sign up is [Test.User_1@Example.com]."), ["test.user_1@example.com"]);
  assertEquals(extraireEmails("ezzel a címmel regisztráltam: a.b@mail.example.org"), ["a.b@mail.example.org"]);
  assertEquals(extraireEmails("x@y.co et X@Y.CO"), ["x@y.co"]);
  assertEquals(extraireEmails("je n'ai pas d'email ici, juste @pseudo"), []);
});

Deno.test("motifExact : « _ » et « % » ne sont pas des jokers ilike", () => {
  assertEquals(motifExact("a_b%c@x.com"), "a\\_b\\%c@x.com");
  assertEquals(motifExact("simple@x.com"), "simple@x.com");
});

Deno.test("suiteSansPosteur : inconnu, premier message → le bot (qui demande l'email une fois)", () => {
  assertEquals(suiteSansPosteur({ texte: "hola, no me aparece el contrato!", candidat: false, emailsCites: 0, recentes: [] }), { suite: "bot", escaladee: null });
});

Deno.test("suiteSansPosteur : inconnu, l'email donné mais introuvable → « on vérifie » une fois, pas de nouvelle demande d'email", () => {
  const s = suiteSansPosteur({ texte: "someone@example.com", candidat: false, emailsCites: 1, recentes: [parBot] });
  assertEquals(s.suite, "on_verifie");
  // Même en premier message.
  assertEquals(suiteSansPosteur({ texte: "my email is someone@example.com", candidat: false, emailsCites: 1, recentes: [] }).suite, "on_verifie");
  // L'email déjà demandé, il répond autre chose : on ne le redemande pas.
  const t = suiteSansPosteur({ texte: "me dijeron que el contrato está listo y no está", candidat: false, emailsCites: 0, recentes: [parBot] });
  assertEquals(t.suite, "on_verifie");
  if (t.suite === "on_verifie") assertStringIncludes(t.raison, "ne pas le redemander");
});

Deno.test("suiteSansPosteur : déjà remonté → plus de réponse automatique, le message entre dans la demande", () => {
  for (const texte of ["ok", "gracias", "!!!!!!", "hola", "?"]) {
    assertEquals(suiteSansPosteur({ texte, candidat: false, emailsCites: 0, recentes: [escaladee, parBot] }),
      { suite: "rattacher", demande: "d-max", rouvrir: false, raison: "message court : déjà remonté, rien à répondre" });
  }
  const s = suiteSansPosteur({ texte: "I'll report you if you don't refund", candidat: false, emailsCites: 0, recentes: [parBot, escaladee] });
  assertEquals(s.suite, "rattacher");
  if (s.suite === "rattacher") {
    assertEquals(s.demande, "d-max");
    assert(s.rouvrir);
  }
  // Un email redonné après la remontée : pas un 2e « on vérifie ».
  assertEquals(suiteSansPosteur({ texte: "someone@example.com", candidat: false, emailsCites: 1, recentes: [escaladee] }).suite, "rattacher");
});

Deno.test("suiteSansPosteur : une demande remontée mais fermée ne bloque pas", () => {
  const fermee: DemandeNumero = { ...escaladee, statut: "resolu" };
  assertEquals(suiteSansPosteur({ texte: "another question about the contract", candidat: false, emailsCites: 0, recentes: [fermee] }).suite, "on_verifie");
});

Deno.test("suiteSansPosteur : candidat → le bot répond à ses vraies questions, rien aux « ok »", () => {
  assertEquals(suiteSansPosteur({ texte: "where do I sign the contract?", candidat: true, emailsCites: 0, recentes: [] }), { suite: "bot", escaladee: null });
  assertEquals(suiteSansPosteur({ texte: "where do I sign the contract?", candidat: true, emailsCites: 0, recentes: [parBot] }), { suite: "bot", escaladee: null });
  assertEquals(suiteSansPosteur({ texte: "what is the weekly rate?", candidat: true, emailsCites: 0, recentes: [escaladee] }), { suite: "bot", escaladee: "d-max" });
  assertEquals(suiteSansPosteur({ texte: "ok", candidat: true, emailsCites: 0, recentes: [parBot] }).suite, "rattacher");
  assertEquals(suiteSansPosteur({ texte: "thanks", candidat: true, emailsCites: 0, recentes: [] }).suite, "rien");
  assertEquals(suiteSansPosteur({ texte: "ok", candidat: false, emailsCites: 0, recentes: [] }).suite, "rien");
});

Deno.test("candidatTexte : la candidature seule, sans montant ni tarif", () => {
  const c: CandidatJoin = { id: "c1", prenom: "Alex", pays: "EG", langue: "en", decision: "auto", cree_at: "2026-11-30T08:00:00Z", profile_id: null, whatsapp_e164: "+10000000000" };
  const t = candidatTexte(c);
  assertStringIncludes(t, "CANDIDAT");
  assertStringIncludes(t, "Prénom : Alex. Pays : EG. Candidature du 2026-11-30. Candidature : acceptée.");
  assert(!/\$|tarif\s*:/i.test(t));
  assertStringIncludes(candidatTexte({ ...c, decision: null }), "pas encore décidée");
});

Deno.test("promptBot : un candidat n'est pas « introuvable » et on ne lui redemande pas l'email", () => {
  const base = { message: "where is my contract?", source: "help" as const, plateforme: null, fiche: "F", contexte: "", infos: [], catalogue: [], historique: [] };
  const p = promptBot({ ...base, candidat: true, inconnu: false });
  assertStringIncludes(p, "CANDIDAT, pas encore posteur");
  assertStringIncludes(p, "ne lui demande JAMAIS son email");
  assertStringIncludes(p, `reponse = "${TEXTE_ON_VERIFIE}", niveau "max"`);
  assert(!p.includes("INTROUVABLE"));
  assertStringIncludes(promptBot({ ...base, inconnu: true }), "INTROUVABLE");
});
