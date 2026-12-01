import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import {
  casRelance,
  compter,
  exclusionRelance,
  objetRelanceCohorte,
  type RecrueCohorte,
  sectionsRelance,
  texteRelanceCohorte,
  texteWhatsAppRelance,
  typeWhatsAppRelance,
} from "./relance_cohorte.ts";
import { motsInterdits } from "./whatsapp_modeles_v2.ts";
import { VAR_LIEN_MOT_DE_PASSE } from "./lien_mot_de_passe.ts";

const base: RecrueCohorte = {
  poster_id: "p1", connecte: true, warmup_lance: true, canal_paie: "ruul", ruul_onboarding: "READY", relances_stop_at: null,
  ne_plus_contacter: false, deja_aujourdhui: false, email: true, whatsapp: false,
};

const donnees = {
  prenom: "ana maria", dashboard: "https://sophia-marketing-orga.vercel.app", login: "anam@sophia.com", lienMotDePasse: VAR_LIEN_MOT_DE_PASSE,
  handle: "@ana.study", ruul_onboarding: "PENDING_KYC", ruul_email: "ana@gmail.com", ruul_lien: "https://app.ruul.io/onboard/xyz",
};

Deno.test("sections : seulement ce qui manque, dans l'ordre", () => {
  assertEquals(sectionsRelance(base), []);
  assertEquals(sectionsRelance({ ...base, connecte: false, warmup_lance: false }), ["connexion", "warmup"]);
  assertEquals(sectionsRelance({ ...base, warmup_lance: false }), ["warmup"]);
  assertEquals(sectionsRelance({ ...base, ruul_onboarding: "PENDING_KYC" }), ["ruul"]);
  assertEquals(sectionsRelance({ ...base, ruul_onboarding: "NOT_REGISTERED", warmup_lance: false }), ["warmup", "ruul"]);
  assertEquals(sectionsRelance({ ...base, ruul_onboarding: "PENDING_AGREEMENTS" }), ["ruul"]);
  // Pas Ruul (Upwork), ou écarté de Ruul : jamais de partie Ruul.
  assertEquals(sectionsRelance({ ...base, canal_paie: "upwork", ruul_onboarding: null }), []);
  assertEquals(sectionsRelance({ ...base, ruul_onboarding: "PENDING_KYC", ruul_ecarte: true }), []);
});

Deno.test("cas a, b, c et leurs combinaisons", () => {
  assertEquals(casRelance(["connexion", "warmup"]), "a");
  assertEquals(casRelance(["connexion", "warmup", "ruul"]), "a+c");
  assertEquals(casRelance(["warmup"]), "b");
  assertEquals(casRelance(["warmup", "ruul"]), "b+c");
  assertEquals(casRelance(["ruul"]), "c");
  assertEquals(casRelance([]), null);
});

Deno.test("exclusions : STOP, ne plus contacter, arrêt, pause, rien ne manque, déjà relancé, aucun canal", () => {
  const s = ["warmup"] as const;
  assertEquals(exclusionRelance(base, s), null);
  assertEquals(exclusionRelance({ ...base, relances_stop_at: "2026-11-29T10:00:00Z" }, s), "STOP demandé");
  assertEquals(exclusionRelance({ ...base, ne_plus_contacter: true }, s), "ne plus contacter");
  assertEquals(exclusionRelance({ ...base, arrete: true }, s), "arrêt en cours");
  assertEquals(exclusionRelance({ ...base, en_pause: true }, s), "en pause ou demande d'arrêt en attente");
  assertEquals(exclusionRelance(base, []), "rien ne manque");
  assertEquals(exclusionRelance({ ...base, deja_aujourdhui: true }, s), "déjà relancé aujourd'hui");
  assertEquals(exclusionRelance({ ...base, email: false }, s), "ni email joignable ni WhatsApp avec accord");
  assertEquals(exclusionRelance({ ...base, email: false, whatsapp: true }, s), null);
  // STOP passe avant tout (même s'il manque quelque chose et qu'il a déjà été relancé).
  assertEquals(exclusionRelance({ ...base, relances_stop_at: "x", deja_aujourdhui: true }, s), "STOP demandé");
  // Join : seulement si on le demande.
  assertEquals(exclusionRelance({ ...base, voix_join: true }, s), null);
  assertEquals(exclusionRelance({ ...base, voix_join: true }, s, { exclureVoixJoin: true }), "Join fait ses rappels");
});

Deno.test("texte : les trois parties, avec login, lien de mot de passe, @, lien Ruul et étape qui bloque", () => {
  const t = texteRelanceCohorte(["connexion", "warmup", "ruul"], donnees);
  assert(t.corps.startsWith("Hi Ana,\n\nA few things are still missing on your side."));
  assertStringIncludes(t.corps, "Log in to your dashboard\nYou haven't logged in yet.");
  assertStringIncludes(t.corps, "- Login: anam@sophia.com");
  assertStringIncludes(t.corps, `- Password: set it with your personal link ${VAR_LIEN_MOT_DE_PASSE}`);
  assertStringIncludes(t.corps, "Start your warm-up today\n1. Log in to your dashboard (details above).");
  assertStringIncludes(t.corps, "@ana.study");
  assertStringIncludes(t.corps, "3. Click « Start warmup » on your dashboard.");
  assertStringIncludes(t.corps, "Finish your Ruul setup to get paid\nNext step: add your ID (2 minutes), then your bank account.");
  assertStringIncludes(t.corps, "Your personal Ruul link: https://app.ruul.io/onboard/xyz");
  // KYC : l'email Ruul n'est pas répété (il est déjà inscrit).
  assert(!t.corps.includes("Use exactly this email"));
  // Une partie = un paragraphe (la traduction garde les paragraphes).
  assertEquals(t.corps.split(/\n{2,}/).length, 5);
  assertEquals(t.bouton.texte, "Open my dashboard");
  assertEquals(t.objet, "Your next steps: log in to your dashboard, start your warm-up today and finish your Ruul setup");
});

Deno.test("texte : seulement ce qui manque", () => {
  const b = texteRelanceCohorte(["warmup"], donnees);
  assert(!b.corps.includes("Log in to your dashboard"));
  assert(!b.corps.includes("Ruul"));
  assertStringIncludes(b.corps, "One thing is still missing on your side:");
  assertStringIncludes(b.corps, "1. Open your dashboard: https://sophia-marketing-orga.vercel.app");
  assertEquals(b.objet, "Your next steps: start your warm-up today");

  const c = texteRelanceCohorte(["ruul"], { ...donnees, ruul_onboarding: "NOT_REGISTERED", ruul_lien: null });
  assert(!c.corps.includes("warm-up"));
  assertStringIncludes(c.corps, "Create your account, then add your ID and your bank account.");
  assertStringIncludes(c.corps, "Use exactly this email: ana@gmail.com");
  // Sans lien personnel : l'inscription sur Ruul.
  assertStringIncludes(c.corps, "Your personal Ruul link: https://app.ruul.io/register");
  assertEquals(c.bouton, { texte: "Open my Ruul setup", lien: "https://app.ruul.io/register" });
  assertEquals(c.objet, "Reminder: set up Ruul to get paid");
  assertEquals(objetRelanceCohorte(["ruul"], "PENDING_COLLECTION_ACCOUNT"), "Reminder: add your bank account on Ruul to get paid");
  assertStringIncludes(texteRelanceCohorte(["ruul"], { ...donnees, ruul_onboarding: "PENDING_AGREEMENTS" }).corps, "Next step: sign the agreements.");

  const sansHandle = texteRelanceCohorte(["warmup"], { ...donnees, handle: null, prenom: null });
  assert(sansHandle.corps.startsWith("Hi there,"));
  assertStringIncludes(sansHandle.corps, "with the exact name shown on your dashboard");
});

Deno.test("jamais bot, IA ni automatique", () => {
  for (const s of [["connexion", "warmup", "ruul"], ["warmup"], ["ruul"], ["warmup", "ruul"]] as const) {
    for (const o of ["NOT_REGISTERED", "PENDING_KYC", "PENDING_COLLECTION_ACCOUNT", "PENDING_AGREEMENTS"]) {
      const t = texteRelanceCohorte(s, { ...donnees, ruul_onboarding: o });
      assertEquals(motsInterdits(`${t.objet}\n${t.corps}\n${t.bouton.texte}`), []);
      assert(!/\b(bot|robot|AI|automat\w*)\b/i.test(`${t.objet} ${t.corps}`));
    }
  }
});

Deno.test("WhatsApp : un modèle, celui de la première chose qui manque ; texte libre signé", () => {
  assertEquals(typeWhatsAppRelance(["connexion", "warmup", "ruul"]), "account_ready");
  assertEquals(typeWhatsAppRelance(["warmup", "ruul"]), "warmup_start");
  assertEquals(typeWhatsAppRelance(["ruul"]), "ruul_payment_setup");
  assertEquals(typeWhatsAppRelance([]), null);
  assertEquals(texteWhatsAppRelance("Hi Ana,\n\nX"), "Hi Ana,\n\nX\n\nVik Studios team");
  assertEquals(texteWhatsAppRelance("X\n\nVik Studios team"), "X\n\nVik Studios team");
});

Deno.test("compter", () => {
  assertEquals(compter(["a", "b", "a", null], (x) => x), { a: 2, b: 1 });
});
