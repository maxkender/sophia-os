/**
 * ruul — les posteurs payés par Ruul (0574, 0576).
 *
 *   POST { action: "envoyer" }  (cron toutes les 15 min, en-tête x-cron-secret ; ou admin)
 *       1. L'invitation Ruul (après le clic « Ajouté sur Ruul ») et ses
 *          relances J+1, J+3 ; J+5 sans « It's done » → carte Problems.
 *          Sur Slack : message Slack ; sinon email. La relance J+3 part aussi
 *          par email, en secours.
 *       2. Après « Payé sur Ruul » : « You received X $ for the week of … ».
 *       Rien ne part en pause (grand interrupteur), ni après un STOP.
 *       3. 0590 : les emails Ruul saisis sur le dashboard sont envoyés au site
 *          (POST os-candidatures, action « ruul_email ») ; l'email Ruul manquant
 *          est relancé J+1, J+3, puis le vendredi avant la 1re paie, par email
 *          et message privé Slack (réglage ruul_email_relances).
 *   POST { action: "candidatures" }  (cron toutes les 15 min) — 0577
 *       Copie les candidatures du site (GET /api/public/os-candidatures),
 *       décide les nouvelles (acceptation automatique si majeur, pays ouvert,
 *       2 téléphones, réponses complètes ; sinon au HM du pays, referrals
 *       d'abord), envoie au site les décisions (réglage ruul_candidatures_auto)
 *       et les relances de signature J+1, J+3, J+6, J+7 expirée, cohorte ratée
 *       décalée au lundi suivant (réglage ruul_relances_signature).
 *   POST { action: "soir" | "dimanche", forcer? }  (cron tous les jours, 18 h à Paris) — 0591, 0592
 *       Un email à support@vikstudios.com : les nouveaux signés depuis la veille
 *       à ajouter dans Ruul (nom, email Ruul, pays, tarif) et le reste des jours
 *       précédents. Un seul par soir, rien si aucun nouveau (réglage
 *       ruul_liste_dimanche ; « forcer » : envoi de test).
 *   GET ?pret=<jeton>   le bouton « It's done » : le posteur est prêt à être payé.
 *   GET ?stop=<jeton>   « Unsubscribe » : plus aucune relance ; « A demandé STOP » remonte au samedi.
 *
 * Emails envoyés par le site vik-studios-creators.com (POST os-email, en-tête
 * x-hub-secret OS_HUB_SECRET), comme le parrainage. Mode « manuel » : l'ajout
 * sur Ruul est fait par Max ; en mode « api » (plus tard), l'ajout,
 * l'invitation et l'identité seront lus chez Ruul.
 */
import { TEXTES_RUUL } from "../_shared/ruul_bot.ts";
import { automationEnPause, bloquer, PAUSE } from "../_shared/pause.ts";
import { codePays, hmDuPays, type Recruteur } from "../_shared/hub_posteurs.ts";
import {
  type CandidatureRuul,
  emailListeSoir,
  type LigneAAjouter,
  texteSansSlack,
  etapeSignature,
  lundiSuivant,
  manquesCandidature,
  emailAB,
  prochaineEtapeRuul,
  remplirRuul,
  rendreEmailRuul,
  semaineCourte,
  aideDejaDite,
  type EmailRuul,
  PIED_EN,
} from "../_shared/ruul.ts";
import { langueTraduite, normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import { ANNONCE_RYTHME_EN, REPERES_RYTHME, remplirRythme, reperesIntacts, sansGras, variablesRythmeWhatsApp } from "../_shared/ruul_rythme.ts";
import { avecPiedHelp } from "../_shared/relance_jour.ts";
import { ANNONCE_ESPACEMENT_EN, remplirEspacement, repereIntact } from "../_shared/espacement.ts";
import { generateTextFast } from "../_shared/gemini.ts";
import { type AbsenceLue, lireReponseAbsence, parleAbsence, promptAbsence } from "../_shared/absence_message.ts";
import { estManque, OBJET_KYC, texteKyc } from "../_shared/ruul_kyc.ts";
import { CAS_REPORTES, casReporte, texteRappelReporte } from "../_shared/ruul_rappel_reportes.ts";
import { ecrireAuPosteur } from "../_shared/slack_posteur.ts";
import { ADRESSE_CONNEXION, adresseDeConnexion, slackEnPause } from "../_shared/ruul_adresses.ts";
import { connecter, lienFrais, lienRuul, lireReglageConnect } from "../_shared/ruul_connect.ts";
import {
  dansFenetre,
  type Decision,
  emailParcours,
  etapeMellowParcours,
  etatDepuisLigneMellow,
  etatRuul,
  type EtatParcours,
  type LigneParcoursMellow,
  PARIS,
  type Plateforme,
  prochainEnvoi,
  ruulPret,
  type TypeEmailParcours,
  type TypeParcours,
} from "../_shared/parcours_ruul.ts";
import { ligneParcours, MODELE_V2, roleParcoursV2, v2Actif, variablesV2 } from "../_shared/relances_v2.ts";
import { compagnonsV2, gardeGlobaleV2, lireRelancesV2 } from "../_shared/relances_v2_envoi.ts";
import { partiesLocales as partiesParis } from "../_shared/relances.ts";
import { motDePasseRecrue } from "../_shared/mot_de_passe.ts";
import { emailRattrapage, estPret as estPretRattrapage, etapesFaites, type SituationRattrapage } from "../_shared/rattrapage_ruul.ts";
import {
  brevoGet,
  contenuBrevo,
  creditsEmail,
  envoyerSuivi,
  type EtatMessage,
  evenementsBrevo,
  lienStopDansHtml,
  meilleurEtat,
  type MessageBrevo,
  messagesParEmail,
  type ResultatEnvoi,
  texteDepuisHtml,
} from "../_shared/emails.ts";
import { urlEmailSite } from "../_shared/site.ts";
import { avecLienMotDePasse, LIEN_APERCU, VAR_LIEN_MOT_DE_PASSE } from "../_shared/lien_mot_de_passe.ts";
import { lireParLots } from "../_shared/lots.ts";
import { contactWhatsApp, envoyerWhatsApp, lireModeWhatsApp, modelesApprouves, numeroBloque } from "../_shared/whatsapp_envoi.ts";
import { type FaitsRelance, modeleRelance, paysRelance } from "../_shared/whatsapp_relances.ts";
import { fenetreOuverte, heureOk as heureOkWhatsApp, modeLive, numeroAutorise, refusRelance } from "../_shared/whatsapp.ts";
import {
  casRelance,
  compter,
  exclusionRelance,
  MODELES_ECARTES_RELANCE,
  type RecrueCohorte,
  type SectionRelance,
  sectionsRelance,
  texteRelanceCohorte,
  texteWhatsAppRelance,
  typeWhatsAppRelance,
} from "../_shared/relance_cohorte.ts";
import { assertAuthorised, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { nePlusContacter } from "../_shared/stop.ts";

const URL_FONCTION = "https://mbikecieskoobeizixig.supabase.co/functions/v1/ruul";

type Supabase = ReturnType<typeof serviceClient>;

const PAGE = (titre: string, texte: string) => new Response(
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titre}</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:#f4f4f5;margin:0;padding:48px 16px">
<div style="max-width:440px;margin:0 auto;background:#fff;border-radius:12px;padding:28px 24px;text-align:center">
<h1 style="font-size:20px;margin:0 0 12px">${titre}</h1><p style="color:#52525b;line-height:1.5;margin:0">${texte}</p></div></body></html>`,
  { headers: { "content-type": "text/html; charset=utf-8" } },
);

const JETON = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 21/11 (Max) : le message de paie Ruul, avec le délai de la validation bancaire. */
const PAYE_TEXTE_DEFAUT = "Hi {prenom}, your payment of ${montant} for the week of {semaine} was sent on Monday. " +
  "It usually arrives within 1 to 2 business days (by {mercredi}).";

Deno.serve(async (request) => {
  const url = new URL(request.url);
  const supabase = serviceClient();

  // 0696 : les liens des emails (/r/done, /r/password, /r/stop sur sophia-marketing-orga.vercel.app) : la page
  // du dashboard appelle ici, en JSON. Jeton à usage unique, 14 jours.
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_LIEN });
  if (request.method === "GET" && url.searchParams.get("lien")) {
    return new Response(JSON.stringify(await utiliserLien(supabase, url.searchParams.get("lien")!, url.searchParams.get("a") ?? "", url.searchParams.get("confirme") === "1")),
      { headers: { ...CORS_LIEN, "content-type": "application/json; charset=utf-8" } });
  }
  if (request.method === "GET") {
    const pret = url.searchParams.get("pret");
    const stop = url.searchParams.get("stop");
    if (pret) {
      if (!JETON.test(pret)) return PAGE("Link not valid", "This link is not valid.");
      const { data, error } = await supabase.rpc("ruul_pret_jeton", { p_jeton: pret });
      if (error) return PAGE("Something went wrong", "Please try again later.");
      if (data === null) return PAGE("Link not valid", "This link is not valid.");
      // 02/12 (Max) : plus « every week » : Ruul impose 50 € au moins par paiement.
      return PAGE("Thank you!", "Your Ruul account is ready. You'll be paid there as soon as your validated weeks add up to our payment provider's 50 € minimum. Your dashboard shows your next payment date and amount.");
    }
    // 0688 (Max, 12/11) : « I do not wish to continue » → « Are you sure? » → compte désactivé.
    const arreter = url.searchParams.get("arreter");
    if (arreter) {
      if (!JETON.test(arreter)) return PAGE("Link not valid", "This link is not valid.");
      if (url.searchParams.get("confirme") !== "1") {
        const oui = `${URL_FONCTION}?arreter=${arreter}&confirme=1`;
        return PAGE("Are you sure?",
          `If you confirm, your access is closed and you won't receive any more emails from us. If you posted this week, that week is still paid.<br><br><a href="${oui}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">Yes, stop</a>`);
      }
      const { data, error } = await supabase.rpc("ruul_arret_jeton", { p_jeton: arreter });
      if (error) return PAGE("Something went wrong", "Please try again later.");
      if (data !== true) return PAGE("Link not valid", "This link is not valid.");
      const { data: qui } = await supabase.from("profiles").select("id").eq("ruul_jeton", arreter).maybeSingle();
      if (qui?.id) await confirmerArret(supabase, qui.id).catch(() => null);
      return PAGE("Done", "Your access is closed. You won't receive any more emails from us. Thank you for your time with Vik Studios.");
    }
    // 13/11 (rattrapage) : « Get a new password » → confirmation → le mot de passe s'affiche.
    const mdp = url.searchParams.get("motdepasse");
    if (mdp) {
      if (!JETON.test(mdp)) return PAGE("Link not valid", "This link is not valid.");
      if (url.searchParams.get("confirme") !== "1") {
        const oui = `${URL_FONCTION}?motdepasse=${mdp}&confirme=1`;
        return PAGE("Get a new password",
          `Your password will be reset and shown on the next page.<br><br><a href="${oui}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">Get a new password</a>`);
      }
      const { data: pr } = await supabase.from("profiles").select("id, email, is_active").eq("ruul_jeton", mdp).maybeSingle();
      if (!pr?.id || !pr.is_active) return PAGE("Link not valid", "This link is not valid.");
      // 13/11 : un mot de passe neuf, unique et aléatoire (plus jamais 12345678).
      const nouveau = motDePasseRecrue();
      const { error: errMdp } = await supabase.auth.admin.updateUserById(pr.id, { password: nouveau });
      if (errMdp) return PAGE("Something went wrong", "Please try again later, or click Help on your dashboard.");
      return PAGE("Your new password",
        `Dashboard: <a href="${URL_DASHBOARD_OS}">${URL_DASHBOARD_OS}</a><br>Login: <b>${String(pr.email ?? "")}</b><br>Password: <b>${nouveau}</b>`);
    }
    // 21/11 (Max, point 7) : « I want to be paid on Upwork » → « Are you sure? » → To add on Upwork, retiré de Ruul.
    const upwork = url.searchParams.get("upwork");
    if (upwork) {
      if (!JETON.test(upwork)) return PAGE("Link not valid", "This link is not valid.");
      const { data: qui } = await supabase.from("profiles").select("id, canal_paie").eq("ruul_jeton", upwork).maybeSingle();
      if (!qui?.id || qui.canal_paie !== "ruul") return PAGE("Link not valid", "This link is not valid.");
      if (url.searchParams.get("confirme") !== "1") {
        const oui = `${URL_FONCTION}?upwork=${upwork}&confirme=1`;
        return PAGE("Get paid on Upwork?",
          `We'll pay you through Upwork instead of Ruul. You'll receive an Upwork invitation; your posts don't change.<br><br><a href="${oui}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">I want to be paid on Upwork</a>`);
      }
      const r = await passerUpwork(supabase, qui.id, "email", null);
      if (!r.ok) return PAGE("Something went wrong", "Please try again later, or click Help on your dashboard.");
      return PAGE("Done", r.lien_attendu
        ? "We'll pay you on Upwork. Please send us the link to your Upwork profile: click Help on your dashboard and paste it there."
        : "We'll pay you on Upwork. You'll receive an Upwork invitation soon.");
    }
    if (stop) {
      if (!JETON.test(stop)) return PAGE("Link not valid", "This link is not valid.");
      const { data, error } = await supabase.rpc("ruul_stop_jeton", { p_jeton: stop, p_source: "email" });
      if (error) return PAGE("Something went wrong", "Please try again later.");
      if (data !== true) return PAGE("Link not valid", "This link is not valid.");
      return PAGE("You're unsubscribed", "You won't receive any more reminders from Sophia.");
    }
    return json({ ok: false, error: "paramètre manquant" }, 400);
  }

  const refus = await assertAuthorised(request);
  if (refus) return refus;
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "corps JSON requis" }, 400);
  }
  try {
    if (body?.action === "envoyer") return json(await envoyer(supabase));
    // 2/12 (Max) : l'annonce du rythme Ruul (minimum 50 €) : pop-up + email, dans la langue du posteur, une fois.
    if (body?.action === "rythme_annonce") {
      return json(body?.whatsapp === true
        ? await rythmeAnnonceWhatsApp(supabase, body?.confirmer === true)
        : await rythmeAnnonce(supabase, body?.confirmer === true, body?.email !== false));
    }
    // 05/12 (Max) : au moins 1 h entre deux posts d'un même compte : pop-up + email, dans la langue du posteur, une fois.
    if (body?.action === "espacement_annonce") {
      return json(await espacementAnnonce(supabase, body?.confirmer === true, body?.email !== false, Number(body?.jours) || 7));
    }
    if (body?.action === "candidatures") return json(await candidatures(supabase));
    // 0688 : le parcours Ruul (toutes les heures) ; l'aperçu de ses emails pour un posteur (rien n'est envoyé).
    // 03/12 : plateforme « ruul » ou « mellow » (le parcours Mellow) ; sans plateforme (le cron) : les deux, Mellow
    // éteint tant que reglages.mellow_parcours n'est pas « on ». simuler: true n'envoie ni n'écrit rien.
    if (body?.action === "parcours") return json(await parcoursTous(supabase, body?.forcer === true, body?.simuler === true, body?.plateforme));
    if (body?.action === "parcours_apercu") {
      return json(await parcoursApercu(supabase, String(body?.poster_id ?? ""), body?.v2 === true, body?.plateforme === "mellow" ? "mellow" : "ruul"));
    }
    // 13/11 : l'email de rattrapage d'une cohorte (aperçu, puis envoi seulement avec confirmer: true).
    if (body?.action === "rattrapage") return json(await rattrapage(supabase, body));
    // 13/11 : le rattrapage des emails perdus (Brevo) : le plan, puis l'envoi seulement avec confirmer: true.
    if (body?.action === "perdus") return json(await perdus(supabase, body));
    // 13/11 (Max) : une relance Ruul ponctuelle à une cohorte (« Invited » pas prêts) : la liste, puis l'envoi avec confirmer: true.
    if (body?.action === "relance_ruul") return json(await relanceRuul(supabase, body));
    // 30/11 (Max) : la relance groupée d'une cohorte (jamais connecté, warm-up pas lancé, Ruul pas READY) : un seul
    // message par personne (email + WhatsApp si accord). Simulation sans confirmer: true ; envoi avec confirmer: true.
    if (body?.action === "relance_cohorte") return json(await relanceCohorte(supabase, body));
    // 0592 : « dimanche » (ancien nom de la tâche) et « soir » : la liste de tous les soirs.
    // 18/11 (Max) : relance « finir son installation Ruul » (KYC, banque, inscription) : email + dashboard + Slack,
    // dans la langue du posteur ; jeudi et samedi (cron), ou maintenant avec forcer: true ; simuler: true n'envoie rien.
    if (body?.action === "kyc_relances") return json(await kycRelances(supabase, body?.forcer === true, body?.simuler === true));
    // 21/11 (Max) : renvoyer une fois la relance KYC revenue, à la vraie adresse (liste d'abord ; envoi avec confirmer: true).
    // 21/11 (Max, point 5) : un message « absent / malade / en voyage » d'un posteur Ruul → l'absence est créée (cron).
    if (body?.action === "absences_messages") return json(await absencesMessages(supabase, body?.simuler === true));
    // 21/11 (Max, point 7) : mécanismes appelés par le bot du support.
    if (body?.action === "passer_upwork") return json(await passerUpwork(supabase, String(body?.poster_id ?? ""), String(body?.source ?? "help"), body?.upwork_url ? String(body.upwork_url) : null));
    if (body?.action === "identite_refusee") return json(await identiteRefusee(supabase, String(body?.poster_id ?? ""), body?.simuler === true));
    if (body?.action === "nouvelle_invitation") return json(await nouvelleInvitation(supabase, String(body?.poster_id ?? "")));
    // 21/11 (Max, point 9 B) : une relance de signature en plus des J+1/J+3/J+6, une seule fois (liste d'abord).
    if (body?.action === "relance_signature_unique") return json(await relanceSignatureUnique(supabase, body?.confirmer === true));
    // 21/11 (Max, point 9 A) : la relance « posts » une seule fois (email + bandeau, texte du point 2) ; liste d'abord.
    if (body?.action === "relance_posts_unique") return json(await relancePostsUnique(supabase, String(body?.lundi ?? ""), body?.confirmer === true));
    if (body?.action === "kyc_renvoi") return json(await kycRenvoi(supabase, body?.confirmer === true));
    // 23/11 (Max) : le rappel aux « reportés » d'un lot (pas encore READY chez Ruul) : email à l'adresse Ruul + Slack ;
    // liste d'abord, envoi avec confirmer: true ; « relance » (cron du jeudi) : seulement ceux encore pas READY.
    if (body?.action === "rappel_reportes") {
      return json(await rappelReportes(supabase, typeof body?.semaine === "string" ? body.semaine : null, body?.confirmer === true, body?.relance === true));
    }
    // 21/11 (Max) : bloqué sur Ruul depuis 7 jours malgré le support : on propose Upwork (une fois).
    if (body?.action === "upwork_7j") return json(await proposerUpwork7j(supabase, body?.simuler === true));
    // 19/11 (Max) : la relance KYC qui n'est pas arrivée par email (depuis une date) passe en bandeau sur le dashboard.
    if (body?.action === "kyc_bandeaux") return json(await kycBandeaux(supabase, String(body?.depuis ?? ""), body?.simuler === true));
    // 19/11 : SPF, DKIM et DMARC des domaines d'envoi (lecture seule, rien n'est changé).
    if (body?.action === "dns_email") return json(await dnsEmail());
    if (body?.action === "dimanche" || body?.action === "soir") return json(await listeSoir(supabase, body?.forcer === true));
    return json({ ok: false, error: "action inconnue" }, 400);
  } catch (e) {
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});

interface Profil {
  id: string;
  prenom: string | null;
  ruul_email: string | null;
  ruul_statut: string | null;
  ruul_ajoute_at: string | null;
  ruul_relances: number | null;
  relances_stop_at: string | null;
  ruul_jeton: string | null;
  slack_user_id: string | null;
  ruul_compte: string | null;
  ruul_email_a_at: string | null;
  ruul_email_b_at: string | null;
}

async function textes(supabase: Supabase): Promise<Record<string, string>> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "ruul_textes").maybeSingle();
  return (data?.valeur ?? {}) as Record<string, string>;
}

/** 0681 : les textes des emails A et B (réglage ruul_textes_ab, modifiable). */
async function textesAB(supabase: Supabase): Promise<{ a_objet: string; a_texte: string; b_objet: string; b_texte: string; bouton: string }> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "ruul_textes_ab").maybeSingle();
  const v = (data?.valeur ?? {}) as Record<string, string>;
  return {
    a_objet: v.a_objet ?? "Action needed: set up Ruul so we can pay you",
    a_texte: v.a_texte ?? "",
    b_objet: v.b_objet ?? "You're connected on Ruul: one last check to get paid",
    b_texte: v.b_texte ?? "",
    bouton: v.bouton ?? "It's done",
  };
}

/** Un email par le site (vik-studios-creators.com ; expéditeur noreply@sophia-culture.com). */
// 13/11 : par l'envoi suivi (journal emails_envois, file de réessai si Brevo refuse ou n'a plus de crédit).
// 19/11 (Max) : jamais à l'adresse de connexion (@sophia.com) : ce n'est pas une vraie boîte (refus 550 5.4.1).
function envoyerEmail(to: string, objet: string, html: string, texte: string, stop: string, tags: string[]): Promise<ResultatEnvoi> {
  if (adresseDeConnexion(to)) return Promise.resolve({ ok: false, erreur: ADRESSE_CONNEXION });
  return envoyerSuivi({ to, objet, html, texte, stop, tags });
}

/** 20/11 (Max) : la langue des emails d'un posteur (pays de son compte, sinon de sa candidature ; 0787). */
const languesPosteurs = new Map<string, string>();
async function langueDuPosteur(supabase: Supabase, posterId: string | null | undefined): Promise<string> {
  if (!posterId) return "en";
  const deja = languesPosteurs.get(posterId);
  if (deja) return deja;
  const { data } = await supabase.rpc("email_langue_poster", { p_poster: posterId });
  const l = normaliserLangue(typeof data === "string" ? data : "en");
  languesPosteurs.set(posterId, l);
  return l;
}

/**
 * 20/11 (Max) : un email Ruul au posteur, dans la langue de son pays. Le texte anglais est traduit (une fois par
 * langue et par texte, puis réutilisé) avec le pied (phrase Help, signature, lien d'arrêt) ; le nom, le mot de
 * passe, les liens, les emails, les @ et les montants restent exacts. Traduction impossible : l'anglais, comme avant.
 */
// 30/11 : `trad` (le cache des traductions) : un client en lecture seule pour une simulation (rien n'est écrit).
async function emailTraduit(supabase: Supabase, posterId: string | null | undefined, e: EmailRuul, secrets: (string | null | undefined)[] = [],
  trad: Supabase = supabase): Promise<{ objet: string; html: string; texte: string }> {
  const langue = await langueDuPosteur(supabase, posterId);
  if (!langueTraduite(langue)) return { objet: e.objet, ...rendreEmailRuul(e) };
  const s = secrets.filter((x): x is string => typeof x === "string");
  // Un bouton dont le nom est cité dans le texte garde son nom anglais (le texte le cite tel quel).
  const boutonCite = !!e.bouton && e.corps.includes(e.bouton.texte);
  const [{ champs: t }, { champs: pied }] = await Promise.all([
    traduireChamps(trad, langue, { objet: e.objet, corps: e.corps, bouton: e.bouton && !boutonCite ? e.bouton.texte : null }, s),
    traduireChamps(trad, langue, { ...PIED_EN }),
  ]);
  const r = rendreEmailRuul({
    ...e, objet: t.objet, corps: t.corps, bouton: e.bouton ? { texte: t.bouton ?? e.bouton.texte, lien: e.bouton.lien } : e.bouton,
    langue, pied, aideDansTexte: e.sansPied || aideDejaDite(e.corps),
  });
  return { objet: t.objet, ...r };
}

/** Le bandeau de relance Ruul en haut du dashboard (le plus récent seulement, tant que Ruul n'est pas prêt). */
async function bandeauRelance(supabase: Supabase, posterId: string, jour: string, texteEn: string, texte: string, langue: string | null): Promise<string | null> {
  const { error } = await supabase.rpc("texte_poster_ecrire", {
    p_poster: posterId, p_cle: `relance_ruul:${jour}`, p_en: texteEn, p_texte: texte, p_langue: langue ?? "en",
  });
  return error ? error.message : null;
}

async function envoyer(supabase: Supabase) {
  if (await bloquer(supabase, { fonction: "ruul", action: "envoyer" })) return { ok: false, error: PAUSE };
  const t = await textes(supabase);
  const bilan: Record<string, unknown>[] = [];

  // 1. L'invitation Ruul et ses relances (0591 : interrupteur ruul_invitation_email).
  const inviter = await interrupteur(supabase, "ruul_invitation_email");
  const { data: invites, error } = await supabase
    .from("profiles")
    .select("id, prenom, ruul_email, ruul_statut, ruul_ajoute_at, ruul_relances, relances_stop_at, ruul_jeton, slack_user_id, ruul_compte, ruul_email_a_at, ruul_email_b_at")
    .eq("canal_paie", "ruul").eq("ruul_statut", "invite").eq("is_active", true).is("relances_stop_at", null).is("ruul_retire_at", null);
  if (error) throw error;
  // 0681 (Agent Ruul) : l'email A (« Invited » dans Ruul) ou B (« Active »), une seule fois chacun,
  // seulement quand Max a mis ruul_emails_ab sur on. L'email A remplace l'ancienne invitation.
  // 13/11 (Réparer Ruul) : en v2, A et B partent par le moteur du parcours (un seul système).
  const emailsAB = await interrupteur(supabase, "ruul_emails_ab") && await reglageTexte(supabase, "ruul_emails_v2") !== "on";
  const ab = await textesAB(supabase);
  for (const p of (invites ?? []) as Profil[]) {
    const quel = emailAB({ compte: p.ruul_compte, a_at: p.ruul_email_a_at, b_at: p.ruul_email_b_at, statut: p.ruul_statut, stop_at: p.relances_stop_at });
    if (!quel) continue;
    if (!emailsAB || !p.ruul_email || !p.ruul_jeton) continue;
    const v = { prenom: (p.prenom ?? "").trim() || "there", email: p.ruul_email };
    const objet = remplirRuul(quel === "A" ? ab.a_objet : ab.b_objet, v);
    const corps = remplirRuul(quel === "A" ? ab.a_texte : ab.b_texte, v);
    if (!corps.trim()) continue;
    const lienStop = `${URL_FONCTION}?stop=${p.ruul_jeton}`;
    const e = await emailTraduit(supabase, p.id, { objet, corps, bouton: { texte: ab.bouton, lien: `${URL_FONCTION}?pret=${p.ruul_jeton}` }, lienStop }, [p.prenom]);
    const r = await envoyerEmail(p.ruul_email, e.objet, e.html, e.texte, lienStop, ["ruul", quel === "A" ? "email_a" : "email_b"]);
    if (r.ok) {
      const maintenant = new Date().toISOString();
      // Après A : les relances J+1, J+3 comptent depuis l'email A. Après B : pas de relance d'invitation.
      await supabase.from("profiles").update(quel === "A"
        ? { ruul_email_a_at: maintenant, ruul_relances: 1, ruul_relance_at: maintenant }
        : { ruul_email_b_at: maintenant, ruul_relances: Math.max(3, p.ruul_relances ?? 0), ruul_relance_at: maintenant }).eq("id", p.id);
    }
    bilan.push({ poster: p.id, etape: quel === "A" ? "email_a" : "email_b", ok: r.ok, canaux: r.ok ? ["email"] : [], erreur: r.erreur });
  }
  // 0688 : le parcours Ruul sur on remplace les anciennes relances d'invitation (rien n'est supprimé).
  const parcoursOn = await reglageTexte(supabase, "ruul_parcours") === "on";
  for (const p of (inviter && !parcoursOn ? invites ?? [] : []) as Profil[]) {
    // 0681 : pas de statut lu dans Ruul → rien ; l'invitation est l'email A ci-dessus.
    if (!p.ruul_compte) continue;
    const depuis = p.ruul_email_b_at ?? p.ruul_email_a_at;
    if (!depuis) continue;
    const etape = prochaineEtapeRuul({ statut: p.ruul_statut, ajoute_at: depuis, relances: p.ruul_relances ?? 0, stop_at: p.relances_stop_at });
    if (!etape || etape === "invite" || !p.ruul_jeton) continue;
    const prochain = { relances: (p.ruul_relances ?? 0) + 1, ruul_relance_at: new Date().toISOString() };
    if (etape === "problems") {
      await supabase.rpc("probleme_ajouter", {
        p_type: "ruul_invite", p_ref: `${p.id}:${p.ruul_ajoute_at}`, p_poster: p.id, p_contrat: null, p_categorie: "paie",
        p_resume: "Ruul : compte pas prêt après 5 jours",
        p_texte: `Invité sur Ruul (${p.ruul_email ?? "email ?"}) il y a 5 jours, toujours pas « It's done ». Sans compte Ruul prêt, sa paie est reportée.`,
        p_at: new Date().toISOString(), p_lien: null, p_canal: "os", p_par: null,
      });
      await supabase.from("profiles").update({ ruul_relances: prochain.relances, ruul_relance_at: prochain.ruul_relance_at }).eq("id", p.id);
      bilan.push({ poster: p.id, etape, ok: true });
      continue;
    }
    const v = { prenom: (p.prenom ?? "").trim() || "there", email: p.ruul_email ?? "" };
    const objet = remplirRuul(t.relance_objet ?? "Reminder: your Ruul account", v);
    const corps = remplirRuul(t.relance_texte ?? "", v);
    const lienPret = `${URL_FONCTION}?pret=${p.ruul_jeton}`;
    const lienStop = `${URL_FONCTION}?stop=${p.ruul_jeton}`;
    const bouton = { texte: t.invite_bouton ?? "It's done", lien: lienPret };
    let ok = false;
    let erreur: string | null = null;
    const canaux: string[] = [];
    // Sur Slack : message Slack (avec le lien) ; sinon email. J+3 : email aussi, en secours.
    if (p.slack_user_id) {
      const s = await ecrireAuPosteur(supabase, p.id, `${corps}\n\n${bouton.texte}: ${lienPret}`);
      ok = s.statut === "envoye";
      if (ok) canaux.push("slack");
      else erreur = "erreur" in s ? String(s.erreur) : s.statut;
    }
    if ((!ok || etape === "relance3") && p.ruul_email) {
      const e = await emailTraduit(supabase, p.id, { objet, corps, bouton, lienStop }, [p.prenom]);
      const r = await envoyerEmail(p.ruul_email, e.objet, e.html, e.texte, lienStop, ["ruul", etape]);
      if (r.ok) {
        ok = true;
        canaux.push("email");
      } else erreur = r.erreur;
    }
    if (ok) await supabase.from("profiles").update({ ruul_relances: prochain.relances, ruul_relance_at: prochain.ruul_relance_at }).eq("id", p.id);
    bilan.push({ poster: p.id, etape, ok, canaux, erreur: ok ? null : erreur });
  }

  // 2. « You received X $ » après « Payé sur Ruul » (une fois par posteur et par lot).
  const { data: payes, error: errPayes } = await supabase
    .from("ruul_paiements")
    .select("id, poster_id, semaine, montant, lot_id, profiles!inner(prenom, ruul_email, relances_stop_at, ruul_jeton, slack_user_id)")
    .eq("message_statut", "a_envoyer");
  if (errPayes) throw errPayes;
  // deno-lint-ignore no-explicit-any
  const parPosteur = new Map<string, any[]>();
  for (const l of payes ?? []) parPosteur.set(`${l.poster_id}:${l.lot_id}`, [...(parPosteur.get(`${l.poster_id}:${l.lot_id}`) ?? []), l]);
  for (const lignes of parPosteur.values()) {
    const p = lignes[0].profiles as { prenom: string | null; ruul_email: string | null; relances_stop_at: string | null; ruul_jeton: string | null; slack_user_id: string | null };
    const ids = lignes.map((l) => l.id);
    // 0684 (Max) : l'email de paie de sa dernière semaine part même après un STOP.
    const montant = lignes.reduce((s, l) => s + Number(l.montant), 0);
    const semaines = lignes.map((l) => semaineCourte(String(l.semaine))).join(" and ");
    // 21/11 (Max) : le lot part le lundi ; Ruul attend la validation bancaire : l'argent arrive en 1 à 2 jours ouvrés.
    const derniere = lignes.map((l) => String(l.semaine)).sort().at(-1)!;
    const mercredi = new Date(`${derniere}T12:00:00Z`);
    mercredi.setUTCDate(mercredi.getUTCDate() + 9);
    const v = {
      prenom: (p.prenom ?? "").trim() || "there", montant: Number.isInteger(montant) ? montant : montant.toFixed(2), semaine: semaines,
      mercredi: mercredi.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }),
    };
    const texte = remplirRuul(t.paye_texte ?? PAYE_TEXTE_DEFAUT, v);
    let ok = false;
    let erreur: string | null = null;
    if (p.slack_user_id) {
      const s = await ecrireAuPosteur(supabase, lignes[0].poster_id, texte, fetch, undefined, { malgreStop: "paie" });
      ok = s.statut === "envoye";
      if (!ok) erreur = "erreur" in s ? String(s.erreur) : s.statut;
    }
    if (!ok && p.ruul_email && p.ruul_jeton) {
      const objet = remplirRuul(t.paye_objet ?? "Your payment of ${montant} is on its way", v);
      const lienStop = `${URL_FONCTION}?stop=${p.ruul_jeton}`;
      const e = await emailTraduit(supabase, lignes[0].poster_id, { objet, corps: texte, bouton: null, lienStop }, [p.prenom]);
      const r = await envoyerEmail(p.ruul_email, e.objet, e.html, e.texte, lienStop, ["ruul", "paye"]);
      ok = r.ok;
      erreur = r.erreur;
    }
    await supabase.from("ruul_paiements").update({ message_statut: ok ? "envoye" : "erreur", message_at: new Date().toISOString() }).in("id", ids);
    bilan.push({ poster: lignes[0].poster_id, etape: "paye", ok, erreur: ok ? null : erreur });
  }
  // 3. 0579 : les messages de l'OS par email (bloqués faute de canal, ou Slack sans réaction en 48 h).
  if (await interrupteur(supabase, "ruul_relais_email")) {
    const { error: errPrep } = await supabase.rpc("ruul_relais_preparer");
    if (errPrep) throw errPrep;
    const { data: relais } = await supabase.from("ruul_relais")
      .select("id, poster_id, source, texte, profiles!inner(prenom, ruul_email, relances_stop_at, ruul_jeton)")
      .eq("statut", "a_envoyer").order("created_at").limit(50);
    for (const r of relais ?? []) {
      const p = r.profiles as unknown as { prenom: string | null; ruul_email: string | null; relances_stop_at: string | null; ruul_jeton: string | null };
      if (p.relances_stop_at || !p.ruul_email || !p.ruul_jeton) {
        await supabase.from("ruul_relais").update({ statut: "stop" }).eq("id", r.id);
        continue;
      }
      const corps = texteSansSlack(String(r.texte ?? ""));
      const objet = "A message from the Vik Studios team";
      const lienStop = `${URL_FONCTION}?stop=${p.ruul_jeton}`;
      const e = await emailTraduit(supabase, r.poster_id, { objet, corps, bouton: null, lienStop }, [p.prenom]);
      const envoi = await envoyerEmail(p.ruul_email, e.objet, e.html, e.texte, lienStop, ["ruul", `relais-${r.source}`]);
      await supabase.from("ruul_relais").update({
        statut: envoi.ok ? "envoye" : "erreur", erreur: envoi.erreur, envoye_at: envoi.ok ? new Date().toISOString() : null,
      }).eq("id", r.id);
      bilan.push({ poster: r.poster_id, etape: `relais_${r.source}`, ok: envoi.ok, erreur: envoi.erreur });
    }
  }
  // 4. 0590 : le site est prévenu des emails Ruul saisis sur le dashboard (5 essais au plus).
  const { data: syncs } = await supabase.from("ruul_site_sync")
    .select("id, poster_id, action, payload, tentatives").eq("statut", "a_envoyer").order("cree_at").limit(50);
  for (const s of syncs ?? []) {
    const r = await appelSite("POST", { action: s.action, ...(s.payload as Record<string, unknown>) });
    const tentatives = (s.tentatives ?? 0) + 1;
    await supabase.from("ruul_site_sync").update({
      statut: r.ok ? "envoye" : tentatives >= SYNC_ESSAIS ? "erreur" : "a_envoyer",
      tentatives, erreur: r.erreur, envoye_at: r.ok ? new Date().toISOString() : null,
    }).eq("id", s.id);
    bilan.push({ poster: s.poster_id, etape: `site_${s.action}`, ok: r.ok, erreur: r.erreur });
  }
  // 4 bis. 0749 : un posteur Ruul qui n'est plus dans le workspace Slack (compte désactivé, « cant_invite ») reçoit
  // une fois le lien d'invitation ; ses salons passent « en attente qu'il rejoigne » et repartent quand il est relié.
  const { data: aInviter } = await supabase.rpc("ruul_slack_a_inviter");
  if ((aInviter ?? []).length) {
    const lien = await lienSlackInvitation(supabase);
    // 25/11 : un posteur de Join dont Join fait les rappels : Slack est une étape de la checklist de Join.
    const join = await voixJoin(supabase);
    for (const p of (aInviter ?? []) as { poster_id: string; prenom: string | null; email: string | null; langue: string | null }[]) {
      if (join.has(p.poster_id)) continue;
      const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", p.poster_id).maybeSingle();
      if (!p.email || !pr?.ruul_jeton) continue;
      const base = `To get the posting tips, answers and updates from the team, please join our Slack workspace with this link: ${lien} (use the same email as your dashboard).`;
      // 20/11 : l'email part de l'anglais, traduit dans la langue de son pays (emailTraduit).
      const lienStop = `${URL_FONCTION}?stop=${pr.ruul_jeton}`;
      const prenom = (p.prenom ?? "").trim();
      const e = await emailTraduit(supabase, p.poster_id, { objet: "Join the Vik Studios Slack", corps: avecPiedHelp(`${prenom ? `Hi ${prenom},\n\n` : ""}${base}`), bouton: { texte: "Join Slack", lien }, lienStop }, [prenom]);
      const r = await envoyerEmail(p.email, e.objet, e.html, e.texte, lienStop, ["ruul", "slack_invitation"]);
      if (r.ok) await supabase.rpc("ruul_slack_invitation_noter", { p_poster: p.poster_id });
      bilan.push({ poster: p.poster_id, etape: "slack_invitation", ok: r.ok, erreur: r.erreur });
    }
  }
  // 5. 0590 : l'email Ruul manquant, J+1, J+3, vendredi avant la 1re paie (interrupteur ruul_email_relances).
  if (!parcoursOn && await interrupteur(supabase, "ruul_email_relances")) {
    const { data: dues, error: errDues } = await supabase.rpc("ruul_email_relances_dues");
    if (errDues) throw errDues;
    for (const d of (dues ?? []) as RelanceEmailRuul[]) {
      const prenom = (d.prenom ?? "").trim() || "there";
      const canaux: string[] = [];
      let erreur: string | null = null;
      const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", d.poster_id).maybeSingle();
      if (d.email && pr?.ruul_jeton) {
        const lienStop = `${URL_FONCTION}?stop=${pr.ruul_jeton}`;
        const objet = t.email_ruul_objet ?? EMAIL_RUUL_OBJET;
        const corps = avecPiedHelp(remplirRuul(t.email_ruul_texte ?? EMAIL_RUUL_TEXTE, { prenom }));
        const e = await emailTraduit(supabase, d.poster_id, { objet, corps, bouton: { texte: "Open my dashboard", lien: URL_DASHBOARD }, lienStop }, [prenom]);
        const r = await envoyerEmail(d.email, e.objet, e.html, e.texte, lienStop, ["ruul", `email_ruul_${d.etape}`]);
        if (r.ok) canaux.push("email");
        else erreur = r.erreur;
      }
      if (d.slack_user_id) {
        const s = await ecrireAuPosteur(supabase, d.poster_id, avecPiedHelp(remplirRuul(t.email_ruul_slack ?? EMAIL_RUUL_SLACK, { prenom })));
        if (s.statut === "envoye") canaux.push("slack");
        else if (!slackEnPause(s)) erreur = erreur ?? ("erreur" in s ? String(s.erreur) : s.statut);
      }
      // Une ligne par étape, même en échec : jamais deux fois la même relance.
      await supabase.from("ruul_email_relances").upsert({ poster_id: d.poster_id, etape: d.etape, canaux, erreur: canaux.length ? null : erreur ?? "aucun canal" });
      bilan.push({ poster: d.poster_id, etape: `email_ruul_${d.etape}`, ok: canaux.length > 0, erreur: canaux.length ? null : erreur });
    }
  }
  return { ok: true, envoyes: bilan.filter((b) => b.ok).length, echecs: bilan.filter((b) => !b.ok).length, bilan };
}

interface RelanceKyc {
  poster_id: string;
  prenom: string | null;
  email: string | null;
  ruul_email: string | null;
  langue: string | null;
  slack_user_id: string | null;
  manque: string;
  etape: string;
}

/** Traduit (une fois par langue et par cas) un texte de base anglais ; l'anglais si la traduction échoue. */
async function traduireRuul(texte: string, langue: string | null, cache: Map<string, string>): Promise<string> {
  const l = (langue ?? "en").toLowerCase();
  if (!l || l.startsWith("en")) return texte;
  const cle = `${l}:${texte}`;
  const deja = cache.get(cle);
  if (deja) return deja;
  let sortie = texte;
  try {
    const r = (await generateTextFast(
      `Translate this message into the language whose ISO code is "${l}". Keep "app.ruul.io", "{EMAIL}", "Ruul" and the button name "It's done" exactly as they are. ` +
        `Same meaning, natural and short, nothing added. Reply with the translation only.\n\n${texte}`,
    )).trim().replace(/^["«“]+|["»”]+$/g, "");
    // Une traduction qui a perdu l'email ou le nom du bouton n'est pas gardée.
    if (r && r.length < texte.length * 3 && (!texte.includes("{EMAIL}") || r.includes("{EMAIL}"))) sortie = r;
  } catch { /* l'anglais */ }
  cache.set(cle, sortie);
  return sortie;
}

/**
 * 21/11 (Max) : un posteur Ruul toujours pas prêt 7 jours après avoir écrit au support pour un problème Ruul (ruul_bloques_7j) :
 * on lui propose Upwork par email (dans sa langue), son lien de profil est attendu (exception Upwork), une seule fois.
 */
async function proposerUpwork7j(supabase: Supabase, simuler: boolean) {
  const { data, error } = await supabase.rpc("ruul_bloques_7j");
  if (error) throw error;
  const liste = (data ?? []) as { poster_id: string; prenom: string | null }[];
  if (simuler) return { ok: true, simulation: true, n: liste.length };
  const bilan: { poster: string; ok: boolean; erreur: string | null }[] = [];
  for (const d of liste) {
    const { data: adresse } = await supabase.rpc("ruul_adresse_joignable", { p_poster: d.poster_id });
    const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", d.poster_id).maybeSingle();
    let erreur: string | null = null;
    if (typeof adresse === "string" && adresse && pr?.ruul_jeton) {
      const prenom = (d.prenom ?? "").trim();
      const lienStop = `${URL_FONCTION}?stop=${pr.ruul_jeton}`;
      const corps = `${prenom ? `Hi ${prenom},\n\n` : ""}${TEXTES_RUUL.bloque_7j}`;
      const e = await emailTraduit(supabase, d.poster_id, { objet: "We can pay you on Upwork instead", corps, lienStop }, [prenom]);
      const r = await envoyerEmail(adresse, e.objet, e.html, e.texte, lienStop, ["ruul", "upwork_7j"]);
      if (!r.ok) erreur = `email : ${r.erreur}`;
    } else erreur = "email : aucune adresse joignable";
    if (!erreur) await supabase.rpc("upwork_exception_demander", { p_poster: d.poster_id, p_source: "email", p_demande: null });
    await supabase.from("ruul_email_relances").insert({ poster_id: d.poster_id, etape: "upwork_7j", canaux: erreur ? [] : ["email"], erreur });
    bilan.push({ poster: d.poster_id, ok: !erreur, erreur });
  }
  return { ok: true, proposes: bilan.filter((b) => b.ok).length, bilan };
}

async function kycRelances(supabase: Supabase, forcer: boolean, simuler: boolean) {
  const { data, error } = await supabase.rpc("ruul_kyc_relances_dues", { p_jour: null, p_forcer: forcer });
  if (error) throw error;
  // 25/11 : un posteur de Join dont Join fait les rappels ne reçoit ici que l'identité refusée (inscription, pièce
  // d'identité, banque : c'est l'étape « Ruul » de la checklist de Join).
  const join = await voixJoin(supabase);
  const dues = ((data ?? []) as RelanceKyc[]).filter((d) => !join.has(d.poster_id) || d.manque === "identite_refusee");
  return await envoyerRelancesKyc(supabase, dues, simuler);
}

/**
 * 21/11 (Max, point 1) : la dernière relance KYC revenue (login @sophia.com) renvoyée une fois, à la vraie adresse
 * (email Ruul, puis de candidature, puis Upwork). Sans confirmer: true, rien ne part : la liste seulement.
 */
async function kycRenvoi(supabase: Supabase, confirmer: boolean) {
  const { data, error } = await supabase.rpc("ruul_kyc_renvoi_liste");
  if (error) throw error;
  const dues = (data ?? []) as RelanceKyc[];
  if (!confirmer) {
    const parManque: Record<string, string[]> = {};
    for (const d of dues) (parManque[d.manque] ??= []).push((d.prenom ?? "?").trim().split(/\s+/)[0] ?? "?");
    return { ok: true, simulation: true, a_renvoyer: dues.length, par_manque: parManque, consigne: "rien n'est parti : confirmer: true pour envoyer" };
  }
  return await envoyerRelancesKyc(supabase, dues, false);
}

/** Le lundi de la semaine payée par le lot de ce lundi (heure de Paris) : le lundi d'il y a 7 jours (ou plus tard dans la semaine). */
function semaineDuDernierLot(maintenant = new Date()): string {
  const [a, m, j] = new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(maintenant).split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  const iso = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - iso - 7);
  return d.toISOString().slice(0, 10);
}

/**
 * 23/11 (Max) : le rappel aux posteurs « reportés » d'un lot Ruul (statut reporte, pas encore READY chez Ruul), adapté à
 * leur statut Ruul (KYC, moyen de paiement, compte pas créé), avec leur prénom et leur montant. Email à l'adresse Ruul
 * seulement (jamais le login @sophia.com), plus le même texte en DM Slack s'il est relié (DM en pause : pas une erreur).
 * Un posteur passé READY n'est plus relancé (le lot suivant le reprend en rattrapage). Une fois par jour et par posteur.
 */
async function rappelReportes(supabase: Supabase, semaineDemandee: string | null, confirmer: boolean, relance: boolean) {
  const semaine = semaineDemandee && /^\d{4}-\d{2}-\d{2}$/.test(semaineDemandee) ? semaineDemandee : semaineDuDernierLot();
  const { data, error } = await supabase.from("ruul_paiements")
    .select("poster_id, montant, bonus, raison_report, profiles!inner(prenom, ruul_email, ruul_onboarding, ruul_jeton, slack_user_id, canal_paie, relances_stop_at)")
    .eq("semaine", semaine).eq("statut", "reporte").like("raison_report", "%pas encore READY%");
  if (error) throw error;
  type Ligne = { poster_id: string; montant: number | string | null; bonus: number | string | null; raison_report: string | null; profiles: { prenom: string | null; ruul_email: string | null; ruul_onboarding: string | null; ruul_jeton: string | null; slack_user_id: string | null; canal_paie: string | null; relances_stop_at: string | null } };
  const lignes = (data ?? []) as unknown as Ligne[];
  const { data: npc } = await supabase.from("ne_plus_contacter").select("poster_id").in("poster_id", lignes.map((l) => l.poster_id));
  const arretes = new Set((npc ?? []).map((x: { poster_id: string }) => x.poster_id));
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(new Date());
  const etape = `reporte:${semaine}:${jour}`;
  const bilan: { poster: string; prenom: string | null; cas: string | null; montant: number; canaux: string[]; ignore: string | null; erreur: string | null }[] = [];
  for (const l of lignes) {
    const p = l.profiles;
    const montant = Number(l.montant ?? 0) + Number(l.bonus ?? 0);
    const cas = casReporte(p.ruul_onboarding, l.raison_report);
    const base = { poster: l.poster_id, prenom: p.prenom, cas, montant, canaux: [] as string[], erreur: null as string | null };
    const email = (p.ruul_email ?? "").trim();
    let ignore: string | null = null;
    // 03/12 : Ruul ne garde que les posteurs US (canal_paie = 'ruul') ; un posteur passé sur Mellow a ses relances Mellow.
    if (p.canal_paie !== "ruul") ignore = `canal de paie ${p.canal_paie ?? "?"} (plus Ruul)`;
    else if (p.ruul_onboarding === "READY") ignore = "READY : repris dans le lot suivant";
    else if (!cas) ignore = `statut Ruul ${p.ruul_onboarding ?? "?"} : pas un des 3 cas`;
    else if (arretes.has(l.poster_id) || p.relances_stop_at) ignore = "arrêté / STOP";
    else if (!(montant > 0)) ignore = "montant 0";
    else if (!email || adresseDeConnexion(email)) ignore = "pas d'adresse Ruul (jamais le login @sophia.com)";
    if (!ignore && relance) {
      const { count } = await supabase.from("ruul_email_relances").select("poster_id", { count: "exact", head: true })
        .eq("poster_id", l.poster_id).like("etape", `reporte:${semaine}:%`);
      if (!count) ignore = "jamais reçu le premier rappel";
    }
    if (!ignore) {
      const { data: deja } = await supabase.from("ruul_email_relances").select("poster_id").eq("poster_id", l.poster_id).eq("etape", etape).maybeSingle();
      if (deja) ignore = "déjà envoyé aujourd'hui";
    }
    if (ignore || !confirmer) { bilan.push({ ...base, ignore }); continue; }
    const t = texteRappelReporte(cas!, p.prenom, montant, email);
    const lienStop = p.ruul_jeton ? `${URL_FONCTION}?stop=${p.ruul_jeton}` : "";
    const e = await emailTraduit(supabase, l.poster_id, { objet: t.objet, corps: t.corps, bouton: { texte: "Open Ruul", lien: "https://app.ruul.io" }, lienStop, sansPied: cas === "NOT_REGISTERED" }, [p.prenom, email]);
    const r = await envoyerEmail(email, e.objet, e.html, e.texte, lienStop, ["ruul", "rappel_reporte", cas!, semaine, relance ? "jeudi" : "lundi"]);
    if (r.ok) base.canaux.push("email");
    else base.erreur = `email : ${r.erreur}`;
    if (p.slack_user_id) {
      const sl = await ecrireAuPosteur(supabase, l.poster_id, `${t.objet}\n\n${t.corps}`, fetch, undefined, { malgreStop: "paie" });
      if (sl.statut === "envoye") base.canaux.push("slack");
      else if (!slackEnPause(sl)) base.erreur = base.erreur ?? `slack : ${"erreur" in sl ? String(sl.erreur) : sl.statut}`;
      else base.canaux.push("slack_en_pause");
    }
    await supabase.from("ruul_email_relances").upsert({ poster_id: l.poster_id, etape, canaux: base.canaux, erreur: base.erreur });
    bilan.push({ ...base, ignore: null });
  }
  const envoyes = bilan.filter((b) => b.canaux.includes("email")).length;
  return {
    ok: true, semaine, simulation: !confirmer, relance, total: lignes.length,
    a_envoyer: bilan.filter((b) => !b.ignore).length, envoyes,
    slack: bilan.filter((b) => b.canaux.includes("slack")).length, slack_en_pause: bilan.filter((b) => b.canaux.includes("slack_en_pause")).length,
    par_cas: Object.fromEntries(CAS_REPORTES.map((c) => [c, bilan.filter((b) => !b.ignore && b.cas === c).length])),
    lignes: bilan,
  };
}

async function envoyerRelancesKyc(supabase: Supabase, dues: RelanceKyc[], simuler: boolean) {
  const cache = new Map<string, string>();
  const debut = Date.now();
  const bilan: { poster: string; manque: string; canaux: string[]; erreur: string | null }[] = [];
  const parManque: Record<string, number> = {};
  for (const d of dues) {
    parManque[d.manque] = (parManque[d.manque] ?? 0) + 1;
    if (simuler) {
      bilan.push({ poster: d.poster_id, manque: d.manque, canaux: [], erreur: null });
      continue;
    }
    // Arrêt propre avant la limite de la fonction : le passage suivant reprend où on s'est arrêté.
    if (Date.now() - debut > 110_000) break;
    const manque = estManque(d.manque) ? d.manque : "identite";
    // Le gabarit est traduit une fois par langue et par cas ; l'email exact est remis ensuite.
    const texte = (await traduireRuul(texteKyc(manque, "{EMAIL}"), d.langue, cache)).replaceAll("{EMAIL}", d.ruul_email ?? d.email ?? "your email");
    const prenom = (d.prenom ?? "").trim();
    const canaux: string[] = [];
    let erreur: string | null = null;
    // 1. Le dashboard : une info du jour (« Got it » la ferme).
    const jour = d.etape.slice(4);
    const { error: eDash } = await supabase.from("posteur_messages").upsert(
      { poster_id: d.poster_id, type: "info", semaine: jour, texte, visible_de: new Date().toISOString(), expire_at: new Date(Date.now() + 3 * 86_400_000).toISOString() },
      { onConflict: "poster_id,type,semaine", ignoreDuplicates: true },
    );
    if (!eDash) canaux.push("dashboard");
    else erreur = `dashboard : ${eDash.message}`;
    // 2. L'email à sa vraie adresse (0775 : jamais le login @sophia.com, jamais une adresse revenue), avec le lien d'arrêt.
    const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", d.poster_id).maybeSingle();
    let emailParti = false;
    if (d.email && pr?.ruul_jeton) {
      const lienStop = `${URL_FONCTION}?stop=${pr.ruul_jeton}`;
      // 20/11 : l'email part du texte anglais, traduit en entier (pied compris) dans la langue de son pays.
      const corps = avecPiedHelp(`${prenom ? `Hi ${prenom},\n\n` : ""}${texteKyc(manque, d.ruul_email ?? d.email ?? "your email")}`);
      const e = await emailTraduit(supabase, d.poster_id, { objet: OBJET_KYC, corps, bouton: { texte: "Open Ruul", lien: "https://app.ruul.io" }, lienStop }, [prenom]);
      const r = await envoyerEmail(d.email, e.objet, e.html, e.texte, lienStop, ["ruul", "kyc_relance", manque]);
      if (r.ok) { canaux.push("email"); emailParti = true; }
      else erreur = erreur ?? `email : ${r.erreur}`;
    } else if (!d.email) {
      erreur = erreur ?? "email : aucune adresse joignable";
    }
    // 2 bis. 19/11 (Max) : pas d'email possible → la relance en bandeau en haut du dashboard.
    if (!emailParti) {
      const eBandeau = await bandeauRelance(supabase, d.poster_id, jour, texteKyc(manque, d.ruul_email ?? "your email"), texte, d.langue);
      if (!eBandeau) canaux.push("bandeau");
      else erreur = erreur ?? `bandeau : ${eBandeau}`;
    }
    // 3. Le message privé Slack (DM en pause : ce n'est pas une erreur).
    if (d.slack_user_id) {
      const sl = await ecrireAuPosteur(supabase, d.poster_id, avecPiedHelp(texte));
      if (sl.statut === "envoye") canaux.push("slack");
      else if (!slackEnPause(sl)) erreur = erreur ?? `slack : ${"erreur" in sl ? String(sl.erreur) : sl.statut}`;
    }
    // Une ligne par jour, même en échec : jamais deux relances le même jour.
    await supabase.from("ruul_email_relances").upsert({ poster_id: d.poster_id, etape: d.etape, canaux, erreur: canaux.length ? erreur : erreur ?? "aucun canal" });
    bilan.push({ poster: d.poster_id, manque, canaux, erreur });
  }
  const parCanal = (c: string) => bilan.filter((b) => b.canaux.includes(c)).length;
  return {
    ok: true, simulation: simuler, dues: dues.length, traites: bilan.length, reste: dues.length - bilan.length, par_manque: parManque,
    envoyes: { email: parCanal("email"), slack: parCanal("slack"), dashboard: parCanal("dashboard"), bandeau: parCanal("bandeau") },
    sans_canal: bilan.filter((b) => !simuler && !b.canaux.length).length,
    erreurs: bilan.filter((b) => b.erreur).slice(0, 20),
  };
}

/**
 * 21/11 (Max, point 5) : les messages récents des posteurs Ruul (réponses, demandes au support) qui disent une absence
 * (absent, malade, en voyage…) → absences_declarees (source « message ») avec les dates dites ; sans date : le jour du
 * message et le lendemain. Chaque message n'est lu qu'une fois. simuler : rien n'est écrit.
 */
async function absencesMessages(supabase: Supabase, simuler: boolean) {
  const depuis = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const { data, error } = await supabase.rpc("absences_messages_a_lire", { p_depuis: depuis });
  if (error) throw error;
  const liste = (data ?? []) as { ref: string; poster_id: string; texte: string; recu_at: string }[];
  const bilan = { lus: 0, candidats: 0, absences: 0, exemples: [] as { ref: string; debut: string | null; fin: string | null; raison: string | null }[], erreurs: [] as string[] };
  const debut = Date.now();
  for (const m of liste) {
    if (Date.now() - debut > 100_000) break;
    const jour = new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(new Date(m.recu_at));
    bilan.lus++;
    let lu: AbsenceLue | null = { absent: false, debut: null, fin: null, raison: null };
    if (parleAbsence(m.texte)) {
      bilan.candidats++;
      try {
        lu = lireReponseAbsence(await generateTextFast(promptAbsence(m.texte, jour)));
      } catch (e) {
        bilan.erreurs.push(`${m.ref} : ${messageErreur(e)}`);
        continue; // relu au prochain passage
      }
      if (!lu) continue;
    }
    if (simuler) {
      if (lu.absent && bilan.exemples.length < 10) bilan.exemples.push({ ref: m.ref, debut: lu.debut ?? jour, fin: lu.fin, raison: lu.raison });
      continue;
    }
    const { data: cree, error: e } = await supabase.rpc("absence_depuis_message", {
      p_ref: m.ref, p_poster: m.poster_id, p_absent: lu.absent, p_debut: lu.debut, p_fin: lu.fin, p_raison: lu.raison, p_jour: jour,
    });
    if (e) bilan.erreurs.push(`${m.ref} : ${e.message}`);
    else if (cree === true) bilan.absences++;
  }
  return { ok: true, simulation: simuler, ...bilan };
}

/**
 * 2/12 (Max) : l'annonce du rythme de paiement Ruul à chaque posteur Ruul actif : un pop-up (posteur_annonces, reste
 * affiché jusqu'au clic) et un email à son adresse joignable, dans sa langue, avec SON rythme, la date et le montant de
 * SON prochain paiement (ruul_rythme_tableau). Le texte est traduit une fois par langue (repères gardés), puis rempli.
 * Une seule fois par posteur (ruul_rythme_annonces). Sans confirmer: true : un aperçu, rien n'est écrit ni envoyé.
 */
async function rythmeAnnonce(supabase: Supabase, confirmer: boolean, avecEmail: boolean) {
  const { data, error } = await supabase.rpc("ruul_rythme_tableau");
  if (error) throw error;
  const lignes = (data ?? []) as { poster_id: string; nom: string | null; langue: string | null; rythme: number; prochain_paiement: string; montant_prevu: number }[];
  const { data: faits } = await supabase.from("ruul_rythme_annonces").select("poster_id, popup_at, email_at");
  const deja = new Map(((faits ?? []) as { poster_id: string; popup_at: string | null; email_at: string | null }[]).map((f) => [f.poster_id, f]));
  const traductions = new Map<string, { objet: string; corps: string; bouton: string }>();
  const gabarit = async (langue: string) => {
    if (traductions.has(langue)) return traductions.get(langue)!;
    let t = { ...ANNONCE_RYTHME_EN, bouton: "Open my dashboard" };
    if (langueTraduite(langue)) {
      try {
        const { champs } = await traduireChamps(supabase, langue, { ...ANNONCE_RYTHME_EN, bouton: "Open my dashboard" }, [...REPERES_RYTHME]);
        if (champs.objet && champs.corps && reperesIntacts(champs.corps)) t = { objet: champs.objet, corps: champs.corps, bouton: champs.bouton || t.bouton };
      } catch { /* l'anglais */ }
    }
    traductions.set(langue, t);
    return t;
  };
  const reste = lignes.filter((l) => !deja.get(l.poster_id)?.popup_at || (avecEmail && !deja.get(l.poster_id)?.email_at));
  if (!confirmer) {
    const ex = reste[0];
    const langue = normaliserLangue(ex?.langue ?? "en");
    const t = ex ? await gabarit(langue) : null;
    return {
      ok: true, simulation: true, posteurs: lignes.length, a_prevenir: reste.length,
      exemple: ex && t ? { langue, objet: t.objet, texte: remplirRythme(t.corps, { prenom: ex.nom, semaines: ex.rythme, date: ex.prochain_paiement, montant: Number(ex.montant_prevu), langue }) } : null,
      consigne: "rien n'est parti : confirmer: true pour envoyer",
    };
  }
  const bilan = { popups: 0, emails: 0, sans_email: 0, erreurs: [] as string[], reste: 0 };
  const debut = Date.now();
  for (const l of reste) {
    if (Date.now() - debut > 110_000) { bilan.reste = reste.length - bilan.popups; break; }
    const langue = normaliserLangue(l.langue ?? "en");
    const t = await gabarit(langue);
    const v = { prenom: l.nom, semaines: l.rythme, date: l.prochain_paiement, montant: Number(l.montant_prevu), langue };
    const texte = remplirRythme(t.corps, v);
    const etat = deja.get(l.poster_id);
    const maj: Record<string, unknown> = { poster_id: l.poster_id, langue, prochain_paiement: l.prochain_paiement, montant: l.montant_prevu, rythme: l.rythme };
    if (!etat?.popup_at) {
      const { error: e } = await supabase.from("posteur_annonces").upsert({ poster_id: l.poster_id, cle: "ruul_rythme:2026-12", texte }, { onConflict: "poster_id,cle", ignoreDuplicates: true });
      if (e) bilan.erreurs.push(`${l.poster_id} : pop-up ${e.message}`);
      else { maj.popup_at = new Date().toISOString(); bilan.popups++; }
    }
    if (avecEmail && !etat?.email_at) {
      const { data: adresse } = await supabase.rpc("ruul_adresse_joignable", { p_poster: l.poster_id });
      const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", l.poster_id).maybeSingle();
      if (typeof adresse === "string" && adresse && pr?.ruul_jeton) {
        const lienStop = `${URL_FONCTION}?stop=${pr.ruul_jeton}`;
        const pied = langueTraduite(langue) ? (await traduireChamps(supabase, langue, { ...PIED_EN })).champs : undefined;
        const e = rendreEmailRuul({ objet: t.objet, corps: sansGras(texte), lienStop, langue, pied, bouton: { texte: t.bouton, lien: URL_DASHBOARD } });
        const r = await envoyerEmail(adresse, t.objet, e.html, e.texte, lienStop, ["ruul", "rythme_annonce"]);
        if (r.ok) { maj.email_at = new Date().toISOString(); bilan.emails++; } else bilan.erreurs.push(`${l.poster_id} : email ${r.erreur}`);
      } else bilan.sans_email++;
    }
    const { error: e2 } = await supabase.from("ruul_rythme_annonces").upsert(maj, { onConflict: "poster_id" });
    if (e2) bilan.erreurs.push(`${l.poster_id} : suivi ${e2.message}`);
  }
  return { ok: true, posteurs: lignes.length, ...bilan };
}

/**
 * 05/12 (Max) : aux posteurs qui ont publié deux posts à moins d'une heure d'écart sur un même compte (espacement_cibles :
 * heure réelle lue dans l'identifiant TikTok, posteurs actifs et joignables, hors tests) : un pop-up (posteur_annonces)
 * et un email à son adresse joignable, dans sa langue. Une seule fois par posteur (espacement_annonces). Sans
 * confirmer: true : un aperçu (nombre par langue, exemple anglais), rien n'est écrit ni envoyé.
 */
async function espacementAnnonce(supabase: Supabase, confirmer: boolean, avecEmail: boolean, jours: number) {
  const { data, error } = await supabase.rpc("espacement_cibles", { p_jours: jours });
  if (error) throw error;
  const lignes = (data ?? []) as { poster_id: string; prenom: string | null; langue: string | null; paires: number; ecart_min_minutes: number }[];
  const { data: faits } = await supabase.from("espacement_annonces").select("poster_id, popup_at, email_at");
  const deja = new Map(((faits ?? []) as { poster_id: string; popup_at: string | null; email_at: string | null }[]).map((f) => [f.poster_id, f]));
  const traductions = new Map<string, { objet: string; corps: string; bouton: string }>();
  const gabarit = async (langue: string) => {
    if (traductions.has(langue)) return traductions.get(langue)!;
    let t = { ...ANNONCE_ESPACEMENT_EN, bouton: "Open my dashboard" };
    if (langueTraduite(langue)) {
      try {
        const { champs } = await traduireChamps(supabase, langue, { ...ANNONCE_ESPACEMENT_EN, bouton: "Open my dashboard" }, ["{prenom}"]);
        if (champs.objet && champs.corps && repereIntact(champs.corps)) t = { objet: champs.objet, corps: champs.corps, bouton: champs.bouton || t.bouton };
      } catch { /* l'anglais */ }
    }
    traductions.set(langue, t);
    return t;
  };
  const reste = lignes.filter((l) => !deja.get(l.poster_id)?.popup_at || (avecEmail && !deja.get(l.poster_id)?.email_at));
  if (!confirmer) {
    const parLangue: Record<string, number> = {};
    for (const l of reste) { const k = normaliserLangue(l.langue ?? "en"); parLangue[k] = (parLangue[k] ?? 0) + 1; }
    const t = await gabarit("en");
    return {
      ok: true, simulation: true, jours, posteurs: lignes.length, a_prevenir: reste.length, par_langue: parLangue,
      sous_15_min: reste.filter((l) => l.ecart_min_minutes < 15).length,
      exemple: { langue: "en", objet: t.objet, texte: remplirEspacement(sansGras(t.corps), reste[0]?.prenom ?? "Ana") },
      consigne: "rien n'est parti : confirmer: true pour envoyer",
    };
  }
  const bilan = { popups: 0, emails: 0, sans_email: 0, erreurs: [] as string[], reste: 0 };
  const debut = Date.now();
  let traites = 0;
  for (const l of reste) {
    if (Date.now() - debut > 110_000) { bilan.reste = reste.length - traites; break; }
    traites++;
    const langue = normaliserLangue(l.langue ?? "en");
    const t = await gabarit(langue);
    const texte = remplirEspacement(t.corps, l.prenom);
    const etat = deja.get(l.poster_id);
    const maj: Record<string, unknown> = { poster_id: l.poster_id, langue, paires: l.paires, ecart_min_minutes: l.ecart_min_minutes };
    if (!etat?.popup_at) {
      const { error: e } = await supabase.from("posteur_annonces").upsert({ poster_id: l.poster_id, cle: "espacement:2026-12", texte }, { onConflict: "poster_id,cle", ignoreDuplicates: true });
      if (e) bilan.erreurs.push(`${l.poster_id} : pop-up ${e.message}`);
      else { maj.popup_at = new Date().toISOString(); bilan.popups++; }
    }
    if (avecEmail && !etat?.email_at) {
      const { data: adresse } = await supabase.rpc("ruul_adresse_joignable", { p_poster: l.poster_id });
      if (typeof adresse === "string" && adresse) {
        const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", l.poster_id).maybeSingle();
        const lienStop = pr?.ruul_jeton ? `${URL_FONCTION}?stop=${pr.ruul_jeton}` : URL_DASHBOARD;
        const pied = langueTraduite(langue) ? (await traduireChamps(supabase, langue, { ...PIED_EN })).champs : undefined;
        const e = rendreEmailRuul({ objet: t.objet, corps: sansGras(texte), lienStop, langue, pied, bouton: { texte: t.bouton, lien: URL_DASHBOARD } });
        const r = await envoyerEmail(adresse, t.objet, e.html, e.texte, lienStop, ["espacement", "annonce"]);
        if (r.ok) { maj.email_at = new Date().toISOString(); bilan.emails++; } else bilan.erreurs.push(`${l.poster_id} : email ${r.erreur}`);
      } else bilan.sans_email++;
    }
    const { error: e2 } = await supabase.from("espacement_annonces").upsert(maj, { onConflict: "poster_id" });
    if (e2) bilan.erreurs.push(`${l.poster_id} : suivi ${e2.message}`);
  }
  return { ok: true, posteurs: lignes.length, ...bilan };
}

/**
 * 2/12 (Max) : la même annonce par WhatsApp, modèle ruul_payment_schedule (anglais), une fois APPROVED chez Meta,
 * seulement aux posteurs qui ont donné leur accord WhatsApp (ni STOP, ni « ne plus contacter », ni arrêtés, numéro
 * joignable), entre 9 h et 21 h chez eux. Une fois par posteur (ruul_rythme_annonces.whatsapp_at, et la clé
 * anti-doublon de whatsapp_envois). Sans confirmer: true : le nombre de destinataires, rien ne part.
 */
async function rythmeAnnonceWhatsApp(supabase: Supabase, confirmer: boolean) {
  const MODELE = "ruul_payment_schedule";
  const approuve = (await modelesApprouves(supabase)).has(MODELE);
  const { data, error } = await supabase.rpc("ruul_rythme_tableau");
  if (error) throw error;
  const lignes = (data ?? []) as { poster_id: string; nom: string | null; pays: string | null; rythme: number; prochain_paiement: string; montant_prevu: number }[];
  // Seulement après le pop-up et l'email (sa ligne de suivi existe), et une seule fois.
  const { data: faits } = await supabase.from("ruul_rythme_annonces").select("poster_id").not("popup_at", "is", null).is("whatsapp_at", null);
  const prevenus = new Set(((faits ?? []) as { poster_id: string }[]).map((f) => f.poster_id));
  const bilan = { envoyes: 0, sans_accord: 0, bloques: 0, hors_heure: 0, erreurs: [] as string[], reste: 0 };
  const candidats: { l: (typeof lignes)[number]; e164: string }[] = [];
  for (const l of lignes.filter((x) => prevenus.has(x.poster_id))) {
    const c = await contactWhatsApp(supabase, l.poster_id);
    if (!c.e164 || !c.optin || c.optout) { bilan.sans_accord++; continue; }
    if (await numeroBloque(supabase, c.e164, l.poster_id)) { bilan.bloques++; continue; }
    if (!heureOkWhatsApp(l.pays)) { bilan.hors_heure++; continue; }
    candidats.push({ l, e164: c.e164 });
  }
  if (!confirmer || !approuve) {
    return {
      ok: true, simulation: true, modele_approuve: approuve, a_envoyer: candidats.length, ...bilan,
      consigne: approuve ? "rien n'est parti : confirmer: true pour envoyer" : `rien ne part tant que ${MODELE} n'est pas APPROVED`,
    };
  }
  const debut = Date.now();
  for (const [i, { l, e164: numero }] of candidats.entries()) {
    if (Date.now() - debut > 110_000) { bilan.reste = candidats.length - i; break; }
    const variables = variablesRythmeWhatsApp({ prenom: l.nom, semaines: l.rythme, date: l.prochain_paiement, montant: Number(l.montant_prevu) });
    const r = await envoyerWhatsApp(supabase, {
      e164: numero, posterId: l.poster_id, motif: "rythme_ruul", cle: `ruul_rythme:2026-12:${l.poster_id}`,
      modele: { nom: MODELE, langue: "en", variables }, sauterSiInjoignable: true,
    });
    if (r.ok) {
      bilan.envoyes++;
      const { error: e } = await supabase.from("ruul_rythme_annonces").update({ whatsapp_at: new Date().toISOString() }).eq("poster_id", l.poster_id);
      if (e) bilan.erreurs.push(`${l.poster_id} : suivi ${e.message}`);
    } else bilan.erreurs.push(`${l.poster_id} : ${r.statut} ${r.erreur ?? ""}`.trim());
  }
  return { ok: true, a_envoyer: candidats.length, ...bilan };
}

/** Le texte du nudge Ruul (point 2), en anglais : pas commencé, ou X posts sur Y. */
function texteNudgeRuul(prenom: string | null, liens: number, prevus: number, pasCommence: boolean): string {
  const debut = `Hi ${(prenom ?? "").trim() || "there"}, `;
  return pasCommence
    ? `${debut}you haven't started posting yet. Your posts are on your dashboard: ${URL_DASHBOARD}. If you don't want to continue, just reply STOP.`
    : `${debut}you've posted ${liens} of ${prevus} this week. Please post twice a day and paste each link the same day. If you don't want to continue, just reply STOP.`;
}

/**
 * 21/11 (Max, point 9 A) : posteurs Ruul avec posts prévus du lundi au vendredi et 0 post avec lien ou moins de la
 * moitié (absences, panne, killés, STOP exclus) : email à la vraie adresse + bandeau du dashboard, une seule fois.
 * Sans confirmer: true, rien ne part : la liste seulement.
 */
async function relancePostsUnique(supabase: Supabase, lundi: string, confirmer: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lundi)) return { ok: false, erreur: "lundi (AAAA-MM-JJ) requis" };
  const { data, error } = await supabase.rpc("ruul_relance_posts_liste", { p_lundi: lundi });
  if (error) throw error;
  const liste = (data ?? []) as { poster_id: string; prenom: string | null; liens: number; prevus: number; jamais_poste: boolean }[];
  const cle = `nudge_jeudi:relance-${lundi}`;
  const { data: faits } = await supabase.from("posteur_textes").select("poster_id").eq("cle", cle);
  const deja = new Set(((faits ?? []) as { poster_id: string }[]).map((x) => x.poster_id));
  const reste = liste.filter((p) => !deja.has(p.poster_id));
  if (!confirmer) {
    return {
      ok: true, simulation: true, a_relancer: reste.length, deja: liste.length - reste.length,
      liste: reste.map((p) => `${(p.prenom ?? "?").trim().split(/\s+/)[0]} (${p.liens}/${p.prevus}${p.jamais_poste ? ", pas commencé" : ""})`),
      consigne: "rien n'est parti : confirmer: true pour envoyer",
    };
  }
  const cache = new Map<string, string>();
  const bilan = { email: 0, bandeau: 0, sans_canal: 0, erreurs: [] as string[] };
  const debut = Date.now();
  for (const p of reste) {
    if (Date.now() - debut > 100_000) break;
    const en = texteNudgeRuul(p.prenom, p.liens, p.prevus, p.jamais_poste);
    const langue = await langueDuPosteur(supabase, p.poster_id);
    const texte = await traduireRuul(en, langue, cache);
    let email = false;
    const { data: adresse } = await supabase.rpc("ruul_adresse_joignable", { p_poster: p.poster_id });
    const { data: pr } = await supabase.from("profiles").select("ruul_jeton").eq("id", p.poster_id).maybeSingle();
    if (typeof adresse === "string" && adresse && pr?.ruul_jeton) {
      const lienStop = `${URL_FONCTION}?stop=${pr.ruul_jeton}`;
      const e = await emailTraduit(supabase, p.poster_id, { objet: "This week's posts", corps: en, lienStop }, [p.prenom]);
      const r = await envoyerEmail(adresse, e.objet, e.html, e.texte, lienStop, ["ruul", "nudge_jeudi", "relance_unique"]);
      if (r.ok) { email = true; bilan.email++; } else bilan.erreurs.push(`${p.poster_id} : email ${r.erreur}`);
    } else bilan.erreurs.push(`${p.poster_id} : pas d'adresse valide`);
    const { error: eB } = await supabase.rpc("texte_poster_ecrire", { p_poster: p.poster_id, p_cle: cle, p_en: en, p_texte: texte, p_langue: langue ?? "en" });
    if (eB) bilan.erreurs.push(`${p.poster_id} : bandeau ${eB.message}`);
    else bilan.bandeau++;
    if (!email) bilan.sans_canal++;
  }
  return { ok: true, a_relancer: reste.length, ...bilan };
}

/**
 * 21/11 (Max, point 9 B) : candidatures acceptées, pas signées, pas désinscrites, pas expirées : une relance de signature
 * par le site (remind_signature), une seule fois, en plus des J+1/J+3/J+6 (leur compteur et l'expiration J+7 ne
 * changent pas). Sans confirmer: true, rien ne part : la liste seulement.
 */
async function relanceSignatureUnique(supabase: Supabase, confirmer: boolean) {
  const { data, error } = await supabase.from("ruul_candidatures")
    .select("site_id, nom, relances_signature, expire_at, start_monday")
    .eq("statut_site", "accepted").is("signe_at", null).is("desinscrit_at", null).is("relance_extra_at", null);
  if (error) throw error;
  const maintenant = Date.now();
  const liste = ((data ?? []) as { site_id: string; nom: string | null; relances_signature: number | null; expire_at: string | null; start_monday: string | null }[])
    .filter((c) => !c.expire_at || Date.parse(c.expire_at) > maintenant);
  if (!confirmer) {
    return { ok: true, simulation: true, a_relancer: liste.length, prenoms: liste.map((c) => (c.nom ?? "?").trim().split(/\s+/)[0]), consigne: "rien n'est parti : confirmer: true pour envoyer" };
  }
  const bilan = { relancees: 0, erreurs: [] as string[] };
  for (const c of liste) {
    const n = Number(c.relances_signature ?? 0);
    const r = await appelSite("POST", { action: "remind_signature", id: c.site_id, step: n <= 0 ? 1 : n === 1 ? 3 : 6 });
    if (r.ok) {
      await supabase.from("ruul_candidatures").update({ relance_extra_at: new Date().toISOString() }).eq("site_id", c.site_id);
      bilan.relancees++;
    } else bilan.erreurs.push(`${c.site_id} : ${r.erreur}`);
  }
  return { ok: true, ...bilan };
}

// ---------------------------------------------------------------------------
// 21/11 (Max, point 7) : identité refusée, déjà un compte Ruul, lien expiré — les mécanismes du bot du support.
// ---------------------------------------------------------------------------

const SLACK_MAX = "U0BL5FRLBEU";

/** Le lien du bouton « I want to be paid on Upwork » (page de confirmation, puis To add on Upwork). */
function lienUpwork(jeton: string): string {
  return `${URL_FONCTION}?upwork=${jeton}`;
}

/** Le posteur veut être payé sur Upwork : ligne « To add on Upwork » (avec son lien de profil s'il est connu), retiré de Ruul. */
async function passerUpwork(supabase: Supabase, posterId: string, source: string, upworkUrl: string | null) {
  if (!JETON.test(posterId)) return { ok: false, erreur: "poster_id invalide", lien_attendu: false };
  const { data, error } = await supabase.rpc("ruul_passer_upwork", { p_poster: posterId, p_source: source, p_url: upworkUrl });
  if (error) return { ok: false, erreur: error.message, lien_attendu: false };
  const r = data as { ok: boolean; erreur?: string; upwork_url: string | null; lien_attendu: boolean };
  return { ...r, ok: r.ok === true, lien_attendu: r.lien_attendu === true };
}

/**
 * Identité refusée ou déjà un compte Ruul : ce que le bot doit proposer.
 *   venu d'Upwork → le bouton « I want to be paid on Upwork » (lien_bouton) et le lien de son profil Upwork ;
 *   sinon → refaire la vérification (etapes) ; au 2e refus, un message Slack à Max (une fois par posteur et par jour).
 */
async function identiteRefusee(supabase: Supabase, posterId: string, simuler: boolean) {
  if (!JETON.test(posterId)) return { ok: false, erreur: "poster_id invalide" };
  const { data, error } = await supabase.rpc("ruul_identite_situation", { p_poster: posterId });
  if (error) return { ok: false, erreur: error.message };
  const s = data as { prenom: string | null; refus: number; upwork_url: string | null; venu_upwork: boolean; jeton: string | null; retire_de_ruul: boolean } | null;
  if (!s) return { ok: false, erreur: "posteur introuvable" };
  const etapes = "Open app.ruul.io, go to « Payment accounts » → « Add my ID », and verify again with a valid ID (not expired, all 4 corners visible, no glare) and a clear selfie in good light. Use the same name as on your ID.";
  let slackMax: string | null = null;
  if (!s.venu_upwork && s.refus >= 2 && !simuler) {
    const jour = new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(new Date());
    const { data: deja } = await supabase.from("ruul_alertes_max").select("poster_id").eq("poster_id", posterId).eq("cle", `identite:${jour}`).maybeSingle();
    if (!deja) {
      const jeton = Deno.env.get("SLACK_HM_BOT_TOKEN");
      const texte = `:warning: Ruul : identité refusée ${s.refus} fois pour *${s.prenom ?? "un posteur"}* (pas venu d'Upwork). À regarder : https://sophia-marketing-orga.vercel.app/admin/auto/ruul`;
      if (jeton) {
        const r = await fetch("https://slack.com/api/chat.postMessage", {
          method: "POST",
          headers: { authorization: `Bearer ${jeton}`, "content-type": "application/json; charset=utf-8" },
          body: JSON.stringify({ channel: SLACK_MAX, text: texte, unfurl_links: false }),
        }).then((x) => x.json()).catch(() => ({ ok: false, error: "réseau" })) as { ok?: boolean; error?: string };
        slackMax = r.ok ? "envoyé" : `échec : ${r.error ?? "?"}`;
        if (r.ok) await supabase.from("ruul_alertes_max").insert({ poster_id: posterId, cle: `identite:${jour}` });
      } else slackMax = "SLACK_HM_BOT_TOKEN manquant";
    } else slackMax = "déjà prévenu aujourd'hui";
  }
  return {
    ok: true,
    venu_upwork: s.venu_upwork,
    upwork_url: s.upwork_url,
    lien_bouton: s.venu_upwork && s.jeton ? lienUpwork(s.jeton) : null,
    texte_bouton: s.venu_upwork ? "I want to be paid on Upwork" : null,
    refus: s.refus,
    etapes: s.venu_upwork ? null : etapes,
    slack_max: slackMax,
    retire_de_ruul: s.retire_de_ruul,
  };
}

/** Lien d'inscription Ruul expiré : une nouvelle invitation par l'API Ruul (POST /connect), le lien neuf est rendu. */
async function nouvelleInvitation(supabase: Supabase, posterId: string) {
  if (!JETON.test(posterId)) return { ok: false, erreur: "poster_id invalide" };
  const reglage = await lireReglageConnect(supabase);
  if (!reglage.connect_actif) return { ok: false, erreur: "invitation automatique Ruul éteinte (ruul_api.connect_actif)" };
  const { data: p } = await supabase.from("profiles").select("id, ruul_email, prenom, nom, ruul_onboarding, canal_paie, ruul_retire_at").eq("id", posterId).maybeSingle();
  if (!p || p.canal_paie !== "ruul") return { ok: false, erreur: "pas un posteur Ruul" };
  if (p.ruul_retire_at) return { ok: false, erreur: "retiré de Ruul (payé sur Upwork)" };
  if (p.ruul_onboarding === "READY") return { ok: false, erreur: "déjà READY chez Ruul : pas besoin de nouveau lien" };
  const email = (p.ruul_email as string | null)?.trim().toLowerCase();
  if (!email) return { ok: false, erreur: "email Ruul manquant" };
  const c = await connecter(supabase, reglage.env, {
    poster_id: posterId, email, prenom: (p.prenom as string | null)?.trim() || email.split("@")[0]!, nom: (p.nom as string | null)?.trim() || "-",
  });
  if (!c.url) return { ok: false, erreur: c.erreur ?? "pas de lien" };
  return { ok: true, url: c.url, texte: `Here's your new link: ${c.url}`, statut: c.statut, avertissement: c.erreur };
}

/** La relance KYC en bandeau pour les posteurs dont l'email de relance est revenu (depuis `depuis`). */
async function kycBandeaux(supabase: Supabase, depuis: string, simuler: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(depuis)) return { ok: false, error: "depuis (AAAA-MM-JJ) requis" };
  const { data, error } = await supabase.rpc("ruul_kyc_echecs", { p_depuis: depuis });
  if (error) throw error;
  const liste = (data ?? []) as { poster_id: string; prenom: string | null; ruul_email: string | null; langue: string | null; manque: string }[];
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(new Date());
  const cache = new Map<string, string>();
  const erreurs: { poster: string; erreur: string }[] = [];
  const parLangue: Record<string, number> = {};
  let poses = 0;
  let deja = 0;
  // Reprenable : les bandeaux déjà posés aujourd'hui ne sont pas refaits ; arrêt propre avant la limite de la fonction.
  const { data: faits } = await supabase.from("posteur_textes").select("poster_id").eq("cle", `relance_ruul:${jour}`);
  const dejaPoses = new Set(((faits ?? []) as { poster_id: string }[]).map((f) => f.poster_id));
  const debut = Date.now();
  for (const d of liste) {
    const manque = estManque(d.manque) ? d.manque : "identite";
    parLangue[d.langue ?? "en"] = (parLangue[d.langue ?? "en"] ?? 0) + 1;
    if (simuler) continue;
    if (dejaPoses.has(d.poster_id)) { deja++; continue; }
    if (Date.now() - debut > 100_000) break;
    const texteEn = texteKyc(manque, d.ruul_email ?? "your email");
    const texte = (await traduireRuul(texteKyc(manque, "{EMAIL}"), d.langue, cache)).replaceAll("{EMAIL}", d.ruul_email ?? "your email");
    const e = await bandeauRelance(supabase, d.poster_id, jour, texteEn, texte, d.langue);
    if (e) erreurs.push({ poster: d.poster_id, erreur: e });
    else poses++;
  }
  return { ok: true, simulation: simuler, posteurs: liste.length, bandeaux: poses, deja, reste: simuler ? 0 : liste.length - poses - deja - erreurs.length, par_langue: parLangue, erreurs };
}

/** SPF, DKIM et DMARC des domaines d'envoi, lus dans le DNS public (lecture seule). */
async function dnsEmail() {
  const lire = async (nom: string, type: "TXT" | "CNAME" | "MX") => {
    try {
      const r = await Deno.resolveDns(nom, type);
      return r.map((x) => (Array.isArray(x) ? x.join("") : typeof x === "string" ? x : JSON.stringify(x)));
    } catch (e) {
      return [`(aucun : ${e instanceof Error ? e.name : "erreur"})`];
    }
  };
  const domaines = ["vikstudios.com", "reply.vikstudios.com", "sophia-culture.com", "vik-studios-creators.com"];
  const sortie: Record<string, Record<string, string[]>> = {};
  for (const d of domaines) {
    const txt = await lire(d, "TXT");
    sortie[d] = {
      spf: txt.filter((t) => /^v=spf1/i.test(t)),
      brevo_code: txt.filter((t) => /brevo-code|sendinblue-code/i.test(t)),
      dmarc: (await lire(`_dmarc.${d}`, "TXT")),
      dkim_brevo1: await lire(`brevo1._domainkey.${d}`, "CNAME"),
      dkim_brevo2: await lire(`brevo2._domainkey.${d}`, "CNAME"),
      dkim_mail: (await lire(`mail._domainkey.${d}`, "TXT")).map((t) => t.slice(0, 60)),
      mx: await lire(d, "MX"),
    };
  }
  return { ok: true, domaines: sortie };
}

const SYNC_ESSAIS = 5;
const URL_DASHBOARD = "https://sophia-marketing-orga.vercel.app";
const EMAIL_RUUL_OBJET = "Add your Ruul email so we can pay you";
// 26/11 (Max) : Ruul n'envoie plus d'invitation : le lien personnel d'inscription (API Ruul) est sur le dashboard.
const EMAIL_RUUL_TEXTE = "Hi {prenom},\n\nWe still need your Ruul email to pay you. Log in to your dashboard (Sophia OS) and add it at the top of the page.\n\nNo Ruul account yet? You don't need to wait for an email from Ruul: once your Ruul email is saved, your personal Ruul link is on your dashboard (« Open my Ruul setup »). Create your account with the address shown on your dashboard.";
const EMAIL_RUUL_SLACK = "Hi {prenom}! We still need your Ruul email to pay you. Please add it at the top of your Sophia dashboard: https://sophia-marketing-orga.vercel.app 🙏";

interface RelanceEmailRuul {
  poster_id: string;
  prenom: string | null;
  email: string | null;
  slack_user_id: string | null;
  etape: string;
}

// ---------------------------------------------------------------------------
// 0577 : les candidatures du site
// ---------------------------------------------------------------------------

function urlCandidatures(): string | null {
  const envoi = urlEmailSite();
  try {
    return new URL("/api/public/os-candidatures", envoi).toString();
  } catch {
    return null;
  }
}

// deno-lint-ignore no-explicit-any
async function appelSite(methode: "GET" | "POST", corps?: Record<string, unknown>): Promise<{ ok: boolean; data: any; erreur: string | null }> {
  const url = urlCandidatures();
  const secret = Deno.env.get("OS_HUB_SECRET");
  if (!url || !secret) return { ok: false, data: null, erreur: "HUB_EMAIL_URL ou OS_HUB_SECRET manquant" };
  try {
    const r = await fetch(url, {
      method: methode,
      headers: { "content-type": "application/json", "x-hub-secret": secret },
      ...(corps ? { body: JSON.stringify(corps) } : {}),
    });
    const j = await r.json().catch(() => null);
    const ok = r.ok && j?.ok !== false;
    return { ok, data: j, erreur: ok ? null : String(j?.error ?? `HTTP ${r.status}`) };
  } catch (e) {
    return { ok: false, data: null, erreur: messageErreur(e) };
  }
}

async function interrupteur(supabase: Supabase, cle: string): Promise<boolean> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", cle).maybeSingle();
  return data?.valeur === true;
}

async function recruteurs(supabase: Supabase): Promise<Recruteur[]> {
  const { data: roles } = await supabase.from("user_roles").select("user_id").in("role", ["hiring_manager", "head_of_ops"]);
  const ids = [...new Set((roles ?? []).map((r: { user_id: string }) => r.user_id))];
  if (!ids.length) return [];
  const { data: profils } = await supabase.from("profiles").select("id, prenom, nom, email, zone_recrutement, langues")
    .in("id", ids).eq("is_active", true).not("zone_recrutement", "is", null);
  return Promise.all((profils ?? []).map(async (p) => {
    const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("manager_id", p.id).eq("is_active", true);
    return { ...(p as Omit<Recruteur, "posters_actifs">), posters_actifs: count ?? 0 };
  }));
}

function aujourdhuiParis(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

async function candidatures(supabase: Supabase) {
  if (await bloquer(supabase, { fonction: "ruul", action: "candidatures" })) return { ok: false, error: PAUSE };
  const bilan = { copiees: 0, auto: 0, a_traiter: 0, envoyees: 0, relances: 0, expirees: 0, decalees: 0, erreurs: [] as string[] };

  // 1. La copie.
  const lu = await appelSite("GET");
  if (!lu.ok) return { ok: false, error: `site : ${lu.erreur}` };
  const lignes = ((lu.data?.candidatures ?? []) as Record<string, unknown>[])
    .map((c) => ({ ...c, pays: codePays(c.country, c.country) }));
  const { data: n, error: errCopie } = await supabase.rpc("ruul_candidatures_enregistrer", { p_lignes: lignes });
  if (errCopie) throw errCopie;
  bilan.copiees = Number(n ?? 0);

  // 2. Les nouvelles : automatique ou au HM du pays (referrals d'abord).
  const [{ data: zones }, { data: fermes }] = await Promise.all([
    supabase.from("zones_paie_pays").select("pays").is("retire_at", null),
    supabase.from("parrainage_pays").select("pays").eq("recrutement_ouvert", false),
  ]);
  const fermesSet = new Set((fermes ?? []).map((f) => String(f.pays).toUpperCase()));
  const ouverts = new Set((zones ?? []).map((z) => String(z.pays).toUpperCase()).filter((p) => !fermesSet.has(p)));
  const { data: nouvelles, error: errNouv } = await supabase.from("ruul_candidatures")
    .select("site_id, adulte, pays, deux_telephones, a_telephone, nom, email, reponses, desinscrit_at, referral, cree_at, decision")
    // Les nouvelles, et celles « à traiter » pas encore décidées par un HM : réévaluées à chaque passage
    // (un pays ouvert ou une réponse complétée les fait passer en automatique).
    .eq("statut_site", "pending").or("decision.is.null,decision.eq.a_traiter")
    .order("referral", { ascending: false }).order("cree_at", { ascending: true });
  if (errNouv) throw errNouv;
  const rec = (nouvelles ?? []).length ? await recruteurs(supabase) : [];
  for (const c of nouvelles ?? []) {
    const manques = manquesCandidature(c as CandidatureRuul, ouverts);
    if (manques.length === 0) {
      await supabase.rpc("ruul_candidature_decider", { p_site_id: c.site_id, p_decision: "auto", p_raison: null });
      bilan.auto++;
    } else {
      const hm = c.pays ? hmDuPays(String(c.pays), rec) : null;
      const deja = c.decision === "a_traiter";
      await supabase.from("ruul_candidatures").update({
        decision: "a_traiter", manques, hm_id: hm, ...(deja ? {} : { decide_at: new Date().toISOString() }),
      }).eq("site_id", c.site_id);
      if (!deja) bilan.a_traiter++;
    }
  }

  // 3. Les décisions vers le site (interrupteur : rien ne part sans l'OK de Max).
  if (await interrupteur(supabase, "ruul_candidatures_auto")) {
    const { data: aEnvoyer } = await supabase.from("ruul_candidatures").select("site_id, decision, decision_raison")
      .eq("envoi", "a_envoyer").order("referral", { ascending: false }).limit(60);
    const lundi = lundiSuivant(aujourdhuiParis());
    for (const c of aEnvoyer ?? []) {
      const r = c.decision === "refusee"
        ? await appelSite("POST", { action: "refuse", id: c.site_id, reason: c.decision_raison ?? "Not selected" })
        : await appelSite("POST", { action: "accept", id: c.site_id, start_monday: lundi });
      await supabase.from("ruul_candidatures").update({ envoi: r.ok ? "envoye" : "erreur", envoi_erreur: r.erreur })
        .eq("site_id", c.site_id);
      if (r.ok) bilan.envoyees++;
      else bilan.erreurs.push(`${c.site_id} : ${r.erreur}`);
    }
  }

  // 4. Les signatures en attente : relances, expiration, cohorte décalée.
  if (await interrupteur(supabase, "ruul_relances_signature")) {
    const { data: attente } = await supabase.from("ruul_candidatures")
      .select("site_id, nom, pays, hm_id, accepte_at, relance_base_at, relances_signature, start_monday")
      .eq("statut_site", "accepted").is("signe_at", null).is("desinscrit_at", null).not("accepte_at", "is", null);
    const auj = aujourdhuiParis();
    for (const c of attente ?? []) {
      if (c.start_monday && c.start_monday < auj) {
        const lundi = lundiSuivant(auj);
        const r = await appelSite("POST", { action: "move_start", id: c.site_id, start_monday: lundi });
        if (r.ok) {
          await supabase.from("ruul_candidatures").update({ start_monday: lundi }).eq("site_id", c.site_id);
          bilan.decalees++;
        }
      }
      const etape = etapeSignature(String(c.relance_base_at ?? c.accepte_at), Number(c.relances_signature ?? 0));
      if (!etape) continue;
      if (etape === "expirer") {
        const r = await appelSite("POST", { action: "expire", id: c.site_id });
        if (!r.ok) {
          bilan.erreurs.push(`${c.site_id} : ${r.erreur}`);
          continue;
        }
        await supabase.from("ruul_candidatures").update({ statut_site: "expired", expire_at: new Date().toISOString(), hm_prevenu_at: new Date().toISOString() })
          .eq("site_id", c.site_id);
        if (c.hm_id) await ecrireAuPosteur(supabase, c.hm_id, `Contract not signed after 7 days: ${c.nom ?? "a candidate"} (${c.pays ?? "?"}). The application has expired.`);
        bilan.expirees++;
        continue;
      }
      const r = await appelSite("POST", { action: "remind_signature", id: c.site_id, step: etape });
      if (r.ok) {
        await supabase.from("ruul_candidatures").update({ relances_signature: Number(c.relances_signature ?? 0) + 1, relance_signature_at: new Date().toISOString() })
          .eq("site_id", c.site_id);
        bilan.relances++;
      } else bilan.erreurs.push(`${c.site_id} : ${r.erreur}`);
    }
  }
  return { ok: true, ...bilan };
}

// ---------------------------------------------------------------------------
// 0591 / 0592 : tous les soirs (18 h Paris), à support@, les posteurs Ruul à ajouter dans Ruul
// ---------------------------------------------------------------------------

/** 0592 : le destinataire de la liste du soir (réglage ruul_liste_destinataire). */
const DESTINATAIRE_LISTE = "support@vikstudios.com";

function heureParis(d = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(d));
}

/**
 * Les nouveaux signés depuis le dernier envoi réussi (ou 24 h), à ajouter dans
 * Ruul ; en bas, combien restent des jours précédents. Un seul email par soir,
 * rien si aucun nouveau.
 */
async function listeSoir(supabase: Supabase, forcer: boolean) {
  if (!forcer) {
    if (heureParis() !== 18) return { ok: true, ignore: "pas 18 h à Paris" };
    if (!(await interrupteur(supabase, "ruul_liste_dimanche"))) return { ok: true, ignore: "ruul_liste_dimanche éteint" };
    const { data: deja } = await supabase.from("ruul_dimanche_envois").select("dimanche").eq("dimanche", aujourdhuiParis()).maybeSingle();
    if (deja) return { ok: true, ignore: "déjà envoyé aujourd'hui" };
  }
  const { data, error } = await supabase.rpc("ruul_a_ajouter_liste");
  if (error) return { ok: false, error: error.message };
  const lignes = (data ?? []) as LigneAAjouter[];
  const { data: dernier } = await supabase.from("ruul_dimanche_envois").select("envoye_at").eq("ok", true)
    .order("envoye_at", { ascending: false }).limit(1).maybeSingle();
  const depuis = Math.max(dernier?.envoye_at ? new Date(dernier.envoye_at).getTime() : 0, Date.now() - 24 * 3_600_000);
  const nouveaux = lignes.filter((l) => !l.signe_at || new Date(l.signe_at).getTime() > depuis);
  const anciens = lignes.length - nouveaux.length;
  if (!nouveaux.length) {
    if (!forcer) await supabase.from("ruul_dimanche_envois").upsert({ dimanche: aujourdhuiParis(), nb: 0, ok: true });
    return { ok: true, n: 0, anciens };
  }
  const { data: regl } = await supabase.from("reglages").select("valeur").eq("cle", "ruul_liste_destinataire").maybeSingle();
  const a = typeof regl?.valeur === "string" && regl.valeur.includes("@") ? regl.valeur : DESTINATAIRE_LISTE;
  const m = emailListeSoir(nouveaux, anciens);
  const r = await envoyerEmail(a, m.objet, m.html, m.texte, `${URL_DASHBOARD}/admin/auto/ruul`, ["ruul", "liste_soir"]);
  if (!forcer) await supabase.from("ruul_dimanche_envois").upsert({ dimanche: aujourdhuiParis(), nb: nouveaux.length, ok: r.ok, erreur: r.erreur });
  return { ok: r.ok, n: nouveaux.length, anciens, erreur: r.erreur };
}

// ---------------------------------------------------------------------------
// 0688 — PARCOURS POSTEUR RUUL (un seul moteur d'emails ; voir _shared/parcours_ruul.ts)
// ---------------------------------------------------------------------------

const URL_DASHBOARD_OS = "https://sophia-marketing-orga.vercel.app";

async function reglageTexte(supabase: Supabase, cle: string): Promise<unknown> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", cle).maybeSingle();
  return data?.valeur ?? null;
}

/**
 * 25/11 (Max, « une seule voix ») : les posteurs créés par Join pour qui Join fait les rappels de sa checklist
 * (join_voix_posteurs, 0858 : vide tant que join_reel.rappels est à false). Ici, ils ne reçoivent plus les rappels
 * de ces étapes (parcours, relance Ruul d'une cohorte, relances KYC sauf identité refusée, invitation Slack). En
 * panne de lecture : ensemble vide (rien ne change).
 */
async function voixJoin(supabase: Supabase): Promise<Set<string>> {
  const { data, error } = await supabase.rpc("join_voix_posteurs");
  if (error) {
    console.error("join_voix_posteurs", error.message);
    return new Set();
  }
  return new Set(((data ?? []) as unknown[]).map((x) => (typeof x === "string" ? x : (x as { join_voix_posteurs?: string })?.join_voix_posteurs ?? "")).filter(Boolean));
}

async function lienSlackInvitation(supabase: Supabase): Promise<string> {
  const v = await reglageTexte(supabase, "slack_lien_invitation");
  return typeof v === "string" && v ? v : "https://join.slack.com/t/sophia-system";
}

/** Les liens à usage unique d'un email v2 (/r/done, /r/password, /r/stop sur le dashboard). */
interface LiensV2 { done: string; password: string; stop: string }
const LIENS_APERCU: LiensV2 = { done: "<jeton>", password: "<jeton>", stop: "<jeton>" };

/** 0696 : 3 jetons neufs (14 jours, usage unique) pour les liens d'un email. */
async function creerLiensV2(supabase: Supabase, posterId: string, source: string): Promise<LiensV2 | null> {
  const j: Record<string, string> = {};
  for (const a of ["done", "password", "stop"] as const) {
    const { data, error } = await supabase.rpc("lien_posteur_creer", { p_poster: posterId, p_action: a, p_source: source });
    if (error || typeof data !== "string") return null;
    j[a] = data;
  }
  return j as unknown as LiensV2;
}

/**
 * L'email d'une étape pour un posteur (objet, corps, bouton) rendu en HTML + texte.
 * `liens` (v2, Réparer Ruul 13/11) : titre « Vik Studios » et liens à usage unique sur le dashboard ;
 * sans : l'ancien format (liens de la fonction).
 */
function rendreEtape(e: EtatParcours, type: TypeEmailParcours, slack: string, lundi?: string, numero?: number,
  motDePasse = "(the one in our previous email)", liens: LiensV2 | null = null) {
  const c = contenuEtape(e, type, slack, lundi, numero, motDePasse, liens);
  const r = rendreEmailRuul(c.email);
  return { objet: c.email.objet, html: r.html, texte: r.texte, lienStop: c.lienStop };
}

/** 20/11 : le même email, dans la langue du pays du posteur (l'envoi ; l'aperçu reste en anglais). */
async function rendreEtapeTraduite(supabase: Supabase, e: EtatParcours, type: TypeEmailParcours, slack: string, lundi?: string,
  numero?: number, motDePasse?: string, liens: LiensV2 | null = null) {
  const c = contenuEtape(e, type, slack, lundi, numero, motDePasse, liens);
  const r = await emailTraduit(supabase, e.poster_id, c.email, [e.prenom, motDePasse, e.login]);
  return { ...r, lienStop: c.lienStop };
}

function contenuEtape(e: EtatParcours, type: TypeEmailParcours, slack: string, lundi?: string, numero?: number,
  motDePasse = "(the one in our previous email)", liens: LiensV2 | null = null): { email: EmailRuul; lienStop: string } {
  const jeton = e.ruul_jeton ?? "";
  const lienPret = liens ? `${URL_DASHBOARD_OS}/r/done?t=${liens.done}` : `${URL_FONCTION}?pret=${jeton}`;
  const lienStop = liens ? `${URL_DASHBOARD_OS}/r/stop?t=${liens.stop}` : `${URL_FONCTION}?stop=${jeton}`;
  const m = emailParcours(type, {
    prenom: e.prenom, login: e.login, motDePasse, dashboard: URL_DASHBOARD_OS, handle: e.handle, slack,
    cohorte_lundi: e.cohorte_lundi, ruul_email: e.email, ruul_compte: e.ruul_compte, abonnements: e.abonnements, lundi, numero,
    // 17/11 (API Ruul) : le lien d'onboarding frais (bouton « Open my Ruul setup ») et le statut lu chez Ruul.
    ruul_lien: (e as EtatParcours & { ruul_lien?: string | null }).ruul_lien ?? null, ruul_onboarding: e.ruul_onboarding ?? null,
    faites: {
      connexion: !!e.premiere_connexion_at, tiktok: e.tiktok_existe === true,
      warmup: !!e.warmup_started_at && (e.abonnements ?? 0) >= 5, slack: !!e.slack_user_id,
    },
    // 03/12 : un posteur Mellow : le bloc et les relances Mellow (jamais un mot de Ruul).
    plateforme: e.plateforme ?? "ruul", mellow: e.mellow ?? null, pays: e.pays ?? null, vient_de_ruul: e.vient_de_ruul === true,
  }, lienPret);
  const sansPied = type === "desactivation" || type === "arret";
  return {
    email: { objet: m.objet, corps: m.corps, bouton: m.bouton ?? null, lienStop, sansPied, ...(liens ? { titre: "Vik Studios", arret: lienStop } : {}) },
    lienStop,
  };
}

/**
 * 03/12 : les posteurs du parcours d'une plateforme. Ruul : ruul_parcours_etat (inchangé). Mellow : mellow_parcours_etat
 * (0930, même forme + l'avancée Mellow, le pays et « vient de Ruul »).
 */
async function etatsParcours(supabase: Supabase, plateforme: Plateforme, posterId: string | null = null): Promise<EtatParcours[]> {
  const args = posterId ? { p_poster: posterId } : undefined;
  if (plateforme === "mellow") {
    const { data, error } = await supabase.rpc("mellow_parcours_etat", args);
    if (error) throw error;
    return ((data ?? []) as LigneParcoursMellow[]).map(etatDepuisLigneMellow);
  }
  const { data, error } = await supabase.rpc("ruul_parcours_etat", args);
  if (error) throw error;
  return (data ?? []) as EtatParcours[];
}

/** Les deux parcours (le cron horaire appelle « parcours » sans plateforme) : Ruul, puis Mellow. */
async function parcoursTous(supabase: Supabase, forcer: boolean, simuler: boolean, plateforme: unknown) {
  if (plateforme === "ruul" || plateforme === "mellow") return await parcours(supabase, forcer, simuler, plateforme);
  const ruul = await parcours(supabase, forcer, simuler, "ruul");
  let mellow: Record<string, unknown>;
  try {
    mellow = await parcours(supabase, forcer, simuler, "mellow");
  } catch (e) {
    // Une panne côté Mellow (ex. 0930 pas encore appliquée) ne casse jamais le parcours Ruul.
    mellow = { ok: false, error: messageErreur(e) };
  }
  return { ...ruul, mellow };
}

/**
 * Toutes les heures : pour chaque posteur Ruul actif, l'email dû maintenant (au plus un par jour).
 * 03/12 : plateforme « mellow » : le même parcours pour les posteurs Mellow (réglages mellow_parcours et
 * mellow_parcours_bienvenue, éteints par défaut ; mêmes formes que ceux de Ruul).
 */
async function parcours(supabase: Supabase, forcer: boolean, simuler = false, plateforme: Plateforme = "ruul"): Promise<Record<string, unknown>> {
  const mellowP = plateforme === "mellow";
  const reglage = mellowP ? "mellow_parcours" : "ruul_parcours";
  const mode = await reglageTexte(supabase, reglage);
  if (mode !== "on" && !forcer && !simuler) return { ok: true, ignore: `parcours ${mellowP ? "Mellow" : "Ruul"} éteint (réglage ${reglage})` };
  // ruul_parcours_bienvenue : false, ou { "depuis": "<instant de l'allumage>" } (seuls les comptes créés après).
  const reglageBienvenue = await reglageTexte(supabase, mellowP ? "mellow_parcours_bienvenue" : "ruul_parcours_bienvenue") as { depuis?: string } | boolean | null;
  const bienvenueDepuis = reglageBienvenue && typeof reglageBienvenue === "object" ? reglageBienvenue.depuis ?? null : null;
  const bienvenue = !!bienvenueDepuis;
  const data = await etatsParcours(supabase, plateforme);
  const slack = await lienSlackInvitation(supabase);
  // 13/11 (Réparer Ruul) : le nouveau format (Vik Studios, liens à usage unique, A/B dans ce moteur).
  const v2 = await reglageTexte(supabase, "ruul_emails_v2") === "on";
  // Ruul seulement : l'identité lue dans Ruul, les mis de côté, les retirés de Ruul, le statut lu par l'API Ruul.
  let identite = new Map<string, { poster_id: string; identite: string; refus: number }>();
  let deCote = new Set<string>();
  let retire = new Set<string>();
  let onboarding = new Map<string, string>();
  if (!mellowP) {
    // 0698 : la vérification d'identité Ruul (import de Ruul Bot).
    const { data: idents } = await supabase.rpc("ruul_parcours_identite");
    identite = new Map(((idents ?? []) as { poster_id: string; identite: string; refus: number }[]).map((x) => [x.poster_id, x]));
    // Les posteurs que Max a mis de côté (« ne pas inviter ») ne reçoivent rien.
    const { data: exclus } = await supabase.from("profiles").select("id").eq("canal_paie", "ruul").eq("ruul_ne_pas_inviter", true);
    deCote = new Set(((exclus ?? []) as { id: string }[]).map((x) => x.id));
    // 21/11 (Max, point 7) : retiré de Ruul (passé sur Upwork) : plus aucune relance Ruul.
    const { data: retires } = await supabase.from("profiles").select("id").eq("canal_paie", "ruul").not("ruul_retire_at", "is", null);
    retire = new Set(((retires ?? []) as { id: string }[]).map((x) => x.id));
    // 17/11 (API Ruul) : le statut lu chez Ruul ; READY = payable, plus de relance Ruul.
    const { data: onbs } = await supabase.from("profiles").select("id, ruul_onboarding").eq("canal_paie", "ruul").not("ruul_onboarding", "is", null);
    onboarding = new Map(((onbs ?? []) as { id: string; ruul_onboarding: string }[]).map((x) => [x.id, x.ruul_onboarding]));
  }
  // 25/11 : les posteurs de Join dont Join fait les rappels (ses étapes sont sautées ici).
  const join = await voixJoin(supabase);
  const maintenant = new Date();
  // 04/12 : le réglage relances_v2 (absent ou off : rien ne change).
  const reglageV2 = await lireRelancesV2(supabase);
  const v2On = v2Actif(reglageV2);
  const bilan: Record<string, unknown>[] = [];
  for (const e of data) {
    if (deCote.has(e.poster_id)) continue;
    e.ruul_onboarding = onboarding.get(e.poster_id) ?? null;
    const id = identite.get(e.poster_id);
    if (id) { e.identite = id.identite; e.identite_refus = id.refus; }
    const d = prochainEnvoi(e, maintenant, { bienvenue, bienvenueDepuis, v2, voixJoin: join.has(e.poster_id) });
    if (!d) continue;
    if (retire.has(e.poster_id) && ["ruul", "carte_ruul", "invite_a", "invite_b", "samedi_ruul", "identite_refusee", "identite_fin"].includes(d.type)) continue;
    // Simulation : ce qui partirait maintenant, sans rien envoyer ni écrire.
    // 13/11 : hors de 9 h–20 h (Paris), l'email attend le prochain passage dans la fenêtre.
    if (!dansFenetre(maintenant, d.type)) {
      if (simuler) bilan.push({ poster: e.poster_id, type: d.type, cle: d.cle, ok: true, simulation: true, attend: "fenêtre 9 h–20 h" });
      continue;
    }
    // 04/12 : Mellow (relance aussi pour les posteurs de Join) : jamais un email à un posteur « ne plus contacter »
    // (lu par le posteur, en plus du refus par adresse à l'envoi). La carte n'est pas un email.
    if (mellowP && d.type !== "carte_mellow" && await nePlusContacter(supabase, e.poster_id)) {
      if (simuler) bilan.push({ poster: e.poster_id, type: d.type, cle: d.cle, ok: false, simulation: true, bloque: "ne plus contacter" });
      continue;
    }
    // 04/12 (relances v2 sur on) : « you start tomorrow » part du calendrier v2 (toutes plateformes, tous canaux) ;
    // une relance suit la règle commune (une par jour tous canaux, heures du posteur, 3 sans réaction) et part aussi
    // sur WhatsApp. Réglage relances_v2 éteint : rien ne change.
    const roleV2 = v2On ? roleParcoursV2(d.type) : "hors";
    if (roleV2 === "remplace") {
      if (simuler) bilan.push({ poster: e.poster_id, type: d.type, cle: d.cle, ok: false, simulation: true, bloque: "relances v2 : remplacé par le calendrier" });
      continue;
    }
    if (roleV2 === "relance") {
      const refusV2 = await gardeGlobaleV2(supabase, { posterId: e.poster_id, categorie: "relance", maintenant, reglage: reglageV2, signaler: !simuler });
      if (refusV2) {
        if (simuler) bilan.push({ poster: e.poster_id, type: d.type, cle: d.cle, ok: false, simulation: true, bloque: `relances v2 : ${refusV2}` });
        continue;
      }
    }
    if (simuler) { bilan.push({ poster: e.poster_id, type: d.type, cle: d.cle, ok: true, simulation: true }); continue; }
    const fait = await executer(supabase, e, d, slack, v2);
    if (roleV2 === "relance" && fait.ok) {
      const c = await compagnonsV2(supabase, {
        posterId: e.poster_id, prenom: e.prenom, type: `parcours_${d.type}`, periode: d.cle, objet: "", corps: "",
        modele: MODELE_V2.setup, variables: variablesV2(e.prenom, ligneParcours(d.type)), dejaCanaux: ["email"], reglage: reglageV2,
      }).catch((err) => ({ partis: [] as string[], erreurs: [messageErreur(err)] }));
      fait.compagnons = c;
    }
    bilan.push(fait);
  }
  return {
    ok: true, posteurs: (data ?? []).length, envoyes: bilan.filter((b) => b.ok).length, echecs: bilan.filter((b) => !b.ok).length,
    par_type: bilan.reduce((acc: Record<string, number>, b) => ({ ...acc, [String(b.type)]: (acc[String(b.type)] ?? 0) + 1 }), {}), bilan,
  };
}

/** 17/11 : les emails qui contiennent le bloc Ruul (lien d'onboarding frais juste avant l'envoi). */
const TYPES_AVEC_RUUL = new Set<string>(["bienvenue", "ruul", "invite_a", "invite_b", "samedi_ruul"]);

async function executer(supabase: Supabase, e: EtatParcours, d: Decision & { numero?: number }, slack: string, v2 = false): Promise<Record<string, unknown>> {
  const noter = (ok: boolean, canaux: string[], erreur: string | null) =>
    supabase.from("ruul_parcours_envois").upsert({ poster_id: e.poster_id, cle: d.cle, type: d.type, ok, canaux, erreur, envoye_at: new Date().toISOString() },
      { onConflict: "poster_id,cle" });
  if (d.type === "carte_ruul") {
    const { error } = await supabase.rpc("probleme_ajouter", {
      p_type: "ruul_invite", p_ref: `${e.poster_id}:ruul_jamais_fini`, p_poster: e.poster_id, p_contrat: null, p_categorie: "paie",
      p_resume: "Ruul jamais fini",
      p_texte: `6 relances Ruul envoyées (${e.email ?? "email ?"}), toujours pas « It's done ». Sans compte Ruul prêt, sa paie est reportée.`,
      p_at: new Date().toISOString(), p_lien: null, p_canal: "os", p_par: null,
    });
    await noter(!error, error ? [] : ["carte"], error?.message ?? null);
    return { poster: e.poster_id, type: d.type, ok: !error, erreur: error?.message ?? null };
  }
  if (d.type === "carte_mellow") {
    // 03/12 : 7 relances Mellow parties, toujours pas prêt chez Mellow : une carte (paie), comme « Ruul jamais fini ».
    const { error } = await supabase.rpc("probleme_ajouter", {
      p_type: "mellow_invite", p_ref: `${e.poster_id}:mellow_jamais_fini`, p_poster: e.poster_id, p_contrat: null, p_categorie: "paie",
      p_resume: "Mellow jamais fini",
      p_texte: `7 relances Mellow envoyées (${e.mellow?.email ?? e.email ?? "email ?"}), compte Mellow toujours pas prêt (étape : ${etapeMellowParcours(e)}). Sans compte Mellow prêt, sa paie attend.`,
      p_at: new Date().toISOString(), p_lien: null, p_canal: "os", p_par: null,
    });
    await noter(!error, error ? [] : ["carte"], error?.message ?? null);
    return { poster: e.poster_id, type: d.type, ok: !error, erreur: error?.message ?? null };
  }
  if (d.type === "report" && d.lundi) {
    // 0930 : ruul_reporter accepte aussi un posteur Mellow.
    const { error } = await supabase.rpc("ruul_reporter", { p_poster: e.poster_id, p_lundi: d.lundi });
    if (error) return { poster: e.poster_id, type: d.type, ok: false, erreur: error.message };
  }
  const numero = d.type === "ruul" || d.type === "mellow" ? (d.numero ?? Number(d.cle.split("_")[1])) : undefined;
  // 13/11 (Max) : plus jamais de mot de passe par défaut dans un email. Jamais connecté (relance J+1,
  // bienvenue) : un mot de passe neuf, unique et aléatoire, posé sur le compte juste avant l'envoi.
  let motDePasse: string | undefined;
  if ((d.type === "jamais_connecte" || d.type === "bienvenue") && !e.premiere_connexion_at) {
    motDePasse = motDePasseRecrue();
    const { error: errMdp } = await supabase.auth.admin.updateUserById(e.poster_id, { password: motDePasse });
    if (errMdp) {
      await noter(false, [], `mot de passe : ${errMdp.message}`);
      return { poster: e.poster_id, type: d.type, cle: d.cle, ok: false, erreur: `mot de passe : ${errMdp.message}` };
    }
  }
  const liens = v2 ? await creerLiensV2(supabase, e.poster_id, `parcours:${d.cle}`) : null;
  if (v2 && !liens) {
    await noter(false, [], "jetons des liens : création impossible");
    return { poster: e.poster_id, type: d.type, cle: d.cle, ok: false, erreur: "jetons des liens" };
  }
  if (TYPES_AVEC_RUUL.has(d.type) && e.plateforme !== "mellow") {
    (e as EtatParcours & { ruul_lien?: string | null }).ruul_lien = await lienRuul(supabase, e.poster_id, await lireReglageConnect(supabase));
  }
  const m = await rendreEtapeTraduite(supabase, e, d.type, slack, d.lundi, numero, motDePasse, liens);
  const r = await envoyerEmail(e.email!, m.objet, m.html, m.texte, m.lienStop, [e.plateforme === "mellow" ? "mellow" : "ruul", "parcours", d.type]);
  // A/B : la date reste sur la fiche (les relances Ruul tous les 2 jours comptent depuis elle).
  if (r.ok && (d.type === "invite_a" || d.type === "invite_b")) {
    const at = new Date().toISOString();
    await supabase.from("profiles").update(d.type === "invite_a" ? { ruul_email_a_at: at } : { ruul_email_b_at: at }).eq("id", e.poster_id);
  }
  if (d.type === "identite_fin" && r.ok) {
    // 21/11 (Max) : 2e refus d'identité : plus de fin de collaboration ; exception Upwork (lien de profil attendu).
    await supabase.rpc("upwork_exception_demander", { p_poster: e.poster_id, p_source: "email", p_demande: null });
  }
  if (d.type === "desactivation" && r.ok) {
    // 0930 : ruul_desactiver accepte aussi un posteur Mellow.
    await supabase.rpc("ruul_desactiver", { p_poster: e.poster_id, p_source: "manuel", p_motif: "14 jours sans aucune activité" });
  }
  await noter(r.ok, r.ok ? ["email"] : [], r.erreur);
  return { poster: e.poster_id, type: d.type, cle: d.cle, ok: r.ok, erreur: r.erreur };
}

/**
 * 13/11 (Max) : la relance Ruul d'une cohorte, une seule fois par jour et par personne, aux « Invited »
 * pas prêts (STOP et mis de côté exclus). C'est la relance Ruul du parcours (même texte, même suite :
 * elle compte comme ruul_N). Sans confirmer : la liste seulement. Par défaut, pas à qui a déjà reçu un
 * email aujourd'hui (règle des relances) ; aujourdhui_aussi: true lève cette règle pour cet envoi.
 */
async function relanceRuul(supabase: Supabase, body: { cohorte?: string; confirmer?: boolean; aujourdhui_aussi?: boolean; max?: number }) {
  const cohorte = String(body?.cohorte ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cohorte)) return { ok: false, error: "cohorte (lundi AAAA-MM-JJ) obligatoire" };
  const { data, error } = await supabase.rpc("ruul_parcours_etat");
  if (error) throw error;
  const { data: exclus } = await supabase.from("profiles").select("id").eq("canal_paie", "ruul").eq("ruul_ne_pas_inviter", true);
  const deCote = new Set(((exclus ?? []) as { id: string }[]).map((x) => x.id));
  // 25/11 : un posteur de Join dont Join fait les rappels n'est pas relancé ici (Join parle pour Ruul).
  for (const id of await voixJoin(supabase)) deCote.add(id);
  const maintenant = new Date();
  const auj = partiesParis(maintenant, PARIS).date;
  const jourDe = (at: string) => partiesParis(new Date(at), PARIS).date;
  const cibles = ((data ?? []) as EtatParcours[]).filter((e) =>
    e.cohorte_lundi === cohorte && e.ruul_compte === "invited" && !ruulPret(e) && !e.relances_stop_at && !!e.email && !deCote.has(e.poster_id)
    // Une seule fois aujourd'hui : pas si une relance Ruul est déjà partie aujourd'hui.
    && !e.envois.some((x) => x.ok && x.type === "ruul" && jourDe(x.at) === auj));
  const emailAuj = (e: EtatParcours) => e.envois.some((x) => x.ok && x.type !== "carte_ruul" && jourDe(x.at) === auj)
    || [e.ruul_email_a_at, e.ruul_email_b_at].some((x) => !!x && jourDe(x) === auj);
  const liste = cibles.map((e) => ({ poster: e.poster_id, prenom: e.prenom, email: e.email, deja_email_aujourdhui: emailAuj(e), relances: etatRuul(e).n }));
  const envoyables = cibles.filter((e) => body?.aujourdhui_aussi === true || !emailAuj(e));
  if (body?.confirmer !== true) {
    return { ok: true, simulation: true, cohorte, total: cibles.length, envoyables: envoyables.length, deja_email_aujourdhui: liste.filter((l) => l.deja_email_aujourdhui).length, liste };
  }
  if (!dansFenetre(maintenant, "ruul")) return { ok: false, error: "hors de la fenêtre 9 h–20 h (Paris) : rien n'est parti" };
  const v2 = await reglageTexte(supabase, "ruul_emails_v2") === "on";
  const slack = await lienSlackInvitation(supabase);
  const max = Math.min(60, Math.max(1, Number(body?.max ?? 60)));
  const bilan: Record<string, unknown>[] = [];
  for (const e of envoyables.slice(0, max)) {
    const n = etatRuul(e).n + 1;
    bilan.push(await executer(supabase, e, { type: "ruul", cle: `ruul_${n}`, numero: n }, slack, v2));
  }
  return {
    ok: true, cohorte, envoyes: bilan.filter((b) => b.ok).length, echecs: bilan.filter((b) => !b.ok).length,
    restants: Math.max(0, envoyables.length - max), bilan,
  };
}

/** L'aperçu de chaque email du parcours pour un vrai posteur : rien n'est envoyé ni écrit. */
async function parcoursApercu(supabase: Supabase, posterId: string, v2 = false, plateforme: Plateforme = "ruul") {
  const e = (await etatsParcours(supabase, plateforme, posterId || null))[0];
  if (!e) return { ok: false, error: `posteur ${plateforme === "mellow" ? "Mellow" : "Ruul"} actif introuvable` };
  const slack = await lienSlackInvitation(supabase);
  const lundiSuivant = e.cohorte_lundi ? new Date(new Date(`${e.cohorte_lundi}T12:00:00Z`).getTime() + 7 * 86_400_000).toISOString().slice(0, 10) : undefined;
  if (plateforme === "mellow") {
    // 03/12 : les emails du parcours Mellow (aucun email Ruul : ni A/B, ni identité Ruul, ni relance Ruul).
    const typesMellow: TypeEmailParcours[] = ["bienvenue", "jamais_connecte", "tiktok", "warmup", "slack", "mellow", "samedi_mellow", "demain", "report", "desactivation", "arret"];
    return {
      ok: true, poster: e.poster_id, plateforme, etape_mellow: etapeMellowParcours(e), prochain: prochainEnvoi(e, new Date(), { bienvenue: false, v2 }),
      emails: typesMellow.map((t) => ({ type: t, ...rendreEtape(e, t, slack, t === "report" ? lundiSuivant : undefined, t === "mellow" ? 1 : undefined, "••••••", v2 ? LIENS_APERCU : null) })),
    };
  }
  const types: TypeEmailParcours[] = v2
    ? ["bienvenue", "invite_a", "invite_b", "samedi_ruul", "jamais_connecte", "tiktok", "warmup", "slack", "ruul", "demain", "report", "desactivation", "identite_refusee", "identite_fin", "arret"]
    : ["bienvenue", "jamais_connecte", "tiktok", "warmup", "slack", "ruul", "report", "demain", "desactivation"];
  return {
    ok: true, poster: e.poster_id, prochain: prochainEnvoi(e, new Date(), { bienvenue: false }),
    emails: types.map((t) => ({ type: t, ...rendreEtape(e, t, slack, t === "report" ? lundiSuivant : undefined, t === "ruul" ? 1 : undefined, "••••••", v2 ? LIENS_APERCU : null) })),
  };
}

// ---------------------------------------------------------------------------
// 13/11 (Max) : l'email de rattrapage d'une cohorte Ruul (une seule fois par personne)
// ---------------------------------------------------------------------------

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ids = (v: unknown): Set<string> => new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && ID.test(x)) : []);

/**
 * { lundi: "2026-11-16", exclure: [ids], apercu_ids?: [ids] } → la liste et les aperçus.
 * Avec confirmer: true (et max) : l'envoi (déjà envoyés sautés ; journal ruul_parcours_envois, cle rattrapage:<lundi>).
 */
// deno-lint-ignore no-explicit-any
async function rattrapage(supabase: Supabase, body: any) {
  const lundi = String(body?.lundi ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lundi)) return { ok: false, error: "lundi requis (AAAA-MM-JJ)" };
  const exclure = ids(body?.exclure);
  const cle = `rattrapage:${lundi}`;
  const { data, error } = await supabase.rpc("ruul_parcours_etat");
  if (error) throw error;
  const etats = ((data ?? []) as EtatParcours[]).filter((e) => e.cohorte_lundi === lundi && !exclure.has(e.poster_id) && !e.relances_stop_at);
  const { data: profils, error: errP } = await supabase.from("profiles")
    .select("id, ruul_email, ruul_ne_pas_inviter, is_active").in("id", etats.map((e) => e.poster_id));
  if (errP) throw errP;
  const parId = new Map(((profils ?? []) as { id: string; ruul_email: string | null; ruul_ne_pas_inviter: boolean | null; is_active: boolean }[]).map((p) => [p.id, p]));
  const situation = (e: EtatParcours): SituationRattrapage => ({
    prenom: e.prenom, login: e.login, handle: e.handle, ruul_email: parId.get(e.poster_id)?.ruul_email ?? e.email,
    connecte: !!e.premiere_connexion_at, tiktok: e.tiktok_existe === true, warmup_lance: !!e.warmup_started_at,
    abonnements: e.abonnements, slack: !!e.slack_user_id, ruul_fini: e.ruul_statut === "pret" || e.ruul_statut === "paye_1x",
    ruul_active: e.ruul_compte === "active",
  });
  const dest = etats.filter((e) => parId.get(e.poster_id)?.is_active && !parId.get(e.poster_id)?.ruul_ne_pas_inviter && !estPretRattrapage(situation(e)));
  const dejaEnvoye = (e: EtatParcours) => e.envois.some((x) => x.cle === cle && x.ok);
  const slack = await lienSlackInvitation(supabase);
  // Aperçu : des jetons fictifs, aucun mot de passe. Envoi : 3 jetons neufs à usage unique, un mot de passe unique.
  const rendre = (e: EtatParcours, j: { done: string; password: string; stop: string } = { done: "<jeton>", password: "<jeton>", stop: "<jeton>" }, motDePasse: string | null = e.premiere_connexion_at ? null : "••••••") => emailRattrapage(situation(e), {
    dashboard: URL_DASHBOARD_OS, slack, motDePasse: `${URL_DASHBOARD_OS}/r/password?t=${j.password}`,
    pret: `${URL_DASHBOARD_OS}/r/done?t=${j.done}`, stop: `${URL_DASHBOARD_OS}/r/stop?t=${j.stop}`,
  }, {
    motDePasse,
    debut: lundi === "2026-11-16" ? "Monday 16 November" : `Monday ${lundi}`,
    echeance: lundi === "2026-11-16" ? "Sunday 15 November, midnight (Paris time)" : "Sunday at midnight (Paris time)",
  });
  const auj = new Date().toISOString().slice(0, 10);
  const liste = dest.map((e) => ({
    poster_id: e.poster_id, prenom: e.prenom, email: e.email, jeton: !!e.ruul_jeton, deja_envoye: dejaEnvoye(e),
    email_deja_aujourdhui: e.envois.some((x) => x.ok && String(x.at).slice(0, 10) === auj),
    jamais_connecte: !e.premiere_connexion_at, ruul_active: e.ruul_compte === "active",
  }));
  if (body?.confirmer !== true) {
    const apercuIds = ids(body?.apercu_ids);
    const manque = (k: keyof ReturnType<typeof etapesFaites>) => dest.filter((e) => !etapesFaites(situation(e))[k]).length;
    return {
      ok: true, lundi, total: dest.length,
      detail: { jamais_connectes: manque("connexion"), sans_tiktok: manque("tiktok"), sans_warmup: manque("warmup"), sans_slack: manque("slack"), ruul_pas_fini: manque("ruul") },
      a_envoyer: dest.filter((e) => !dejaEnvoye(e) && e.email && e.ruul_jeton).length,
      sans_email_ou_jeton: dest.filter((e) => !e.email || !e.ruul_jeton).map((e) => e.poster_id), liste,
      apercus: dest.filter((e) => apercuIds.has(e.poster_id)).map((e) => ({ poster_id: e.poster_id, a: e.email, ...rendre(e) })),
    };
  }
  const max = Math.min(80, Math.max(1, Number(body?.max ?? 30)));
  let envoyes = 0;
  const erreurs: { poster_id: string; erreur: string }[] = [];
  for (const e of dest.filter((x) => !dejaEnvoye(x) && x.email && x.ruul_jeton).slice(0, max)) {
    // 3 jetons à usage unique (14 jours) pour les liens de CET email.
    const jetons: Record<string, string> = {};
    for (const a of ["done", "password", "stop"] as const) {
      const { data: j, error: errJ } = await supabase.rpc("lien_posteur_creer", { p_poster: e.poster_id, p_action: a, p_source: cle });
      if (errJ || typeof j !== "string") { erreurs.push({ poster_id: e.poster_id, erreur: `jeton : ${errJ?.message ?? "?"}` }); break; }
      jetons[a] = j;
    }
    if (Object.keys(jetons).length < 3) continue;
    // Jamais connecté (Max, 13/11) : un mot de passe UNIQUE et aléatoire, écrit dans l'email.
    let motDePasse: string | null = null;
    if (!e.premiere_connexion_at) {
      motDePasse = motDePasseRecrue();
      const { error: errMdp } = await supabase.auth.admin.updateUserById(e.poster_id, { password: motDePasse });
      if (errMdp) { erreurs.push({ poster_id: e.poster_id, erreur: `mot de passe : ${errMdp.message}` }); continue; }
    }
    const m = rendre(e, jetons as { done: string; password: string; stop: string }, motDePasse);
    const r = await envoyerEmail(e.email!, m.objet, m.html, m.texte, `${URL_DASHBOARD_OS}/r/stop?t=${jetons.stop}`, ["ruul", "rattrapage"]);
    await supabase.from("ruul_parcours_envois").upsert({ poster_id: e.poster_id, cle, type: "rattrapage", ok: r.ok, canaux: r.ok ? ["email"] : [], erreur: r.erreur, envoye_at: new Date().toISOString() },
      { onConflict: "poster_id,cle" });
    if (r.ok) envoyes++;
    else erreurs.push({ poster_id: e.poster_id, erreur: r.erreur ?? "erreur" });
  }
  const restants = dest.filter((x) => !dejaEnvoye(x) && x.email && x.ruul_jeton).length - envoyes - erreurs.length;
  return { ok: true, lundi, total: dest.length, envoyes, erreurs, restants: Math.max(0, restants) };
}

// ---------------------------------------------------------------------------
// 13/11 (Max) : le rattrapage des emails perdus. Brevo était plafonné (~300/jour du 10 au 12/11) puis
// bloqué le 13 à partir de 01:44 UTC. Règle d'or : seulement à ceux qui n'ont RIEN reçu (« delivered »
// dans Brevo), une seule fois, un seul email par personne aujourd'hui. Jamais de doublon.
//   1. le rattrapage de ce matin, pas délivré ni en attente → le MÊME email (contenu gardé par Brevo :
//      même mot de passe, mêmes liens) ;
//   2. les signés sans identifiants (liste de Max) : déjà connecté → rien ; rattrapage délivré ou en
//      attente → rien (couvert) ; sinon (et pas déjà dans 1) → la bienvenue OS, mot de passe neuf ;
//   3. les autres posteurs Ruul avec au moins un email perdu depuis le 10/11 → l'email le plus utile
//      pour leur situation ACTUELLE (pas l'ancien), sauf s'ils ont déjà reçu un email aujourd'hui.
// ---------------------------------------------------------------------------

/** L'email le plus utile maintenant : la première étape qui manque (connexion, TikTok, warm-up, Ruul, Slack). */
function emailUtile(e: EtatParcours): TypeParcours | null {
  if (!e.premiere_connexion_at) return "jamais_connecte";
  if (e.tiktok_existe !== true) return "tiktok";
  if (!e.warmup_started_at || (e.abonnements ?? 0) < 5) return "warmup";
  // Ruul : seulement une fois invité dans Ruul (A : invitation à ouvrir ; B : compte connecté, reste à finir).
  if (e.ruul_statut === "invite") return e.ruul_compte === "active" ? "invite_b" : "invite_a";
  if (!e.slack_user_id) return "slack";
  return null;
}

const jourParis = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

/** Sujet de l'email de rattrapage du 13/11 (« Anna, here's what's left before you start on Monday »). */
const SUJET_RATTRAPAGE = /what's left before you start/i;

async function enParallele<T, R>(liste: T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const res: R[] = new Array(liste.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, liste.length) }, async () => {
    while (i < liste.length) {
      const k = i++;
      res[k] = await f(liste[k]);
    }
  }));
  return res;
}

// deno-lint-ignore no-explicit-any
async function perdus(supabase: Supabase, body: any) {
  const depuis = String(body?.depuis ?? "2026-11-10");
  const cleRattrapage = String(body?.cle_rattrapage ?? "rattrapage:2026-11-16");
  const bienvenueIds = ids(body?.bienvenue);
  const exclure = ids(body?.exclure);
  const maintenant = new Date();
  const auj = jourParis(maintenant);
  const compte = await brevoGet("/account");
  if (!compte.ok) return { ok: false, error: `Brevo : ${compte.erreur}` };
  const credits = creditsEmail((compte.data as { plan?: unknown } | null)?.plan);

  const { data, error } = await supabase.rpc("ruul_parcours_etat");
  if (error) throw error;
  const etats = (data ?? []) as EtatParcours[];
  const { data: profils, error: errP } = await supabase.from("profiles")
    .select("id, ruul_email, email_perso, ruul_ne_pas_inviter").in("id", etats.map((e) => e.poster_id));
  if (errP) throw errP;
  const profil = new Map(((profils ?? []) as { id: string; ruul_email: string | null; email_perso: string | null; ruul_ne_pas_inviter: boolean | null }[]).map((p) => [p.id, p]));
  const { data: deja } = await supabase.from("ruul_parcours_envois").select("poster_id, cle, ok")
    .or(`cle.eq.${cleRattrapage},cle.like.perdus:*,cle.eq.renvoi:${cleRattrapage}`).limit(900);
  const envoisCle = (id: string, test: (cle: string) => boolean) => ((deja ?? []) as { poster_id: string; cle: string; ok: boolean }[]).some((x) => x.poster_id === id && x.ok && test(x.cle));

  // Brevo : tous les emails de chaque posteur depuis le 10/11 (toutes ses adresses).
  const parPosteur = new Map<string, MessageBrevo[]>();
  const erreursBrevo: string[] = [];
  await enParallele(etats, 6, async (e) => {
    const p = profil.get(e.poster_id);
    const adresses = [...new Set([e.email, p?.ruul_email, p?.email_perso].filter((x): x is string => !!x).map((x) => x.trim().toLowerCase()))];
    const msgs: MessageBrevo[] = [];
    for (const a of adresses) {
      const r = await evenementsBrevo({ email: a, startDate: depuis, endDate: auj });
      if (!r.ok) { erreursBrevo.push(`${e.poster_id} : ${r.erreur}`); continue; }
      msgs.push(...messagesParEmail(r.evenements, maintenant));
    }
    parPosteur.set(e.poster_id, msgs);
  });
  if (erreursBrevo.length > etats.length / 4) return { ok: false, error: `Brevo : ${erreursBrevo.length} lectures en erreur`, exemples: erreursBrevo.slice(0, 5) };

  type Plan = { poster_id: string; prenom: string | null; cat: 1 | 2 | 3; type: string; message_id?: string; email: string };
  const plan: Plan[] = [];
  const ignores: Record<string, number> = {};
  const ignorer = (raison: string) => { ignores[raison] = (ignores[raison] ?? 0) + 1; };
  const adressesRefusees: { prenom: string | null; email: string; raison: string | null }[] = [];
  const etatsVus: Record<string, number> = {};
  let rattrapageSansTrace = 0;
  for (const e of etats) {
    const msgs = parPosteur.get(e.poster_id) ?? [];
    for (const m of msgs) {
      const k = `${m.etat} [${m.evenements.join("+")}]`;
      etatsVus[k] = (etatsVus[k] ?? 0) + 1;
      if (m.etat === "adresse_refusee") adressesRefusees.push({ prenom: e.prenom, email: m.email, raison: m.raison });
    }
    if (exclure.has(e.poster_id)) { if (msgs.some((m) => m.etat === "perdu")) ignorer("exclu par Max"); continue; }
    if (e.relances_stop_at || profil.get(e.poster_id)?.ruul_ne_pas_inviter) { if (msgs.some((m) => m.etat === "perdu")) ignorer("arrêté ou mis de côté"); continue; }
    if (envoisCle(e.poster_id, (c) => c.startsWith("perdus:") || c === `renvoi:${cleRattrapage}`)) { ignorer("déjà rattrapé"); continue; }
    const rattr = msgs.filter((m) => SUJET_RATTRAPAGE.test(m.sujet));
    const etatRattr: EtatMessage | null = meilleurEtat(rattr);
    if (!rattr.length && envoisCle(e.poster_id, (c) => c === cleRattrapage)) rattrapageSansTrace++;
    const recuAujourdhui = msgs.some((m) => m.etat === "recu" && m.date && jourParis(new Date(m.date)) === auj);
    // 1. Le rattrapage de ce matin, perdu.
    if (envoisCle(e.poster_id, (c) => c === cleRattrapage) && rattr.length && etatRattr === "perdu") {
      const m = rattr.find((x) => x.etat === "perdu")!;
      plan.push({ poster_id: e.poster_id, prenom: e.prenom, cat: 1, type: "rattrapage (même email)", message_id: m.message_id, email: m.email });
      continue;
    }
    // 2. Les signés sans identifiants (liste de Max).
    if (bienvenueIds.has(e.poster_id)) {
      if (e.premiere_connexion_at) ignorer("2 : déjà connecté");
      else if (etatRattr === "recu" || etatRattr === "en_attente") ignorer("2 : couvert par le rattrapage");
      else if (recuAujourdhui) ignorer("2 : un email déjà reçu aujourd'hui");
      else if (!e.email) ignorer("2 : sans adresse email");
      else plan.push({ poster_id: e.poster_id, prenom: e.prenom, cat: 2, type: "bienvenue", email: e.email });
      continue;
    }
    // 3. Les autres : au moins un email perdu depuis le 10/11.
    if (!msgs.some((m) => m.etat === "perdu")) continue;
    if (etatRattr === "recu" || etatRattr === "en_attente") { ignorer("3 : le rattrapage (reçu) couvre tout"); continue; }
    if (recuAujourdhui) { ignorer("3 : un email déjà reçu aujourd'hui"); continue; }
    if (!e.email) { ignorer("3 : sans adresse email"); continue; }
    const t = emailUtile(e);
    if (!t) { ignorer("3 : tout est fait"); continue; }
    plan.push({ poster_id: e.poster_id, prenom: e.prenom, cat: 3, type: t, email: e.email });
  }
  const parCat = (c: number) => plan.filter((p) => p.cat === c);
  const parType = (l: Plan[]) => l.reduce<Record<string, number>>((a, p) => ({ ...a, [p.type]: (a[p.type] ?? 0) + 1 }), {});
  const resume = {
    credits_brevo: credits, depuis, posteurs_verifies: etats.length, lectures_brevo_en_erreur: erreursBrevo.length,
    categorie_1: parCat(1).length, categorie_2: parCat(2).length, categorie_3: parCat(3).length, categorie_3_par_email: parType(parCat(3)),
    total_personnes: new Set(plan.map((p) => p.poster_id)).size, ignores, rattrapage_sans_trace_brevo: rattrapageSansTrace, adresses_refusees: adressesRefusees, etats_brevo_vus: etatsVus,
  };
  if (body?.confirmer !== true) {
    return { ok: true, ...resume, liste: plan.map((p) => ({ cat: p.cat, prenom: p.prenom, email: p.email, type: p.type, poster_id: p.poster_id })) };
  }

  // L'envoi, par lots (max par appel) ; relancer l'action jusqu'à restants = 0 (les envoyés sont sautés).
  const max = Math.min(60, Math.max(1, Number(body?.max ?? 30)));
  const slack = await lienSlackInvitation(supabase);
  const parId = new Map(etats.map((e) => [e.poster_id, e]));
  const bilan: Record<string, unknown>[] = [];
  for (const p of plan.slice(0, max)) {
    const e = parId.get(p.poster_id)!;
    if (p.cat === 1) {
      const c = await contenuBrevo(p.message_id!);
      if ("erreur" in c) { bilan.push({ poster: p.poster_id, cat: 1, ok: false, erreur: c.erreur }); continue; }
      const r = await envoyerSuivi({ to: p.email, objet: c.objet, html: c.html, texte: texteDepuisHtml(c.html), stop: lienStopDansHtml(c.html) ?? URL_DASHBOARD_OS, tags: ["ruul", "rattrapage", "renvoi"] });
      await supabase.from("ruul_parcours_envois").upsert({ poster_id: p.poster_id, cle: `renvoi:${cleRattrapage}`, type: "rattrapage", ok: r.ok, canaux: r.ok ? ["email"] : [], erreur: r.erreur, envoye_at: new Date().toISOString() },
        { onConflict: "poster_id,cle" });
      bilan.push({ poster: p.poster_id, cat: 1, ok: r.ok, erreur: r.erreur });
      continue;
    }
    const type = p.type as TypeParcours;
    const numero = type === "ruul" ? 1 : undefined;
    bilan.push({ cat: p.cat, ...(await executer(supabase, e, { type, cle: `perdus:${type}`, numero }, slack, true)) });
  }
  return { ok: true, ...resume, envoyes: bilan.filter((b) => b.ok).length, erreurs: bilan.filter((b) => !b.ok), restants: Math.max(0, plan.length - max) };
}

// ---------------------------------------------------------------------------
// 0696 : les liens à usage unique des emails (pages /r/… du dashboard)
// ---------------------------------------------------------------------------

// Les pages /r/… (GET) et l'admin (POST, functions.invoke) : le preflight doit accepter les deux.
const CORS_LIEN: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type, accept, x-cron-secret",
};

/**
 * a = done | password | stop. Sans confirme : vérifie seulement le jeton (la page demande « Are you sure? »).
 * Avec confirme : fait l'action, puis le jeton est consommé. Les textes vont tels quels au posteur (anglais).
 */
async function utiliserLien(supabase: Supabase, jeton: string, a: string, confirme: boolean): Promise<Record<string, unknown>> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(jeton) || !["done", "password", "stop"].includes(a)) return { ok: false, raison: "introuvable" };
  const { data: v, error } = await supabase.rpc("lien_posteur_utiliser", { p_jeton: jeton, p_action: a, p_lire: true });
  if (error) return { ok: false, raison: "erreur" };
  const lu = v as { ok: boolean; raison?: string; poster_id?: string };
  if (!lu.ok) return { ok: false, raison: lu.raison ?? "introuvable" };
  if (!confirme) return { ok: true, confirmer: true };
  const { data: pr } = await supabase.from("profiles").select("id, email, is_active, ruul_jeton").eq("id", lu.poster_id!).maybeSingle();
  if (!pr?.id) return { ok: false, raison: "introuvable" };
  let resultat: Record<string, unknown>;
  if (a === "done") {
    if (!pr.ruul_jeton) return { ok: false, raison: "erreur" };
    const { error: e } = await supabase.rpc("ruul_pret_jeton", { p_jeton: pr.ruul_jeton });
    if (e) return { ok: false, raison: "erreur" };
    resultat = { ok: true, fait: "done" };
  } else if (a === "stop") {
    if (!pr.ruul_jeton) return { ok: false, raison: "erreur" };
    const { data: d, error: e } = await supabase.rpc("ruul_arret_jeton", { p_jeton: pr.ruul_jeton });
    if (e || d !== true) return { ok: false, raison: "erreur" };
    resultat = { ok: true, fait: "stop" };
    await confirmerArret(supabase, pr.id).catch(() => null);
  } else {
    if (!pr.is_active) return { ok: false, raison: "introuvable" };
    const motDePasse = motDePasseRecrue();
    const { error: e } = await supabase.auth.admin.updateUserById(pr.id, { password: motDePasse });
    if (e) return { ok: false, raison: "erreur" };
    resultat = { ok: true, fait: "password", login: pr.email, mot_de_passe: motDePasse, dashboard: URL_DASHBOARD_OS };
  }
  await supabase.rpc("lien_posteur_utiliser", { p_jeton: jeton, p_action: a, p_lire: false });
  return resultat;
}

/** v2 : l'email court de confirmation après « I do not wish to continue » (une fois, sans lien d'arrêt). */
async function confirmerArret(supabase: Supabase, posterId: string) {
  if (await reglageTexte(supabase, "ruul_emails_v2") !== "on") return;
  const { data: p } = await supabase.from("profiles").select("prenom, ruul_email, email_perso, email, canal_paie").eq("id", posterId).maybeSingle();
  const to = p?.ruul_email || p?.email_perso;
  if (!to) return;
  const m = emailParcours("arret", {
    prenom: p?.prenom ?? null, login: p?.email ?? null, motDePasse: "", dashboard: URL_DASHBOARD_OS, handle: null, slack: "",
    cohorte_lundi: null, ruul_email: p?.ruul_email ?? null, abonnements: null,
    // 03/12 : un posteur Mellow : « still paid through Mellow ».
    plateforme: p?.canal_paie === "mellow" ? "mellow" : "ruul",
  }, URL_DASHBOARD_OS);
  const r = await emailTraduit(supabase, posterId, { objet: m.objet, corps: m.corps, bouton: null, lienStop: URL_DASHBOARD_OS, sansPied: true, titre: "Vik Studios" }, [p?.prenom]);
  const env = await envoyerEmail(to, r.objet, r.html, r.texte, URL_DASHBOARD_OS, ["ruul", "parcours", "arret"]);
  await supabase.from("ruul_parcours_envois").upsert({ poster_id: posterId, cle: "arret", type: "arret", ok: env.ok, canaux: env.ok ? ["email"] : [], erreur: env.erreur, envoye_at: new Date().toISOString() },
    { onConflict: "poster_id,cle" });
}

// ---------------------------------------------------------------------------
// 30/11 (Max) : la relance groupée d'une cohorte, une seule fois par personne et par jour.
//   a) jamais connecté : son login et son lien personnel « Set my password » (mot_de_passe_lien_creer, comme la
//      relance « log in » de recrues-check et l'action du support : aucun mot de passe n'est créé ici) ;
//   b) pas de warm-up lancé (comptes perso) : les étapes du warm-up ;
//   c) posteur Ruul pas READY : son lien Ruul (lienRuul) et l'étape qui bloque (resteRuul, selon son statut).
// Email à sa vraie adresse (ruul_adresse_joignable), traduit dans sa langue (emailTraduit), avec le lien d'arrêt ;
// WhatsApp seulement avec son accord (posteur_contacts), garde-fous des relances WhatsApp compris.
// Sans confirmer: true : la simulation (rien n'est envoyé ni écrit). Journal : ruul_parcours_envois (cle
// relance_cohorte:<cohorte>:<jour>), posé AVANT l'envoi : jamais deux fois la même personne le même jour.
// ---------------------------------------------------------------------------

const EN_COURS = "en cours";
const LIEN_RUUL_APERCU = "(personal Ruul link, created when the message is sent)";

/** Le cache des traductions lu sans jamais être écrit (simulation). */
function lectureSeule(supabase: Supabase): Supabase {
  return {
    from: (t: string) => {
      const q = supabase.from(t);
      return { select: q.select.bind(q), upsert: () => Promise.resolve({ data: null, error: null }) };
    },
  } as unknown as Supabase;
}

interface ProfilCohorte {
  id: string;
  prenom: string | null;
  email: string | null;
  canal_paie: string | null;
  ruul_onboarding: string | null;
  ruul_email: string | null;
  ruul_jeton: string | null;
  ruul_ne_pas_inviter: string | null;
  ruul_retire_at: string | null;
  relances_stop_at: string | null;
  premiere_connexion_at: string | null;
}

interface LigneCohorte {
  p: ProfilCohorte;
  r: RecrueCohorte;
  sections: SectionRelance[];
  cas: string | null;
  exclusion: string | null;
  handle: string | null;
  adresse: string | null;
  /** Le WhatsApp prévu (null : pas d'accord) ; `refus` : pourquoi il ne part pas. */
  wa: { e164: string; modele: { nom: string; langue: string; variables: string[] } | null; libre: boolean; refus: string | null } | null;
}

// deno-lint-ignore no-explicit-any
async function relanceCohorte(supabase: Supabase, body: any) {
  const cohorte = String(body?.cohorte ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cohorte)) return { ok: false, error: "cohorte (lundi AAAA-MM-JJ) obligatoire" };
  const confirmer = body?.confirmer === true;
  const filtre = ids(body?.poster_ids);
  const exclureVoixJoin = body?.exclure_voix_join === true;
  // 30/11 (Max) : WhatsApp allumé après l'envoi des emails du jour. Ce mode n'envoie QUE le WhatsApp (modèle approuvé),
  // à ceux déjà relancés aujourd'hui sans WhatsApp ; jamais un 2e email, jamais un nouveau lien de mot de passe.
  const waSeul = body?.whatsapp_seul === true;
  const max = Math.min(150, Math.max(1, Number(body?.max ?? 60)));
  const maintenant = new Date();
  const jour = jourParis(maintenant);
  const cle = `relance_cohorte:${cohorte}:${jour}`;

  if (confirmer) {
    if (await bloquer(supabase, { fonction: "ruul", action: "relance_cohorte" })) return { ok: false, error: PAUSE };
    if (!dansFenetre(maintenant, "ruul")) return { ok: false, error: "hors de la fenêtre 9 h–20 h (Paris) : rien n'est parti" };
  }

  // 1. La cohorte (actifs), filtrée par poster_ids si donnés.
  let q = supabase.from("profiles")
    .select("id, prenom, email, canal_paie, ruul_onboarding, ruul_email, ruul_jeton, ruul_ne_pas_inviter, ruul_retire_at, relances_stop_at, premiere_connexion_at")
    .eq("cohorte_lundi", cohorte).eq("is_active", true);
  if (filtre.size) q = q.in("id", [...filtre]);
  const { data: profils, error } = await q;
  if (error) throw error;
  const liste = (profils ?? []) as ProfilCohorte[];
  const tous = liste.map((p) => p.id);

  // 2. Ce qui manque et ce qui écarte (lectures par lots de 100).
  const [comptes, npc, arrets, pauses, demandes, deja, faitsWa] = await Promise.all([
    lireParLots(tous, "comptes", (l) => supabase.from("comptes").select("poster_id, handle_tiktok, warmup_started_at, is_active, created_at")
      .in("poster_id", l).eq("type_compte", "perso").order("created_at", { ascending: true })),
    lireParLots(tous, "ne_plus_contacter", (l) => supabase.from("ne_plus_contacter").select("poster_id").in("poster_id", l).is("leve_at", null)),
    lireParLots(tous, "arrets", (l) => supabase.from("arrets").select("poster_id").in("poster_id", l).is("annule_at", null)),
    lireParLots(tous, "posteur_pauses", (l) => supabase.from("posteur_pauses").select("poster_id").in("poster_id", l).gt("jusqu_au", maintenant.toISOString())),
    lireParLots(tous, "demandes_arret", (l) => supabase.from("demandes_arret").select("poster_id").in("poster_id", l).is("decision", null)),
    lireParLots(tous, "ruul_parcours_envois", (l) => supabase.from("ruul_parcours_envois").select("poster_id, ok, canaux, erreur").in("poster_id", l).eq("cle", cle)),
    supabase.rpc("whatsapp_relances_faits").then(({ data, error: e }) => {
      if (e) throw new Error(`whatsapp_relances_faits : ${e.message}`);
      return (data ?? []) as FaitsRelance[];
    }),
  ]);
  const warmup = new Set<string>();
  const handles = new Map<string, string>();
  for (const c of comptes as { poster_id: string; handle_tiktok: string | null; warmup_started_at: string | null; is_active: boolean | null }[]) {
    if (c.warmup_started_at) warmup.add(c.poster_id);
    if (c.handle_tiktok && c.is_active !== false && !handles.has(c.poster_id)) handles.set(c.poster_id, c.handle_tiktok.replace(/^@/, ""));
  }
  const setDe = (x: unknown[]) => new Set((x as { poster_id: string }[]).map((y) => y.poster_id));
  const [nePlus, arretes, enPause] = [setDe(npc), setDe(arrets), setDe([...pauses, ...demandes])];
  const lignesDuJour = deja as { poster_id: string; ok: boolean; canaux: string[] | null; erreur: string | null }[];
  const dejaFait = waSeul
    ? new Set(lignesDuJour.filter((d) => (d.canaux ?? []).includes("whatsapp")).map((d) => d.poster_id))
    : new Set(lignesDuJour.filter((d) => d.ok || (d.canaux ?? []).length > 0 || d.erreur === EN_COURS).map((d) => d.poster_id));
  const relancesDuJour = new Set(lignesDuJour.filter((d) => (d.canaux ?? []).length > 0).map((d) => d.poster_id));
  const voix = await voixJoin(supabase);
  // Connecté : premiere_connexion_at, sinon la dernière connexion lue dans auth.users (last_sign_in_at).
  const connectes = new Set(liste.filter((p) => p.premiere_connexion_at).map((p) => p.id));
  await enParallele(liste.filter((p) => !p.premiere_connexion_at), 8, async (p) => {
    const { data } = await supabase.auth.admin.getUserById(p.id);
    if (data?.user?.last_sign_in_at) connectes.add(p.id);
  });
  // L'adresse email joignable (Ruul, candidature, email perso ; jamais le login @sophia.com ni une adresse revenue).
  const adresses = new Map<string, string>();
  await enParallele(liste, 8, async (p) => {
    const { data } = await supabase.rpc("ruul_adresse_joignable", { p_poster: p.id });
    if (typeof data === "string" && data && !adresseDeConnexion(data)) adresses.set(p.id, data);
  });

  // 3. WhatsApp : accord, garde-fous des relances (arrêt, absence, panne, 1/jour, 4/semaine, 9 h – 21 h), mode test,
  // second verrou whatsapp_relances.live, modèle APPROVED ; texte libre seulement dans la fenêtre de 24 h.
  const modeWa = await lireModeWhatsApp(supabase);
  const reglageWa = await reglageTexte(supabase, "whatsapp_relances") as { live?: unknown } | null;
  const verrouWa = modeLive(modeWa) && reglageWa?.live !== true ? "WhatsApp verrouillé (réglage whatsapp_relances.live éteint)" : null;
  const approuves = new Set([...await modelesApprouves(supabase)].filter((n) => !MODELES_ECARTES_RELANCE.includes(n)));
  const dansCohorte = new Set(tous);
  const faitsParPosteur = new Map<string, FaitsRelance>();
  for (const f of faitsWa) {
    if (!f.poster_id || !dansCohorte.has(f.poster_id)) continue;
    const avant = faitsParPosteur.get(f.poster_id);
    if (!avant || (!avant.optin_at && f.optin_at)) faitsParPosteur.set(f.poster_id, f);
  }
  const numeros = [...faitsParPosteur.values()].map((f) => f.e164);
  const derniers = new Map<string, string>();
  if (numeros.length) {
    const recus = await lireParLots(numeros, "whatsapp_recus", (l) => supabase.from("whatsapp_recus").select("de, recu_at").in("de", l));
    for (const x of recus as { de: string; recu_at: string }[]) if (!derniers.has(x.de) || derniers.get(x.de)! < x.recu_at) derniers.set(x.de, x.recu_at);
  }

  const lignes: LigneCohorte[] = liste.map((p) => {
    const f = faitsParPosteur.get(p.id);
    const r: RecrueCohorte = {
      poster_id: p.id, connecte: connectes.has(p.id), warmup_lance: warmup.has(p.id), canal_paie: p.canal_paie, ruul_onboarding: p.ruul_onboarding,
      ruul_ecarte: !!String(p.ruul_ne_pas_inviter ?? "").trim() || !!p.ruul_retire_at, relances_stop_at: p.relances_stop_at,
      ne_plus_contacter: nePlus.has(p.id), arrete: arretes.has(p.id), en_pause: enPause.has(p.id), deja_aujourdhui: dejaFait.has(p.id),
      email: adresses.has(p.id), whatsapp: !!f?.optin_at && !f?.optout_at, voix_join: voix.has(p.id),
    };
    const sections = sectionsRelance(r);
    let wa: LigneCohorte["wa"] = null;
    if (r.whatsapp && f) {
      const type = typeWhatsAppRelance(sections);
      const libre = fenetreOuverte(derniers.get(f.e164), maintenant);
      const modele = type ? modeleRelance(type, { ...f, handle: handles.get(p.id) ?? null }, approuves) : null;
      const refus = verrouWa ?? refusRelance({
        modeAutorise: numeroAutorise(modeWa, f.e164), optin: true, optout: false, arrete: !!f.arrete, absent: !!f.absent, panne: !!f.panne,
        envoisJour: f.envois_jour ?? 0, envoisSemaine: f.envois_semaine ?? 0, heureOk: heureOkWhatsApp(paysRelance(f), maintenant),
      }) ?? (libre || modele ? null : "modèle pas approuvé chez Meta");
      wa = { e164: f.e164, modele: libre ? null : modele, libre, refus };
    }
    let exclusion = exclusionRelance(r, sections, { exclureVoixJoin });
    if (!exclusion && !r.email && wa?.refus) exclusion = `pas d'email, WhatsApp impossible (${wa.refus})`;
    return { p, r, sections, cas: casRelance(sections), exclusion, handle: handles.get(p.id) ?? null, adresse: adresses.get(p.id) ?? null, wa };
  });
  const waPart = (l: LigneCohorte) => !!l.wa && !l.wa.refus;
  // whatsapp_seul : ceux déjà relancés aujourd'hui (email parti), avec un WhatsApp possible par modèle.
  const cibles = lignes.filter((l) => !l.exclusion && (!waSeul || (relancesDuJour.has(l.p.id) && waPart(l) && !!l.wa!.modele)));
  const bilan = {
    ok: true, cohorte, jour, simulation: !confirmer,
    pause: await automationEnPause(supabase), fenetre_9h_20h_paris: dansFenetre(maintenant, "ruul"),
    total_actifs: liste.length,
    // Les cas de la demande sur toute la cohorte (avant exclusions) : a jamais connecté, b connecté sans warm-up, c Ruul pas READY.
    cohorte_cas: {
      a_jamais_connecte: lignes.filter((l) => l.sections.includes("connexion")).length,
      b_connecte_sans_warmup: lignes.filter((l) => !l.sections.includes("connexion") && l.sections.includes("warmup")).length,
      c_ruul_pas_ready: lignes.filter((l) => l.sections.includes("ruul")).length,
      stop: lignes.filter((l) => l.r.relances_stop_at).length,
    },
    a_relancer: cibles.length,
    par_cas: compter(cibles, (l) => l.cas),
    par_section: compter(cibles.flatMap((l) => l.sections), (s) => s),
    ruul_par_statut: compter(cibles.filter((l) => l.sections.includes("ruul")), (l) => l.p.ruul_onboarding ?? "inconnu"),
    exclus: compter(lignes, (l) => l.exclusion),
    voix_join_dans_les_cibles: cibles.filter((l) => l.r.voix_join).length,
    email: { partiraient: cibles.filter((l) => l.adresse).length, sans_adresse: cibles.filter((l) => !l.adresse).length },
    whatsapp: {
      avec_accord: cibles.filter((l) => l.wa).length,
      partiraient: cibles.filter(waPart).length,
      texte_libre_24h: cibles.filter((l) => waPart(l) && l.wa!.libre).length,
      modeles: compter(cibles.filter(waPart), (l) => l.wa!.libre ? "texte_libre" : l.wa!.modele?.nom ?? null),
      refus: compter(cibles.filter((l) => l.wa?.refus), (l) => l.wa!.refus),
      verrou: verrouWa,
    },
  };

  const reglageConnect = await lireReglageConnect(supabase);
  /** Le message d'une personne : anglais (source), puis rendu traduit. `envoi` : les vrais liens personnels. */
  const preparer = async (l: LigneCohorte, envoi: boolean) => {
    const { p } = l;
    let ruulLien: string | null = null;
    if (l.sections.includes("ruul")) {
      if (envoi) ruulLien = await lienRuul(supabase, p.id, reglageConnect).catch(() => null);
      else if (reglageConnect.connect_actif) {
        // Simulation : le lien gardé s'il est encore frais, jamais d'appel à Ruul (il créerait un lien).
        const { data: lien } = await supabase.from("ruul_liens").select("url, cree_at, env").eq("poster_id", p.id).maybeSingle();
        ruulLien = lienFrais(lien as { url: string; cree_at: string; env: string } | null, reglageConnect.env) ? (lien as { url: string }).url : LIEN_RUUL_APERCU;
      }
    }
    const t = texteRelanceCohorte(l.sections, {
      prenom: p.prenom, dashboard: URL_DASHBOARD_OS, login: p.email, lienMotDePasse: envoi ? VAR_LIEN_MOT_DE_PASSE : LIEN_APERCU,
      handle: l.handle, ruul_onboarding: p.ruul_onboarding, ruul_email: p.ruul_email, ruul_lien: ruulLien,
    });
    let corps = t.corps;
    if (envoi && l.sections.includes("connexion")) {
      // Le lien personnel « Set my password » (14 jours, usage unique), créé maintenant.
      const lien = await avecLienMotDePasse(supabase, p.id, corps, URL_DASHBOARD_OS, "ruul:relance_cohorte");
      if (lien.erreur) return { erreur: lien.erreur };
      corps = lien.texte;
    }
    const lienStop = p.ruul_jeton ? `${URL_FONCTION}?stop=${envoi ? p.ruul_jeton : "<jeton>"}` : URL_DASHBOARD_OS;
    const trad = envoi ? supabase : lectureSeule(supabase);
    const secrets = [p.prenom, p.email, p.ruul_email];
    const langue = await langueDuPosteur(supabase, p.id);
    const email = await emailTraduit(supabase, p.id, { objet: t.objet, corps, bouton: t.bouton, lienStop }, secrets, trad);
    let waTexte: string | null = null;
    if (l.wa?.libre) {
      const { champs } = await traduireChamps(trad, langue, { corps }, secrets.filter((x): x is string => !!x));
      waTexte = texteWhatsAppRelance(champs.corps);
    }
    // account_ready sans email : le lien « Set my password » à la place du lien du dashboard.
    const lienMdp = corps.match(/https?:\/\/\S+\/set-password\?t=\S+/)?.[0] ?? null;
    const modele = l.wa?.modele && l.wa.modele.nom === "account_ready" && !l.adresse && lienMdp
      ? { ...l.wa.modele, variables: [l.wa.modele.variables[0], lienMdp] } : l.wa?.modele ?? null;
    return { erreur: null, email, lienStop, waTexte, modele, langue };
  };

  if (!confirmer) {
    // 3 aperçus complets (un par cas, dans une autre langue que l'anglais si possible) ; rien n'est envoyé ni écrit.
    const apercus: Record<string, unknown>[] = [];
    const choix: [string, (l: LigneCohorte) => boolean][] = [
      ["a", (l) => l.sections.includes("connexion")],
      ["b", (l) => !l.sections.includes("connexion") && l.sections.includes("warmup")],
      ["c", (l) => l.cas === "c"],
    ];
    for (const [nom, ok] of choix) {
      const candidats = cibles.filter(ok).slice(0, 15);
      let choisi = candidats[0];
      for (const l of candidats) {
        if ((await langueDuPosteur(supabase, l.p.id)) !== "en") {
          choisi = l;
          break;
        }
      }
      if (!choisi) continue;
      const m = await preparer(choisi, false);
      if (!("email" in m) || !m.email) continue;
      apercus.push({
        cas: nom, cas_complet: choisi.cas, poster_id: choisi.p.id, prenom: choisi.p.prenom, langue: m.langue, a: choisi.adresse,
        objet: m.email.objet, texte: m.email.texte,
        whatsapp: choisi.wa ? { refus: choisi.wa.refus, texte_libre: m.waTexte, modele: m.modele } : null,
      });
    }
    return { ...bilan, apercus, consigne: "simulation : rien n'est parti ni écrit. confirmer: true pour envoyer." };
  }

  // 4. L'envoi : la ligne du journal d'abord (jamais deux fois le même jour), puis l'email et le WhatsApp.
  const debut = Date.now();
  const resultats: { poster_id: string; cas: string | null; canaux: string[]; erreur: string | null; ignore?: string }[] = [];
  if (waSeul) {
    // Le WhatsApp seul, par modèle approuvé, ajouté à la ligne du journal d'aujourd'hui (canaux + « whatsapp »).
    await enParallele(cibles.slice(0, max), 4, async (l) => {
      if (Date.now() - debut > 100_000) return;
      const base = { poster_id: l.p.id, cas: l.cas, canaux: [] as string[], erreur: null as string | null };
      const { data: ligne } = await supabase.from("ruul_parcours_envois").select("canaux").eq("poster_id", l.p.id).eq("cle", cle).maybeSingle();
      const avant = ((ligne as { canaux: string[] | null } | null)?.canaux ?? []);
      if (avant.includes("whatsapp")) return void resultats.push({ ...base, ignore: "WhatsApp déjà parti aujourd'hui" });
      try {
        const langue = await langueDuPosteur(supabase, l.p.id);
        const w = await envoyerWhatsApp(supabase, {
          e164: l.wa!.e164, posterId: l.p.id, motif: "relance_cohorte", cle: `relance_cohorte:${l.p.id}:${jour}`, modele: l.wa!.modele, langueCible: langue,
          // 0913 : un numéro refusé pour de bon par Meta (131026, 130497) n'est plus essayé.
          sauterSiInjoignable: true,
        });
        if (w.ok) base.canaux.push("whatsapp");
        else base.erreur = `whatsapp : ${w.erreur ?? w.statut}`;
      } catch (e) {
        base.erreur = messageErreur(e);
      }
      if (base.canaux.length) {
        await supabase.from("ruul_parcours_envois").update({ ok: true, canaux: [...avant, "whatsapp"] }).eq("poster_id", l.p.id).eq("cle", cle);
      }
      resultats.push(base);
    });
    return {
      ...bilan, whatsapp_seul: true,
      whatsapps: resultats.filter((x) => x.canaux.includes("whatsapp")).length,
      echecs: resultats.filter((x) => !x.canaux.length && !x.ignore).length,
      deja: resultats.filter((x) => x.ignore).length,
      restants: Math.max(0, cibles.length - resultats.length),
      erreurs: resultats.filter((x) => x.erreur).slice(0, 30),
    };
  }
  await enParallele(cibles.slice(0, max), 4, async (l) => {
    if (Date.now() - debut > 100_000) return;
    const base = { poster_id: l.p.id, cas: l.cas, canaux: [] as string[], erreur: null as string | null };
    const at = new Date().toISOString();
    const { error: eIns } = await supabase.from("ruul_parcours_envois")
      .insert({ poster_id: l.p.id, cle, type: "relance_cohorte", ok: false, canaux: [], erreur: EN_COURS, envoye_at: at });
    if (eIns) {
      if (eIns.code !== "23505") return void resultats.push({ ...base, erreur: `journal : ${eIns.message}` });
      // Une ligne d'aujourd'hui sans aucun canal parti (échec) : reprise ; sinon déjà relancé.
      const { data: repris } = await supabase.from("ruul_parcours_envois").update({ erreur: EN_COURS, envoye_at: at })
        .eq("poster_id", l.p.id).eq("cle", cle).eq("ok", false).eq("canaux", "{}").neq("erreur", EN_COURS).select("id");
      if (!repris?.length) return void resultats.push({ ...base, ignore: "déjà relancé aujourd'hui" });
    }
    const erreurs: string[] = [];
    try {
      const m = await preparer(l, true);
      if (!("email" in m) || !m.email) erreurs.push(m.erreur ?? "message non préparé");
      else {
        if (l.adresse) {
          const r = await envoyerEmail(l.adresse, m.email.objet, m.email.html, m.email.texte, m.lienStop, ["relance_cohorte", cohorte, ...l.sections]);
          if (r.ok) base.canaux.push(r.en_file ? "email_en_file" : "email");
          else erreurs.push(`email : ${r.erreur}`);
        }
        if (l.wa && !l.wa.refus && (m.waTexte || m.modele)) {
          const w = await envoyerWhatsApp(supabase, {
            e164: l.wa.e164, posterId: l.p.id, motif: "relance_cohorte", cle: `relance_cohorte:${l.p.id}:${jour}`,
            ...(m.waTexte ? { texte: m.waTexte } : { modele: m.modele, langueCible: m.langue }),
            // 0913 : un numéro refusé pour de bon par Meta (131026, 130497) n'est plus essayé (l'email part quand même).
            sauterSiInjoignable: true,
          });
          if (w.ok) base.canaux.push("whatsapp");
          else erreurs.push(`whatsapp : ${w.erreur ?? w.statut}`);
        }
      }
    } catch (e) {
      erreurs.push(messageErreur(e));
    }
    base.erreur = erreurs.length ? erreurs.join(" ; ") : null;
    await supabase.from("ruul_parcours_envois")
      .update({ ok: base.canaux.length > 0, canaux: base.canaux, erreur: base.erreur ?? (base.canaux.length ? null : "aucun canal") })
      .eq("poster_id", l.p.id).eq("cle", cle);
    resultats.push(base);
  });
  const partis = resultats.filter((x) => x.canaux.length);
  return {
    ...bilan,
    envoyes: partis.length,
    emails: partis.filter((x) => x.canaux.some((c) => c.startsWith("email"))).length,
    whatsapps: partis.filter((x) => x.canaux.includes("whatsapp")).length,
    echecs: resultats.filter((x) => !x.canaux.length && !x.ignore).length,
    deja_relances: resultats.filter((x) => x.ignore).length,
    restants: Math.max(0, cibles.length - resultats.length),
    erreurs: resultats.filter((x) => x.erreur).slice(0, 30),
    consigne: "restants > 0 : rappeler la même action (les personnes déjà relancées aujourd'hui sont sautées).",
  };
}
