import { assert, assertEquals, assertThrows } from "jsr:@std/assert@1";

import {
  annonceFermee,
  cleDuLien,
  entreeOffre,
  invitationsPossibles,
  lireReglage,
  lireReponse,
  lundiDe,
  montantBonus,
  offrePossibleBresil,
  offreStandard,
  prochainLundi,
  REGLAGE_DEFAUT,
  reponseAmi,
  reponseInvitation,
  semaineBonus,
  semaineIso,
  suiteOffre,
  suiteSansReponse,
  texteInvitation,
  texteRelance,
} from "./parrainage_upwork.ts";

const CLE = "~01a2b3c4d5e6f7a8b9";

Deno.test("lien Upwork : les formes acceptées donnent la même clé", () => {
  for (const lien of [
    "https://www.upwork.com/freelancers/~01a2b3c4d5e6f7a8b9",
    "https://www.upwork.com/freelancers/~01A2B3C4D5E6F7A8B9?viewMode=1",
    "www.upwork.com/freelancers/~01a2b3c4d5e6f7a8b9/",
    "upwork.com/fl/~01a2b3c4d5e6f7a8b9",
    "https://www.upwork.com/o/profiles/users/~01a2b3c4d5e6f7a8b9/",
    "https://www.upwork.com/freelancers/anaf~01a2b3c4d5e6f7a8b9",
    "https://www.upwork.com/fr/freelancers/~01a2b3c4d5e6f7a8b9?s=1110580755107926016",
    "  https://upwork.com/freelancers/~01a2b3c4d5e6f7a8b9  ",
    "~01a2b3c4d5e6f7a8b9",
    "01a2b3c4d5e6f7a8b9",
  ]) {
    const r = cleDuLien(lien);
    assert(r.ok, lien);
    if (r.ok) {
      assertEquals(r.cle, CLE, lien);
      assertEquals(r.url, `https://www.upwork.com/freelancers/${CLE}`);
    }
  }
});

Deno.test("lien Upwork : refusé s'il est vide, ailleurs qu'Upwork ou sans clé", () => {
  assertEquals(cleDuLien(""), { ok: false, raison: "vide" });
  assertEquals(cleDuLien(null), { ok: false, raison: "vide" });
  assertEquals(cleDuLien("https://www.linkedin.com/in/~01a2b3c4d5e6f7a8b9"), { ok: false, raison: "pas_upwork" });
  assertEquals(cleDuLien("https://upwork.com.evil.example/freelancers/~01a2b3c4d5e6f7a8b9"), { ok: false, raison: "pas_upwork" });
  assertEquals(cleDuLien("https://www.upwork.com/freelancers/anaf"), { ok: false, raison: "sans_cle" });
  assertEquals(cleDuLien("not a link at all"), { ok: false, raison: "pas_upwork" });
});

Deno.test("« yes » : variantes acceptées, « no » et silence", () => {
  for (const t of ["yes", "Yes!", "YES", "yes please", "Yeah sure", "ok", "Okay 👍", "👍", "sim", "Sim, tenho interesse", "oui", "Oui !", "sí", "si claro",
    "ja gerne", "evet", "tak", "igen", "da", "ναι", "kyllä", "はい", "כן", "네", "I'm interested", "Why not!", "No problem, send it", "of course"]) {
    assertEquals(lireReponse(t), "oui", t);
  }
  for (const t of ["no", "No thanks", "not interested", "não", "nao obrigado", "non merci", "nein", "hayır", "nie", "nem"]) {
    assertEquals(lireReponse(t), "non", t);
  }
  for (const t of ["", "   ", "What is the pay?", "How many hours?", "Hello", null]) assertEquals(lireReponse(t), null, String(t));
});

Deno.test("« yes » : l'invitation acceptée compte, le dernier message qui tranche gagne", () => {
  assertEquals(reponseInvitation("Accepted"), "oui");
  assertEquals(reponseInvitation("Declined"), "non");
  assertEquals(reponseInvitation("Pending"), null);
  assertEquals(reponseAmi("Accepted", []), "oui");
  assertEquals(reponseAmi("Pending", [{ texte: "what's the pay?", at: "2026-12-18T10:00:00Z" }]), null);
  assertEquals(reponseAmi("Pending", [
    { texte: "no", at: "2026-12-18T10:00:00Z" },
    { texte: "actually yes!", at: "2026-12-18T11:00:00Z" },
  ]), "oui");
  // Un message passe avant le statut (« no » écrit, même invitation acceptée).
  assertEquals(reponseAmi("Accepted", [{ texte: "no thanks", at: "2026-12-18T10:00:00Z" }]), "non");
});

Deno.test("textes : invitation mot pour mot, aucun mot interdit", () => {
  assertEquals(
    texteInvitation("lina", "mara"),
    `Hi Lina! Mara recommended you for a simple TikTok posting job (about 10 minutes a day, paid weekly). Interested? Just reply "yes" and we'll send you the offer.`,
  );
  assert(texteInvitation("", "").startsWith("Hi there! A friend recommended you"));
  for (const t of [texteInvitation("Lina", "Mara"), texteRelance("Lina", "Mara")]) {
    assert(!/\b(bot|ai|automatic|automated)\b/i.test(t), t);
  }
});

Deno.test("plafond : 20 invitations par jour au total, et le budget Upwork du jour", () => {
  assertEquals(invitationsPossibles({ dejaAujourdhui: 0, max: 20, budgetUpwork: null }), 20);
  assertEquals(invitationsPossibles({ dejaAujourdhui: 18, max: 20, budgetUpwork: null }), 2);
  assertEquals(invitationsPossibles({ dejaAujourdhui: 20, max: 20, budgetUpwork: 40 }), 0);
  assertEquals(invitationsPossibles({ dejaAujourdhui: 25, max: 20, budgetUpwork: 40 }), 0);
  assertEquals(invitationsPossibles({ dejaAujourdhui: 5, max: 20, budgetUpwork: 3 }), 3);
  assertEquals(invitationsPossibles({ dejaAujourdhui: 5, max: 20, budgetUpwork: 0 }), 0);
});

Deno.test("Brésil : 15 offres par semaine, les autres pays sans plafond", () => {
  assert(offrePossibleBresil("BR", 14, 15));
  assert(!offrePossibleBresil("BR", 15, 15));
  assert(!offrePossibleBresil("br", 20, 15));
  assert(offrePossibleBresil("TR", 99, 15));
});

Deno.test("bonus : 10 $ partout, pays prioritaires compris (pas de 20 $)", () => {
  for (const p of ["TR", "JP", "IL", "DE", "AT", "CH", "PL", "HU", "NO", "FI", "KR", "NL", "BR", "FR", "US"]) assertEquals(montantBonus(p, REGLAGE_DEFAUT), 10, p);
  assert(!("bonus_prioritaire" in REGLAGE_DEFAUT) && !("pays_prioritaires" in REGLAGE_DEFAUT));
});

Deno.test("bonus : dû après 2 semaines terminées à 12 posts ou plus", () => {
  // Semaines du 07/12 (14 posts), 14/12 (11), 21/12 (12) : la 2e qui compte est celle du 21/12, terminée le 27/12.
  const posts = { "2026-12-07": 14, "2026-12-14": 11, "2026-12-21": 12 };
  assertEquals(semaineBonus(posts, "2026-12-28"), "2026-12-21");
  assertEquals(semaineBonus(posts, "2026-12-27"), null); // la 2e semaine n'est pas finie
  assertEquals(semaineBonus({ "2026-12-07": 14 }, "2027-01-04"), null);
  assertEquals(semaineBonus({ "2026-12-07": 12, "2026-12-14": 13 }, "2026-12-21"), "2026-12-14");
});

Deno.test("relance : une seule, à J+5, puis expiré 5 jours après", () => {
  const r = REGLAGE_DEFAUT;
  const invite = "2026-12-10T09:00:00Z";
  assertEquals(suiteSansReponse({ invite_at: invite, relance_at: null }, new Date("2026-12-14T09:00:00Z"), r), "attendre");
  assertEquals(suiteSansReponse({ invite_at: invite, relance_at: null }, new Date("2026-12-15T09:00:00Z"), r), "relancer");
  assertEquals(suiteSansReponse({ invite_at: invite, relance_at: "2026-12-15T09:00:00Z" }, new Date("2026-12-19T09:00:00Z"), r), "attendre");
  assertEquals(suiteSansReponse({ invite_at: invite, relance_at: "2026-12-15T09:00:00Z" }, new Date("2026-12-20T09:00:00Z"), r), "expirer");
});

Deno.test("dates : le lundi de la semaine et le prochain lundi (heure de Paris)", () => {
  assertEquals(lundiDe(new Date("2026-12-17T12:00:00Z")), "2026-12-14");
  assertEquals(prochainLundi(new Date("2026-12-17T12:00:00Z")), "2026-12-21");
  // Un lundi : le lundi suivant (jamais le jour même).
  assertEquals(prochainLundi(new Date("2026-12-21T08:00:00Z")), "2026-12-28");
  // Dimanche 23 h 30 UTC = lundi 0 h 30 à Paris.
  assertEquals(prochainLundi(new Date("2026-12-20T23:30:00Z")), "2026-12-28");
  assertEquals(semaineIso("2026-12-21"), 52);
  assertEquals(semaineIso("2026-12-28"), 53);
  assertEquals(semaineIso("2027-01-04"), 1);
});

Deno.test("offre standard : tarif de la zone, 4 milestones Week NN, début le lundi", () => {
  const o = offreStandard({ pays: "TR", nomPays: "Türkiye", tarif: 7, maintenant: new Date("2026-12-17T12:00:00Z") });
  assertEquals(o.debut, "2026-12-21");
  assertEquals(o.jalons.map((j) => j.description), ["Week 52", "Week 53", "Week 1", "Week 2"]);
  assertEquals(o.jalons.map((j) => j.montant), [7, 7, 7, 7]);
  assertEquals(o.jalons[0].echeance, "2026-12-27");
  assertEquals(o.titre, "TikTok Content Posting for Slideshows (about 10 minutes a day) — Türkiye");
  const e = entreeOffre({ offre: o, equipe: "org", client: "max", freelancer: "f1", job: "j1", room: null });
  assertEquals(e.offerTerms.milestoneTerms.budget, { amount: "28.00", currency: "USD" });
  assertEquals(e.offerTerms.milestoneTerms.milestones[0], { amount: { amount: "7.00", currency: "USD" }, description: "Week 52", dueDate: "2026-12-27" });
  assertEquals(e.source, { useClientInfo: true });
  assertEquals(e.startDateTime, "2026-12-21T00:00:00Z");
  assertThrows(() => offreStandard({ pays: "TR", nomPays: "x", tarif: 0, maintenant: new Date() }));
});

Deno.test("réglage : éteint et en simulation par défaut ; valeurs illisibles → valeurs prudentes", () => {
  const r = lireReglage(null);
  assertEquals(r.actif, false);
  assertEquals(r.simulation, true);
  assertEquals(r.max_invitations_jour, 20);
  assertEquals(lireReglage({ actif: true }).simulation, true);
  assertEquals(lireReglage({ actif: "true" }).actif, false);
  assertEquals(lireReglage({ actif: true, simulation: false }).simulation, false);
  assertEquals(lireReglage({ max_invitations_jour: 5000 }).max_invitations_jour, 20);
});

Deno.test("annonce et offre : statuts", () => {
  assert(annonceFermee("FILLED"));
  assert(annonceFermee("CANCELLED"));
  assert(!annonceFermee(null));
  assert(!annonceFermee("REQUESTED"));
  assertEquals(suiteOffre("ACCEPTED"), "accepte");
  assertEquals(suiteOffre("DECLINED"), "refuse");
  assertEquals(suiteOffre("ACTIVE"), "attendre");
});
