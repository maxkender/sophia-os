import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  avecExcuses,
  detecterCasMellow,
  emailRefuseParMellow,
  escaladerMellow,
  etapeMellow,
  reponseCasMellow,
  type SuiviMellow,
  TEXTES_MELLOW,
  texteEtapeMellow,
  textePaieMellow,
  verificationNecessaire,
} from "./mellow_bot.ts";
import { motsInterdits } from "./whatsapp_modeles_v2.ts";

const suivi = (x: Partial<SuiviMellow> = {}): SuiviMellow => ({
  email: "poster@example.com", invite_at: "2026-12-01T10:00:00Z", inscrit: false, profil_complet: false, verifie: false,
  contrat_signe: false, pret: false, erreur: null, ...x,
});

Deno.test("l'étape Mellow suit le suivi, la vérification seulement dans les pays de la liste", () => {
  assertEquals(etapeMellow(null), "pas_invite");
  assertEquals(etapeMellow(suivi({ invite_at: null })), "pas_invite");
  assertEquals(etapeMellow(suivi()), "invitation");
  assertEquals(etapeMellow(suivi({ inscrit: true })), "profil");
  assertEquals(etapeMellow(suivi({ inscrit: true, profil_complet: true }), "FR"), "carte");
  assertEquals(etapeMellow(suivi({ inscrit: true, profil_complet: true }), "KE"), "verification");
  assertEquals(etapeMellow(suivi({ inscrit: true, profil_complet: true, verifie: true }), "KE"), "carte");
  assertEquals(etapeMellow(suivi({ pret: true })), "pret");
  assert(verificationNecessaire("vn") && !verificationNecessaire("DE") && !verificationNecessaire(null));
});

Deno.test("les cas Mellow sont reconnus dans les messages", () => {
  assertEquals(detecterCasMellow("why do I have to use Mellow now?"), "pourquoi");
  assertEquals(detecterCasMellow("I never got the Mellow invitation email"), "invitation");
  assertEquals(detecterCasMellow("my card was declined when I withdraw on Mellow"), "carte_refusee");
  assertEquals(detecterCasMellow("Mellow says my tax number already exists"), "fiscal_existe");
  assertEquals(detecterCasMellow("I don't get the SMS code from Mellow"), "sms");
  assertEquals(detecterCasMellow("hello, when do I post today?"), null);
  assertEquals(detecterCasMellow("hello", { categorie: "mellow_carte" }), "carte");
});

Deno.test("une adresse avec + ou - est refusée par Mellow ; on note une autre adresse donnée par le posteur", () => {
  assert(emailRefuseParMellow("ana+tiktok@example.com"));
  assert(emailRefuseParMellow("ana-b@example.com"));
  assert(!emailRefuseParMellow("ana.b@example.com"));
  const r = reponseCasMellow("email_signe", { message: "Mellow refuses my email, use ana.b@example.com", suivi: suivi({ email: "ana+x@example.com" }), pays: "FR", demandesAvant: 0 });
  assertEquals(r.nouvelle_adresse, "ana.b@example.com");
  const sansAdresse = reponseCasMellow("invitation", { message: "no invite", suivi: suivi({ email: "ana+x@example.com" }), pays: "FR", demandesAvant: 0 });
  assertEquals(sansAdresse.texte, TEXTES_MELLOW.email_signe);
});

Deno.test("la vérification : pas demandée hors des pays de la liste", () => {
  const fr = reponseCasMellow("verification", { message: "", suivi: suivi(), pays: "FR", demandesAvant: 0 });
  const ke = reponseCasMellow("verification", { message: "", suivi: suivi(), pays: "KE", demandesAvant: 0 });
  assertEquals(fr.texte, TEXTES_MELLOW.verification_pas_besoin);
  assertEquals(ke.texte, TEXTES_MELLOW.verification_besoin);
});

Deno.test("un SMS ou un bug qui revient : le support de Mellow, et l'escalade à la 3e demande", () => {
  assertEquals(reponseCasMellow("sms", { message: "", suivi: suivi(), pays: "FR", demandesAvant: 0 }).support_mellow, false);
  assertEquals(reponseCasMellow("sms", { message: "", suivi: suivi(), pays: "FR", demandesAvant: 1 }).support_mellow, true);
  assert(!escaladerMellow(1) && escaladerMellow(2));
});

Deno.test("les excuses une seule fois, jamais deux dans le même texte", () => {
  const t = avecExcuses("Add your card.", false);
  assert(t.startsWith(TEXTES_MELLOW.excuses));
  assertEquals(avecExcuses("Add your card.", true), "Add your card.");
  assertEquals(avecExcuses(t, false), t);
});

Deno.test("la paie Mellow : chaque lundi, ou l'étape qui manque", () => {
  assert(/every Monday via Mellow/.test(textePaieMellow(suivi({ pret: true }))));
  const pasPret = textePaieMellow(suivi({ inscrit: true }), "FR");
  assert(pasPret.includes(texteEtapeMellow(suivi({ inscrit: true }), "FR").slice(1)));
  assert(/every Monday via Mellow/.test(pasPret));
});

Deno.test("aucun texte Mellow ne parle de bot, d'IA ni d'automatique, ni d'Upwork", () => {
  for (const [cle, texte] of Object.entries(TEXTES_MELLOW)) {
    assertEquals(motsInterdits(texte), [], cle);
    assert(!/up\s?work/i.test(texte), cle);
  }
});
