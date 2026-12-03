import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  erreurWhatsAppDefinitive,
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
