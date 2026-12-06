import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  categorieJournal,
  erreurWhatsAppDefinitive,
  localDe,
  refusGlobal,
  familleGarde,
  prenomAmi,
  prenomPourNote,
  refusGarde,
  relancesSansReaction,
  texteAmiActif,
} from "./garde_relances.ts";

const M = new Date("2026-12-02T12:00:00Z");
const ilYa = (h: number) => new Date(M.getTime() - h * 3_600_000).toISOString();

Deno.test("familleGarde : les relances d'installation sont une seule famille, le reste est hors garde-fous", () => {
  for (const t of ["relance", "handle", "handle_upwork", "debut_mardi", "tiktok", "warmup_lance"]) assertEquals(familleGarde(t), "setup");
  for (const t of ["lundi", "lundi_soir", "parrainage_upwork", "paie", "", null]) assertEquals(familleGarde(t), null);
});

Deno.test("refusGarde : rien dans les 48 h qui suivent la bienvenue", () => {
  const r = refusGarde({ envois: [], famille: "setup", maintenant: M, bienvenueAt: ilYa(26) });
  assert(r && !r.plafond && r.raison.includes("bienvenue"));
  assertEquals(refusGarde({ envois: [], famille: "setup", maintenant: M, bienvenueAt: ilYa(49) }), null);
});

Deno.test("refusGarde : la bienvenue notée dans nudges (type accueil) compte aussi", () => {
  const r = refusGarde({ envois: [{ type: "accueil", at: ilYa(10) }], famille: "setup", maintenant: M, bienvenueAt: ilYa(200) });
  assert(r?.raison.includes("bienvenue"));
});

Deno.test("refusGarde : une seule relance de la famille par 48 h, quel que soit le type exact", () => {
  // Trois « setup isn't finished » en 36 h : la 2e et la 3e ne partent plus.
  const r = refusGarde({ envois: [{ type: "relance", at: ilYa(8) }], famille: "setup", maintenant: M, bienvenueAt: ilYa(300) });
  assert(r && !r.plafond && r.raison.includes("48 h"));
  const r2 = refusGarde({ envois: [{ type: "debut_mardi", at: ilYa(30) }], famille: "setup", maintenant: M });
  assert(r2 && !r2.plafond);
  // Un autre type de message (lundi) ne compte pas.
  assertEquals(refusGarde({ envois: [{ type: "lundi", at: ilYa(2) }], famille: "setup", maintenant: M }), null);
  // 49 h après : elle part.
  assertEquals(refusGarde({ envois: [{ type: "relance", at: ilYa(49) }], famille: "setup", maintenant: M }), null);
});

Deno.test("refusGarde : 3 relances sans réaction → plus rien (plafond)", () => {
  const envois = [
    { type: "debut_mardi", at: ilYa(24 * 21) },
    { type: "debut_mardi", at: ilYa(24 * 14) },
    { type: "debut_mardi", at: ilYa(24 * 7) },
  ];
  const r = refusGarde({ envois, famille: "setup", maintenant: M, reactions: [null] });
  assert(r?.plafond);
  // Une réponse après la 2e : seule la 3e est « sans réaction ».
  assertEquals(refusGarde({ envois, famille: "setup", maintenant: M, reactions: [ilYa(24 * 10)] }), null);
  assertEquals(relancesSansReaction(envois, "setup", [ilYa(24 * 10)]), 1);
  assertEquals(relancesSansReaction(envois, "setup", []), 3);
});

Deno.test("erreurWhatsAppDefinitive : 131026 et 130497 seulement", () => {
  assert(erreurWhatsAppDefinitive("131026 Message undeliverable"));
  assert(erreurWhatsAppDefinitive("130497/123 Business account is restricted from messaging users in this country"));
  assert(erreurWhatsAppDefinitive("131026"));
  assert(!erreurWhatsAppDefinitive("1310260 autre"));
  assert(!erreurWhatsAppDefinitive("131047 Re-engagement message"));
  assert(!erreurWhatsAppDefinitive(null));
});

Deno.test("prenomAmi : le prénom propre, sans possessif", () => {
  assertEquals(prenomAmi("Antonio's"), "Antonio");
  assertEquals(prenomAmi("Antonio’s account"), "Antonio");
  assertEquals(prenomAmi("  Léa  Martin "), "Léa");
  assertEquals(prenomAmi("Thomas'"), "Thomas");
  assertEquals(prenomAmi(""), null);
  assertEquals(prenomAmi(null), null);
  assertEquals(prenomPourNote("'s"), "your friend");
});

Deno.test("texteAmiActif : jamais « Your friend your friend », jamais « X's is now active »", () => {
  assertEquals(texteAmiActif("Antonio's", 10), "Your friend Antonio is now active: +$10 bonus with your next payment 🎉");
  assertEquals(texteAmiActif(null, 10), "Your friend is now active: +$10 bonus with your next payment 🎉");
  assertEquals(texteAmiActif("Sam", 15), "Your friend Sam is now active: +$15 bonus with your next payment 🎉");
});

// ------------------------------------------------------------------------------------------------------------------
// 04/12 : la règle globale (relances v2)
// ------------------------------------------------------------------------------------------------------------------

Deno.test("categorieJournal : annonces, relances de toutes les sources, doublures et hors règle", () => {
  assertEquals(categorieJournal("nudges", "v2_veille"), "annonce");
  assertEquals(categorieJournal("nudges", "v2_jour_j"), "annonce");
  assertEquals(categorieJournal("parcours", "demain"), "annonce");
  assertEquals(categorieJournal("whatsapp", "relance:start_posting_today"), "annonce");
  for (const [s, t] of [["nudges", "relance"], ["nudges", "v2_quotidien"], ["nudges", "lundi_soir"], ["whatsapp", "relance:account_ready"], ["parcours", "ruul"], ["parcours", "join_rappel"]]) {
    assertEquals(categorieJournal(s, t), "relance", `${s} ${t}`);
  }
  for (const [s, t] of [["whatsapp", "compagnon:relance"], ["whatsapp", "compagnon:v2_quotidien"], ["nudges", "parrainage_upwork"], ["whatsapp", "reponse_bot"], ["parcours", "bienvenue"], ["whatsapp", "relance:welcome_start"], ["nudges", ""]]) {
    assertEquals(categorieJournal(s, t), null, `${s} ${t}`);
  }
});

const PARIS = "Europe/Paris";
const A = new Date("2026-12-08T17:00:00Z"); // mardi 18 h à Paris

Deno.test("refusGlobal : une relance par jour, tous canaux confondus", () => {
  // Une relance WhatsApp ce matin : plus de relance par email ou Slack aujourd'hui.
  const journal = [{ source: "whatsapp", type: "relance:ruul_payment_setup", at: "2026-12-08T09:00:00Z" }];
  assertEquals(refusGlobal({ journal, categorie: "relance", maintenant: A, fuseau: PARIS })?.plafond, false);
  // Hier : elle peut partir.
  const hier = [{ source: "parcours", type: "ruul", at: "2026-12-07T09:00:00Z" }];
  assertEquals(refusGlobal({ journal: hier, categorie: "relance", maintenant: A, fuseau: PARIS }), null);
  // Une doublure WhatsApp ou un message hors règle ne comptent pas.
  const autres = [{ source: "whatsapp", type: "compagnon:relance", at: "2026-12-08T09:00:00Z" }, { source: "nudges", type: "parrainage_upwork", at: "2026-12-08T10:00:00Z" }];
  assertEquals(refusGlobal({ journal: autres, categorie: "relance", maintenant: A, fuseau: PARIS }), null);
});

Deno.test("refusGlobal : l'annonce du matin et le rappel du soir le même lundi, mais pas deux annonces", () => {
  const lundi = new Date("2026-12-07T20:00:00Z"); // 21 h à Paris
  const matin = [{ source: "nudges", type: "v2_jour_j", at: "2026-12-07T09:00:00Z" }];
  assertEquals(refusGlobal({ journal: matin, categorie: "relance", maintenant: lundi, fuseau: PARIS }), null);
  assert(refusGlobal({ journal: matin, categorie: "annonce", maintenant: lundi, fuseau: PARIS }));
});

Deno.test("refusGlobal : le jour est celui du posteur (Manille, UTC+8)", () => {
  // 23 h 30 à Paris le 7 = 6 h 30 le 8 à Manille : pour le posteur de Manille c'est aujourd'hui.
  const journal = [{ source: "nudges", type: "relance", at: "2026-12-07T22:30:00Z" }];
  const manille = new Date("2026-12-08T09:00:00Z"); // 17 h à Manille
  assert(refusGlobal({ journal, categorie: "relance", maintenant: manille, fuseau: "Asia/Manila" }));
  assertEquals(refusGlobal({ journal, categorie: "relance", maintenant: new Date("2026-12-08T15:00:00Z"), fuseau: PARIS }), null);
});

Deno.test("refusGlobal : heures locales du posteur (9 h – 22 h par défaut, réglables)", () => {
  assert(refusGlobal({ journal: [], categorie: "relance", maintenant: new Date("2026-12-08T07:00:00Z"), fuseau: PARIS })?.raison.startsWith("hors des heures"));
  assert(refusGlobal({ journal: [], categorie: "relance", maintenant: new Date("2026-12-08T21:00:00Z"), fuseau: PARIS }));
  assertEquals(refusGlobal({ journal: [], categorie: "relance", maintenant: new Date("2026-12-08T20:30:00Z"), fuseau: PARIS }), null);
  assert(refusGlobal({ journal: [], categorie: "relance", maintenant: A, fuseau: PARIS, heures: { debut: 9, fin: 18 } }));
  assertEquals(localDe(A, "nulle/part").date, "2026-12-08");
});

Deno.test("refusGlobal : 3 messages sans réaction, plus rien ; une réaction remet à zéro", () => {
  const journal = [
    { source: "nudges", type: "v2_veille", at: "2026-12-06T18:00:00Z" },
    { source: "nudges", type: "v2_jour_j", at: "2026-12-07T09:00:00Z" },
    { source: "whatsapp", type: "relance:ruul_payment_setup", at: "2026-12-07T20:00:00Z" },
  ];
  const r = refusGlobal({ journal, categorie: "relance", maintenant: A, fuseau: PARIS, reactions: ["2026-12-01T10:00:00Z"] });
  assertEquals(r?.plafond, true);
  // Un post publié lundi soir (réaction) : seulement 1 message depuis : il peut partir.
  assertEquals(refusGlobal({ journal, categorie: "relance", maintenant: A, fuseau: PARIS, reactions: ["2026-12-07T19:00:00Z"] }), null);
  // Plafond réglable.
  assertEquals(refusGlobal({ journal, categorie: "relance", maintenant: A, fuseau: PARIS, maxSansReaction: 4 }), null);
});
