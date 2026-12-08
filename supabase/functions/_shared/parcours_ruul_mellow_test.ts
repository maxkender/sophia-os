/**
 * 03/12 : le parcours posteur pour la plateforme Mellow (parcours_ruul.ts avec plateforme « mellow »). Rien n'est envoyé :
 * seulement les décisions et les textes. Les posteurs Ruul (US) ne changent pas (parcours_ruul_test.ts).
 */
import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import {
  dansFenetre,
  type DonneesEmail,
  emailParcours,
  type EtatParcours,
  etatDepuisLigneMellow,
  etatMellow,
  type LigneParcoursMellow,
  prochainEnvoi,
  rappelJoinAujourdhui,
  type TypeEmailParcours,
} from "./parcours_ruul.ts";
import { INTRO_RELANCE_MELLOW, MAX_RELANCES_MELLOW } from "./parcours_mellow.ts";
import { TEXTES_MELLOW } from "./mellow_bot.ts";
import { motsInterdits } from "./whatsapp_modeles_v2.ts";

const ID = "00000000-0000-0000-0000-000000000001";
type Envoi = EtatParcours["envois"][number];

/** Une recrue Mellow : lundi de début le 07/12, invitée sur Mellow le 01/12 à 9 h UTC, rien de fait. */
const recrue = (x: Partial<EtatParcours> = {}): EtatParcours => ({
  poster_id: ID, prenom: "Ana", login: "ana.test@sophia.com", email: "poster@example.com", cohorte_lundi: "2026-12-07",
  cree_at: "2026-11-30T08:00:00Z", premiere_connexion_at: null, handle: "compte.test", tiktok_existe: null,
  warmup_started_at: null, abonnements: null, slack_user_id: null, ruul_statut: null, ruul_compte: null,
  ruul_email_a_at: null, ruul_email_b_at: null, relances_stop_at: null, ruul_jeton: "j", posts: 0, envois: [],
  plateforme: "mellow", pays: "FR", vient_de_ruul: false,
  mellow: { email: "poster@example.com", invite_at: "2026-12-01T09:00:00Z", inscrit: false, profil_complet: false, verifie: false, pret: false },
  ...x,
});
/** Tout fait sauf Mellow (connecté, TikTok, warm-up 5+, Slack). */
const pretSaufMellow: Partial<EtatParcours> = {
  premiere_connexion_at: "2026-11-30T10:00:00Z", tiktok_existe: true, warmup_started_at: "2026-11-30T11:00:00Z", abonnements: 6, slack_user_id: "U1",
};
// Jeudi 3 décembre 2026, 11 h à Paris.
const JEUDI = new Date("2026-12-03T10:00:00Z");
const o = { bienvenue: false };
const envoi = (cle: string, type: string, at: string, ok = true): Envoi => ({ cle, type, at, ok });

Deno.test("Mellow : les mêmes étapes que Ruul (bienvenue, jamais connecté, TikTok, warm-up, Slack)", () => {
  assertEquals(prochainEnvoi(recrue(), JEUDI, { bienvenue: true, bienvenueDepuis: "2026-11-29T00:00:00Z" })?.type, "bienvenue");
  assertEquals(prochainEnvoi(recrue(), JEUDI, o)?.type, "jamais_connecte");
  const co = { premiere_connexion_at: "2026-12-01T10:00:00Z", envois: [envoi("jamais_connecte", "jamais_connecte", "2026-12-01T08:00:00Z")] };
  assertEquals(prochainEnvoi(recrue(co), JEUDI, o)?.type, "tiktok");
  const tk = { ...co, tiktok_existe: true, envois: [...co.envois, envoi("tiktok", "tiktok", "2026-12-02T08:00:00Z")] };
  assertEquals(prochainEnvoi(recrue(tk), JEUDI, o)?.type, "warmup");
  const wu = { ...tk, warmup_started_at: "2026-12-02T10:00:00Z", abonnements: 5, envois: [...tk.envois, envoi("warmup", "warmup", "2026-12-02T09:00:00Z")] };
  assertEquals(prochainEnvoi(recrue(wu), JEUDI, o)?.type, "slack");
});

Deno.test("Mellow : jamais un email Ruul (A/B, samedi Ruul, identité, relance Ruul), même avec des traces Ruul", () => {
  const traces = recrue({
    ...pretSaufMellow, ruul_compte: "invited", ruul_statut: "invite", ruul_email_a_at: "2026-11-20T10:00:00Z", identite: "declined", identite_refus: 1,
    mellow: { email: "poster@example.com", invite_at: null },
  });
  for (const v2 of [false, true]) {
    for (const quand of [JEUDI, new Date("2026-12-05T10:00:00Z"), new Date("2026-12-10T10:00:00Z")]) {
      const d = prochainEnvoi(traces, quand, { bienvenue: false, v2 });
      assert(!d || !["ruul", "carte_ruul", "invite_a", "invite_b", "samedi_ruul", "identite_refusee", "identite_fin"].includes(d.type), `${d?.type}`);
    }
  }
});

Deno.test("Mellow : la relance de l'étape Mellow, pas avant 20 h après l'invitation, puis tous les 2 jours", () => {
  const juste = recrue({ ...pretSaufMellow, mellow: { email: "poster@example.com", invite_at: "2026-12-03T00:00:00Z" } });
  assertEquals(prochainEnvoi(juste, JEUDI, o), null);
  assertEquals(prochainEnvoi(recrue(pretSaufMellow), JEUDI, o)?.cle, "mellow_1");
  const r1 = recrue({ ...pretSaufMellow, envois: [envoi("mellow_1", "mellow", "2026-12-02T10:00:00Z")] });
  assertEquals(prochainEnvoi(r1, JEUDI, o), null); // la veille : moins de 2 jours
  assertEquals(prochainEnvoi(r1, new Date("2026-12-04T10:00:00Z"), o)?.cle, "mellow_2");
  // Sans lundi de début (un ancien posteur) : seulement la relance Mellow, comme Ruul.
  assertEquals(prochainEnvoi(recrue({ cohorte_lundi: null }), JEUDI, o)?.cle, "mellow_1");
});

Deno.test("Mellow : pas de relance tant qu'il n'est pas invité, ni une fois prêt", () => {
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, mellow: null }), JEUDI, o), null);
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, mellow: { email: "x@example.com", invite_at: null } }), JEUDI, o), null);
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, mellow: { invite_at: "2026-12-01T09:00:00Z", inscrit: true, profil_complet: true, pret: true } }), JEUDI, o), null);
});

Deno.test("Mellow : les relances de la fonction mellow comptent (un email par jour, 7 au plus en tout)", () => {
  // Une relance de l'action « relances » partie aujourd'hui : rien d'autre aujourd'hui.
  assertEquals(prochainEnvoi(recrue({ envois: [envoi("mellow_relance:1", "mellow_relance", "2026-12-03T08:30:00Z")] }), JEUDI, o), null);
  // Une tentative ratée (pas partie) ne compte pas.
  assertEquals(prochainEnvoi(recrue({ envois: [envoi("mellow_relance:1", "mellow_relance", "2026-12-03T08:30:00Z", false)] }), JEUDI, o)?.type, "jamais_connecte");
  // 2 relances de la fonction mellow, la dernière il y a 2 jours : la suivante est la 3e.
  const deux = recrue({ ...pretSaufMellow, envois: [envoi("mellow_relance:1", "mellow_relance", "2026-11-30T10:00:00Z"), envoi("mellow_relance:2", "mellow_relance", "2026-12-01T10:00:00Z")] });
  assertEquals(etatMellow(deux).n, 2);
  assertEquals(prochainEnvoi(deux, JEUDI, o)?.cle, "mellow_3");
});

Deno.test("Mellow : 7 relances, puis une carte « Mellow jamais fini » (pas un email) 2 jours après", () => {
  const sept = Array.from({ length: MAX_RELANCES_MELLOW }, (_, i) => envoi(`mellow_${i + 1}`, "mellow", `2026-11-${String(20 + i).padStart(2, "0")}T10:00:00Z`));
  const e = recrue({ ...pretSaufMellow, envois: sept });
  assertEquals(prochainEnvoi(e, JEUDI, o)?.type, "carte_mellow");
  assertEquals(prochainEnvoi(e, new Date("2026-11-27T10:00:00Z"), o), null); // le jour de la 7e
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, envois: [...sept, envoi("carte_mellow", "carte_mellow", "2026-12-01T10:00:00Z")] }), JEUDI, o), null);
  assert(dansFenetre(new Date("2026-12-03T23:00:00Z"), "carte_mellow"));
  // La carte n'empêche pas l'email du jour.
  assertEquals(prochainEnvoi(recrue({ envois: [envoi("carte_mellow", "carte_mellow", "2026-12-03T08:00:00Z")] }), JEUDI, o)?.type, "jamais_connecte");
});

Deno.test("Mellow : le samedi (v2), pas prêt et déjà posté : finir Mellow avant lundi, une fois par samedi", () => {
  const samedi = new Date("2026-12-05T10:00:00Z");
  const poste = recrue({ ...pretSaufMellow, posts: 3, envois: [envoi("mellow_1", "mellow", "2026-12-04T10:00:00Z")] });
  assertEquals(prochainEnvoi(poste, samedi, { bienvenue: false, v2: true })?.cle, "samedi_mellow:2026-12-05");
  assertEquals(prochainEnvoi(poste, samedi, { bienvenue: false, v2: false }), null);
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, posts: 0, envois: poste.envois }), samedi, { bienvenue: false, v2: true }), null);
});

Deno.test("Mellow : « you start tomorrow », report au lundi suivant, désactivation : comme Ruul", () => {
  const pret = recrue({ ...pretSaufMellow, mellow: { invite_at: "2026-12-01T09:00:00Z", inscrit: true, profil_complet: true, pret: true } });
  assertEquals(prochainEnvoi(pret, new Date("2026-12-06T19:30:00Z"), o)?.cle, "demain:2026-12-07");
  const pasPret = prochainEnvoi(recrue({ premiere_connexion_at: "2026-12-01T10:00:00Z" }), new Date("2026-12-07T05:00:00Z"), o);
  assertEquals(pasPret?.type, "report");
  assertEquals(pasPret?.lundi, "2026-12-14");
  assertEquals(prochainEnvoi(recrue({ cree_at: "2026-11-10T08:00:00Z" }), new Date("2026-11-25T10:00:00Z"), o)?.type, "desactivation");
});

Deno.test("04/12 Mellow : quand Join parle pour le posteur, la relance Mellow part quand même d'ici", () => {
  const voix = { bienvenue: false, voixJoin: true };
  assertEquals(prochainEnvoi(recrue(pretSaufMellow), JEUDI, voix)?.cle, "mellow_1");
  // Tous les 2 jours, 7 au plus (comme sans Join).
  const un = recrue({ ...pretSaufMellow, envois: [envoi("mellow_1", "mellow", "2026-12-02T10:00:00Z")] });
  assertEquals(prochainEnvoi(un, JEUDI, voix), null);
  assertEquals(prochainEnvoi(un, new Date("2026-12-04T10:00:00Z"), voix)?.cle, "mellow_2");
  const sept = Array.from({ length: MAX_RELANCES_MELLOW }, (_, i) => envoi(`mellow_${i + 1}`, "mellow", `2026-12-0${i + 1}T10:00:00Z`));
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, envois: sept }), new Date("2026-12-08T09:00:00Z"), voix), null);
});

Deno.test("04/12 Mellow : jamais le même jour qu'un rappel de Join (join_rappel), le lendemain oui", () => {
  const voix = { bienvenue: false, voixJoin: true };
  const rappel = recrue({ ...pretSaufMellow, envois: [envoi("join:rappel:mellow", "join_rappel", "2026-12-03T08:30:00Z")] });
  assertEquals(rappelJoinAujourdhui(rappel, JEUDI), true);
  assertEquals(prochainEnvoi(rappel, JEUDI, voix), null);
  assertEquals(prochainEnvoi(rappel, JEUDI, { bienvenue: false }), null);
  // Le rappel de Join ne compte pas comme une relance Mellow : la 1re part le lendemain.
  const lendemain = new Date("2026-12-04T10:00:00Z");
  assertEquals(rappelJoinAujourdhui(rappel, lendemain), false);
  assertEquals(prochainEnvoi(rappel, lendemain, voix)?.cle, "mellow_1");
  // Un rappel de Join raté (ok = false) ne bloque pas.
  const rate = recrue({ ...pretSaufMellow, envois: [envoi("join:rappel:mellow", "join_rappel", "2026-12-03T08:30:00Z", false)] });
  assertEquals(prochainEnvoi(rate, JEUDI, voix)?.cle, "mellow_1");
  // Le jour compte à Paris : 23 h 30 UTC le 02/12 = 00 h 30 le 03/12 à Paris (aujourd'hui) ; 22 h 30 UTC = la veille.
  assertEquals(rappelJoinAujourdhui(recrue({ envois: [envoi("x", "join_rappel", "2026-12-02T23:30:00Z")] }), JEUDI), true);
  const hier = recrue({ ...pretSaufMellow, envois: [envoi("x", "join_rappel", "2026-12-02T22:30:00Z")] });
  assertEquals(rappelJoinAujourdhui(hier, JEUDI), false);
  assertEquals(prochainEnvoi(hier, JEUDI, voix)?.cle, "mellow_1");
});

Deno.test("04/12 Mellow, posteur de Join : STOP respecté, fenêtre 9 h – 20 h, samedi Mellow toujours à Join", () => {
  const voix = { bienvenue: false, voixJoin: true, v2: true };
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, relances_stop_at: "2026-12-02T00:00:00Z" }), JEUDI, voix), null);
  assertEquals(prochainEnvoi(recrue({ ...pretSaufMellow, email: null }), JEUDI, voix), null);
  assert(!dansFenetre(new Date("2026-12-03T20:00:00Z"), "mellow"));
  assert(dansFenetre(JEUDI, "mellow"));
  // Le samedi, déjà posté : sans Join, « samedi_mellow » ; avec Join, ce samedi-là reste à Join (la relance tous les
  // 2 jours suit son cours ici).
  const samedi = new Date("2026-12-05T10:00:00Z");
  const poste = recrue({ ...pretSaufMellow, posts: 3, envois: [envoi("mellow_1", "mellow", "2026-12-04T10:00:00Z")] });
  assertEquals(prochainEnvoi(poste, samedi, { bienvenue: false, v2: true })?.type, "samedi_mellow");
  assertEquals(prochainEnvoi(poste, samedi, voix), null);
  assertEquals(prochainEnvoi(poste, new Date("2026-12-06T10:00:00Z"), voix)?.cle, "mellow_2");
});

Deno.test("Mellow : STOP respecté", () => {
  assertEquals(prochainEnvoi(recrue({ relances_stop_at: "2026-12-02T00:00:00Z" }), JEUDI, o), null);
});

const donnees = (x: Partial<DonneesEmail> = {}): DonneesEmail => ({
  prenom: "Ana", login: "ana.test@sophia.com", motDePasse: "••••••", dashboard: "https://dashboard.example.com", handle: "compte.test",
  slack: "https://join.slack.com/t/test", cohorte_lundi: "2026-12-07", ruul_email: "poster@example.com", abonnements: 2,
  plateforme: "mellow", pays: "FR", vient_de_ruul: false,
  mellow: { email: "poster@example.com", invite_at: "2026-12-01T09:00:00Z", inscrit: true, profil_complet: false },
  ...x,
});
const TYPES_MELLOW: TypeEmailParcours[] = ["bienvenue", "jamais_connecte", "tiktok", "warmup", "slack", "mellow", "samedi_mellow", "demain", "report", "desactivation", "arret"];

Deno.test("Mellow : aucun email ne parle de Ruul, d'Upwork, de bot, d'IA ni d'automatisation", () => {
  for (const suivi of [null, { invite_at: null }, { invite_at: "2026-12-01T09:00:00Z" }, { invite_at: "2026-12-01T09:00:00Z", inscrit: true, profil_complet: true }]) {
    for (const t of TYPES_MELLOW) {
      const m = emailParcours(t, donnees({ mellow: suivi, numero: 1, lundi: "2026-12-14" }), "https://done.example.com");
      const tout = `${m.objet}\n${m.corps}\n${m.bouton?.texte ?? ""}`;
      assert(!/ruul|upwork/i.test(tout), `${t} : ${tout}`);
      assertEquals(motsInterdits(tout), [], t);
      assert(!/\b(bot|AI|automat\w*)\b/i.test(tout), t);
    }
  }
});

Deno.test("Mellow : la bienvenue porte le guide Mellow (numéro fiscal du pays, vérification seulement si besoin, carte)", () => {
  const fr = emailParcours("bienvenue", donnees(), "x");
  assertStringIncludes(fr.corps, "Set up Mellow — required to get paid");
  assertStringIncludes(fr.corps, "numéro fiscal");
  assertStringIncludes(fr.corps, "a card in your local currency works too, your bank converts");
  assertStringIncludes(fr.corps, "Mellow charges you no fee");
  assert(!fr.corps.includes("Get verified"));
  assertEquals(fr.bouton, { texte: "Open Mellow", lien: "https://my.mellow.io" });
  // Une recrue de Bulgarie : la vérification d'identité est une étape.
  assertStringIncludes(emailParcours("bienvenue", donnees({ pays: "BG" }), "x").corps, "Get verified");
  // Pas encore invitée : l'invitation arrive, pas de bouton.
  const pasInvite = emailParcours("bienvenue", donnees({ mellow: null }), "x");
  assertStringIncludes(pasInvite.corps, "You'll receive an invitation email from Mellow");
  assertEquals(pasInvite.bouton, undefined);
  // Pas d'excuses pour le changement à une nouvelle recrue.
  assert(!fr.corps.includes(TEXTES_MELLOW.excuses));
});

Deno.test("Mellow : la relance dit l'étape qui manque ; les excuses seulement à qui vient de Ruul, la 1re fois", () => {
  const r1 = emailParcours("mellow", donnees({ numero: 1 }), "x");
  assertStringIncludes(r1.corps, "Complete Sign Up");
  assert(!r1.corps.includes(TEXTES_MELLOW.excuses));
  assertEquals(r1.bouton?.lien, "https://my.mellow.io");
  assertStringIncludes(emailParcours("mellow", donnees({ numero: 1, vient_de_ruul: true }), "x").corps, INTRO_RELANCE_MELLOW);
  assert(!emailParcours("mellow", donnees({ numero: 2, vient_de_ruul: true }), "x").corps.includes(TEXTES_MELLOW.excuses));
});

Deno.test("Mellow : « you start tomorrow » et l'arrêt parlent de Mellow ; Ruul ne change pas", () => {
  assertStringIncludes(emailParcours("demain", donnees(), "x").corps, "paid every Monday via Mellow");
  assertStringIncludes(emailParcours("arret", donnees(), "x").corps, "still paid through Mellow");
  const ruul = donnees({ plateforme: undefined, mellow: undefined, pays: undefined });
  assertStringIncludes(emailParcours("demain", ruul, "x").corps, "50 € minimum");
  assertStringIncludes(emailParcours("arret", ruul, "x").corps, "still paid through Ruul");
  assertStringIncludes(emailParcours("bienvenue", ruul, "x").corps, "Ruul");
});

Deno.test("Mellow : une ligne de mellow_parcours_etat devient l'état du moteur", () => {
  const ligne = {
    ...recrue(), plateforme: undefined, mellow: undefined, pays: "bg", vient_de_ruul: true,
    mellow_email: "poster@example.com", mellow_invite_at: "2026-12-01T09:00:00Z", mellow_inscrit: true, mellow_profil_complet: null,
    mellow_verifie: false, mellow_pret: false,
  } as LigneParcoursMellow;
  const e = etatDepuisLigneMellow(ligne);
  assertEquals(e.plateforme, "mellow");
  assertEquals(e.pays, "BG");
  assertEquals(e.vient_de_ruul, true);
  assertEquals(e.mellow, { email: "poster@example.com", invite_at: "2026-12-01T09:00:00Z", inscrit: true, profil_complet: false, verifie: false, pret: false });
  assert(!("mellow_email" in e));
  const sans = etatDepuisLigneMellow({ ...ligne, mellow_email: null, mellow_invite_at: null, mellow_inscrit: null, pays: null, vient_de_ruul: undefined });
  assertEquals(sans.mellow, null);
  assertEquals(sans.pays, null);
  assertEquals(sans.vient_de_ruul, false);
});
