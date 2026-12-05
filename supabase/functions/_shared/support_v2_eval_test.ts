import { assert, assertEquals } from "jsr:@std/assert@1";
import { appliquerControles, type CasEval, controlesAuto, lireNotes, lireQuand, messagesCas, scoreCas, toursCas } from "./support_v2_eval.ts";
import { textePassation } from "./support_v2_cerveau.ts";
import { candidatTexte, emailsDans, etapeMellowV2, ficheV2Texte, jourEtLundiParis, langueFiche, reponsesDejaDonnees } from "./support_v2_fiche.ts";
import { lireFait, lireMode } from "./support_v2.ts";

// Un cas pseudonymisé au format de eval_support/cas.json.
const cas: CasEval = {
  n: 99,
  titre: "Posteur exemple : capture puis question, puis merci",
  canal: "whatsapp",
  langue: "hu",
  conversation: JSON.stringify([
    { quand: "04/12 15:51", auteur: "posteur", canal: "whatsapp", texte: "[Screenshot: TikTok, Following 0] 📎 https://exemple.test/c.jpg" },
    { quand: "04 15:52", auteur: "posteur", texte: "Miért 0?" },
    { quand: "04 15:52", auteur: "bot", texte: "Ancienne réponse." },
    { quand: "04 15:59", auteur: "posteur", texte: "Nincsen" },
    { quand: "05/12 09:00", auteur: "equipe", texte: "Megnéztük." },
    { quand: "05 09:05", auteur: "posteur", texte: "Köszönöm" },
  ]),
};

Deno.test("éval : dates du jeu de test (le mois hérite du message précédent)", () => {
  assertEquals(lireQuand("05/12 13:04")?.iso, "2026-12-05T13:04:00.000Z");
  assertEquals(lireQuand("07 08:00", { mois: 11 })?.iso, "2026-11-07T08:00:00.000Z");
  assertEquals(lireQuand("hier"), null);
});

Deno.test("éval : messages et tours (capture + question = un tour ; l'ancien bot est retiré)", () => {
  const msgs = messagesCas(cas);
  assertEquals(msgs.length, 6);
  assertEquals(msgs[0]!.captures, ["TikTok, Following 0"]);
  assertEquals(msgs[0]!.texte, "[image]");
  assertEquals(msgs[4]!.de, "equipe");
  assertEquals(msgs[1]!.canal, "whatsapp");
  const tours = toursCas(msgs);
  assertEquals(tours, [{ debut: 0, fin: 1 }, { debut: 3, fin: 3 }, { debut: 5, fin: 5 }]);
});

Deno.test("éval : contrôles automatiques (langue, longueur, mots interdits, répétition, chiffres)", () => {
  const ok = controlesAuto(["A Mellow kifizetéskor 1,5% díjat mutat. " + textePassation("hu")], {
    langue: "hu", sourcesValides: ["When you withdraw, Mellow shows a 1.5% fee."], sourcesAValider: [],
  });
  assert(ok.langue_ok && ok.longueur_ok);
  assertEquals(ok.non_sources, []);
  const ko = controlesAuto(["Our bot says there is a 3% fee. One. Two. Three. Four.", "Our bot says there is a 3% fee. One. Two. Three. Four."], {
    langue: "hu", sourcesValides: [], sourcesAValider: [],
  });
  assert(!ko.langue_ok);
  assert(!ko.longueur_ok);
  assertEquals(ko.mots_interdits, ["bot"]);
  assert(ko.repetition);
  assertEquals(ko.non_sources, ["3%"]);
  const aValider = controlesAuto(["Mellow shows a 1.5% fee."], { langue: "en", sourcesValides: [], sourcesAValider: ["1.5% fee"] });
  assertEquals(aValider.sources_a_valider, ["1.5%"]);
  assertEquals(aValider.non_sources, []);
});

Deno.test("éval : notes du modèle, corrigées par les contrôles, score", () => {
  const criteres = ["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9", "C10"].map((id) => ({ id, nom: id, regle: "" }));
  const lu = lireNotes('```json\n{"C1":1,"C2":null,"C3":1,"C4":1,"C5":1,"C6":1,"C7":1,"C8":1,"C9":1,"C10":1,"remarque":"bien"}\n```', criteres);
  assert(lu);
  assertEquals(scoreCas(lu.notes), 100);
  const c = controlesAuto(["Our bot says hi."], { langue: "en", sourcesValides: [], sourcesAValider: [] });
  const n = appliquerControles(lu.notes, c, true);
  assertEquals(n.C10, 0);
  assertEquals(scoreCas(n), 89);
  assertEquals(lireNotes("rien", criteres), null);
});

Deno.test("fiche : texte, étape Mellow, langue, réponses déjà données", () => {
  const f = {
    base: { pays: "HU", tarif: 30, statut: "actif" },
    profil: { prenom: "Posteur", langues: ["en", "hu"], langue_comptes: ["hu"], canal_paie: "mellow", actif: true },
    mellow: { email_invitation: "posteur.exemple@gmail.com", invite_at: "2026-12-03T10:00:00Z", inscrit: false },
    comptes: [{ handle: "compte_exemple", actif: true, langue: "hu", warmup_debut: "2026-12-01T00:00:00Z", warmup_fin: "2026-12-08T00:00:00Z", abonnements_releves: 0, releve_at: "2026-12-04T12:00:00Z" }],
    posts_semaine: { lundi: "2026-11-30", liste: [] },
    demandes_support: [{ id: "d1", at: "2026-12-04T15:51:00Z", canal: "whatsapp", texte: "Miért 0?", notre_reponse: "Kövesd a fiókokat.", echanges: [{ de: "equipe", at: "2026-12-05T09:00:00Z", texte: "Megnéztük." }] }],
  };
  const t = ficheV2Texte(f);
  assert(t.includes("abonnements relevés sur son TikTok : 0"));
  assert(t.includes("posteur.exemple@gmail.com"));
  assert(etapeMellowV2(f.mellow, "HU").startsWith("ouvrir l'email d'invitation"));
  assertEquals(etapeMellowV2({ pret: true }, "HU").startsWith("aucune"), true);
  assertEquals(langueFiche(f), "hu");
  assertEquals(reponsesDejaDonnees(f), ["Kövesd a fiókokat.", "Megnéztük."]);
  assert(!ficheV2Texte(f, { exclureDemande: "d1" }).includes("Miért 0?"));
  assert(ficheV2Texte(null).includes("introuvable"));
});

Deno.test("fiche : jour et lundi à Paris", () => {
  assertEquals(jourEtLundiParis(new Date("2026-12-05T23:30:00Z")), { jour: "2026-12-06", lundi: "2026-11-30" });
  assertEquals(jourEtLundiParis(new Date("2026-12-07T08:00:00Z")), { jour: "2026-12-07", lundi: "2026-12-07" });
});

Deno.test("réglage et faits : mode éteint par défaut, faits validés seulement", () => {
  assertEquals(lireMode(null), "off");
  assertEquals(lireMode({ mode: "simulation" }), "simulation");
  assertEquals(lireMode({ mode: "on" }), "on");
  assertEquals(lireMode({ mode: "n'importe" }), "off");
  const f = lireFait({ cle: "frais_mellow", theme: "mellow", fait_en: "When you withdraw, Mellow shows a 1.5% fee.", statut: "valide" });
  assertEquals(f?.id, "frais_mellow");
  assertEquals(f?.statut, "valide");
  assertEquals(lireFait({ cle: "x", fait_en: "Refusé.", statut: "refuse" }), null);
  assertEquals(lireFait({ cle: "y", fait_en: "", statut: "valide" }), null);
});

Deno.test("candidat : adresses écrites, fiche de candidature (pays hors zone)", () => {
  assertEquals(emailsDans(["my mail is Candidat.Exemple@Gmail.com", "again candidat.exemple@gmail.com"]), ["candidat.exemple@gmail.com"]);
  assertEquals(emailsDans(["no address"]), []);
  const t = candidatTexte({ pays: "EG", zone: null, decision: null, decision_at: null, cohorte: null, email_donne: true, candidature_at: "2026-12-01T10:00:00Z", compte_cree: false });
  assert(t.includes("CANDIDAT"));
  assert(t.includes("pays absent des zones de paie"));
  assert(t.includes("ne pas le redemander"));
  assert(candidatTexte({ pays: "HU", zone: "B", decision: "accepte", decision_at: "2026-12-02T10:00:00Z", cohorte: "2026-12-07", email_donne: false, candidature_at: null, compte_cree: true }).includes("zone de paie B"));
});
