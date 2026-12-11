import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  accordMellowAAccepter,
  avecExcuses,
  detecterCasMellow,
  emailRefuseParMellow,
  escaladerMellow,
  etapeManquanteMellow,
  etapeMellow,
  GUIDE_MELLOW,
  reponseCasMellow,
  supportMellowDejaVu,
  type SuiviMellow,
  TEXTES_MELLOW,
  texteEtapeMellow,
  textePaieMellow,
  verificationNecessaire,
  carteDejaAjoutee,
  excusesInutiles,
  texteTachesMellow,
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
    "For now, the only bonus is the referral bonus: $5 per friend you invite ($10 for friends invited before December 9), paid once their first week has been paid. There's no bonus on views.",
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

// ---- 08/12 (Max) : un posteur prêt (ou sa carte déjà là) : sa paie, jamais « ajoute une carte » ----

const pret = (x: Partial<SuiviMellow> = {}) => suivi({ inscrit: true, profil_complet: true, verifie: true, pret: true, ...x });

Deno.test("08/12 : « Too many verification attempts » : le code SMS, pas la vérification d'identité", () => {
  assertEquals(detecterCasMellow("Too many verification attempts"), "sms");
  assertEquals(detecterCasMellow("Mellow says too many attempts, try later"), "sms");
  assertEquals(detecterCasMellow("Mellow asks me to get verified with a selfie"), "verification");
});

Deno.test("08/12 : carte ou vérification d'un posteur prêt : sa paie, jamais « Visa » ni « add a card »", () => {
  const taches = [{ semaine: "2026-11-30", montant: 14, devise: "USD", statut: "payee", payee_at: "2026-12-08T09:00:00Z", source: "semaine" }];
  for (const cas of ["carte", "verification"] as const) {
    const r = reponseCasMellow(cas, { message: "how do I add my card on Mellow?", suivi: pret(), pays: "RS", demandesAvant: 0, taches });
    assert(!/visa/i.test(r.texte) && !/add a .*card/i.test(r.texte), r.texte);
    assert(r.texte.includes("paid on Tuesday, December 8"), r.texte);
    assert(r.personnel);
  }
  // Pas prêt mais sa carte est là (lue chez Mellow) : la paie aussi.
  const carte = suivi({ inscrit: true, profil_complet: true, verifie: true, moyen_paiement: true });
  assert(!/visa/i.test(reponseCasMellow("carte", { message: "card?", suivi: carte, pays: "RS", demandesAvant: 0 }).texte));
  // L'accord Mellow à accepter passe avant (forced_update), même prêt : Mellow retient la paie.
  const accord = { ...carte, blocages: [{ data: { code: "forced_update" } }] };
  assertEquals(reponseCasMellow("carte", { message: "card?", suivi: accord, pays: "RS", demandesAvant: 0 }).texte, TEXTES_MELLOW.etape_accord);
  const pretAccord = pret({ blocages: [{ data: { code: "forced_update" } }] });
  assertEquals(reponseCasMellow("carte", { message: "card?", suivi: pretAccord, pays: "RS", demandesAvant: 0 }).texte, TEXTES_MELLOW.etape_accord);
  assert(textePaieMellow(pretAccord, "RS").includes("accept the new agreement"));
  assert(!textePaieMellow(pretAccord, "RS").includes("account is ready"));
  // Sans carte et pas prêt : le texte de la carte, comme avant.
  assertEquals(reponseCasMellow("carte", { message: "card?", suivi: suivi({ inscrit: true, profil_complet: true }), pays: "RS", demandesAvant: 0 }).texte, TEXTES_MELLOW.carte);
});

Deno.test("08/12 : « card already added » d'un posteur prêt : une réponse sur sa paie", () => {
  assert(carteDejaAjoutee("card already added"));
  assert(carteDejaAjoutee("I added my Visa card in Mellow, done"));
  assert(!carteDejaAjoutee("where do I add my card?"));
  assert(!carteDejaAjoutee("my card was declined"));
  assert(detecterCasMellow("card already added") !== "carte");
  assertEquals(textePaieMellow(pret(), "RS"), TEXTES_MELLOW.paie);
  assertEquals(textePaieMellow(suivi({ inscrit: true, profil_complet: true, verifie: true, carte: true }), "RS"), TEXTES_MELLOW.paie);
});

Deno.test("08/12 : le statut réel de sa semaine (mellow_taches) : payée le …, créée, en préparation", () => {
  const t = (statut: string, payee_at: string | null = null, source = "semaine") => ({ semaine: "2026-11-30", montant: 7, devise: "USD", statut, payee_at, source });
  assertEquals(texteTachesMellow([]), null);
  assertEquals(texteTachesMellow([t("payee", "2026-12-08T09:00:00Z"), t("payee", "2026-12-08T08:00:00Z")]), "Your pay for the week of November 30 ($14) was paid on Tuesday, December 8 to your Mellow balance.");
  assertEquals(texteTachesMellow([t("creee")]), "Your pay for the week of November 30 ($7) has been created in Mellow and is on its way to your Mellow balance.");
  assertEquals(texteTachesMellow([t("a_creer")]), "Your pay for the week of November 30 ($7) is being prepared and will be sent to your Mellow balance.");
  // Un bonus pas encore créé ne change pas le statut de la semaine payée.
  assert(texteTachesMellow([t("payee", "2026-12-08T09:00:00Z"), t("a_creer", null, "bonus")])!.includes("was paid on"));
  assert(textePaieMellow(pret(), "RS", [t("creee")]).startsWith("Your pay for the week of November 30"));
});

Deno.test("08/12 : pas d'excuses pour le changement à un posteur prêt ou déjà payé", () => {
  assert(excusesInutiles(pret()));
  assert(excusesInutiles(suivi(), [{ semaine: "2026-11-30", montant: 7, statut: "payee", payee_at: "2026-12-08T09:00:00Z" }]));
  assert(!excusesInutiles(suivi(), [{ semaine: "2026-11-30", montant: 7, statut: "a_creer" }]));
  assertEquals(avecExcuses("You're paid every Monday via Mellow.", excusesInutiles(pret())), "You're paid every Monday via Mellow.");
});

// 09/12 (Max, Sanja) : inscrite avec une carte, Mellow lui dit « tout est bon » : plus jamais « Complete Sign Up » ni
// « contact Mellow support » en boucle ; sa paie à la place.
Deno.test("Mellow en ordre (inscrit + moyen de paiement) : pas d'étape profil, le bug répond sur la paie", () => {
  const suivi = { email: "x@example.com", invite_at: "2026-12-03", inscrit: true, profil_complet: false, verifie: true, pret: false, moyen_paiement: true, carte: false };
  assertEquals(etapeMellow(suivi, "RS") === "profil", false);
  const taches = [{ semaine: "2026-11-30", montant: 7, statut: "a_creer", source: "semaine" }];
  for (const message of ["I write a mellow suport and They say it all right, still error", "In tasks is an empty.. I have nothing to finish, bug"]) {
    const r = reponseCasMellow("bug", { message, suivi, pays: "RS", demandesAvant: 3, taches });
    assertEquals(r.support_mellow, false);
    assertEquals(/support@mellow\.io/.test(r.texte), false);
    assertEquals(r.personnel, true);
  }
});

Deno.test("Pas encore de moyen de paiement ni de profil : l'étape profil reste", () => {
  const suivi = { email: "x@example.com", invite_at: "2026-12-03", inscrit: true, profil_complet: false, pret: false, moyen_paiement: false, carte: false };
  assertEquals(etapeMellow(suivi, "RS"), "profil");
  assertEquals(supportMellowDejaVu("Mellow support told me it's fine"), true);
  assertEquals(supportMellowDejaVu("How do I add my card?"), false);
});

// 09/12 (Max) : « il faut que le cerveau connaisse l'étape qui manque et leur réponde aussi dans le Help et le channel
// Slack » : un « ça bloque » reçoit l'étape exacte de notre suivi, jamais « contact Mellow support » à la place.
Deno.test("09/12 : un bug Mellow dont on connaît l'étape : l'étape exacte, sur Help comme dans un salon Slack", () => {
  const msg = "I can't get paid, Mellow is stuck, bug";
  const pasMellowSupport = (t: string) => !/support@mellow\.io|Mellow support|screenshot/i.test(t);
  for (const enPublic of [false, true]) {
    // Pas inscrit (invité) : l'étape d'inscription par l'invitation.
    const inscription = reponseCasMellow("bug", { message: msg, suivi: suivi(), pays: "RS", demandesAvant: 1, enPublic });
    assert(inscription.texte.includes("open the invitation email from Mellow"), inscription.texte);
    assert(pasMellowSupport(inscription.texte) && !inscription.support_mellow, inscription.texte);
    // Pas encore invité : l'invitation part, jamais le support Mellow.
    const pasInvite = reponseCasMellow("bug", { message: msg, suivi: suivi({ invite_at: null }), pays: "RS", demandesAvant: 0, enPublic });
    assertEquals(pasInvite.texte, TEXTES_MELLOW.invitation_en_route);
    // Inscrit, profil fait, sans moyen de paiement : ajouter sa carte.
    const carte = reponseCasMellow("bug", { message: msg, suivi: suivi({ inscrit: true, profil_complet: true }), pays: "RS", demandesAvant: 1, enPublic });
    assert(carte.texte.includes(TEXTES_MELLOW.etape_carte), carte.texte);
    assert(pasMellowSupport(carte.texte) && !carte.support_mellow);
    // L'accord Mellow à accepter (forced_update), même avec sa carte : accepter l'accord.
    const accord = reponseCasMellow("bug", {
      message: msg, suivi: suivi({ inscrit: true, profil_complet: true, moyen_paiement: true, blocages: BLOCAGE_ACCORD }), pays: "RS", demandesAvant: 1, enPublic,
    });
    assert(accord.texte.includes(TEXTES_MELLOW.etape_accord), accord.texte);
    assert(pasMellowSupport(accord.texte) && !accord.support_mellow);
    for (const r of [inscription, pasInvite, carte, accord]) assertEquals(motsInterdits(r.texte), []);
  }
  // En public : ni son adresse, ni le numéro fiscal de son pays ; la réponse reste dans le fil.
  const pub = reponseCasMellow("bug", { message: msg, suivi: suivi(), pays: "RS", demandesAvant: 0, enPublic: true });
  assert(!pub.texte.includes("poster@example.com") && !pub.personnel, pub.texte);
  const profilPub = reponseCasMellow("bug", { message: msg, suivi: suivi({ inscrit: true }), pays: "TR", demandesAvant: 0, enPublic: true });
  assert(profilPub.texte.includes("Complete Sign Up") && !/Kimlik|Turkey/.test(profilPub.texte) && !profilPub.personnel, profilPub.texte);
  // Sur Help (privé) : son adresse et son numéro fiscal restent.
  assert(reponseCasMellow("bug", { message: msg, suivi: suivi(), pays: "RS", demandesAvant: 0 }).texte.includes("poster@example.com"));
  assert(reponseCasMellow("bug", { message: msg, suivi: suivi({ inscrit: true }), pays: "TR", demandesAvant: 0 }).texte.includes("Kimlik"));
});

Deno.test("09/12 : tout est fait de son côté : sa paie en privé ; le support Mellow seulement en public sur une erreur Mellow", () => {
  const taches = [{ semaine: "2026-11-30", montant: 7, devise: "USD", statut: "payee", payee_at: "2026-12-08T09:00:00Z", source: "semaine" }];
  const fait = suivi({ inscrit: true, profil_complet: true, moyen_paiement: true });
  assertEquals(etapeManquanteMellow(fait, "RS"), null);
  assertEquals(etapeManquanteMellow(pret(), "RS"), null);
  assertEquals(etapeManquanteMellow(null, "RS"), null);
  // Privé (Help) : sa paie, comme avant.
  for (const s of [fait, pret()]) {
    const r = reponseCasMellow("bug", { message: "Mellow error when I withdraw", suivi: s, pays: "RS", demandesAvant: 1, taches });
    assert(r.texte.includes("was paid on Tuesday, December 8") && r.personnel && !r.support_mellow, r.texte);
  }
  // Public, tout est fait et Mellow affiche encore une erreur : le support Mellow (jamais son montant dans le fil).
  const pub = reponseCasMellow("bug", { message: "Mellow shows an error", suivi: fait, pays: "RS", demandesAvant: 1, enPublic: true, taches });
  assertEquals(pub.texte, TEXTES_MELLOW.support_mellow);
  assert(pub.support_mellow && !pub.personnel && !/\$7/.test(pub.texte));
  assertEquals(reponseCasMellow("bug", { message: "Mellow shows an error", suivi: fait, pays: "RS", demandesAvant: 0, enPublic: true }).texte, TEXTES_MELLOW.capture);
  // Public, et le support Mellow lui a déjà dit que tout va bien : plus de boucle, sa paie en message privé.
  const vu = reponseCasMellow("bug", { message: "Mellow support told me it's fine, still error", suivi: fait, pays: "RS", demandesAvant: 3, enPublic: true, taches });
  assert(vu.personnel && !vu.support_mellow && vu.texte.includes("was paid on"), vu.texte);
  // Aucun suivi (étape inconnue) : le support Mellow, comme avant.
  assertEquals(reponseCasMellow("bug", { message: "bug", suivi: null, pays: "RS", demandesAvant: 1, enPublic: true }).support_mellow, true);
});
