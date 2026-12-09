import { assert, assertEquals } from "jsr:@std/assert@1";

import { TEXTES_MELLOW } from "./mellow_bot.ts";
import { dansFenetreMellow, decisionRelanceMellow, emailRelanceMellow, type EtatRelanceMellow, INTRO_RELANCE_MELLOW, MAX_RELANCES_MELLOW } from "./parcours_mellow.ts";
import { motsInterdits } from "./whatsapp_modeles_v2.ts";

// Mercredi 3 décembre 2026, 11 h à Paris (10 h UTC).
const MAINTENANT = new Date("2026-12-03T10:00:00Z");

const etat = (x: Partial<EtatRelanceMellow> = {}): EtatRelanceMellow => ({
  poster_id: "00000000-0000-0000-0000-000000000001", prenom: "Ana", canal_paie: "mellow", actif: true, bloque: false, pays: "FR",
  relances: 0, derniere_at: null, email: "poster@example.com", invite_at: "2026-12-01T09:00:00Z", inscrit: false,
  profil_complet: false, verifie: false, contrat_signe: false, pret: false, erreur: null, ...x,
});

Deno.test("seulement les posteurs Mellow : jamais un posteur Ruul (US) ni Upwork", () => {
  assertEquals(decisionRelanceMellow(etat(), MAINTENANT), { envoyer: true, etape: "invitation", numero: 1 });
  assertEquals(decisionRelanceMellow(etat({ canal_paie: "ruul" }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ canal_paie: "upwork" }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ canal_paie: null }), MAINTENANT).envoyer, false);
});

Deno.test("pas d'inactif, pas de STOP / ne plus contacter, pas de compte prêt ni de posteur pas invité", () => {
  assertEquals(decisionRelanceMellow(etat({ actif: false }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ bloque: true }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ pret: true }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ invite_at: null }), MAINTENANT).envoyer, false);
});

Deno.test("une par jour au plus, 7 au plus, et pas le jour même de l'invitation", () => {
  assertEquals(decisionRelanceMellow(etat({ relances: 2, derniere_at: "2026-12-03T08:00:00Z" }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ relances: 2, derniere_at: "2026-12-02T08:00:00Z" }), MAINTENANT), { envoyer: true, etape: "invitation", numero: 3 });
  assertEquals(decisionRelanceMellow(etat({ relances: MAX_RELANCES_MELLOW, derniere_at: "2026-12-01T08:00:00Z" }), MAINTENANT).envoyer, false);
  assertEquals(decisionRelanceMellow(etat({ invite_at: "2026-12-03T06:00:00Z" }), MAINTENANT).envoyer, false);
  // 23 h 30 à Paris le 2 : la veille à Paris, on relance le 3.
  assertEquals(decisionRelanceMellow(etat({ relances: 1, derniere_at: "2026-12-02T22:30:00Z" }), MAINTENANT).envoyer, true);
  // 0 h 30 à Paris le 3 (encore le 2 en UTC) : déjà relancé aujourd'hui à Paris.
  assertEquals(decisionRelanceMellow(etat({ relances: 1, derniere_at: "2026-12-02T23:30:00Z" }), MAINTENANT).envoyer, false);
});

Deno.test("l'étape suit le suivi Mellow (vérification seulement si le pays l'exige)", () => {
  const d = (x: Partial<EtatRelanceMellow>) => decisionRelanceMellow(etat(x), MAINTENANT);
  assertEquals(d({ inscrit: true }), { envoyer: true, etape: "profil", numero: 1 });
  assertEquals(d({ inscrit: true, profil_complet: true }), { envoyer: true, etape: "carte", numero: 1 });
  assertEquals(d({ inscrit: true, profil_complet: true, pays: "KE" }), { envoyer: true, etape: "verification", numero: 1 });
});

Deno.test("la fenêtre d'envoi : 9 h–20 h à Paris", () => {
  assert(dansFenetreMellow(MAINTENANT));
  assert(!dansFenetreMellow(new Date("2026-12-03T05:00:00Z")));
  assert(!dansFenetreMellow(new Date("2026-12-03T19:30:00Z")));
});

Deno.test("l'email : les excuses dans la 1re relance seulement, l'étape, lundi via Mellow, aucun mot interdit", () => {
  const e = etat({ inscrit: true });
  const premier = emailRelanceMellow(e, 1);
  const deuxieme = emailRelanceMellow(e, 2);
  assert(premier.corps.includes(INTRO_RELANCE_MELLOW));
  assert(!premier.corps.includes(TEXTES_MELLOW.excuses));
  assert(!deuxieme.corps.includes(INTRO_RELANCE_MELLOW));
  assert(premier.corps.startsWith("Hi Ana,"));
  assert(/every Monday via Mellow/.test(deuxieme.corps));
  assertEquals(deuxieme.objet, "One step left on Mellow: complete your sign-up");
  for (const t of [premier.objet, premier.corps, deuxieme.corps]) {
    assertEquals(motsInterdits(t), []);
    assert(!/up\s?work/i.test(t));
  }
  assert(!/ruul/i.test(deuxieme.corps));
  assert(emailRelanceMellow(etat({ prenom: null }), 1).corps.startsWith("Hi,"));
});

Deno.test("relance Mellow : un accord Mellow à accepter (08/12) → l'objet et l'étape le disent, sans mot interdit", () => {
  const m = emailRelanceMellow({
    email: "x@gmail.com", invite_at: "2026-12-03T10:00:00Z", inscrit: true, profil_complet: true, verifie: true, pret: false,
    blocages: [{ data: { code: "forced_update", url: "https://my.mellow.io/agreement-template?uuid=1" } }], prenom: "Ana", pays: "RS",
  }, 2);
  assertEquals(m.objet, "Mellow: accept the new agreement to get paid");
  assert(m.corps.includes(TEXTES_MELLOW.etape_accord));
  assertEquals(motsInterdits(`${m.objet}\n${m.corps}`), []);
});
