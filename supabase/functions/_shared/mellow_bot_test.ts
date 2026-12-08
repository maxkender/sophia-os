import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  accordMellowAAccepter,
  avecExcuses,
  detecterCasMellow,
  emailRefuseParMellow,
  escaladerMellow,
  etapeMellow,
  GUIDE_MELLOW,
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

Deno.test("04/12 : Mellow refuse les adresses Outlook / Hotmail / Live / MSN (toute extension), pas les domaines qui les contiennent", () => {
  for (const e of ["ana@outlook.com", "ana@hotmail.fr", "ana@live.co.uk", "ana@msn.com", "Ana@Outlook.com.br", "ana@hotmail.it"]) assert(emailRefuseParMellow(e), e);
  for (const e of ["ana@olive.com", "ana@delivery.com", "ana@gmail.com", "ana@outlookmail.com", "ana@mail.live", null, ""]) assert(!emailRefuseParMellow(e), String(e));
  const r = reponseCasMellow("invitation", { message: "no invite", suivi: suivi({ email: "ana@hotmail.com" }), pays: "FR", demandesAvant: 0 });
  assertEquals(r.texte, TEXTES_MELLOW.email_signe);
  assert(!/spam/i.test(r.texte));
  assertEquals(detecterCasMellow("Mellow doesn't accept my hotmail address"), "email_signe");
  // Une nouvelle adresse Outlook n'est pas notée.
  const autre = reponseCasMellow("email_signe", { message: "use ana@outlook.fr", suivi: suivi({ email: "ana+x@example.com" }), pays: "FR", demandesAvant: 0 });
  assertEquals(autre.nouvelle_adresse, null);
});

Deno.test("04/12 : pas encore invité : l'invitation arrive dans les 24 heures, jamais « regarde tes spams »", () => {
  for (const s of [suivi({ invite_at: null }), null]) {
    const r = reponseCasMellow("invitation", { message: "I didn't receive the Mellow invitation", suivi: s, pays: "FR", demandesAvant: 0 });
    assertEquals(r.texte, TEXTES_MELLOW.invitation_en_route);
    assert(/24 hours/.test(r.texte) && !/spam/i.test(r.texte));
  }
  const invite = reponseCasMellow("invitation", { message: "", suivi: suivi(), pays: "FR", demandesAvant: 0 });
  assert(/spam/i.test(invite.texte));
});

Deno.test("04/12 : pays absent de la liste des comptes bancaires de Mellow : une carte, pas le support Mellow", () => {
  assertEquals(detecterCasMellow("Turkey is not in the bank account list on Mellow"), "pays_banque");
  assertEquals(detecterCasMellow("my country isn't in the list for bank accounts in Mellow"), "pays_banque");
  assertEquals(detecterCasMellow("hi", { categorie: "mellow_pays_banque" }), "pays_banque");
  const r = reponseCasMellow("pays_banque", { message: "", suivi: suivi(), pays: "TR", demandesAvant: 0 });
  assert(/Visa or Mastercard debit card/.test(r.texte) && /local currency/.test(r.texte));
  assert(!/support@mellow/.test(r.texte) && !r.support_mellow);
});

Deno.test("04/12 : « User … was not found » en ouvrant Mellow : le compte va bien, se connecter sur my.mellow.io", () => {
  assertEquals(detecterCasMellow("When I click Open Mellow it says User 1234-abcd was not found"), "utilisateur_introuvable");
  const r = reponseCasMellow("utilisateur_introuvable", { message: "", suivi: suivi(), pays: "FR", demandesAvant: 0 });
  assert(/my\.mellow\.io/.test(r.texte) && /fine/.test(r.texte));
});

Deno.test("04/12 : Swedbank dans les cartes refusées", () => {
  assert(/Swedbank/.test(TEXTES_MELLOW.carte) && /Swedbank/.test(TEXTES_MELLOW.etape_carte));
});

Deno.test("05/12 : salon Slack : les questions générales sur Mellow sont publiques, sans son adresse ni son étape", () => {
  const s = suivi({ email: "poster@example.com" });
  for (const cas of ["pourquoi", "invitation", "numero_fiscal", "verification", "carte", "carte_refusee", "sms", "mot_de_passe", "frais", "deux_comptes", "pays_banque", "bug"] as const) {
    const r = reponseCasMellow(cas, { message: "", suivi: s, pays: "TR", demandesAvant: 0, enPublic: true });
    assertEquals(r.personnel, false, cas);
    assertEquals(r.texte.includes("poster@example.com"), false, cas);
  }
  assertEquals(reponseCasMellow("pourquoi", { message: "", suivi: s, pays: "TR", demandesAvant: 0, enPublic: true }).texte.includes("Your next step"), false);
  // Sur Help (privé) : son étape et son adresse restent.
  const prive = reponseCasMellow("invitation", { message: "", suivi: s, pays: "FR", demandesAvant: 0 });
  assert(prive.texte.includes("poster@example.com"));
  assertEquals(prive.personnel, true);
});

Deno.test("05/12 : son adresse email ou son compte : message privé", () => {
  const s = suivi();
  for (const cas of ["email_signe", "email_existe", "fiscal_existe", "utilisateur_introuvable"] as const) {
    assertEquals(reponseCasMellow(cas, { message: "", suivi: s, pays: "FR", demandesAvant: 0, enPublic: true }).personnel, true, cas);
  }
  // Son adresse refusée par Mellow : c'est la sienne.
  assertEquals(reponseCasMellow("invitation", { message: "", suivi: suivi({ email: "ana@hotmail.com" }), pays: "FR", demandesAvant: 0, enPublic: true }).personnel, true);
  // La ligne du support Mellow (support@mellow.io) n'est pas une adresse personnelle.
  assertEquals(reponseCasMellow("carte", { message: "", suivi: s, pays: "FR", demandesAvant: 0, enPublic: true }).personnel, false);
});

Deno.test("05/12 : plus de bonus de performance promis ; le seul bonus est le parrainage, pas de bonus sur les vues", () => {
  for (const [cle, v] of Object.entries(TEXTES_MELLOW)) assert(!/performance|if you're eligible/i.test(v), cle);
  assert(!/bonus de performance \(s'il y a droit\)/.test(GUIDE_MELLOW));
  assertEquals(
    TEXTES_MELLOW.bonus,
    "For now, the only bonus is the referral bonus: $10 per friend you invite, paid once their first week has been paid. There's no bonus on views.",
  );
  assert(GUIDE_MELLOW.includes(TEXTES_MELLOW.bonus));
});

// ---- 08/12 (soir) : le nouvel accord Mellow à accepter (blocage « forced_update ») ----

const BLOCAGE_ACCORD = [{
  data: { url: "https://my.mellow.io/agreement-template?uuid=a091e3e8", code: "forced_update", reason: "<p>To continue working with tasks, you need to accept the new agreement</p>" },
}];

Deno.test("etapeMellow : un accord Mellow à accepter passe avant la carte (et le bot ne dit plus « ajoute ta carte »)", () => {
  const s: SuiviMellow = { email: "x@gmail.com", invite_at: "2026-12-03T10:00:00Z", inscrit: true, profil_complet: true, verifie: true, pret: false, blocages: BLOCAGE_ACCORD };
  assertEquals(etapeMellow(s, "RS"), "accord");
  assertEquals(texteEtapeMellow(s, "RS"), TEXTES_MELLOW.etape_accord);
  assert(textePaieMellow(s, "RS").includes("accept the new agreement"));
  // Sans blocage : la carte, comme avant ; un compte prêt reste prêt.
  assertEquals(etapeMellow({ ...s, blocages: [] }, "RS"), "carte");
  assertEquals(etapeMellow({ ...s, blocages: null }, "RS"), "carte");
  assertEquals(etapeMellow({ ...s, pret: true }, "RS"), "pret");
  // Le profil incomplet passe d'abord.
  assertEquals(etapeMellow({ ...s, profil_complet: false }, "RS"), "profil");
  assertEquals(accordMellowAAccepter([{ data: { url: "https://my.mellow.io/agreement-template?uuid=1" } }]), true);
  assertEquals(accordMellowAAccepter("forced_update"), false);
});
