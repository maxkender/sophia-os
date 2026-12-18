import { lireParLots, lireTout } from "../_shared/lots.ts";
import {
  abregerPourJournal,
  aRenouveler,
  attente429,
  ATTENTES_429_MS,
  avecRetry,
  corpsJeton,
  erreurGraphql,
  ESPACEMENT_MESSAGES_MS,
  statutEffectif,
  INTROSPECTION,
  lireContrat,
  lireJetons,
  racinesSchema,
  REQUETE_JALONS,
  REQUETE_STATUT_CONTRAT,
  contratFerme,
  lireFinContrat,
  orgDeLOs,
  orgLue,
  accueilOs,
  lireMkDepuis,
  ecritureDePaie,
  lirePaieMkActive,
  orgPaieOs,
  RAISON_PAIE_MK_ETEINTE,
  ORG_MK,
  ORG_VIK,
  ORGS_OS,
  REQUETE_FIN_CONTRAT,
  jalonAApprouver,
  MUTATION_APPROUVER,
  MUTATION_CREER_JALON,
  MUTATION_EDITER_JALON,
  MUTATION_MESSAGE,
  REQUETE_SALON,
  requeteContrats,
  TAILLE_PAGE_OFFRES,
  curseurSuivant,
  ETATS_FINANCES,
  UPWORK_GRAPHQL,
  UPWORK_JETON,
  urlAutorisation,
  urlRetour,
} from "../_shared/upwork.ts";
import {
  type MalgreStop,
  NE_PLUS_CONTACTER,
  nePlusContacterContrat,
  permisApresArret,
  RELANCE_BLOQUEE,
  relancesBloqueesContrat,
  STOP_POSTEUR,
  stopDuContrat,
  typeUpworkPermisMalgreStop,
} from "../_shared/stop.ts";
import { prenomPourNote, texteAmiActif } from "../_shared/garde_relances.ts";
import {
  type Annonce,
  bienvenueARattraper,
  cohorteRecrue,
  loginDejaDonne,
  RAISON_WELCOME_HM,
  paysDansTexte,
  paysDeReponse,
  codePays,
  type DetailsContrat,
  hmDeNomUpwork,
  type HmRegle,
  type InfosApi,
  LANGUE_DU_PAYS,
  langueDePays,
  REQUETES_LOCALISATION,
  lireDetailsContrat,
  annoncesDepuisPosteurs,
  lireModeAuto,
  messageAccueil,
  normaliserNom,
  type PosteurAnnonce,
  planAccueil,
  type PosteurExistant,
  REQUETE_DETAILS_CONTRAT,
} from "../_shared/accueil.ts";
import { deduireTarif } from "../_shared/tarifs.ts";
import { noteBonus } from "../_shared/bonus.ts";
import { ecrireAuPosteur } from "../_shared/slack_posteur.ts";
import { nicheDuPosteur } from "../_shared/niche_posteur.ts";
import { type EtatParcours, lignesPointSoirRuul } from "../_shared/parcours_ruul.ts";
import {
  aFaire as etapeAFaire,
  derniereEtape,
  type EtapeInactif,
  etapesEnEchec,
  OBJET_FIN_INACTIF,
  prevenirMax,
  statutInactif,
  TEXTE_FIN_INACTIF,
  texteFinInactif,
} from "../_shared/inactifs.ts";
import { normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import { envoyerEmailSite, rendreEmailRuul } from "../_shared/ruul.ts";
import { appelSlack, retirerDesCanaux } from "../_shared/slack_retrait.ts";
import { avecLienMotDePasse, LIEN_APERCU, refusMotDePasseUpwork, refusPaiementUpwork } from "../_shared/lien_mot_de_passe.ts";
import { noter429, passageDu } from "../_shared/frequences.ts";
import { decoderHtml, derniersMessagesSalon } from "../_shared/contexte.ts";
import {
  decrireJalons,
  etape,
  type EtapeArret,
  etatSemaineKill,
  MUTATION_FERMER_CONTRAT,
  MUTATION_SUPPRIMER_JALON,
  planFinContrat,
  planUpwork,
  RAISON_FIN_DEFAUT,
} from "../_shared/arret.ts";
import {
  ACTIONS_PAYEES,
  choisirCanari,
  motifInhabituel,
  classerErreur,
  ecartsCanari,
  ecartsReconciliation,
  fusionnerParContrat,
  type LigneAuto,
  montantConforme,
  numeroSemaine,
  jourDePaie,
  peutPayer,
  prochainEssai,
  reessaiPossible,
  reessaisFinis,
  remplirTexte,
  semaineAPayer,
  SOUMETTRE_DEFAUT,
  type TypeErreur,
} from "../_shared/paie_auto.ts";
import {
  avecJours,
  avecSemainesFixees,
  centimes,
  ecartComptes,
  estHorsUpwork,
  estJalonJours,
  type JalonUpwork,
  lireJalonsContrat,
  lireReglagesPaieApi,
  nomJalonJours,
  periodeJalonJours,
  nomJalonSemaine,
  PAYEES,
  type PlanPaiement,
  planDecalage,
  planPaiement,
  type ReglagesPaieApi,
  refusMode,
  semaineDe,
  semaineDuNom,
} from "../_shared/paiement.ts";
import { ajouterJours, maintenantParis, semaineIso as semaineIsoDe } from "../_shared/ckd.ts";
import { assertRole, corsHeaders, json, messageErreur, secretCronConnu, serviceClient } from "../_shared/supabase.ts";
import { posteurExistantDeErreur } from "../_shared/contrat_unique.ts";
import { automationEnPause, bloquer, noterBloquee, PAUSE } from "../_shared/pause.ts";
import { generateTextFast } from "../_shared/gemini.ts";
import { choisirCompte, COMPTE_SECOURS, type CompteDuJour, estCompteDeMax, lireCompte, UPWORK_USER_MAX } from "../_shared/upwork_comptes.ts";
import { estLimiteUpwork } from "../_shared/garde_fous.ts";
import { type PlanKill, planKill, texteKill } from "../_shared/kill_upwork.ts";
import { ciblePlan, echeancePassee, jalonPaye, type LignePlan as LignePlanPaie, ORDRE_GROUPES } from "../_shared/plan_paie.ts";
import { planCompleterOffre, semainesDepuis } from "../_shared/offres.ts";
import { passageParrainageUpwork } from "./parrainage_upwork.ts";

type Supabase = ReturnType<typeof serviceClient>;

/** 0684 : les raisons acceptées pour un message Upwork malgré un STOP. */
// 2/12 : « message_fin » (le message de fin ou l'explication d'une fermeture) passe aussi la liste « ne plus contacter ».
const MOTIFS_MALGRE_STOP: unknown[] = ["confirmation_arret", "paie", "reponse", "manuel", "message_fin"];

/** L'OS, où l'admin revient après avoir autorisé Upwork (src/features/recrutements/constantes.ts). */
const OS_URL = "https://sophia-marketing-orga.vercel.app";
/** Max, sur Slack : prévenu si la connexion tombe. */
const SLACK_MAX = "U0BL5FRLBEU";
/**
 * La connexion de Max (propriétaire de Vik Studios) : tout passe par elle. Prompt
 * 25 v4 : une 2e connexion, « secours » (Adrien, membre de Vik Studios), pour
 * les messages seulement, quand Max a écrit à 45 personnes ou a eu la limite.
 */
const COMPTE = "principal";

/**
 * upwork — tous les appels à l'API Upwork passent ici (prompt 14), côté
 * serveur, jamais depuis le navigateur. Chaque appel est noté dans
 * `upwork_appels`. Point 1 : connexion et lectures seulement, aucune écriture
 * sur Upwork.
 *
 *   { action: "lien" }                       admin
 *       L'adresse d'autorisation Upwork (state à usage unique, 15 min).
 *   GET ?code=…&state=…                       retour d'Upwork (via upwork-callback)
 *       Échange le code, range les jetons dans le coffre, lit le schéma et les
 *       organisations, puis renvoie l'admin sur Réglages.
 *   { action: "diagnostic" }                 admin
 *       Relit le schéma, les organisations et ce que la clé permet de lire.
 *   { action: "contrats" }                   admin
 *       Point 2a : relit les contrats actifs de chaque organisation connectée
 *       (organization.clientOffers, 50 par page) dans `upwork_contrats`.
 *       Lecture seule.
 *   { action: "jalons" }                     admin
 *       F1 (28 oct.) : pour chaque contrat actif relié à un posteur, la 1re
 *       milestone financée et non payée, dans `upwork_jalons`. Lecture seule.
 *   { action: "paie_apercu", semaine, ids }  admin, Head of Ops
 *       Prompt 14, point 3 : pour chaque ligne de paie, relit ses milestones
 *       et rend le plan (approuver, financer, lien, ou refus). Lecture seule.
 *   { action: "paie_payer", semaine, ids, confirmer: true }  admin, Head of Ops
 *       Exécute le plan, ligne par ligne : verrou en base, plafonds, un seul
 *       essai par écriture. Toute erreur : « à vérifier », rien d'autre ne part.
 *   { action: "droits" }                     admin
 *       Teste, en lecture seulement, ce que la clé permet : contrats, jalons
 *       d'un contrat, conversation d'un contrat. Aucune écriture.
 *   { action: "accueil" }                    cron `accueil-auto`, minute 25 ; admin
 *       Système du 2 nov., partie A : les contrats démarrés depuis
 *       `accueil_contrats_depuis` → posteur créé et message de bienvenue
 *       (annonce connue), « Contrats à relier », ou doublon signalé.
 *       Interrupteur `accueil_auto` (off / test / on).
 *   { action: "kill_immediat", id }         admin (trigger de la carte, 0546)
 *       STOP jamais posté : la réponse gentille à qui attend encore, puis
 *       désactivation, contrat fermé (compte de Max, VIk Studios) et milestone
 *       financé récupéré (kill_lot) ; échec → carte Paie pour le Pay Bot.
 *   { action: "bonus_test", id }            admin (trigger de la carte, 0543)
 *       Le test du bonus classique : sendCustomPayment, 1 $, note « Test bonus »,
 *       sur le contrat préparé par bonus_test_preparer, seulement après le clic
 *       « Envoyer le test 1 $ » de Max. Compte de Max, org VIk Studios. La
 *       réponse d'Upwork est gardée telle quelle (upwork_bonus_tests.reponse).
 *   { action: "message_posteur", poster_id, texte, type? }  admin, Head of Ops
 *       « Send on Upwork » : le texte dans la conversation du contrat du
 *       posteur, noté dans `nudges` (canal upwork, à la main).
 *   { action: "arrets" }                     cron `arrets`, minute 40 ; admin
 *       0463 : l'arrêt en deux temps, sans aucun message. Samedi, à Validate,
 *       tout se fait dans la base (trigger arrets_immediat : désactivé, ligne
 *       « To remove from Slack ») ; ici, une ligne restée « à faire » est
 *       rattrapée. Lundi, après la paie (semaine payée ou à 0 $) : milestones
 *       non financées supprimées et contrat fermé par l'API, seulement si
 *       `arret_auto` = on et si le dernier test de fermeture a fermé le
 *       contrat ; en test, simulé une fois. Jamais de nouvel essai.
 *   { action: "contexte_upwork", posteurs?, max? }  cron `contexte-upwork`, toutes les 2 h ; admin (masterlist)
 *       Prompt 27 : les conversations Upwork relues pour la colonne Context (lecture seule).
 *   { action: "reponses_lire", posteurs? }   cron `reponses-upwork`, toutes les heures à :05 ; recrues-check avant un Kill ; admin
 *       Système du 2 nov., partie E : les messages des posteurs ciblés
 *       (`reponses_cibles_upwork`) dans la conversation de leur contrat, plus
 *       récents que le dernier lu → `posteur_reponses` (canal upwork). Lecture
 *       seule ; le classement et la réponse viennent de recrues-check.
 *   { action: "accueil_localiser", contrats? }  admin
 *       0470 : la HM du contrat (hiringManager / supervisor) et le pays du
 *       freelance (userDetails, talentProfile ou l'offre), lus et montrés. Rien
 *       n'est créé ni envoyé.
 *   { action: "accueil_creer", contrat_id, pays, hm_id, langue?, tarif?, confirmer }  admin
 *       0470 : carte « Contract to link » : posteur créé, relié, bienvenue envoyée.
 *       Profil déjà créé par la HM (même contrat) : HM et tarif posés, bienvenue envoyée.
 *   { action: "paie_mk_preparer", semaine, confirmer? }  admin (09/12 : 1re semaine et jours Calyra sur MK, non financés)
 *   { action: "calyra_fermer", contrats, executer? }  admin (10/12 : fermetures Calyra, plan de calyra_mig_fermeture_plan)
 *   { action: "jalon_creer", contrat_id, nom, montant, confirmer }  admin
 *       31/10 : une milestone créée sans être financée, notée dans « To fund by hand ».
 *   { action: "welcomes_envoyer", poster_ids, confirmer }  admin
 *       31/10 : la bienvenue de recrues créées par la HM, jamais accueillies (Adrien, puis Max, puis la HM).
 *   { action: "warmup_check_decider", poster_id, lundi, decision, confirmer }  admin, Head of Ops
 *       0474 : le check du warm-up du dimanche soir ; « pas_chaud » : posts mardi + message.
 *   { action: "annonces_amorcer" }           admin
 *       Système du 2 nov., partie A : remplit `annonces_pays` depuis les
 *       posteurs déjà embauchés (l'annonce de leur contrat, lue en lecture
 *       seule ; leur pays, langue, HM, tarif). Une annonce déjà dite à la main
 *       n'est jamais changée.
 *   { action: "parrainage_upwork", simulation? }  cron `parrainage-upwork` (17 et 47 de chaque heure) ; admin
 *       17/12 : les parrainages via Upwork (upwork/parrainage_upwork.ts) : profil relu, invitation sur
 *       l'annonce du pays (20 par jour), « yes » → offre standard, relance à J+5 puis expiré. Éteint par
 *       défaut (réglage parrainage_upwork) ; en simulation, rien n'est écrit.
 *   { action: "verifier" }                   cron `upwork-verifier`, chaque jour
 *       Renouvelle le jeton si besoin et fait un appel léger (la connexion
 *       reste valable 2 semaines après le dernier usage). En cas d'échec :
 *       statut « erreur » et message Slack à Max (une fois par jour).
 *
 * Secrets : UPWORK_CLIENT_ID, UPWORK_CLIENT_SECRET (mis par Max), SUPABASE_URL,
 * SLACK_HM_BOT_TOKEN, CRON_SECRET.
 */
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  const supabase = serviceClient();
  // Prompt 25 v4 : { action: "lien" | "diagnostic", compte: "secours" } : la connexion de secours (Adrien).
  try {
    const url = new URL(request.url);
    if (request.method === "GET" && (url.searchParams.has("code") || url.searchParams.has("error"))) {
      return await retourUpwork(supabase, url);
    }

    // La paie (prompt 14, point 3) et la carte « Contract to link » (0470) : admin et Head of Ops ; le reste : admin.
    const acces = await assertRole(request, ["admin", "head_of_ops"]);
    if (acces instanceof Response) return acces;
    // deno-lint-ignore no-explicit-any
    const body: any = await request.json().catch(() => ({}));
    const par = acces.userId === "cron" ? null : acces.userId;
    if (acces.role !== "admin" && !["paie_apercu", "paie_payer", "paie_auto_lancer", "message_posteur", "paie_simulation", "accueil_localiser", "accueil_creer", "warmup_check_decider"].includes(body.action)) {
      return json({ error: "forbidden" }, 403);
    }

    switch (body.action) {
      case "lien":
        return json(await lien(supabase, par, lireCompte(body.compte)));
      case "diagnostic":
        return json(await diagnostic(supabase, par, null, lireCompte(body.compte)));
      case "verifier":
        return json(await verifier(supabase));
      case "contrats":
        return json(await lireContrats(supabase, par));
      case "lire_mk":
        // 07/12 : milestones et conversations des contrats Maximilien Kender (lecture seule).
        return json(await lireOrgMk(supabase, par, Array.isArray(body.contrats) ? body.contrats.map(String).slice(0, 300) : null));
      case "jalons":
        return json(await lireJalons(supabase, par, Array.isArray(body.contrats) ? body.contrats.map(String).slice(0, 300) : null));
      case "rapport_soir":
        // 10/11 : le bilan Upwork du jour, à Max sur Slack, à 21 h (Paris) ; « forcer » : tout de suite (test).
        return json(await rapportSoir(supabase, body.forcer === true));
      case "jalons_problemes":
        // 3/11 : les milestones des contrats des cartes ouvertes de la page Problèmes (lecture seule).
        // 10/11 : un contrat lu depuis moins de `upwork_jalons_cache_h` heures (6) n'est pas relu ; « forcer » (admin) relit tout.
        return json(await lireJalons(supabase, par, await contratsProblemes(supabase),
          body.forcer === true && acces.userId !== "cron" ? null : await reglageNombre(supabase, "upwork_jalons_cache_h", 6, 1, 48)));
      case "offres":
        // Prompt 27 (Needs you « No channel ») : toutes les offres, tous états, lecture seule.
        return json(await lireOffres(supabase, par));
      case "accueil":
        // Prompt 21 : le cron passe toutes les 15 min ; « Welcome check » dit si c'est son tour.
        if (acces.userId === "cron" && !(await passageDu(supabase, "accueil"))) return json({ ok: true, ignore: "pas encore son tour (Overview → Switches)" });
        return json(await accueillir(supabase, par));
      case "paie_apercu":
        return json(await paieApercu(supabase, par, String(body.semaine ?? ""), body.ids));
      case "paie_payer":
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        return json(await paiePayer(supabase, par, String(body.semaine ?? ""), body.ids));
      case "paie_auto":
        return json(await paieAuto(supabase, par));
      case "paie_auto_lancer": {
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        const paie = await paieAuto(supabase, par, { lancer: true });
        // 21/11 (Max) : le clic du lundi envoie aussi les bonus de la semaine (parrainage, Comment Masters, questionnaire).
        const bonus = await bonusAuto(supabase, par, ["parrainage", "comment_master", "questionnaire"], aujourdhuiParis())
          .catch((e) => ({ ok: false, error: messageErreur(e) }));
        return json({ ...paie, bonus });
      }
      case "bonus_auto":
        // 21/11 (Max) : le bonus questionnaire Upwork part dès que le questionnaire est fini (cron horaire), seul type
        // envoyé hors du clic du lundi.
        return json(await bonusAuto(supabase, par, ["questionnaire"], null));
      case "paie_reconcilier":
        return json(await paieReconcilier(supabase, par));
      case "rattrapage_executer":
        // 19/11 (Max) : les lignes bloquées par le nom de la semaine des milestones : rien ne part sans son clic.
        // 19/11 : aussi au nom de Max (valide_par) quand il l'a validé par écrit (appel serveur, secret du cron).
        {
          const validePar = par ?? (acces.userId === "cron" && typeof body.valide_par === "string" && /^[0-9a-f-]{36}$/.test(body.valide_par) ? body.valide_par : null);
          if (body.confirmer !== true || !validePar) return json({ ok: false, error: "confirmation de Max manquante" }, 400);
          return json(await rattrapageExecuter(supabase, validePar, String(body.semaine ?? ""), Array.isArray(body.ids) ? body.ids.map(String) : null));
        }
      case "jalons_aligner":
        // 21/11 (Max) : dimanche soir, la semaine qui commence a son milestone au bon nom et au bon montant (via l'API,
        // avant la paie du lundi). « simuler » : la liste seule, rien n'est modifié.
        return json(await jalonsAligner(supabase, par, body.simuler === true, typeof body.lundi === "string" ? body.lundi : null));
      case "decalages_appliquer":
        // 19/11 (Max) : cohorte décalée : ses milestones à venir renommées (cron du lundi, après decalages_noter).
        return json(await decalagesAppliquer(supabase, par, body.simuler === true));
      case "paie_question":
        return json(await paieQuestion(supabase, par, String(body.poster_id ?? ""), body.simuler === true));
      case "paie_simulation":
        // Prompt 26 : la paie d'une semaine, simulée (rien n'est payé ni financé).
        return json(await paieSimulation(supabase, par, typeof body.semaine === "string" ? body.semaine : null));
      case "paie_test_financer":
        // 0467 : « Fund this milestone (test) » : seulement le financement, puis la relecture.
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        // 2/11 : jamais de financement par l'API ; on finance à la main sur Upwork.
        return json({ ok: false, error: "Financement par l'API désactivé : finance la milestone à la main sur Upwork (Who to fund)." });
      case "paie_test_payer":
        // Prompt 26 : « Pay this week » sur un contrat de test (Overview → Test contracts).
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        return json(await paieTestPayer(supabase, par, String(body.contrat_id ?? "")));
      case "test_fermeture":
        // Prompt 13 : Test Kill & pay / Test Kill & don't pay sur un contrat de test (jamais par le cron).
        if (body.confirmer !== true || acces.userId === "cron") return json({ ok: false, error: "confirmation manquante" }, 400);
        return json(await testFermeture(supabase, par, String(body.contrat_id ?? ""), body.mode === "payer" ? "payer" : "sans_payer"));
      case "droits":
        return json(await testerDroits(supabase, par));
      case "message": {
        // Prompt 25 : relances et nudges (priorite: false) s'arrêtent avant la réserve gardée pour la bienvenue, le Kill et l'arrêt.
        const contratId = String(body.contrat_id ?? "");
        // Prompt 25 v4 : « compte: secours » force le compte d'Adrien, seulement sur un contrat de test (Run now).
        if (body.compte === COMPTE_SECOURS) {
          const { data: t } = await supabase.from("contrats_test").select("contrat_id").eq("contrat_id", contratId).is("retire_at", null).maybeSingle();
          if (!t) return json({ ok: false, error: "le compte de secours ne se force que sur un contrat de test" }, 400);
        }
        return json(
          await envoyerMessage(supabase, par, contratId, String(body.texte ?? ""), {
            prioritaire: body.priorite !== false,
            ...(body.compte === COMPTE_SECOURS ? { forcer: COMPTE_SECOURS } : {}),
            // 0684 : l'appelant dit pourquoi le message part malgré un STOP (sinon il ne part pas).
            ...(MOTIFS_MALGRE_STOP.includes(body.malgre_stop) ? { malgreStop: body.malgre_stop as MalgreStop } : {}),
          }),
        );
      }
      case "jalon_liberer": {
        // 09/12 (Max) : libérer UN jalon déjà financé, choisi par son numéro (paiement demandé par le créateur).
        // Jamais sans « confirmer », jamais un jalon non financé, déjà payé ou dont l'échéance n'est pas passée.
        if (body.confirmer !== true) return json({ ok: false, error: "confirmer: true requis" }, 400);
        return json(await jalonLiberer(supabase, par, String(body.contrat_id ?? ""), String(body.jalon_id ?? "")));
      }
      case "kill_prorata": {
        // 16/12 (Max) : kill au prorata (plan validé, migration 1113) ; simulation sans `executer: true`.
        const contrats: string[] = Array.isArray(body.contrats) ? body.contrats.map(String).slice(0, 10) : [];
        const resultats = [];
        for (const c of contrats) resultats.push(await killProrata(supabase, par, c, body.executer === true));
        return json({ ok: resultats.every((r) => r.ok), resultats });
      }
      case "calyra_fermer": {
        // 10/12 (Max) : fermetures Calyra (plan validé, migration 1069) ; simulation sans `executer: true`.
        const contrats: string[] = Array.isArray(body.contrats) ? body.contrats.map(String).slice(0, 10) : [];
        const resultats = [];
        for (const c of contrats) resultats.push(await calyraFermer(supabase, par, c, body.executer === true));
        return json({ ok: resultats.every((r) => r.ok), resultats });
      }
      case "bonus_ponctuel":
        // 10/12 (Max) : un bonus ponctuel validé (migration 1070) ; simulation sans `executer: true`.
        return json(await bonusPonctuel(supabase, par, String(body.cle ?? ""), body.executer === true));
      case "message_posteur":
        return json(await messagePosteur(supabase, par, String(body.poster_id ?? ""), String(body.texte ?? ""), body.type));
      case "bonus_test":
        return json(await bonusTest(supabase, par, String(body.id ?? "")));
      case "bonus_parrainage_payer":
        // 0553 : le lundi (cron), les bonus de parrainage à payer, par bonus Upwork.
        return json(await bonusParrainagePayer(supabase, par));
      case "plan_paie_lire":
        // 23/11 (Max) : le plan de paie (Control > Paie) relu chez Upwork, ligne par ligne. Lecture seule.
        return json(await planPaieLire(supabase, par, String(body.plan ?? "W47")));
      case "plan_paie_executer":
        // 23/11 (Max) : libérer / fermer / killer les lignes cochées du plan. Seulement au clic de Max (jamais le cron).
        if (!par || acces.userId === "cron" || body.confirmer !== true) return json({ ok: false, error: "réservé au clic de l'admin" }, 403);
        return json(await planPaieExecuter(supabase, par, String(body.plan ?? "W47"), Array.isArray(body.ids) ? body.ids.map(String) : []));
      case "bonus_envoyer":
        // 0564 : « Tout envoyer » sur la carte « Bonus de lundi » ; seulement au clic de Max (jamais le cron).
        if (!par) return json({ ok: false, error: "réservé au clic de l'admin" }, 403);
        return json(await bonusEnvoyer(supabase, par, String(body.lundi ?? "")));
      case "kill_immediat":
        return json(await killImmediat(supabase, par, String(body.id ?? "")));
      case "reprise_conversations":
        // 0504 : l'historique complet des conversations jamais lues, quelques-unes par passage, la nuit.
        return json(await repriseConversations(supabase, par));
      case "arrets":
        return json(await traiterArrets(supabase, par));
      case "inactifs":
        // 20/11 (Max) : les inactifs arrêtés automatiquement, le samedi (cron 19:07), reprise le dimanche ; « simuler » : rien n'est fait.
        return json(await inactifsTraiter(supabase, par, {
          reprise: body.reprise === true,
          simuler: body.simuler === true,
          jour: typeof body.jour === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.jour) ? body.jour : null,
        }));
      case "arrets_verifier": {
        // 0464 : lundi 20 h et mardi 12 h (Paris) ; le passage se lit dans le jour.
        const jour = maintenantParis().isoJour;
        const passage = typeof body.passage === "string" ? body.passage : jour === 1 ? "lundi_soir" : jour === 2 ? "mardi_midi" : "manuel";
        return json(await verifierArrets(supabase, par, passage));
      }
      case "a_financer_relire":
        return json(await relireAFinancer(supabase, par));
      case "contrats_sans_posteur_lire":
        return json(await lireContratsSansPosteur(supabase, par));
      case "contrat_sans_posteur_fermer":
        return json(await fermerContratSansPosteur(supabase, par, String(body.contrat_id ?? "")));
      case "kill_probleme":
        // 3/11 : Kill depuis la page Problèmes (aperçu, puis exécution ; jamais en mode test).
        return json(await killProbleme(supabase, par, String(body.probleme_id ?? ""), body.fermer_contrat !== false, body.executer === true));
      case "kill_lot": {
        // 3/11 : fermer une liste de contrats de posteurs déjà désactivés (aperçu, puis exécution sur OK).
        const contrats = Array.isArray(body.contrats) ? body.contrats.map((c: { contrat_id?: unknown; poster_id?: unknown }) => ({
          contrat_id: String(c?.contrat_id ?? ""), poster_id: c?.poster_id ? String(c.poster_id) : null,
        })) : [];
        return json(await killLot(supabase, par, contrats, body.executer === true));
      }
      case "contexte_upwork": {
        // Prompt 27 : les conversations Upwork des posteurs actifs, relues (lecture seule) pour la masterlist.
        const posteurs = Array.isArray(body.posteurs) ? body.posteurs.map(String) : null;
        return json(await lireContexteUpwork(supabase, par, posteurs, Number(body.max) || 120));
      }
      case "reponses_lire": {
        const posteurs = Array.isArray(body.posteurs) ? body.posteurs.map(String) : null;
        // Prompt 25 MAJ, point 8 : à chaque passage, les messages confiés aux HM sont vérifiés sur Upwork (lecture seule).
        const verifs = posteurs ? null : await verifierEnvoisMain(supabase, par).catch((e) => ({ ok: false, error: messageErreur(e) }));
        // « Upwork replies » règle le passage du cron ; avant un Kill (posteurs donnés), toujours.
        if (acces.userId === "cron" && !posteurs && !(await passageDu(supabase, "reponses"))) {
          return json({ ok: true, ignore: "pas encore son tour (Overview → Switches)" });
        }
        return json({ ...(await lireReponsesUpwork(supabase, par, posteurs)), ...(verifs ? { envois_main: verifs } : {}) });
      }
      case "annonces_amorcer":
        return json(await amorcerAnnonces(supabase, par));
      case "offres_completer":
        // 7/11 : une offre HM incomplète (VIk) est corrigée : « Week NN » renommés et semaines manquantes créées, jamais financées.
        return json(await offresCompleter(supabase, par, Array.isArray(body.contrats) ? body.contrats.map(String) : null));
      case "doubles_messages":
        // 0559 : l'offre d'un 2e compte : relance Upwork à 24 h sans ouverture (une fois), confirmation des demandés.
        return json(await doublesMessages(supabase, par));
      case "deuxieme_contrat_fermer":
        // 7/11 : « Fermer le 2e contrat » (carte samedi, après le clic de Max) : ferme ce contrat seulement.
        return json(await deuxiemeContratFermer(supabase, par, String(body.id ?? "")));
      case "paie_mk_preparer":
        // 09/12 (Calyra sur MK) : la 1re semaine OS et les jours au prorata, en milestones non financés
        // (« To fund by hand ») ; seulement avec paie_mk_active allumé et `confirmer` ; sinon la liste seule.
        return json(await paieMkPreparer(supabase, par, String(body.semaine ?? ""), body.confirmer === true));
      case "paie_mk_liberer":
        // 09/12 (soir) : chaque jour (cron) : anciens mensuels finis puis « Days » finis, sur les contrats Calyra de MK.
        return json(await paieMkLiberer(supabase, par, body.executer === true));
      case "paie_mk_jours_bonus":
        // 09/12 (soir) : les jours bloqués derrière une semaine déjà financée, payés en bonus (une fois), Days supprimé.
        return json(await paieMkJoursBonus(supabase, par, String(body.contrat_id ?? ""), body.confirmer === true));
      case "jalon_supprimer":
        // 09/12 (soir) : un milestone jamais financé, supprimé (confirmer explicite).
        if (body.confirmer !== true) return json({ ok: false, error: "confirmer: true requis" }, 400);
        return json(await jalonSupprimerNonFinance(supabase, par, String(body.contrat_id ?? ""), String(body.jalon_id ?? "")));
      case "paie_mk_jours_creer":
        // 09/12 (soir) : un « Days » de rattrapage avant la 1re semaine (confirmer explicite).
        if (body.confirmer !== true) return json({ ok: false, error: "confirmer: true requis" }, 400);
        return json(await paieMkJoursCreer(supabase, par, String(body.contrat_id ?? ""), String(body.debut ?? ""), String(body.fin ?? ""), Number(body.montant), body.detail ?? null));
      case "jalon_creer":
        // 31/10 : créer une milestone sans la financer (confirmer explicite, aucun cron ne l'envoie) ; elle va dans « To fund by hand ».
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        return json(await creerJalonSeul(supabase, par, String(body.contrat_id ?? ""), String(body.nom ?? ""), Number(body.montant)));
      case "welcomes_envoyer": {
        // 31/10 : la bienvenue des recrues créées par la HM et jamais accueillies (liste donnée, confirmer explicite, aucun cron ne l'envoie).
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        const ids = Array.isArray(body.poster_ids) ? body.poster_ids.map(String) : [];
        return json(await envoyerWelcomes(supabase, par, ids));
      }
      case "warmup_check_decider":
        // 0474 : Weekly decisions → Sunday : « Warm-up OK » ou « Not warmed up » (un clic, jamais par un cron).
        if (body.confirmer !== true || acces.userId === "cron") return json({ ok: false, error: "confirmation manquante" }, 400);
        return json(await deciderWarmup(supabase, par, String(body.poster_id ?? ""), String(body.lundi ?? ""), body.decision === "pas_chaud" ? "pas_chaud" : "ok"));
      case "accueil_localiser":
        // 0470 : pays du freelance et HM du contrat, lus et montrés ; rien n'est créé ni envoyé.
        return json(await localiserAccueils(supabase, par, Array.isArray(body.contrats) ? body.contrats.map(String) : null));
      case "bienvenues_apercu":
        // 1/11 : la liste des welcomes en attente, triée (l'OS envoie / déjà fait par la HM). Lecture seule.
        return json(await apercuBienvenues(supabase, par));
      case "relier_contrats":
        // 1/11 : les contrats « To link » (VIk Studios) : pays, HM, cohorte ; sans confirmer, l'aperçu seul.
        // Avec confirmer (aucun cron n'a cette action) : profil créé et relié, aucun welcome (il attend On).
        return json(await relierContrats(supabase, par, Array.isArray(body.contrats) ? body.contrats.map(String) : null, body.confirmer === true));
      case "accueil_creer":
        // 0470 : carte « Contract to link » : un clic, le posteur créé et la bienvenue envoyée.
        // Jamais par un cron planifié (aucun n'a cette action) ; un appel explicite, avec confirmer.
        if (body.confirmer !== true) return json({ ok: false, error: "confirmation manquante" }, 400);
        return json(await creerAccueilMaintenant(supabase, par, {
          contrat: String(body.contrat_id ?? ""), pays: String(body.pays ?? ""),
          langue: typeof body.langue === "string" && body.langue ? body.langue : null,
          hm_id: typeof body.hm_id === "string" && body.hm_id ? body.hm_id : null,
          tarif: Number(body.tarif) > 0 ? Number(body.tarif) : null,
        }));
      case "parrainage_upwork":
        // 17/12 : les parrainages via Upwork (cron toutes les 30 min). Réglage parrainage_upwork éteint : rien,
        // sauf un appel admin avec « simulation: true » (lectures seulement, rien n'est écrit ni envoyé).
        return json(await passageParrainageUpwork(supabase, par, { simulation: body.simulation === true, lire, ecrire }));
      default:
        return json({ ok: false, error: "action inconnue" }, 400);
    }
  } catch (erreur) {
    console.error("[upwork]", messageErreur(erreur));
    return json({ ok: false, error: messageErreur(erreur) }, 500);
  }
});

function identifiants(): { clientId: string; clientSecret: string; redirectUri: string } {
  const clientId = Deno.env.get("UPWORK_CLIENT_ID");
  const clientSecret = Deno.env.get("UPWORK_CLIENT_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (!clientId || !clientSecret) throw new Error("UPWORK_CLIENT_ID ou UPWORK_CLIENT_SECRET absent des secrets Supabase");
  if (!supabaseUrl) throw new Error("SUPABASE_URL absent");
  return { clientId, clientSecret, redirectUri: urlRetour(supabaseUrl) };
}

// ---------------------------------------------------------------------------
// Journal
// ---------------------------------------------------------------------------

async function noter(
  supabase: Supabase,
  ligne: {
    par: string | null;
    action: string;
    requete?: unknown;
    reponse?: unknown;
    erreur?: string | null;
    statut?: number | null;
    duree?: number;
    contrat?: string | null;
    montant?: number | null;
    compte?: string;
  },
): Promise<void> {
  const compte = ligne.compte ?? COMPTE;
  await supabase.from("upwork_appels").insert({
    par: ligne.par,
    compte,
    action: ligne.action,
    contrat: ligne.contrat ?? null,
    montant: ligne.montant ?? null,
    requete: ligne.requete ?? null,
    reponse: abregerPourJournal(ligne.reponse),
    erreur: ligne.erreur ?? null,
    statut_http: ligne.statut ?? null,
    duree_ms: ligne.duree ?? null,
  });
  await supabase.from("upwork_connexion").update({ dernier_appel_at: new Date().toISOString() }).eq("compte", compte);
}

// ---------------------------------------------------------------------------
// Connexion
// ---------------------------------------------------------------------------

async function lien(supabase: Supabase, par: string | null, compte: string = COMPTE) {
  const { clientId, redirectUri } = identifiants();
  const state = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  const { error } = await supabase.from("upwork_etats").insert({ state, compte, cree_par: par });
  if (error) throw error;
  return { ok: true, url: urlAutorisation(clientId, redirectUri, state), redirect_uri: redirectUri };
}

function versReglages(statut: "ok" | "erreur", raison?: string, compte: string = COMPTE): Response {
  // La connexion de secours se fait depuis Overview (Health).
  const u = new URL(`${OS_URL}${compte === COMPTE ? "/admin/reglages" : "/admin/auto"}`);
  u.searchParams.set("upwork", statut);
  if (compte !== COMPTE) u.searchParams.set("compte", compte);
  if (raison) u.searchParams.set("raison", raison.slice(0, 200));
  u.hash = "upwork";
  return new Response(null, { status: 302, headers: { location: u.toString() } });
}

async function retourUpwork(supabase: Supabase, url: URL): Promise<Response> {
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) {
    return versReglages("erreur", url.searchParams.get("error_description") ?? url.searchParams.get("error") ?? "");
  }
  // Le state : créé par un admin il y a moins de 15 min, jamais utilisé.
  const { data: etat, error } = await supabase
    .from("upwork_etats")
    .select("state, compte, cree_par, cree_at, utilise_at")
    .eq("state", state)
    .maybeSingle();
  if (error) throw error;
  if (!etat || etat.utilise_at || Date.now() - new Date(etat.cree_at).getTime() > 15 * 60_000 || !code) {
    return versReglages("erreur", "lien de connexion expiré ou déjà utilisé : recommence depuis Réglages");
  }
  const compte = lireCompte(etat.compte);
  await supabase.from("upwork_etats").update({ utilise_at: new Date().toISOString() }).eq("state", state);

  const { clientId, clientSecret, redirectUri } = identifiants();
  const debut = Date.now();
  const reponse = await fetch(UPWORK_JETON, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: corpsJeton({ type: "code", code, redirectUri, clientId, clientSecret }),
  });
  // deno-lint-ignore no-explicit-any
  const brut: any = await reponse.json().catch(() => null);
  try {
    const jetons = lireJetons(brut);
    await noter(supabase, {
      par: etat.cree_par,
      action: "connexion",
      requete: { grant_type: "authorization_code" },
      reponse: { token_type: brut?.token_type, expires_in: brut?.expires_in, scope: brut?.scope ?? null },
      statut: reponse.status,
      duree: Date.now() - debut,
      compte,
    });
    // 3/11 : la connexion principale doit être celle de Max (1908160914854122443). Sinon le jeton
    // n'est PAS enregistré : l'ancienne connexion reste en place.
    if (compte === COMPTE) {
      const moi = await utilisateurDuJeton(jetons.access);
      if (!estCompteDeMax(moi)) {
        const qui = moi ? `${moi.name ?? "?"} (${moi.id ?? "id inconnu"})` : "compte illisible";
        await noter(supabase, { par: etat.cree_par, action: "connexion_refusee", erreur: `mauvais compte : ${qui}`, compte, duree: Date.now() - debut });
        return versReglages("erreur", `mauvais compte Upwork : ${qui}. Connecte-toi à Upwork avec le compte de Maximilien Kender (${UPWORK_USER_MAX}) puis recommence. L'ancienne connexion est gardée.`, compte);
      }
    }
    const { error: errJetons } = await supabase.rpc("upwork_jetons_ecrire", {
      p_compte: compte,
      p_access: jetons.access,
      p_refresh: jetons.refresh,
      p_access_expire: jetons.expireAt,
      p_par: etat.cree_par,
    });
    if (errJetons) throw errJetons;
    await diagnostic(supabase, etat.cree_par, jetons.scope, compte);
    return versReglages("ok", undefined, compte);
  } catch (e) {
    const message = messageErreur(e);
    await noter(supabase, {
      par: etat.cree_par,
      action: "connexion",
      requete: { grant_type: "authorization_code" },
      reponse: { error: brut?.error ?? null, error_description: brut?.error_description ?? null },
      erreur: message,
      statut: reponse.status,
      duree: Date.now() - debut,
      compte,
    });
    return versReglages("erreur", message, compte);
  }
}

/** 3/11 : qui est derrière un jeton d'accès (avant de l'enregistrer). */
async function utilisateurDuJeton(access: string): Promise<{ id?: string; name?: string } | null> {
  try {
    const r = await fetch(UPWORK_GRAPHQL, {
      method: "POST",
      headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
      body: JSON.stringify({ query: "query Moi { user { id nid name } }" }),
    });
    // deno-lint-ignore no-explicit-any
    const v: any = await r.json().catch(() => null);
    return (v?.data?.user as { id?: string; name?: string } | undefined) ?? null;
  } catch {
    return null;
  }
}

/**
 * 3/11 : garde-fou avant chaque message automatique : le compte principal doit être celui de Max.
 * Rend null si c'est bon ; sinon l'erreur, et un problème urgent est ouvert (une fois par jour).
 */
async function verifierExpediteur(supabase: Supabase): Promise<string | null> {
  const { data } = await supabase.from("upwork_connexion").select("utilisateur").eq("compte", COMPTE).maybeSingle();
  const u = data?.utilisateur as { id?: string; name?: string } | null | undefined;
  if (estCompteDeMax(u)) return null;
  await supabase.rpc("probleme_upwork_mauvais_compte", { p_utilisateur: u ?? {} });
  return `Upwork connecté avec le mauvais compte (${u?.name ?? "?"} ${u?.id ?? "id inconnu"}) : rien n'est envoyé. Reconnecte Upwork avec le compte de Maximilien Kender (${UPWORK_USER_MAX}).`;
}

/** Un jeton d'accès valide : renouvelé s'il expire dans moins de 2 h. */
async function jetonValide(supabase: Supabase, par: string | null, compte: string = COMPTE): Promise<string> {
  const { data, error } = await supabase.rpc("upwork_jetons_lire", { p_compte: compte });
  if (error) throw error;
  const j = (data ?? [])[0] as { access_token: string | null; refresh_token: string | null; access_expire_at: string | null } | undefined;
  if (!j?.access_token) {
    throw new Error(compte === COMPTE ? "Upwork n'est pas connecté : Réglages → Upwork → Connecter" : `le compte Upwork « ${compte} » n'est pas connecté`);
  }
  if (!aRenouveler(j.access_expire_at)) return j.access_token;
  if (!j.refresh_token) throw new Error("jeton expiré et pas de jeton de renouvellement : reconnecter Upwork");

  const { clientId, clientSecret } = identifiants();
  const debut = Date.now();
  const reponse = await fetch(UPWORK_JETON, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: corpsJeton({ type: "refresh", refreshToken: j.refresh_token, clientId, clientSecret }),
  });
  // deno-lint-ignore no-explicit-any
  const brut: any = await reponse.json().catch(() => null);
  let jetons;
  try {
    jetons = lireJetons(brut);
  } catch (e) {
    await noter(supabase, {
      par,
      action: "renouvellement",
      reponse: { error: brut?.error ?? null, error_description: brut?.error_description ?? null },
      erreur: messageErreur(e),
      statut: reponse.status,
      duree: Date.now() - debut,
      compte,
    });
    throw e;
  }
  await noter(supabase, {
    par,
    action: "renouvellement",
    reponse: { expires_in: brut?.expires_in, scope: brut?.scope ?? null },
    statut: reponse.status,
    duree: Date.now() - debut,
    compte,
  });
  const { error: errJetons } = await supabase.rpc("upwork_jetons_ecrire", {
    p_compte: compte,
    p_access: jetons.access,
    p_refresh: jetons.refresh,
    p_access_expire: jetons.expireAt,
    p_par: null,
  });
  if (errJetons) throw errJetons;
  return jetons.access;
}

/**
 * 10/11 (Upwork saturé) : les lectures d'un contrat précis (milestones, statut,
 * fin) passent par le compte secours (réglage upwork_compte_lectures), le compte
 * principal gardant les envois. Le secours n'a pas accès, ou n'est pas connecté :
 * on relit avec le principal (et on ne réessaie plus le secours pendant ce passage).
 * Les listes (contrats, offres) et les conversations restent sur le principal :
 * une liste vue par un autre compte pourrait être incomplète sans erreur.
 */
const LECTURES_SECOURS = new Set([
  "jalons", "offre_completer_lecture", "sans_posteur_jalons", "arret_verif_jalons", "arret_verif_statut", "contrat_fin",
]);
let secoursLectures: { actif: boolean; lu_at: number } | null = null;
let secoursEchecs = 0;

async function compteDeLecture(supabase: Supabase): Promise<string | null> {
  if (secoursEchecs >= 3) return null;
  if (!secoursLectures || Date.now() - secoursLectures.lu_at > 60_000) {
    const [{ data: r }, { data: c }] = await Promise.all([
      supabase.from("reglages").select("valeur").eq("cle", "upwork_compte_lectures").maybeSingle(),
      supabase.from("upwork_connexion").select("statut").eq("compte", COMPTE_SECOURS).maybeSingle(),
    ]);
    secoursLectures = { actif: r?.valeur === COMPTE_SECOURS && c?.statut === "connecte", lu_at: Date.now() };
  }
  return secoursLectures.actif ? COMPTE_SECOURS : null;
}

async function lire(
  supabase: Supabase,
  o: { par: string | null; action: string; query: string; variables?: Record<string, unknown>; tenant?: string | null; compte?: string },
  // deno-lint-ignore no-explicit-any
): Promise<{ data: any; erreur: string | null; statut: number | null }> {
  if (!o.compte && LECTURES_SECOURS.has(o.action)) {
    const secours = await compteDeLecture(supabase);
    if (secours) {
      try {
        const r = await lireAvec(supabase, { ...o, compte: secours });
        // Une réponse lisible, ou un 429 (le passage s'arrête comme avant) : on garde. Sinon : le principal.
        if (!r.erreur || r.statut === 429) return r;
      } catch (e) {
        console.error("[upwork] lecture secours", o.action, messageErreur(e));
      }
      secoursEchecs++;
    }
  }
  return await lireAvec(supabase, o);
}

/** 10/12 : lectures de jalons en parallèle par lots de 3 (à 5, Upwork répondait 429 tous les jours). */
const LOT_LECTURES = 3;

/**
 * Une LECTURE GraphQL (retry 1 s, 2 s, 4 s sur réseau, 429 et 5xx). Les
 * écritures (points 3 à 5) auront leur propre fonction, sans aucun retry.
 */
async function lireAvec(
  supabase: Supabase,
  o: { par: string | null; action: string; query: string; variables?: Record<string, unknown>; tenant?: string | null; compte?: string },
  // deno-lint-ignore no-explicit-any
): Promise<{ data: any; erreur: string | null; statut: number | null }> {
  const jeton = await jetonValide(supabase, o.par, o.compte);
  const debut = Date.now();
  // deno-lint-ignore no-explicit-any
  const r = await avecRetry<any>(async () => {
    try {
      const reponse = await fetch(UPWORK_GRAPHQL, {
        method: "POST",
        headers: {
          authorization: `Bearer ${jeton}`,
          "content-type": "application/json",
          ...(o.tenant ? { "X-Upwork-API-TenantId": o.tenant } : {}),
        },
        body: JSON.stringify({ query: o.query, variables: o.variables ?? {} }),
      });
      const valeur = await reponse.json().catch(() => null);
      return { statut: statutEffectif(reponse.status, valeur), valeur, retryAfter: reponse.headers.get("retry-after") };
    } catch (e) {
      return { statut: null, valeur: { errors: [{ message: messageErreur(e) }] } };
    }
  });
  // Prompt 21 : un 429 double l'intervalle des passages pour la journée (Needs you le signale).
  // 10/12 : seulement si Upwork refuse ENCORE après les nouveaux essais. Un 429 rattrapé par
  // l'attente n'a rien empêché : il ne crée plus de carte ni ne ralentit les passages.
  if (r.statut === 429) await noter429(supabase, null);
  const erreur = r.statut !== null && r.statut >= 400
    ? `HTTP ${r.statut}${erreurGraphql(r.valeur) ? ` : ${erreurGraphql(r.valeur)}` : ""}`
    : erreurGraphql(r.valeur);
  await noter(supabase, {
    par: o.par,
    action: o.action,
    requete: { query: o.query.slice(0, 2000), variables: o.variables ?? {}, tenant: o.tenant ?? null, essais: r.essais },
    reponse: o.action === "schema" ? { lu: Boolean(r.valeur?.data) } : r.valeur,
    erreur,
    statut: r.statut,
    duree: Date.now() - debut,
    compte: o.compte,
  });
  return { data: r.valeur?.data ?? null, erreur, statut: r.statut };
}

// ---------------------------------------------------------------------------
// Diagnostic : schéma, organisations, ce que la clé permet de lire
// ---------------------------------------------------------------------------

async function diagnostic(supabase: Supabase, par: string | null, scope: string | null = null, compte: string = COMPTE) {
  // 1. Le schéma : les noms exacts de l'API, rangés pour être vérifiés avant usage.
  const schema = await lire(supabase, { par, action: "schema", query: INTROSPECTION, compte });
  let racines: { requetes: string[]; mutations: string[] } | null = null;
  if (schema.data?.__schema) {
    await supabase.from("upwork_schema").insert({ schema: schema.data });
    racines = racinesSchema(schema.data);
  }

  // 2. Les organisations visibles par la connexion (companySelector, cité par la doc Upwork).
  const orgs = racines?.requetes.includes("companySelector") || !racines
    ? await lire(supabase, {
      par,
      action: "organisations",
      query: "query Organisations { companySelector { items { title organizationId } } }",
      compte,
    })
    : { data: null, erreur: "companySelector absent du schéma", statut: null };
  // Prompt 25 v4 : qui a autorisé (l'id sert à ajouter Adrien à une conversation).
  const moi = await lire(supabase, { par, action: "utilisateur", query: "query Moi { user { id nid name } }", compte });

  const droits = {
    lu_at: new Date().toISOString(),
    scope_jeton: scope,
    schema_lu: Boolean(racines),
    schema_erreur: schema.erreur,
    requetes: racines?.requetes ?? [],
    mutations: racines?.mutations ?? [],
    organisations_erreur: orgs.erreur,
  };
  await supabase.from("upwork_connexion").update({
    organisations: orgs.data?.companySelector?.items ?? null,
    droits,
    ...(moi.data?.user?.id ? { utilisateur: moi.data.user } : {}),
    statut: schema.erreur && orgs.erreur ? "erreur" : "connecte",
    derniere_erreur: schema.erreur && orgs.erreur ? `${schema.erreur} · ${orgs.erreur}` : null,
  }).eq("compte", compte);
  return { ok: true, compte, utilisateur: moi.data?.user ?? null, organisations: orgs.data?.companySelector?.items ?? null, droits };
}

// ---------------------------------------------------------------------------
// Point 2a : les contrats actifs (lecture seule)
// ---------------------------------------------------------------------------

interface Organisation {
  title: string;
  organizationId: string;
}

/** Les organisations lues par l'OS : VIk Studios et, depuis le 07/12, Maximilien Kender (lecture). Louis Kender, Micabo : jamais. */
async function organisations(supabase: Supabase): Promise<Organisation[]> {
  const { data } = await supabase.from("upwork_connexion").select("organisations").eq("compte", COMPTE).maybeSingle();
  return ((data?.organisations ?? []) as Organisation[]).filter((o) => o?.organizationId && orgLue(o.organizationId));
}

async function lireContrats(supabase: Supabase, par: string | null) {
  const orgs = await organisations(supabase);
  if (orgs.length === 0) throw new Error("aucune organisation connue : relire les droits dans Réglages → Upwork");
  const debut = new Date().toISOString();
  const fermes: { contrat: string; tenant: string }[] = [];
  const bilan: Record<string, { total: number | null; lus: number; erreur: string | null }> = {};
  for (const org of orgs) {
    let apres: string | null = null;
    let total: number | null = null;
    let lus = 0;
    let erreur: string | null = null;
    // 50 par page (le plus qu'Upwork rend), 40 pages au plus (2 000 contrats) :
    // pas de lecture sans fin. Le pays ne vient plus du freelance mais de l'annonce.
    for (let page = 0; page < 40; page++) {
      const r = await lire(supabase, {
        par,
        action: "contrats",
        query: requeteContrats(),
        variables: { pagination: { first: TAILLE_PAGE_OFFRES, ...(apres ? { after: apres } : {}) } },
        tenant: org.organizationId,
      });
      const offres = r.data?.organization?.clientOffers;
      if (!offres) {
        erreur = r.erreur ?? "réponse sans clientOffers";
        break;
      }
      total = offres.totalCount ?? total;
      // deno-lint-ignore no-explicit-any
      const lignes = (offres.edges ?? []).map((e: any) => ({
        // 0470 : le pays du freelance vient de lireLocalisation ; la relecture ne l'efface pas.
        ...sansPaysVide(lireContrat(e?.node)),
        organisation_id: org.organizationId,
        organisation_nom: org.title?.trim() ?? null,
        actif: true,
        lu_at: new Date().toISOString(),
        brut: e?.node ?? null,
      })).filter((l: { offre_id: string }) => l.offre_id);
      // Deux envois aux colonnes identiques : un lot mêlé remettrait à null le pays des lignes qui ne l'ont pas.
      for (const lot of [lignes.filter((l: object) => "freelancer_pays" in l), lignes.filter((l: object) => !("freelancer_pays" in l))]) {
        if (lot.length === 0) continue;
        const { error } = await supabase.from("upwork_contrats").upsert(lot, { onConflict: "offre_id" });
        if (error) throw error;
      }
      lus += lignes.length;
      apres = curseurSuivant(offres);
      if (!apres) break;
    }
    // Un contrat de cette organisation qui n'est plus rendu actif n'est plus actif,
    // seulement si toute la liste a été lue (sinon on désactiverait des contrats actifs).
    if (!erreur && (total === null || lus >= total)) {
      const { data: partis } = await supabase.from("upwork_contrats").update({ actif: false })
        .eq("organisation_id", org.organizationId).eq("actif", true).lt("lu_at", debut)
        .select("contrat_id");
      // 07/12 : une organisation seulement lue (Maximilien Kender) : le contrat passe inactif, personne n'est désactivé.
      if (orgDeLOs(org.organizationId)) for (const c of partis ?? []) if (c.contrat_id) fermes.push({ contrat: String(c.contrat_id), tenant: org.organizationId });
    }
    bilan[org.title?.trim() ?? org.organizationId] = { total, lus, erreur };
  }
  const desactives = await contratsFermes(supabase, par, fermes);
  return { ok: true, organisations: bilan, ...(desactives ? { desactives } : {}) };
}

/**
 * Toutes les offres envoyées (tous états : en attente, acceptée, refusée,
 * retirée…), lecture seule, dans `upwork_offres` : la carte Needs you « No
 * channel to reach them » y cherche l'offre faite à un posteur sans contrat.
 */
const REQUETE_OFFRES = `query Offres($pagination: Pagination!) {
  organization {
    clientOffers(offerByClientFilter: {}, pagination: $pagination) {
      totalCount
      edges { cursor node { id title state startDateTime freelancer { id name } contractDetails { id status } } }
      pageInfo { endCursor hasNextPage }
    }
  }
}`;

async function lireOffres(supabase: Supabase, par: string | null) {
  const orgs = await organisations(supabase);
  const bilan: Record<string, { lus: number; erreur: string | null }> = {};
  for (const org of orgs) {
    let apres: string | null = null;
    let lus = 0;
    let erreur: string | null = null;
    for (let page = 0; page < 40; page++) {
      const r = await lire(supabase, {
        par, action: "offres", query: REQUETE_OFFRES,
        variables: { pagination: { first: TAILLE_PAGE_OFFRES, ...(apres ? { after: apres } : {}) } }, tenant: org.organizationId,
      });
      const offres = r.data?.organization?.clientOffers;
      if (!offres) {
        erreur = r.erreur ?? "réponse sans clientOffers";
        break;
      }
      // deno-lint-ignore no-explicit-any
      const lignes = (offres.edges ?? []).map((e: any) => e?.node).filter((n: any) => n?.id).map((n: any) => ({
        offre_id: String(n.id), organisation_id: org.organizationId, titre: n.title ?? null, etat: n.state ?? null,
        debut_at: n.startDateTime ?? null, freelancer_nom: n.freelancer?.name ?? null,
        contrat_id: n.contractDetails?.id ? String(n.contractDetails.id) : null, contrat_statut: n.contractDetails?.status ?? null,
        lu_at: new Date().toISOString(),
      }));
      if (lignes.length) {
        const { error } = await supabase.from("upwork_offres").upsert(lignes, { onConflict: "offre_id" });
        if (error) throw error;
      }
      lus += lignes.length;
      apres = curseurSuivant(offres);
      if (!apres) break;
    }
    bilan[org.title?.trim() ?? org.organizationId] = { lus, erreur };
  }
  const termines = await terminesDepuisOffres(supabase, par).catch((e) => [`erreur : ${messageErreur(e)}`]);
  return { ok: Object.values(bilan).every((b) => !b.erreur), organisations: bilan, termines };
}

/** Au-delà, une lecture qui fait tomber trop de contrats d'un coup est suspecte : rien n'est désactivé, Max est prévenu. */
const MAX_FERMES_PAR_LECTURE = 10;

/**
 * Décisions finales : un contrat qui vient de quitter la liste des contrats
 * actifs (lecture complète) et que l'OS n'a pas fermé (son posteur est encore
 * actif) a été fermé par le freelance : le posteur et ses comptes sont
 * seulement désactivés (`contrats_termines_desactiver`, 0443). Ni message, ni
 * Slack, ni Upwork.
 */
async function contratsFermes(supabase: Supabase, par: string | null, fermes: { contrat: string; tenant: string }[]): Promise<string[] | null> {
  if (fermes.length === 0) return null;
  if (fermes.length > MAX_FERMES_PAR_LECTURE) {
    await dmMax(`:warning: ${fermes.length} contrats ne sont plus actifs d'un coup chez Upwork : personne n'a été désactivé, à vérifier (Contracts).`);
    return null;
  }
  // Seulement les contrats que l'OS relie à un posteur encore actif, et vraiment fermés
  // chez Upwork (relus un par un : en pause, illisible ou encore actif → rien).
  const { data: relies } = await supabase.from("profiles").select("upwork_contract_id").eq("is_active", true)
    .in("upwork_contract_id", fermes.map((f) => f.contrat));
  const actifs = new Set((relies ?? []).map((p) => String(p.upwork_contract_id)));
  const faits: string[] = [];
  for (const f of fermes.filter((x) => actifs.has(x.contrat))) {
    const r = await arreterContratTermine(supabase, par, f.contrat, f.tenant);
    if (r) faits.push(r);
  }
  return faits.length ? faits : null;
}

/**
 * 31/10 : un contrat VIk Studios terminé (Ended) chez Upwork, par le freelance
 * ou par nous hors de l'OS : relu (statut, date, qui), puis
 * `contrat_termine_arreter` (0472) : posteur et comptes désactivés, sortis de la
 * masterlist, de Needs you, de la paie, de « To fund by hand » et des relances,
 * ligne « To remove from Slack », trace « Contract ended by freelancer on … ».
 * Aucun message.
 */
async function arreterContratTermine(supabase: Supabase, par: string | null, contrat: string, tenant: string | null): Promise<string | null> {
  const lu = await lire(supabase, { par, action: "contrat_fin", query: REQUETE_FIN_CONTRAT, variables: { id: contrat }, tenant });
  const c = lu.data?.contractDetails;
  if (lu.erreur || !contratFerme(String(c?.status ?? "").toUpperCase())) return null;
  const fin = lireFinContrat(c);
  const { data, error } = await supabase.rpc("contrat_termine_arreter", { p_contrat: contrat, p_fin: fin.fin, p_par: fin.par });
  if (error) {
    console.error("[upwork] contrat terminé", contrat, error.message);
    return null;
  }
  const d = ((data ?? []) as { nom: string | null }[])[0];
  return d ? `${d.nom ?? "?"} (${contrat}, ${fin.par === "freelance" ? "par le freelance" : "par nous"}${fin.fin ? `, ${fin.fin}` : ""})` : null;
}

/**
 * 31/10 : les offres terminées (Ended) de VIk Studios dont le contrat est
 * encore relié à un posteur actif (un contrat qui n'a jamais été dans la liste
 * des contrats actifs n'en sort pas) : même traitement.
 */
async function terminesDepuisOffres(supabase: Supabase, par: string | null): Promise<string[]> {
  const { data: offres } = await supabase.from("upwork_offres").select("contrat_id, organisation_id")
    .in("organisation_id", [...ORGS_OS]).not("contrat_id", "is", null)
    .or("etat.eq.Ended,contrat_statut.eq.CLOSED,contrat_statut.eq.ENDED");
  const tenantDe = new Map((offres ?? []).map((o) => [String(o.contrat_id), String(o.organisation_id)]));
  if (tenantDe.size === 0) return [];
  const { data: relies } = await supabase.from("profiles").select("upwork_contract_id").eq("is_active", true)
    .in("upwork_contract_id", [...tenantDe.keys()]);
  const faits: string[] = [];
  for (const p of (relies ?? []).slice(0, MAX_FERMES_PAR_LECTURE)) {
    const contrat = String(p.upwork_contract_id);
    // Encore dans la liste des contrats actifs : pas terminé (une autre offre du même contrat).
    const { data: actif } = await supabase.from("upwork_contrats").select("contrat_id").eq("contrat_id", contrat).eq("actif", true).limit(1);
    if (actif?.length) continue;
    const r = await arreterContratTermine(supabase, par, contrat, tenantDe.get(contrat) ?? null);
    if (r) faits.push(r);
  }
  return faits;
}

// ---------------------------------------------------------------------------
// F1 (28 oct.) : la milestone à approuver de chaque contrat relié
// ---------------------------------------------------------------------------

async function lireJalons(supabase: Supabase, par: string | null, seulement: string[] | null = null, cacheH: number | null = null) {
  // Les contrats actifs lus (action « contrats ») et reliés à un posteur actif.
  const [{ data: contrats, error: e1 }, { data: posteurs, error: e2 }] = await Promise.all([
    supabase.from("upwork_contrats").select("contrat_id, organisation_id").eq("actif", true).not("contrat_id", "is", null),
    supabase.from("profiles").select("id, upwork_contract_id").eq("is_active", true).not("upwork_contract_id", "is", null),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const relies = new Set((posteurs ?? []).map((p) => String(p.upwork_contract_id)));
  // Les comptes perso actifs de chaque contrat : une milestone sans nombre dans son nom les couvre tous.
  const contratDe = new Map((posteurs ?? []).map((p) => [String(p.id), String(p.upwork_contract_id)]));
  const comptesActifs = new Map<string, number>();
  const ids = [...contratDe.keys()];
  for (let i = 0; i < ids.length; i += 200) {
    const { data: comptes, error: e3 } = await supabase.from("comptes").select("poster_id")
      .eq("is_active", true).eq("type_compte", "perso").in("poster_id", ids.slice(i, i + 200));
    if (e3) throw e3;
    for (const c of comptes ?? []) {
      const k = contratDe.get(String(c.poster_id));
      if (k) comptesActifs.set(k, (comptesActifs.get(k) ?? 0) + 1);
    }
  }
  // 3/11 : la page Problèmes relit seulement les contrats de ses cartes (à l'ouverture et toutes les 30 min).
  const voulus = seulement ? new Set(seulement.map(String)) : null;
  let aLire = (contrats ?? []).filter((c) => relies.has(String(c.contrat_id)) && (!voulus || voulus.has(String(c.contrat_id))));
  // 10/11 (Upwork saturé) : un contrat lu il y a moins de `cacheH` heures n'est pas relu (sauf action d'un admin).
  let enCache = 0;
  if (cacheH && aLire.length) {
    const recents = await contratsLusDepuis(supabase, aLire.map((c) => String(c.contrat_id)), cacheH);
    enCache = aLire.filter((c) => recents.has(String(c.contrat_id))).length;
    aLire = aLire.filter((c) => !recents.has(String(c.contrat_id)));
    if (aLire.length === 0) return { ok: true, contrats: 0, lus: 0, erreurs: 0, en_cache: enCache };
  }
  if (aLire.length === 0) {
    return voulus ? { ok: true, contrats: 0, lus: 0, erreurs: 0 } : { ok: false, error: "aucun contrat actif relié : lancer d'abord l'action contrats" };
  }

  // Le jeton renouvelé une seule fois avant les appels en parallèle.
  await jetonValide(supabase, par);
  let lus = 0;
  let erreurs = 0;
  const bilanTarifs = { hebdo: 0, legacy: 0, a_verifier: 0 };
  // 10/12 : 3 à la fois (5 déclenchaient des 429 chaque jour) : ~270 contrats en environ une minute et demie.
  for (let i = 0; i < aLire.length; i += LOT_LECTURES) {
    const lot = aLire.slice(i, i + LOT_LECTURES);
    const lignes = await Promise.all(lot.map(async (c) => {
      const r = await lire(supabase, {
        par, action: "jalons", query: REQUETE_JALONS, variables: { id: c.contrat_id }, tenant: c.organisation_id,
      });
      const jalon = jalonAApprouver(r.data?.contractDetails);
      const tous = r.data?.contractDetails ? lireJalonsContrat(r.data.contractDetails) : null;
      return {
        contrat_id: String(c.contrat_id),
        organisation_id: c.organisation_id,
        ...jalon,
        // Prompt 21, S (0415) : toutes les milestones, pour en déduire le tarif du contrat.
        jalons: tous,
        erreur: r.data?.contractDetails ? null : (r.erreur ?? "réponse sans contractDetails"),
        lu_at: new Date().toISOString(),
      };
    }));
    const { error } = await supabase.from("upwork_jalons").upsert(lignes, { onConflict: "contrat_id" });
    if (error) throw error;
    // Le tarif et le rythme de chaque contrat lu (jamais sur une lecture ratée).
    const tarifs = lignes.filter((l) => !l.erreur && l.jalons).map((l) => {
      const t = deduireTarif(l.jalons!, comptesActifs.get(l.contrat_id) ?? 1);
      return {
        contrat_id: l.contrat_id, rythme: t.rythme, montant: t.montant, comptes: t.comptes, tarif_compte: t.tarif_compte,
        periode_jours: t.periode_jours, courant: t.courant, raison: t.raison, lu_at: new Date().toISOString(),
      };
    });
    if (tarifs.length) {
      const { error: errT } = await supabase.from("contrats_tarifs").upsert(tarifs, { onConflict: "contrat_id" });
      if (errT) throw errT;
      bilanTarifs.hebdo += tarifs.filter((t) => t.rythme === "hebdo").length;
      bilanTarifs.legacy += tarifs.filter((t) => t.rythme === "legacy").length;
      bilanTarifs.a_verifier += tarifs.filter((t) => t.rythme === "a_verifier").length;
    }
    lus += lignes.filter((l) => !l.erreur).length;
    erreurs += lignes.filter((l) => l.erreur).length;
  }
  // Prompt 21, S2 : le contrat gagne. tarif_hebdo corrigé, noté dans le Pipeline (Logs).
  const corriges = await corrigerTarifsHebdo(supabase).catch((e) => ({ erreur: messageErreur(e), corriges: 0 }));
  return { ok: true, contrats: aLire.length, en_cache: enCache, lus, erreurs, tarifs: bilanTarifs, ...("erreur" in corriges ? { erreur_tarifs: corriges.erreur } : { corriges: corriges.corriges }) };
}

/** 10/11 : les contrats dont les milestones ont été lues (sans erreur) il y a moins de `heures` heures. */
async function contratsLusDepuis(supabase: Supabase, contrats: string[], heures: number): Promise<Set<string>> {
  const depuis = new Date(Date.now() - heures * 3_600_000).toISOString();
  const recents = new Set<string>();
  for (let i = 0; i < contrats.length; i += 200) {
    const { data } = await supabase.from("upwork_jalons").select("contrat_id").in("contrat_id", contrats.slice(i, i + 200))
      .gte("lu_at", depuis).is("erreur", null);
    for (const x of data ?? []) recents.add(String(x.contrat_id));
  }
  return recents;
}

/** 10/11 : les cibles d'un type (« offre », « reponses »…) lues il y a moins de `heures` heures (table upwork_lectures). */
async function lecturesRecentes(supabase: Supabase, type: string, heures: number): Promise<Set<string>> {
  const depuis = new Date(Date.now() - heures * 3_600_000).toISOString();
  const { data } = await supabase.from("upwork_lectures").select("cle").like("cle", `${type}:%`).gte("lu_at", depuis).limit(5000);
  return new Set((data ?? []).map((x) => String(x.cle).slice(type.length + 1)));
}

/** 10/11 : note qu'une cible vient d'être lue chez Upwork. */
async function noterLecture(supabase: Supabase, type: string, cible: string, activite: string | null = null) {
  await supabase.from("upwork_lectures").upsert({ cle: `${type}:${cible}`, lu_at: new Date().toISOString(), ...(activite ? { activite_at: activite } : {}) });
}

/** 10/11 : un réglage numérique (heures de cache…), borné. */
async function reglageNombre(supabase: Supabase, cle: string, defaut: number, min: number, max: number): Promise<number> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", cle).maybeSingle();
  const n = Number(data?.valeur);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : defaut;
}

/** 3/11 : les contrats des posteurs qui ont une carte ouverte sur la page Problèmes. */
async function contratsProblemes(supabase: Supabase): Promise<string[]> {
  const { data, error } = await supabase.from("problemes").select("poster_id, contrat_id").eq("statut", "ouvert").limit(999);
  if (error) throw error;
  const contrats = new Set((data ?? []).map((p) => p.contrat_id as string | null).filter((c): c is string => Boolean(c)));
  const posteurs = [...new Set((data ?? []).map((p) => p.poster_id as string | null).filter((c): c is string => Boolean(c)))];
  for (let i = 0; i < posteurs.length; i += 200) {
    const { data: pr, error: e2 } = await supabase.from("profiles").select("upwork_contract_id").in("id", posteurs.slice(i, i + 200))
      .not("upwork_contract_id", "is", null);
    if (e2) throw e2;
    for (const x of pr ?? []) contrats.add(String(x.upwork_contract_id));
  }
  return [...contrats];
}

/**
 * Prompt 21, S2 (0415) : chaque posteur payé au tarif de SON contrat. Pour un
 * contrat hebdo, tarif_hebdo prend le tarif par compte du contrat (fixé à la
 * main s'il l'a été) ; chaque correction est notée (recrue_evenements,
 * « tarif_corrige »). Legacy et à vérifier : rien n'est touché.
 */
async function corrigerTarifsHebdo(supabase: Supabase): Promise<{ corriges: number }> {
  const { data: tarifs, error } = await supabase.from("contrats_tarifs").select("contrat_id, rythme, tarif_compte, force_tarif");
  if (error) throw error;
  const voulu = new Map<string, number>();
  for (const t of tarifs ?? []) {
    const v = t.force_tarif !== null ? Number(t.force_tarif) : t.rythme === "hebdo" && t.tarif_compte !== null ? Number(t.tarif_compte) : null;
    if (v !== null && Number.isFinite(v)) voulu.set(String(t.contrat_id), v);
  }
  if (voulu.size === 0) return { corriges: 0 };
  const { data: profils, error: errP } = await supabase.from("profiles").select("id, upwork_contract_id, tarif_hebdo")
    .eq("is_active", true).in("upwork_contract_id", [...voulu.keys()]);
  if (errP) throw errP;
  let corriges = 0;
  for (const p of profils ?? []) {
    const v = voulu.get(String(p.upwork_contract_id));
    if (v === undefined || (p.tarif_hebdo !== null && Math.abs(Number(p.tarif_hebdo) - v) < 0.005)) continue;
    const { error: errU } = await supabase.from("profiles").update({ tarif_hebdo: v }).eq("id", p.id);
    if (errU) continue;
    corriges++;
    await supabase.from("recrue_evenements").upsert({
      poster_id: p.id, type: "tarif_corrige", at: new Date().toISOString(),
      detail: `tarif_hebdo ${p.tarif_hebdo ?? "vide"} → ${v} $ (contrat ${p.upwork_contract_id})`,
      cle: `tarif_corrige:${p.tarif_hebdo ?? "vide"}:${v}`,
    }, { onConflict: "poster_id,type,cle", ignoreDuplicates: true });
  }
  return { corriges };
}

// ---------------------------------------------------------------------------
// Prompt 14, point 3 : payer depuis la liste de paie
// ---------------------------------------------------------------------------

interface LignePlan {
  ligne: LigneAuto;
  tenant: string | null;
  jalons: JalonUpwork[];
  plan: PlanPaiement;
  /** Le mode (off / test / on) bloque l'envoi : l'aperçu montre quand même le plan. */
  bloque: string | null;
}

/** Aujourd'hui à Paris (AAAA-MM-JJ). */
function aujourdhuiParis(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

async function reglagesPaieApi(supabase: Supabase) {
  const { data, error } = await supabase
    .from("reglages")
    .select("cle, valeur")
    .in("cle", ["paie_api", "paie_plafond_ligne", "paie_plafond_jour", "paie_mk_active"]);
  if (error) throw error;
  const valeurs = Object.fromEntries((data ?? []).map((x) => [x.cle as string, x.valeur]));
  const r = lireReglagesPaieApi(valeurs);
  // Prompt 26 : les contrats de la liste « Test contracts » (0440) sont des contrats de test pour la paie aussi.
  const { data: tests } = await supabase.from("contrats_test").select("contrat_id").is("retire_at", null);
  return {
    ...r,
    contrats_test: [...new Set([...r.contrats_test, ...(tests ?? []).map((t) => String(t.contrat_id))])],
    // 09/12 : la paie sur MK, seulement quand Max l'allume (éteinte par défaut).
    mk_active: lirePaieMkActive(valeurs.paie_mk_active),
  };
}

/** 09/12 : la paie OS sur le compte MK est-elle allumée (réglage paie_mk_active, éteint par défaut) ? */
async function paieMkActive(supabase: Supabase): Promise<boolean> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "paie_mk_active").maybeSingle();
  return lirePaieMkActive(data?.valeur);
}

/** L'organisation où l'OS paie : VIk Studios, et MK seulement quand paie_mk_active est allumé. */
async function orgPayable(supabase: Supabase, tenant: string | null | undefined): Promise<boolean> {
  if (orgPaieOs(tenant, false)) return true;
  return tenant === ORG_MK && await paieMkActive(supabase);
}

/** Des réglages simples (nombre ou texte), lus en une fois. */
async function reglagesValeurs(supabase: Supabase, cles: string[]): Promise<Record<string, unknown>> {
  const { data } = await supabase.from("reglages").select("cle, valeur").in("cle", cles);
  return Object.fromEntries((data ?? []).map((r) => [r.cle as string, r.valeur]));
}

const texteReglage = (v: unknown, defaut: string) => (typeof v === "string" && v.trim() ? v.trim() : defaut);

/**
 * Toute la liste de la semaine, fusionnée par contrat (prompt 21, B8), avec
 * l'organisation Upwork de chaque contrat.
 */
async function chargerLignes(
  supabase: Supabase,
  semaine: string,
  o: { simulation?: boolean } = {},
): Promise<{ lignes: LigneAuto[]; tenantDe: Map<string, string | null>; raisonDe: Map<string, string | null>; comptesDe: Map<string, number> }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(semaine)) throw new Error("semaine invalide");
  const { data: liste, error } = await supabase.rpc("paie_liste_v2", { p_lundi: semaine, p_simulation: o.simulation === true });
  if (error) throw error;
  // Prompt 26 : en simulation, les lignes ne sont pas encore écrites ; le posteur sert d'identifiant.
  // deno-lint-ignore no-explicit-any
  const brutes = ((liste ?? []) as any[]).map((l) => (o.simulation ? { ...l, id: l.id ?? l.poster_id } : l)).filter((l) => l.id);
  const raisonDe = new Map(brutes.map((b) => [String(b.id), (b.raison as string | null) ?? null]));
  // Les comptes actifs de chaque ligne (Double en warm-up compris) : l'écart avec la milestone financée.
  const comptesDe = new Map(brutes.map((b) => [String(b.id), Array.isArray(b.detail_comptes) ? b.detail_comptes.length : Number(b.nb_comptes ?? 1)]));
  const posteurs = [...new Set(brutes.map((l) => String(l.poster_id)))];
  // 16/11 : par lots de 100, et une lecture ratée arrête tout (avant : 386 posteurs d'un coup, l'erreur
  // ignorée, aucun contrat lu, et la paie auto passait pour « rien à payer »).
  const [profils, paysComptes] = await Promise.all([
    lireParLots(posteurs, "paie : profils", (lot) => supabase.from("profiles").select("id, upwork_contract_id, canal_paie").in("id", lot)),
    lireParLots(posteurs, "paie : comptes", (lot) => supabase.from("comptes").select("poster_id, pays").in("poster_id", lot).limit(900)),
  ]);
  const contratDe = new Map((profils ?? []).map((p) => [p.id as string, (p.upwork_contract_id as string | null) ?? null]));
  // 19/11 (Max) : cohorte décalée (paie_decalages) : la milestone au nom de la semaine prévue compte pour la semaine due.
  const decalages = await lireParLots(posteurs, "paie : décalages", (lot) =>
    supabase.from("paie_decalages").select("poster_id, ecart_semaines, premiere_semaine").in("poster_id", lot).lte("premiere_semaine", semaine));
  const decalageDe = new Map<string, { ecart: number }>();
  for (const d of decalages ?? []) {
    const ecart = Number(d.ecart_semaines ?? 0);
    if (ecart > 0) decalageDe.set(String(d.poster_id), { ecart: Math.max(ecart, decalageDe.get(String(d.poster_id))?.ecart ?? 0) });
  }
  // 0574 : les posteurs Ruul sont payés par le lot Ruul, jamais par l'API Upwork.
  const ruul = new Set((profils ?? []).filter((p) => p.canal_paie === "ruul").map((p) => p.id as string));
  const paysDe = new Map<string, (string | null)[]>();
  for (const c of paysComptes ?? []) paysDe.set(String(c.poster_id), [...(paysDe.get(String(c.poster_id)) ?? []), (c.pays as string | null) ?? null]);
  const contrats = [...new Set([...contratDe.values()].filter(Boolean))] as string[];
  const orgs = await lireParLots(contrats, "paie : contrats", (lot) =>
    supabase.from("upwork_contrats").select("contrat_id, organisation_id").in("contrat_id", lot));
  const tenantDe = new Map((orgs ?? []).map((o) => [String(o.contrat_id), (o.organisation_id as string | null) ?? null]));
  const lignes = fusionnerParContrat(brutes.map((brute) => ({
    id: brute.id, poster_id: brute.poster_id, poster_nom: brute.poster_nom, action: brute.action,
    faits: Number(brute.faits ?? 0), tarif: brute.tarif === null ? null : Number(brute.tarif),
    montant: Number(brute.montant ?? 0), montant_calcule: Number(brute.montant_calcule ?? 0),
    retenue: Number(brute.retenue ?? 0), raison_correction: brute.raison_correction ?? null,
    exclu: Boolean(brute.exclu), paye_at: brute.paye_at ?? null, semaine_suivante_faite_at: brute.semaine_suivante_faite_at ?? null,
    suivante_action: brute.suivante_action ?? null,
    suivante_comptes: brute.suivante_comptes === null ? null : Number(brute.suivante_comptes),
    suivante_montant: brute.suivante_montant === null ? null : Number(brute.suivante_montant),
    contrat_id: contratDe.get(brute.poster_id) ?? null,
    hors_upwork: ruul.has(brute.poster_id) || estHorsUpwork(contratDe.get(brute.poster_id) ?? null, paysDe.get(brute.poster_id) ?? []),
    nb_comptes: Number(brute.nb_comptes ?? 1),
    decalage: decalageDe.get(brute.poster_id) ?? null,
    // deno-lint-ignore no-explicit-any
    moins6: (Array.isArray(brute.detail_comptes) ? brute.detail_comptes : []).filter((d: any) => d?.moins6 === true).length,
    // deno-lint-ignore no-explicit-any
    douteux: (Array.isArray(brute.detail_comptes) ? brute.detail_comptes : []).reduce((n: number, d: any) => n + Number(d?.douteux ?? 0), 0),
  })));
  // 09/12 (Calyra sur MK) : les jours entre la fin du mensuel et la 1re semaine OS, payés avec elle.
  const jours = await joursMk(supabase, semaine);
  if (jours.size) {
    for (const l of lignes) {
      const js = l.posteurs.map((p) => jours.get(p)).filter((x): x is JoursMk => Boolean(x));
      if (!js.length) continue;
      const debut = js.map((x) => x.debut).sort()[0];
      const fin = js.map((x) => x.fin).sort().reverse()[0];
      l.jours = { nom: nomJalonJours(debut, fin), montant: Math.round(js.reduce((s, x) => s + x.montant, 0) * 100) / 100 };
    }
  }
  return { lignes, tenantDe, raisonDe, comptesDe };
}

interface JoursMk {
  poster_id: string;
  contrat_id: string | null;
  debut: string;
  fin: string;
  comptes: number;
  montant: number;
  detail: unknown;
}

/** 09/12 : les jours au prorata (paie_mk_jours) des fiches Calyra dont la 1re semaine OS est `semaine`. */
async function joursMk(supabase: Supabase, semaine: string): Promise<Map<string, JoursMk>> {
  const { data, error } = await supabase.rpc("paie_mk_jours", { p_lundi: semaine });
  if (error) throw new Error(`paie : jours Calyra : ${error.message}`);
  // deno-lint-ignore no-explicit-any
  return new Map(((data ?? []) as any[]).map((x) => [String(x.poster_id), {
    poster_id: String(x.poster_id), contrat_id: (x.contrat_id as string | null) ?? null, debut: String(x.debut), fin: String(x.fin),
    comptes: Number(x.comptes ?? 0), montant: Number(x.montant ?? 0), detail: x.detail ?? null,
  }]));
}

/**
 * 0515 : les milestones comptés pour une autre semaine que leur nom (payés ou
 * financés à la main sous le nom d'une autre semaine), par contrat :
 * jalon_id → lundi de la semaine comptée.
 */
async function semainesFixees(supabase: Supabase, contrats: string[]): Promise<Map<string, string>> {
  const m = new Map<string, string>();
  if (contrats.length === 0) return m;
  for (let i = 0; i < contrats.length; i += 200) {
    const { data, error } = await supabase.from("paie_jalons_semaine").select("jalon_id, semaine")
      .in("contrat_id", contrats.slice(i, i + 200)).is("annule_at", null);
    if (error) throw error;
    for (const x of data ?? []) m.set(String(x.jalon_id), String(x.semaine));
  }
  return m;
}

/** Le plan d'une ligne : ses milestones lues chez Upwork (seulement si elle paie). */
async function planLigne(
  supabase: Supabase,
  par: string | null,
  semaine: string,
  ligne: LigneAuto,
  tenant: string | null,
  r: ReglagesPaieApi & { mk_active?: boolean },
): Promise<LignePlan> {
  if (ligne.refus) return { ligne, tenant, jalons: [], plan: { ...planPaiement(ligne, [], semaine, r), statut: "refuse", raison: ligne.refus }, bloque: null };
  const aLire = (ACTIONS_PAYEES.includes(ligne.action) || aRenommer(ligne)) && ligne.contrat_id && !ligne.paye_at && !ligne.exclu;
  if (!aLire) return { ligne, tenant, jalons: [], plan: planPaiement(ligne, [], semaine, r), bloque: null };
  if (!tenant) {
    return {
      ligne, tenant, jalons: [],
      plan: { ...planPaiement(ligne, [], semaine, r), statut: "refuse", raison: "contrat absent des contrats actifs lus (Réglages → Upwork → Lire les contrats)" },
      bloque: null,
    };
  }
  // 2/11 (0510) : jamais de paie hors VIk Studios ; 09/12 : MK aussi (plan toujours, envoi seulement si paie_mk_active).
  if (!orgPaieOs(tenant, true)) {
    return {
      ligne, tenant, jalons: [],
      plan: { ...planPaiement(ligne, [], semaine, r), statut: "refuse", raison: `contrat hors VIk Studios et MK (organisation ${tenant}) : jamais payé par l'OS` },
      bloque: null,
    };
  }
  const lu = await lire(supabase, { par, action: "paie_jalons", query: REQUETE_JALONS, variables: { id: ligne.contrat_id }, tenant });
  if (!lu.data?.contractDetails) {
    return {
      ligne, tenant, jalons: [],
      plan: { ...planPaiement(ligne, [], semaine, r), statut: "refuse", raison: `milestones illisibles : ${lu.erreur ?? "réponse vide"}` },
      bloque: null,
    };
  }
  const jalons = avecSemainesFixees(lireJalonsContrat(lu.data.contractDetails), await semainesFixees(supabase, [ligne.contrat_id!]));
  const plan = avecJours(planPaiement(ligne, jalons, semaine, r), ligne.jours, r);
  // Le mode (off / test / on) ne bloque que ce qui partirait vraiment ; MK : aussi le réglage paie_mk_active.
  const part = ["pret", "deja_payee", "renommer"].includes(plan.statut);
  const mkEteinte = tenant === ORG_MK && !(r.mk_active ?? await paieMkActive(supabase));
  const bloque = part ? (mkEteinte ? RAISON_PAIE_MK_ETEINTE : refusMode(r, ligne.contrat_id!, aujourdhuiParis())) : null;
  return { ligne, tenant, jalons, plan, bloque };
}

/** Les lignes demandées (avec celles du même contrat, B8), leurs milestones et le plan de chacune. */
async function planifier(supabase: Supabase, par: string | null, semaine: string, ids: unknown): Promise<LignePlan[]> {
  const voulues = new Set(Array.isArray(ids) ? ids.map(String) : []);
  if (voulues.size === 0) throw new Error("aucune ligne choisie");
  if (voulues.size > 400) throw new Error("trop de lignes d'un coup");
  // Prompt 26 : un clic (aperçu, « Pay this week » en mode Test) n'attend pas la date d'ouverture du test.
  const r0 = await reglagesPaieApi(supabase);
  const r = r0.mode === "test" ? { ...r0, test_des: "2000-01-01" } : r0;
  const { lignes, tenantDe } = await chargerLignes(supabase, semaine);
  const choisies = lignes.filter((l) => l.ids.some((id) => voulues.has(id)));
  await jetonValide(supabase, par);
  const resultat: LignePlan[] = [];
  // Lectures 5 à la fois ; seules les lignes à approuver lisent Upwork.
  for (let i = 0; i < choisies.length; i += 5) {
    const lot = choisies.slice(i, i + 5);
    resultat.push(...await Promise.all(lot.map((l) => planLigne(supabase, par, semaine, l, l.contrat_id ? (tenantDe.get(l.contrat_id) ?? null) : null, r))));
  }
  return resultat;
}

function resume(p: LignePlan) {
  return {
    id: p.ligne.id,
    ids: p.ligne.ids,
    poster_id: p.ligne.poster_id,
    poster_nom: p.ligne.poster_nom,
    action: p.ligne.action,
    contrat_id: p.ligne.contrat_id,
    ...p.plan,
    bloque: p.bloque,
  };
}

async function paieApercu(supabase: Supabase, par: string | null, semaine: string, ids: unknown) {
  const plans = await planifier(supabase, par, semaine, ids);
  const r = await reglagesPaieApi(supabase);
  return {
    ok: true,
    mode: r.mode,
    plafond_ligne: r.plafond_ligne,
    plafond_jour: r.plafond_jour,
    lignes: plans.map(resume),
    total: Math.round(plans.filter((p) => p.plan.statut === "pret" && !p.bloque).reduce((s, p) => s + p.plan.total, 0) * 100) / 100,
  };
}

// ---------------------------------------------------------------------------
// Prompt 26 : la simulation d'une paie (rien n'est payé), « Pay this week »
// sur un contrat de test, et le renommage d'une milestone (0 post, gardé).
// ---------------------------------------------------------------------------

/** Le lundi de la semaine qui sera payée au prochain lundi de paie (Paris). */
function prochaineSemaineAPayer(d = new Date()): string {
  const p = maintenantParis(d);
  return p.isoJour === 1 ? ajouterJours(p.jour, -7) : ajouterJours(p.jour, -(p.isoJour - 1));
}

type CategorieSimulation =
  | "payer" | "double" | "rien" | "pause" | "legacy" | "a_la_main" | "kill" | "kill_sans_paie" | "annuler" | "warmup" | "renommer" | "hors_upwork";

function categorieSimulation(l: LigneAuto, plan: PlanPaiement, raison: string | null): CategorieSimulation {
  // Pas de contrat Upwork, comptes en France : montré à part, jamais dans Needs you.
  if (l.hors_upwork) return "hors_upwork";
  if (l.refus || l.action === "a_verifier" || plan.statut === "refuse") return "a_la_main";
  if (l.action === "legacy") return "legacy";
  if (l.action === "kill") return "kill";
  if (l.action === "kill_sans_paie") return "kill_sans_paie";
  if (l.action === "annuler") return "annuler";
  if (l.action === "rien") return plan.statut === "renommer" ? "renommer" : l.faits === 0 && /warm-up/i.test(raison ?? "") ? "warmup" : "rien";
  if (/pause/i.test(raison ?? "")) return "pause";
  if (l.nb_comptes >= 2 || l.suivante_action === "financer_double") return "double";
  return "payer";
}

/**
 * La paie d'une semaine, simulée : chaque ligne passe par le même plan que la
 * paie du lundi, avec les milestones lues par l'OS (Sunday 20 h, Monday 4 h 30).
 * Rien n'est payé, financé ni écrit chez Upwork. Le résultat est gardé.
 */
async function paieSimulation(supabase: Supabase, par: string | null, semaineDemandee: string | null) {
  const semaine = semaineDemandee && /^\d{4}-\d{2}-\d{2}$/.test(semaineDemandee) ? semaineDemandee : prochaineSemaineAPayer();
  const r = await reglagesPaieApi(supabase);
  const { lignes, raisonDe, comptesDe } = await chargerLignes(supabase, semaine, { simulation: true });
  const contrats = [...new Set(lignes.map((l) => l.contrat_id).filter(Boolean))] as string[];
  const jalonsDe = new Map<string, { jalons: JalonUpwork[]; lu_at: string | null }>();
  for (let i = 0; i < contrats.length; i += 200) {
    const { data } = await supabase.from("upwork_jalons").select("contrat_id, jalons, lu_at").in("contrat_id", contrats.slice(i, i + 200));
    for (const j of data ?? []) {
      jalonsDe.set(String(j.contrat_id), { jalons: Array.isArray(j.jalons) ? (j.jalons as JalonUpwork[]) : [], lu_at: (j.lu_at as string | null) ?? null });
    }
  }
  // 0515 : les milestones comptés pour une autre semaine que leur nom.
  const fixees = await semainesFixees(supabase, contrats);
  for (const [c, v] of jalonsDe) jalonsDe.set(c, { ...v, jalons: avecSemainesFixees(v.jalons, fixees) });
  const compte: Record<CategorieSimulation, number> = {
    payer: 0, double: 0, rien: 0, pause: 0, legacy: 0, a_la_main: 0, kill: 0, kill_sans_paie: 0, annuler: 0, warmup: 0, renommer: 0,
    hors_upwork: 0,
  };
  const ecarts: Record<string, unknown>[] = [];
  let approuve = 0;
  let finance = 0;
  const needsYou: Record<string, unknown>[] = [];
  const detail: Record<string, unknown>[] = [];
  for (const l of lignes) {
    const lu = l.contrat_id ? jalonsDe.get(l.contrat_id) : undefined;
    const aLire = (ACTIONS_PAYEES.includes(l.action) || aRenommer(l)) && !l.paye_at && !l.exclu;
    let plan: PlanPaiement = l.refus ? { ...planPaiement(l, [], semaine, r), statut: "refuse", raison: l.refus } : planPaiement(l, lu?.jalons ?? [], semaine, r);
    if (!l.refus && aLire && l.contrat_id && !lu) plan = { ...plan, statut: "refuse", raison: "milestones jamais lues par l'OS (Réglages → Upwork → Lire les milestones)" };
    const cat = categorieSimulation(l, plan, raisonDe.get(l.ids[0]) ?? null);
    compte[cat]++;
    if (plan.statut === "pret") {
      approuve += (plan.approuver?.montant ?? 0) + (plan.complement?.montant ?? 0);
      finance += plan.financer?.montant ?? 0;
    }
    const ligne = {
      poster: l.poster_nom ?? l.poster_id, contrat: l.contrat_id, action: l.action, categorie: cat, faits: l.faits, montant: l.montant,
      suivante: l.suivante_action, suivante_montant: l.suivante_montant, plan: plan.statut, raison: plan.raison,
      approuver: plan.approuver ? `${plan.approuver.nom} · ${plan.approuver.montant} $` : null,
      financer: plan.financer ? `${plan.financer.nom} · ${plan.financer.montant} $ (${plan.financer.mode === "creer" ? "à créer" : "existante"})` : null,
      renommer: plan.renommer ? `${plan.renommer.de} → ${plan.renommer.vers}` : null,
      ecart_comptes: null as string | null,
    };
    // Plus de comptes actifs que la milestone financée de la semaine n'en couvre : affiché, rien n'est changé.
    const ecart = lu ? ecartComptes(l.tarif, l.ids.reduce((n, id) => n + (comptesDe.get(id) ?? 0), 0), lu.jalons, semaine) : null;
    if (ecart) {
      ligne.ecart_comptes = `${ecart.comptes_actifs} comptes actifs, ${ecart.milestone} financée pour ${ecart.comptes_finances} compte(s) (${ecart.depot} $)`;
      ecarts.push({ poster: ligne.poster, contrat: l.contrat_id, ...ecart, paye: plan.approuver?.montant ?? null, finance: plan.financer?.montant ?? null });
    }
    detail.push(ligne);
    if (cat === "a_la_main" || cat === "legacy") {
      needsYou.push({
        poster: ligne.poster, contrat: l.contrat_id,
        lien: l.contrat_id ? `https://www.upwork.com/nx/wm/workroom/${l.contrat_id}/overview` : null,
        montant: l.montant, raison: cat === "legacy" ? "contrat Legacy : payé à la fin de sa période" : (plan.raison ?? l.refus ?? "tarif du contrat à vérifier"),
      });
    }
  }
  const arrondi = (x: number) => Math.round(x * 100) / 100;
  const resultat = {
    semaine, lignes: lignes.length, par_categorie: compte,
    total: { approuve: arrondi(approuve), finance: arrondi(finance), total: arrondi(approuve + finance) },
    plafonds: { ligne: r.plafond_ligne, jour: r.plafond_jour },
    depasse_plafond_jour: approuve + finance > r.plafond_jour,
    milestones_lues_le: [...jalonsDe.values()].map((x) => x.lu_at).filter(Boolean).sort().at(-1) ?? null,
    needs_you: needsYou,
    ecarts_comptes: ecarts,
    hors_upwork: await profilsHorsUpwork(supabase),
  };
  const { data: sim } = await supabase.from("paie_simulations").insert({
    semaine, statut: "fini", lance_par: par, fini_at: new Date().toISOString(), resultat, lignes: detail,
  }).select("id").single();
  return { ok: true, id: sim?.id ?? null, ...resultat };
}

/** Les profils actifs hors Upwork (pas de contrat, comptes en France), qu'ils aient une ligne de paie ou non. */
async function profilsHorsUpwork(supabase: Supabase): Promise<string[]> {
  const { data: profils } = await supabase.from("profiles").select("id, prenom, nom").eq("is_active", true).is("upwork_contract_id", null);
  const ids = (profils ?? []).map((p) => p.id as string);
  if (!ids.length) return [];
  // 29/11 : par lots (585 profils hors contrat Upwork : un seul in() dépassait la borne de 400 et la simulation levait).
  const comptes = await lireParLots<{ poster_id: string; pays: string | null }>(ids, "hors Upwork : comptes", (lot) =>
    supabase.from("comptes").select("poster_id, pays").in("poster_id", lot));
  const paysDe = new Map<string, (string | null)[]>();
  for (const c of comptes ?? []) paysDe.set(String(c.poster_id), [...(paysDe.get(String(c.poster_id)) ?? []), (c.pays as string | null) ?? null]);
  return (profils ?? []).filter((p) => estHorsUpwork(null, paysDe.get(p.id as string) ?? []))
    .map((p) => [p.prenom, p.nom].filter(Boolean).join(" ").trim() || String(p.id)).sort((a, b) => a.localeCompare(b));
}

/** Le lundi de la semaine ISO `n`, la plus proche d'aujourd'hui (Paris). */
/**
 * L'échéance d'une milestone créée « Week n » : le dimanche de cette semaine.
 * Le nom du champ est lu une fois dans le schéma d'Upwork (CreateMilestoneInput),
 * jamais deviné : sans champ d'échéance, la milestone est créée sans.
 */
let champEcheance: { nom: string; dateTime: boolean } | null | undefined;
async function echeanceJalon(supabase: Supabase, par: string | null, tenant: string | null, nom: string): Promise<Record<string, string>> {
  // 09/12 (soir) : un « Days DD–DD/MM » a pour échéance la fin de sa période (libéré le lendemain, jamais avant).
  const jours = periodeJalonJours(nom, maintenantParis().jour);
  const n = jours ? null : semaineDuNom(nom);
  if (n === null && !jours) return {};
  if (champEcheance === undefined) {
    const r = await lire(supabase, {
      par, action: "schema_jalon", tenant,
      query: `query { __type(name: "CreateMilestoneInput") { inputFields { name type { name kind ofType { name } } } } }`,
    });
    // deno-lint-ignore no-explicit-any
    const champs = (r.data?.__type?.inputFields ?? []) as any[];
    const f = champs.find((x) => /due/i.test(String(x?.name ?? "")));
    champEcheance = f ? { nom: String(f.name), dateTime: /time/i.test(`${f.name} ${f.type?.name ?? ""} ${f.type?.ofType?.name ?? ""}`) } : null;
  }
  if (!champEcheance) return {};
  const dimanche = jours ? jours.fin : ajouterJours(lundiDeSemaine(n as number), 6);
  return { [champEcheance.nom]: champEcheance.dateTime ? `${dimanche}T23:59:59Z` : dimanche };
}

function lundiDeSemaine(n: number, d = new Date()): string {
  const jour = maintenantParis(d).jour;
  const actuelle = semaineIsoDe(jour);
  let delta = n - actuelle;
  if (delta > 26) delta -= 52;
  if (delta < -26) delta += 52;
  const p = maintenantParis(d);
  return ajouterJours(ajouterJours(jour, -(p.isoJour - 1)), delta * 7);
}

/**
 * Prompt 26 : « Pay this week » sur un contrat de test : la milestone financée
 * est approuvée et la semaine suivante financée, au même montant, dans les
 * plafonds, par le même moteur que la paie du lundi. Seulement sur un contrat
 * de la liste « Test contracts », relié à son posteur de test.
 */
async function paieTestPayer(supabase: Supabase, par: string | null, contratId: string) {
  if (await bloquer(supabase, { fonction: "upwork", action: "paie_test_payer", cible: contratId })) return { ok: false, error: PAUSE };
  if (!contratId) return { ok: false, error: "contrat_id requis" };
  const { data: t } = await supabase.from("contrats_test").select("poster_id").eq("contrat_id", contratId).is("retire_at", null).maybeSingle();
  if (!t) return { ok: false, error: "ce contrat n'est pas dans la liste « Test contracts »" };
  if (!t.poster_id) return { ok: false, error: "créer d'abord le posteur de test de ce contrat" };
  const posterId = String(t.poster_id);
  const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contratId).maybeSingle();
  const tenant = (uc?.organisation_id as string | null) ?? null;
  if (!tenant) return { ok: false, error: "contrat absent des contrats lus (Réglages → Upwork → Lire les contrats)" };
  await jetonValide(supabase, par);
  const relu = await relireJalons(supabase, par, contratId, tenant, "paie_test_jalons");
  if (!relu.jalons) return { ok: false, error: `milestones illisibles : ${relu.erreur}` };
  const finances = relu.jalons.filter((j) => ETATS_FINANCES.includes(j.etat));
  if (finances.length === 0) return { ok: false, error: "aucune milestone financée sur ce contrat" };
  const a = finances[0];
  if (a.depot === null || !(a.depot > 0)) return { ok: false, error: `${a.nom || "milestone"} : montant illisible` };
  const numero = semaineDuNom(a.nom);
  const semaine = numero !== null ? lundiDeSemaine(numero) : prochaineSemaineAPayer();
  const { data: prof } = await supabase.from("profiles").select("prenom, nom").eq("id", posterId).maybeSingle();
  const nom = [prof?.prenom, prof?.nom].filter(Boolean).join(" ") || "TEST";
  const { data: ligneLue, error: errL } = await supabase.from("paie_semaines").upsert({
    poster_id: posterId, semaine, nb_comptes: 1, comptes_payes: 1, prevus: 1, faits: 1, manques: 0, tarif: a.depot, retenue: 0,
    montant: a.depot, statut: "ok", raison: "Test : Pay this week", action: "payer", calcule_at: new Date().toISOString(),
  }, { onConflict: "poster_id,semaine" }).select("id, paye_at").single();
  if (errL || !ligneLue) return { ok: false, error: errL?.message ?? "ligne de paie impossible" };
  if (ligneLue.paye_at) return { ok: false, error: `semaine du ${semaine} déjà payée` };
  const ligne: LigneAuto = {
    id: String(ligneLue.id), poster_id: posterId, poster_nom: nom, action: "payer", faits: 1, tarif: a.depot,
    montant: a.depot, montant_calcule: a.depot, retenue: 0, raison_correction: null, exclu: false, paye_at: null,
    semaine_suivante_faite_at: null, suivante_action: "financer", suivante_comptes: 1, suivante_montant: a.depot,
    contrat_id: contratId, ids: [String(ligneLue.id)], posteurs: [posterId], nb_comptes: 1, moins6: 0, douteux: 0, refus: null,
  };
  const r = await reglagesPaieApi(supabase);
  const plan = planPaiement(ligne, relu.jalons, semaine, r);
  if (plan.statut !== "pret") return { ok: false, error: plan.raison ?? plan.statut, plan };
  const issue = await executer(supabase, par, semaine, { ligne, tenant, jalons: relu.jalons, plan, bloque: null }, null);
  // Le détail de chaque étape (approuver, créer, financer…), avec la réponse d'Upwork, pour le tableau du test.
  const { data: pa } = await supabase.from("paie_paiements_api").select("etapes, erreur").eq("paie_semaine_id", ligneLue.id)
    .order("updated_at", { ascending: false }).limit(1).maybeSingle();
  const etapes = (pa?.etapes ?? []) as { etape: string; erreur?: string | null }[];
  const scope = [pa?.erreur, ...etapes.map((e) => e.erreur)].find((x) => x && /scope|permission|not authori[sz]ed|forbidden|access denied/i.test(String(x))) ?? null;
  const apres = await relireJalons(supabase, par, contratId, tenant, "paie_test_relire");
  return {
    ok: issue.resultat === "paye", a_financer: issue.a_financer === true, semaine, resultat: issue.resultat, raison: issue.raison ?? null, plan, etapes,
    droit_manquant: scope, jalons: apres.jalons?.map((j) => ({ nom: j.nom, etat: j.etat, depot: j.depot, echeance: j.echeance ?? null })) ?? null,
  };
}

/** Les champs de fin de contrat qu'Upwork exige (introspection, lecture seule). */
const REQUETE_CHAMPS_FIN = `query ChampsFin {
  __type(name: "EndContractInput") { inputFields { name type { kind name ofType { kind name } } } }
}`;

/**
 * Prompt 13 : tester la fermeture d'un contrat (Overview → Test contracts), un seul essai.
 * « payer » (Test Kill & pay) : la milestone financée est approuvée, puis le contrat fermé
 * (endContractByClient) ; « sans_payer » (Test Kill & don't pay) : le contrat est fermé sans
 * rien approuver, la milestone toujours financée. Chaque réponse d'Upwork est gardée en entier
 * dans les Logs (upwork_appels) ; le contrat et ses milestones sont ensuite relus pour le bilan.
 */
async function testFermeture(supabase: Supabase, par: string | null, contratId: string, mode: "payer" | "sans_payer") {
  if (await bloquer(supabase, { fonction: "upwork", action: "test_fermeture", cible: contratId })) return { ok: false, error: PAUSE };
  if (!contratId) return { ok: false, error: "contrat_id requis" };
  const { data: t } = await supabase.from("contrats_test").select("poster_id").eq("contrat_id", contratId).is("retire_at", null).maybeSingle();
  if (!t) return { ok: false, error: "ce contrat n'est pas dans la liste « Test contracts »" };
  if (!t.poster_id) return { ok: false, error: "créer d'abord le posteur de test de ce contrat" };
  const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contratId).maybeSingle();
  const tenant = (uc?.organisation_id as string | null) ?? null;
  if (!tenant) return { ok: false, error: "contrat absent des contrats lus (Réglages → Upwork → Lire les contrats)" };
  await jetonValide(supabase, par);
  const avant = await relireJalons(supabase, par, contratId, tenant, "test_fermeture_jalons_avant");
  if (!avant.jalons) return { ok: false, error: `milestones illisibles : ${avant.erreur}` };
  const finances = avant.jalons.filter((j) => ETATS_FINANCES.includes(j.etat));
  const etapes: Record<string, unknown>[] = [];
  let erreur: string | null = null;
  if (mode === "payer") {
    const a = finances[0];
    if (!a) return { ok: false, error: "aucune milestone financée sur ce contrat" };
    if (a.depot === null || !(a.depot > 0)) return { ok: false, error: `${a.nom || "milestone"} : montant illisible` };
    const ap = await ecrire(supabase, {
      par, action: "test_fermeture_approuver", query: MUTATION_APPROUVER, tenant, contrat: contratId, montant: a.depot,
      variables: { input: { id: a.id, paidAmount: centimes(a.depot), paymentComment: a.nom || "Weekly posting" } },
    });
    etapes.push({ etape: "approuver", jalon: a.id, montant: a.depot, erreur: ap.erreur, reponse: ap.data });
    // Pas approuvée : le contrat n'est pas fermé (rien ne part sans le paiement demandé).
    if (ap.erreur || !ap.data?.approveMilestone) erreur = `approbation : ${ap.erreur ?? "réponse vide"}`;
  }
  if (!erreur) {
    const fe = await ecrire(supabase, {
      par, action: "test_fermeture_fermer", query: MUTATION_FERMER_CONTRAT, tenant, contrat: contratId,
      variables: { contractId: contratId, input: { reasonRef: await raisonFin(supabase) } },
    });
    etapes.push({ etape: "fermer", erreur: fe.erreur, reponse: fe.data });
    if (fe.erreur || fe.data?.endContractByClient?.success !== true) erreur = `fermeture : ${fe.erreur ?? "non confirmée par Upwork"}`;
  }
  // Le bilan, relu chez Upwork (lecture seule).
  const statut = await lire(supabase, { par, action: "test_fermeture_statut", query: REQUETE_STATUT_CONTRAT, variables: { id: contratId }, tenant });
  const apres = await relireJalons(supabase, par, contratId, tenant, "test_fermeture_jalons_apres");
  const champs = await lire(supabase, { par, action: "test_fermeture_champs", query: REQUETE_CHAMPS_FIN, tenant });
  const paye = (js: JalonUpwork[] | null) => (js ?? []).reduce((n, j) => n + (j.paye ?? 0), 0);
  // deno-lint-ignore no-explicit-any
  const requis = ((champs.data?.__type?.inputFields ?? []) as any[]).filter((f) => f?.type?.kind === "NON_NULL").map((f) => String(f.name));
  // Une milestone financée avant qui n'est plus financée ni payée : rendue (remboursée) par Upwork.
  const rendues = finances.filter((f) => {
    const j = (apres.jalons ?? []).find((x) => x.id === f.id);
    return !j || (!ETATS_FINANCES.includes(j.etat) && !(j.paye && j.paye > 0));
  }).map((f) => f.nom || f.id);
  const bilan = {
    mode,
    contrat_statut: statut.data?.contractDetails?.status ?? `illisible (${statut.erreur ?? "réponse vide"})`,
    contrat_ferme: contratFerme(statut.data?.contractDetails?.status),
    paye_avant: paye(avant.jalons),
    paye_apres: paye(apres.jalons),
    paye_par_ce_test: Math.round((paye(apres.jalons) - paye(avant.jalons)) * 100) / 100,
    jalons_avant: avant.jalons.map((j) => ({ nom: j.nom, etat: j.etat, depot: j.depot, paye: j.paye })),
    jalons_apres: apres.jalons ? apres.jalons.map((j) => ({ nom: j.nom, etat: j.etat, depot: j.depot, paye: j.paye })) : null,
    financees_rendues: rendues,
    remboursement: rendues.length > 0 ? "milestone financée plus financée ni payée après la fermeture (rendue au client)" : finances.length && mode === "sans_payer" ? "milestone encore financée : pas de remboursement visible" : "rien à rembourser",
    champs_obligatoires_fermeture: requis,
    feedback_obligatoire: requis.some((n) => /feedback|rating|score/i.test(n)),
    raison_obligatoire: requis.some((n) => /reason/i.test(n)),
  };
  await noter(supabase, { par, action: "test_fermeture_bilan", contrat: contratId, reponse: { etapes, bilan }, erreur });
  // 16/11 : le résultat reste (la réponse brute est purgée après 24 h) ; c'est lui qui autorise les fins de contrat.
  await supabase.from("reglages").upsert(
    { cle: "test_fermeture", valeur: { at: new Date().toISOString(), contrat: contratId, contrat_ferme: erreur === null && bilan.contrat_ferme === true } },
    { onConflict: "cle" },
  );
  return { ok: erreur === null, error: erreur ?? undefined, etapes, bilan };
}

/**
 * Prompt 26 : 0 post, gardé le samedi. La milestone financée « Week w »
 * devient « Week n » : rien n'est payé ni financé. Un seul passage (verrou à 0 $).
 */
async function executerRenommage(supabase: Supabase, par: string | null, semaine: string, p: LignePlan): Promise<Issue> {
  const { ligne, tenant, plan } = p;
  const rn = plan.renommer!;
  if (!ligne.ids[0] || !ligne.contrat_id) return { resultat: "refuse", raison: "ligne incomplète" };
  const { data: id, error } = await supabase.rpc("paie_api_reserver", {
    p_paie_semaine_id: ligne.ids[0], p_poster: ligne.poster_id, p_semaine: semaine, p_contrat: ligne.contrat_id, p_montant: 0, p_par: par,
  });
  if (error || !id) return { resultat: "refuse", raison: error?.message ?? "verrou impossible" };
  const edite = await ecrire(supabase, {
    par, action: "paie_renommer_jalon", query: MUTATION_EDITER_JALON, tenant, contrat: ligne.contrat_id, montant: 0,
    variables: { input: { id: rn.jalon_id, description: rn.vers } },
  });
  const etapes: Record<string, unknown>[] = [{ etape: "renommer", jalon: rn.jalon_id, de: rn.de, vers: rn.vers, erreur: edite.erreur }];
  if (edite.erreur || !edite.data?.editMilestone) {
    // 19/11 (Max) : Upwork refuse de renommer une milestone active (« active or rejected milestones can be edited only by
    // contract milestone proposals ») : l'OS la compte pour la semaine suivante (paie_jalons_semaine), sans bloquer.
    const suivante = ajouterJours(semaine, 7);
    const { error: eFixe } = await supabase.from("paie_jalons_semaine").upsert({
      jalon_id: rn.jalon_id, contrat_id: ligne.contrat_id, nom: rn.de, semaine: suivante,
      raison: `0 post, gardé : milestone active comptée pour la semaine du ${suivante} (renommage refusé par Upwork)`, cree_par: par, annule_at: null,
    });
    if (!eFixe) {
      etapes.push({ etape: "compter_semaine_suivante", jalon: rn.jalon_id, semaine: suivante, erreur: null });
      await supabase.from("paie_paiements_api").update({
        statut: "paye", financement: "renomme_os", erreur: null, etapes, plan, lignes: ligne.ids, updated_at: new Date().toISOString(),
      }).eq("id", id);
      await marquerLignes(supabase, ligne.ids, par, "suivante");
      return { resultat: "paye", plan };
    }
    const raison = `0 post, gardé : ${rn.de} à renommer en « ${rn.vers} » à la main (${edite.erreur ?? "réponse vide"})`;
    await supabase.from("paie_paiements_api").update({ statut: "a_verifier", erreur: raison, etapes, plan, lignes: ligne.ids, updated_at: new Date().toISOString() }).eq("id", id);
    await aFaire(supabase, {
      cle: `paie:${semaine}:${ligne.ids[0]}`, titre: `Paie ${ligne.poster_nom ?? ligne.poster_id} : milestone à renommer`, detail: resumePaie(ligne, raison),
      poster_id: ligne.poster_id, contrat_id: ligne.contrat_id, semaine,
    });
    return { resultat: "a_verifier", raison };
  }
  await supabase.from("paie_paiements_api").update({
    statut: "paye", financement: "renomme", erreur: null, etapes, plan, lignes: ligne.ids, updated_at: new Date().toISOString(),
  }).eq("id", id);
  await marquerLignes(supabase, ligne.ids, par, "suivante");
  return { resultat: "paye", plan };
}

// ---------------------------------------------------------------------------
// 19/11 (Max) : paie bloquée par le nom de la semaine des milestones (cohortes décalées).
// ---------------------------------------------------------------------------

interface Rattrapage {
  id: string;
  semaine: string;
  poster_id: string;
  paie_semaine_id: string;
  paiement_api_id: string | null;
  contrat_id: string | null;
  action: string;
  jalon_id: string | null;
  jalon_nom: string | null;
  jalon_montant: number | null;
  semaine_jalon: string | null;
  du: number;
  faits: number;
  statut: string;
  montant_paye: number | null;
  message_statut: string | null;
}

/** « 9 Nov ». */
function jourCourt(jour: string): string {
  return new Date(`${jour}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** Traduit un texte court anglais dans la langue du posteur (l'anglais si la traduction échoue). */
async function traduireCourt(texte: string, langue: string | null, cache: Map<string, string>): Promise<string> {
  const l = (langue ?? "en").toLowerCase();
  if (!l || l.startsWith("en")) return texte;
  const cle = `${l}:${texte}`;
  const deja = cache.get(cle);
  if (deja) return deja;
  let sortie = texte;
  try {
    const r = (await generateTextFast(
      `Translate this short message into the language whose ISO code is "${l}". Keep the amount and the "$" exactly as they are. ` +
        `Same meaning, natural, friendly and short, nothing added. Reply with the translation only.\n\n${texte}`,
    )).trim().replace(/^["«“]+|["»”]+$/g, "");
    if (r && r.length < texte.length * 3 && /\d/.test(r)) sortie = r;
  } catch { /* l'anglais */ }
  cache.set(cle, sortie);
  return sortie;
}

/**
 * Les lignes approuvées par Max (paie_rattrapages) : approuver la milestone financée telle quelle (le moteur de paie,
 * verrou et plafonds compris, jamais deux fois), marquer payée celle déjà payée à la main sur Upwork, ou garder la
 * milestone pour la semaine suivante (0 post). Rien n'est financé. Puis le message au posteur (une fois).
 * Reprenable : un nouveau clic reprend les lignes pas encore faites et les messages pas encore partis.
 */
async function rattrapageExecuter(supabase: Supabase, par: string, semaine: string, ids: string[] | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(semaine)) return { ok: false, error: "semaine invalide" };
  if (await bloquer(supabase, { fonction: "upwork", action: "rattrapage_executer", cible: semaine })) return { ok: false, error: PAUSE };
  const debut = Date.now();
  let q = supabase.from("paie_rattrapages").select("*").eq("semaine", semaine).in("statut", ["propose", "fait"]);
  if (ids?.length) q = q.in("id", ids);
  const { data, error } = await q;
  if (error) throw error;
  const lignesR = (data ?? []) as Rattrapage[];
  const r = await reglagesPaieApi(supabase);
  const { lignes, tenantDe } = await chargerLignes(supabase, semaine);
  await jetonValide(supabase, par);
  const bilan: Record<string, unknown>[] = [];
  const maj = (id: string, champs: Record<string, unknown>) =>
    supabase.from("paie_rattrapages").update({ ...champs, maj_at: new Date().toISOString() }).eq("id", id);
  const compter = (x: Rattrapage) =>
    supabase.from("paie_jalons_semaine").upsert({
      jalon_id: x.jalon_id, contrat_id: x.contrat_id, nom: x.jalon_nom, semaine: x.semaine_jalon ?? x.semaine,
      raison: `rattrapage du ${x.semaine} (nom de semaine décalé), validé par Max`, cree_par: par, annule_at: null,
    });
  const liberer = (x: Rattrapage, raison: string) =>
    x.paiement_api_id
      ? supabase.from("paie_paiements_api").update({ statut: "libere", libere_par: par, libere_raison: raison, updated_at: new Date().toISOString() })
        .eq("id", x.paiement_api_id).eq("statut", "a_verifier")
      : Promise.resolve(null);

  // 19/11 (Max) : plafonds du rattrapage : 60 $ par posteur et par semaine, 600 $ en tout (déjà payé compris).
  const PLAFOND_LIGNE = 60;
  const PLAFOND_TOTAL = 600;
  const { data: dejaPayes } = await supabase.from("paie_rattrapages").select("montant_paye").eq("statut", "fait").in("action", ["approuver", "financer_main"]);
  let totalPaye = ((dejaPayes ?? []) as { montant_paye: number | null }[]).reduce((t, y) => t + Number(y.montant_paye ?? 0), 0);
  let plafondAtteint: string | null = null;
  /** Une milestone déjà comptée ou approuvée pour une autre semaine : jamais réutilisée. */
  const dejaUtilisee = async (x: Rattrapage): Promise<string | null> => {
    if (!x.jalon_id) return null;
    const cible = x.semaine_jalon ?? x.semaine;
    const { data: fixe } = await supabase.from("paie_jalons_semaine").select("semaine").eq("jalon_id", x.jalon_id).is("annule_at", null).maybeSingle();
    if (fixe && String(fixe.semaine) !== cible) return `${x.jalon_nom} déjà comptée pour la semaine du ${fixe.semaine}`;
    const { data: api } = await supabase.from("paie_paiements_api").select("semaine").eq("jalon_approuve", x.jalon_id).in("statut", ["paye", "deja_payee"])
      .neq("semaine", x.semaine).limit(1);
    if (api?.length) return `${x.jalon_nom} déjà utilisée pour la semaine du ${api[0].semaine}`;
    return null;
  };

  for (const x of lignesR.filter((y) => y.statut === "propose")) {
    if (Date.now() - debut > 90_000) break;
    const decide = { decide_par: par, decide_at: new Date().toISOString() };
    try {
      if (["approuver", "marquer_payee", "garder"].includes(x.action)) {
        const reutilisee = await dejaUtilisee(x);
        if (reutilisee) throw new Error(`${reutilisee} : rien n'est fait`);
      }
      if (x.action === "approuver" || x.action === "financer_main") {
        const montant = Number(x.action === "approuver" ? (x.jalon_montant ?? x.du) : x.du);
        if (!(montant > 0) || montant > PLAFOND_LIGNE) throw new Error(`montant ${montant} $ hors plafond (${PLAFOND_LIGNE} $ par posteur et par semaine) : rien n'est payé`);
        if (totalPaye + montant > PLAFOND_TOTAL) {
          plafondAtteint = `plafond de ${PLAFOND_TOTAL} $ atteint (${totalPaye} $ déjà payés) : arrêt, à demander à Max`;
          break;
        }
        const { data: ps } = await supabase.from("paie_semaines").select("paye_at").eq("id", x.paie_semaine_id).maybeSingle();
        // Semaine déjà cochée payée : seul le complément du 2e compte peut encore partir.
        if (ps?.paye_at && x.action === "financer_main" && !(x.jalon_nom ?? "").includes("2nd acc")) {
          throw new Error("semaine déjà cochée payée : rien n'est payé");
        }
      }
      if (x.action === "financer_main") {
        // Upwork ne finance pas par l'API sur ce compte (paiement à confirmer à la main) : paiement direct du montant
        // exact (bonus « Give bonus », sendCustomPayment), marqué avant l'appel : jamais deux fois.
        const montant = Number(x.du);
        const contrat = x.contrat_id ?? "";
        const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
        // 09/12 : le tenant du contrat (VIk, ou MK quand paie_mk_active est allumé).
        const tenantRattrapage = (uc?.organisation_id as string | null) ?? null;
        if (!contrat || !(await orgPayable(supabase, tenantRattrapage))) {
          throw new Error(`contrat ${contrat || "absent"} hors VIk Studios${tenantRattrapage === ORG_MK ? " (paie MK éteinte)" : ""} : rien n'est payé`);
        }
        await maj(x.id, { ...decide, statut: "erreur", resultat: "paiement envoyé à Upwork, réponse pas encore reçue (ne pas relancer sans vérifier)" });
        const envoi = await ecrire(supabase, {
          par, action: "paie_rattrapage_direct", query: MUTATION_BONUS, tenant: tenantRattrapage, contrat, montant, compte: COMPTE,
          variables: { input: { contractId: contrat, amount: montant, comment: `Weekly posting - week of ${jourCourt(x.semaine)}`, notes: `rattrapage ${x.id}`, type: "BONUS" } },
        });
        if (envoi.erreur) {
          await maj(x.id, { statut: "erreur", resultat: `Upwork : ${envoi.erreur} (rien n'est payé)` });
          bilan.push({ id: x.id, action: x.action, resultat: "erreur", raison: envoi.erreur });
          continue;
        }
        const invoice = (envoi.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
        totalPaye += montant;
        const { data: lp } = await supabase.from("paie_semaines").select("id, paye_at").eq("id", x.paie_semaine_id).maybeSingle();
        if (lp && !lp.paye_at) await marquerLignes(supabase, [x.paie_semaine_id], par, "paye");
        if (x.paiement_api_id) {
          await supabase.from("paie_paiements_api").update({
            statut: "paye", montant_approuve: montant, financement: "bonus", erreur: `payée par paiement direct (rattrapage, facture ${invoice ?? "?"})`,
            updated_at: new Date().toISOString(),
          }).eq("id", x.paiement_api_id).eq("statut", "a_verifier");
        }
        await maj(x.id, { statut: "fait", resultat: `payée par paiement direct Upwork (${montant} $, facture ${invoice ?? "?"})`, montant_paye: montant });
        bilan.push({ id: x.id, action: x.action, resultat: "fait", montant });
        continue;
      }
      if (x.action === "garder") {
        const { error: e } = await compter(x);
        if (e) throw e;
        await liberer(x, "0 post : milestone gardée pour la semaine suivante (rattrapage)");
        await maj(x.id, { ...decide, statut: "fait", resultat: `${x.jalon_nom} comptée pour la semaine du ${x.semaine_jalon}` });
        bilan.push({ id: x.id, action: x.action, resultat: "fait" });
        continue;
      }
      if (x.action !== "approuver" && x.action !== "marquer_payee") continue;
      const ligne = lignes.find((l) => l.ids.includes(x.paie_semaine_id));
      if (!ligne || !ligne.contrat_id) throw new Error("ligne de paie introuvable");
      const tenant = tenantDe.get(ligne.contrat_id) ?? null;
      if (x.action === "marquer_payee") {
        const relu = await relireJalons(supabase, par, ligne.contrat_id, tenant, "rattrapage_relire");
        const j = relu.jalons?.find((y) => y.id === x.jalon_id);
        if (!j || !PAYEES.includes(j.etat)) throw new Error(`${x.jalon_nom} n'est pas payée sur Upwork (${j?.etat ?? relu.erreur ?? "introuvable"}) : rien n'est marqué`);
        const { error: e } = await compter(x);
        if (e) throw e;
        const montant = j.paye ?? j.depot ?? x.du;
        if (x.paiement_api_id) {
          await supabase.from("paie_paiements_api").update({
            statut: "deja_payee", montant_approuve: montant, jalon_approuve: x.jalon_id, erreur: `${x.jalon_nom} payée à la main sur Upwork`,
            updated_at: new Date().toISOString(),
          }).eq("id", x.paiement_api_id).eq("statut", "a_verifier");
        }
        await marquerLignes(supabase, ligne.ids, par, "paye");
        await maj(x.id, { ...decide, statut: "fait", resultat: `déjà payée sur Upwork (${x.jalon_nom}, ${montant} $) : marquée payée`, montant_paye: montant });
        bilan.push({ id: x.id, action: x.action, resultat: "fait", montant });
        continue;
      }
      // Approuver : la milestone compte pour la semaine due, puis le moteur de paie (verrou, plafonds, jamais deux fois).
      const { error: e } = await compter(x);
      if (e) throw e;
      await liberer(x, "rattrapage approuvé par Max : nouvel essai");
      const p = await planLigne(supabase, par, semaine, ligne, tenant, r);
      if (p.plan.statut !== "pret" || p.plan.approuver?.jalon_id !== x.jalon_id) {
        throw new Error(`plan inattendu : ${p.plan.statut}${p.plan.raison ? ` (${p.plan.raison})` : ""}${p.plan.approuver ? `, milestone ${p.plan.approuver.nom}` : ""} : rien n'est payé`);
      }
      // Rien n'est financé ici : la semaine suivante suit le circuit normal du lundi.
      const plan = { ...p.plan, financer: null, total: Math.round(((p.plan.approuver?.montant ?? 0) + (p.plan.complement?.montant ?? 0)) * 100) / 100 };
      const issue = await executer(supabase, par, semaine, { ...p, plan }, null);
      if (issue.resultat !== "paye") throw new Error(`${issue.resultat}${issue.raison ? ` : ${issue.raison}` : ""}`);
      totalPaye += plan.approuver!.montant;
      await maj(x.id, { ...decide, statut: "fait", resultat: `payée : ${plan.approuver!.nom} approuvée (${plan.approuver!.montant} $)`, montant_paye: plan.approuver!.montant });
      bilan.push({ id: x.id, action: x.action, resultat: "fait", montant: plan.approuver!.montant });
    } catch (err) {
      await maj(x.id, { ...decide, statut: "erreur", resultat: messageErreur(err) });
      bilan.push({ id: x.id, action: x.action, resultat: "erreur", raison: messageErreur(err) });
    }
  }

  // Le message au posteur, une fois, dans sa langue (payée, ou déjà payée à la main avec du retard).
  const { data: faites } = await supabase.from("paie_rattrapages").select("*").eq("semaine", semaine).eq("statut", "fait")
    .in("action", ["approuver", "financer_main", "marquer_payee"]).is("message_statut", null);
  const cache = new Map<string, string>();
  let messages = 0;
  for (const x of (faites ?? []) as Rattrapage[]) {
    if (Date.now() - debut > 120_000) break;
    if (x.action === "marquer_payee") {
      // Déjà payée à la main avant : pas de « payée maintenant, désolé du retard ».
      await maj(x.id, { message_statut: "pas de message (déjà payée avant)" });
      continue;
    }
    if (!(Number(x.montant_paye ?? 0) > 0) || x.faits <= 0) {
      await maj(x.id, { message_statut: "pas de message (rien à payer)" });
      continue;
    }
    const { data: c } = await supabase.from("comptes").select("pays").eq("poster_id", x.poster_id).order("created_at").limit(1).maybeSingle();
    const langue = c?.pays ? (LANGUE_DU_PAYS[String(c.pays).toUpperCase()] ?? null) : null;
    const texte = await traduireCourt(`Your week of ${jourCourt(semaine)} (${Number(x.montant_paye)} $) has been paid. Sorry for the delay!`, langue, cache);
    const envoi = await messagePosteur(supabase, par, x.poster_id, texte, "paie");
    await maj(x.id, { message_statut: envoi.ok ? "envoye" : `erreur : ${"error" in envoi ? envoi.error : "non envoyé"}`, message_at: envoi.ok ? new Date().toISOString() : null });
    if (envoi.ok) messages++;
  }
  const reste = lignesR.filter((y) => y.statut === "propose" && ["approuver", "marquer_payee", "garder", "financer_main"].includes(y.action)).length -
    bilan.length;
  return {
    ok: true, semaine, faits: bilan.filter((b) => b.resultat === "fait").length, erreurs: bilan.filter((b) => b.resultat === "erreur"), messages, reste,
    total_paye: totalPaye, plafond: plafondAtteint, bilan,
  };
}

/**
 * Point 5 (Max, 19/11) : une cohorte décalée (paie_decalages, « prevu », noté cette semaine) : ses milestones
 * à venir sont renommées sur Upwork (non financées) ou comptées pour leur nouvelle semaine (financées, qu'Upwork
 * refuse de renommer). Le statut passe à « renomme » (ou « erreur » avec le détail). Hors mode « on » : simulation.
 */
async function decalagesAppliquer(supabase: Supabase, par: string | null, simulerDemande: boolean) {
  const debut = Date.now();
  const r = await reglagesPaieApi(supabase);
  const simuler = simulerDemande || r.mode !== "on";
  const p = maintenantParis();
  const lundi = ajouterJours(p.jour, -(p.isoJour - 1));
  const { data, error } = await supabase.from("paie_decalages").select("*").eq("statut", "prevu")
    .gte("premiere_semaine", lundi).gte("cree_at", new Date(Date.now() - 8 * 86_400_000).toISOString()).not("contrat_id", "is", null);
  if (error) throw error;
  if (!simuler) await jetonValide(supabase, par);
  const bilan: Record<string, unknown>[] = [];
  for (const d of (data ?? []) as { poster_id: string; semaine_prevue: string; contrat_id: string; ecart_semaines: number }[]) {
    if (Date.now() - debut > 200_000) break;
    const { data: org } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", d.contrat_id).maybeSingle();
    const tenant = (org?.organisation_id as string | null) ?? null;
    // 09/12 : le tenant du contrat (VIk, ou MK quand paie_mk_active est allumé).
    if (!orgPaieOs(tenant, r.mk_active)) {
      bilan.push({ poster: d.poster_id, contrat: d.contrat_id, ignore: tenant === ORG_MK ? RAISON_PAIE_MK_ETEINTE : "contrat hors VIk Studios" });
      continue;
    }
    const relu = await relireJalons(supabase, par, d.contrat_id, tenant, "decalage_relire");
    if (!relu.jalons) {
      bilan.push({ poster: d.poster_id, contrat: d.contrat_id, erreur: `milestones illisibles : ${relu.erreur}` });
      continue;
    }
    const jalons = avecSemainesFixees(relu.jalons, await semainesFixees(supabase, [d.contrat_id]));
    const plan = planDecalage(jalons, semaineIsoDe(d.semaine_prevue), Number(d.ecart_semaines), (n) => lundiDeSemaine(n));
    if (simuler) {
      bilan.push({ poster: d.poster_id, contrat: d.contrat_id, simulation: true, ...plan });
      continue;
    }
    const erreurs: string[] = [];
    for (const rn of plan.renommer) {
      const edite = await ecrire(supabase, {
        par, action: "decalage_renommer_jalon", query: MUTATION_EDITER_JALON, tenant, contrat: d.contrat_id, montant: 0,
        variables: { input: { id: rn.jalon_id, description: rn.vers } },
      });
      if (edite.erreur || !edite.data?.editMilestone) erreurs.push(`${rn.de} → ${rn.vers} : ${edite.erreur ?? "réponse vide"}`);
    }
    for (const c of plan.compter) {
      const { error: e } = await supabase.from("paie_jalons_semaine").upsert({
        jalon_id: c.jalon_id, contrat_id: d.contrat_id, nom: c.nom, semaine: c.semaine,
        raison: `cohorte décalée de ${d.ecart_semaines} semaine(s) : milestone financée comptée pour la semaine du ${c.semaine}`, cree_par: par, annule_at: null,
      });
      if (e) erreurs.push(`${c.nom} : ${e.message}`);
    }
    const detail = [
      plan.renommer.length ? `renommées : ${plan.renommer.map((x) => `${x.de} → ${x.vers}`).join(", ")}` : null,
      plan.compter.length ? `comptées : ${plan.compter.map((x) => `${x.nom} → ${x.semaine}`).join(", ")}` : null,
      erreurs.length ? `erreurs : ${erreurs.join(" ; ")}` : null,
    ].filter(Boolean).join(" · ") || "rien à renommer";
    await supabase.from("paie_decalages").update({ statut: erreurs.length ? "erreur" : "renomme", detail, maj_at: new Date().toISOString() })
      .eq("poster_id", d.poster_id).eq("semaine_prevue", d.semaine_prevue);
    bilan.push({ poster: d.poster_id, contrat: d.contrat_id, renommees: plan.renommer.length, comptees: plan.compter.length, erreurs });
  }
  return { ok: true, simulation: simuler, decalages: (data ?? []).length, bilan };
}

/**
 * 21/11 (Max) : « Chaque dimanche soir, l'OS vérifie chaque contrat actif : la semaine qui commence a son milestone, au
 * bon nom et au bon montant. » Le calcul est celui de la paie du lundi (paie_alignement_attendu). Un milestone pas
 * encore financé est corrigé via l'API (nom + montant) ; un milestone financé au mauvais montant n'est jamais modifié
 * (Upwork refuse) : le complément part au paiement de la semaine. Pas de milestone : la paie du lundi le crée.
 */
async function jalonsAligner(supabase: Supabase, par: string | null, simulerDemande: boolean, lundiDemande: string | null) {
  const debut = Date.now();
  const r = await reglagesPaieApi(supabase);
  const simuler = simulerDemande || r.mode !== "on";
  const p = maintenantParis();
  // Dimanche : la semaine qui commence demain. Un autre jour : le lundi qui suit.
  const lundi = lundiDemande && /^\d{4}-\d{2}-\d{2}$/.test(lundiDemande) ? lundiDemande : ajouterJours(p.jour, 8 - p.isoJour);
  const { data: attendus, error } = await supabase.rpc("paie_alignement_attendu", { p_lundi: lundi });
  if (error) throw error;
  type Attendu = { poster_id: string; prenom: string | null; contrat_id: string; organisation_id: string | null; action: string; comptes: number; montant: number };
  const lignes = ((attendus ?? []) as Attendu[]).filter((a) => a.contrat_id && ["financer", "financer_normal", "financer_double"].includes(a.action) && Number(a.montant) > 0);
  const caches = new Map<string, JalonUpwork[]>();
  const contrats = lignes.map((l) => l.contrat_id);
  for (let i = 0; i < contrats.length; i += 200) {
    const { data } = await supabase.from("upwork_jalons").select("contrat_id, jalons").in("contrat_id", contrats.slice(i, i + 200));
    for (const c of (data ?? []) as { contrat_id: string; jalons: JalonUpwork[] | null }[]) caches.set(c.contrat_id, c.jalons ?? []);
  }
  const n = semaineIsoDe(lundi);
  const resultats: Record<string, unknown>[] = [];
  let corriges = 0;
  if (!simuler) await jetonValide(supabase, par);
  for (const l of lignes) {
    if (Date.now() - debut > 200_000) { resultats.push({ arret: "budget de temps atteint, reprise au prochain passage" }); break; }
    const nom = nomJalonSemaine(lundi, Number(l.comptes) || 1);
    const montant = Math.round(Number(l.montant) * 100) / 100;
    const jalons = caches.get(l.contrat_id) ?? [];
    const deLaSemaine = jalons.filter((j) => semaineDe(j) === n && !PAYEES.includes(j.etat));
    const base = { poster: l.prenom ?? l.poster_id, poster_id: l.poster_id, contrat: l.contrat_id, attendu: { nom, montant } };
    if (!deLaSemaine.length) { resultats.push({ ...base, action: "creer_lundi", detail: "pas encore de milestone : la paie du lundi le crée" }); continue; }
    if (deLaSemaine.length > 1) { resultats.push({ ...base, action: "a_verifier", detail: `${deLaSemaine.length} milestones Week ${n}`, actuel: deLaSemaine.map((j) => ({ nom: j.nom, montant: j.depot, etat: j.etat })) }); continue; }
    const j = deLaSemaine[0]!;
    const bonMontant = j.depot !== null && Math.abs(j.depot - montant) < 0.009;
    if (bonMontant && j.nom === nom) continue;
    const actuel = { id: j.id, nom: j.nom, montant: j.depot, etat: j.etat };
    if (j.etat !== "NotFunded") {
      resultats.push({ ...base, actuel, action: bonMontant ? "nom_finance" : "complement_au_paiement",
        detail: bonMontant ? "financé : Upwork ne le renomme pas, la paie le reconnaît par son numéro de semaine" : "financé à un autre montant : la différence part au paiement de la semaine (complément 2e compte)" });
      continue;
    }
    if (simuler) { resultats.push({ ...base, actuel, action: bonMontant ? "renommer" : "renommer_et_montant", simulation: true }); continue; }
    if (!orgPaieOs(l.organisation_id, r.mk_active)) {
      resultats.push({ ...base, actuel, action: "ignore", detail: l.organisation_id === ORG_MK ? RAISON_PAIE_MK_ETEINTE : "contrat hors VIk Studios" });
      continue;
    }
    const edite = await ecrire(supabase, {
      par, action: "aligner_jalon", query: MUTATION_EDITER_JALON, tenant: l.organisation_id, contrat: l.contrat_id, montant,
      variables: { input: { id: j.id, description: nom, depositAmount: centimes(montant) } },
    });
    if (edite.erreur || !edite.data?.editMilestone) {
      resultats.push({ ...base, actuel, action: "erreur", detail: edite.erreur ?? "réponse vide" });
      await aFaire(supabase, { cle: `aligner:${lundi}:${l.contrat_id}`, titre: `Milestone Week ${n} de ${l.prenom ?? l.poster_id} pas corrigé`,
        detail: `attendu « ${nom} » à ${montant} $ : ${edite.erreur ?? "réponse vide"}`, poster_id: l.poster_id, contrat_id: l.contrat_id, semaine: lundi });
      continue;
    }
    corriges++;
    resultats.push({ ...base, actuel, action: bonMontant ? "renomme" : "renomme_et_montant" });
  }
  return { ok: true, simulation: simuler, lundi, semaine: n, contrats: lignes.length, corriges, a_corriger: resultats.filter((x) => x.action !== "creer_lundi").length, resultats };
}

/** Payer depuis la liste (bouton) : le même moteur que la paie automatique, ligne par ligne. */
async function paiePayer(supabase: Supabase, par: string | null, semaine: string, ids: unknown) {
  // Prompt 22 : en pause, rien ne part et les lignes restent « à faire ».
  if (await bloquer(supabase, { fonction: "upwork", action: "paie_payer", cible: semaine })) {
    return { ok: false, error: PAUSE, lignes: [] };
  }
  // Le plan est relu au moment de payer : rien ne part sur un aperçu périmé.
  const plans = await planifier(supabase, par, semaine, ids);
  const resultats: Record<string, unknown>[] = [];
  for (const p of plans) {
    const issue = await executer(supabase, par, semaine, p, null);
    resultats.push({ ...resume(p), resultat: issue.resultat, ...(issue.raison ? { raison: issue.raison } : {}) });
  }
  return { ok: true, lignes: resultats };
}

// ---------------------------------------------------------------------------
// Prompt 21, parties B et P : un paiement, de bout en bout, sans jamais payer
// deux fois. Chaque étape relit d'abord Upwork : un passage interrompu
// reprend là où il s'est arrêté (une milestone déjà payée n'est jamais
// repayée, une milestone déjà créée n'est jamais recréée).
// ---------------------------------------------------------------------------

interface PaiementApi {
  id: string;
  paie_semaine_id: string;
  statut: string;
  plan: PlanPaiement | null;
  jalon_approuve: string | null;
  jalon_complement: string | null;
  jalon_finance: string | null;
  tentatives: number | null;
  reessai: boolean | null;
  prochain_essai: string | null;
  type_erreur?: string | null;
  soumission_message_at: string | null;
  etapes: Record<string, unknown>[] | null;
  montant_approuve: number | null;
  updated_at: string;
}

interface Issue {
  resultat: "paye" | "a_verifier" | "reessai" | "deja_payee" | "refuse" | "rien" | "lien" | "pret";
  raison?: string | null;
  type?: TypeErreur;
  jalon_finance?: string | null;
  plan?: PlanPaiement;
  /** 0467 : la semaine est payée, la suivante reste à financer à la main sur Upwork. */
  a_financer?: boolean;
}

/**
 * 0467 : le compte client n'est pas « enterprise » : activateMilestone ouvre un
 * paiement à confirmer sur Upwork (unified checkout) et la milestone reste
 * « NotFunded / Needs funds ». Elle va dans « To fund by hand » (Payroll et
 * Needs you), une fois ; jamais de nouvel essai.
 */
async function aFinancerALaMain(
  supabase: Supabase,
  o: { ligne: LigneAuto; contrat: string; semaine: string; jalon: { id: string; nom: string | null; etat: string }; montant: number; raison: string },
) {
  await supabase.from("paie_a_financer").upsert({
    paie_semaine_id: o.ligne.ids[0] ?? null, poster_id: o.ligne.poster_id, contrat_id: o.contrat, jalon_id: o.jalon.id,
    nom: o.jalon.nom, montant: o.montant, semaine: o.semaine, raison: o.raison, etat_lu: o.jalon.etat,
  }, { onConflict: "contrat_id,jalon_id", ignoreDuplicates: true });
}

/**
 * 0467 : les milestones « To fund by hand », relues sur Upwork (lecture seule).
 * Financée (ou déjà payée) : sortie de la liste et de Needs you. Cron
 * `a-financer-relire`, toutes les heures ; bouton « Re-read » de Payroll.
 */
async function relireAFinancer(supabase: Supabase, par: string | null) {
  const { data, error } = await supabase.from("paie_a_financer").select("id, contrat_id, jalon_id").is("finance_at", null).is("retire_at", null).limit(300);
  if (error) throw error;
  const liste = (data ?? []) as { id: string; contrat_id: string; jalon_id: string }[];
  const bilan = { ouvertes: liste.length, financees: 0, erreurs: [] as string[] };
  if (!liste.length) return { ok: true, ...bilan };
  const contrats = [...new Set(liste.map((x) => x.contrat_id))];
  const { data: orgs } = await supabase.from("upwork_contrats").select("contrat_id, organisation_id").in("contrat_id", contrats);
  const tenantDe = new Map((orgs ?? []).map((o) => [String(o.contrat_id), (o.organisation_id as string | null) ?? null]));
  await jetonValide(supabase, par);
  for (const contrat of contrats) {
    const relu = await relireJalons(supabase, par, contrat, tenantDe.get(contrat) ?? null, "a_financer_relire");
    if (!relu.jalons) {
      bilan.erreurs.push(`${contrat} : ${relu.erreur}`);
      continue;
    }
    for (const x of liste.filter((y) => y.contrat_id === contrat)) {
      const j = relu.jalons.find((k) => k.id === x.jalon_id);
      const fini = Boolean(j && (ETATS_FINANCES.includes(j.etat) || PAYEES.includes(j.etat)));
      await supabase.from("paie_a_financer").update({
        etat_lu: j?.etat ?? "introuvable", relu_at: new Date().toISOString(), ...(fini ? { finance_at: new Date().toISOString() } : {}),
      }).eq("id", x.id);
      if (fini) bilan.financees++;
    }
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

const COLONNES_PAIEMENT =
  "id, paie_semaine_id, statut, plan, jalon_approuve, jalon_complement, jalon_finance, tentatives, reessai, prochain_essai, type_erreur, soumission_message_at, etapes, montant_approuve, updated_at";

async function relireJalons(supabase: Supabase, par: string | null, contrat: string, tenant: string | null, action: string) {
  const lu = await lire(supabase, { par, action, query: REQUETE_JALONS, variables: { id: contrat }, tenant });
  return lu.data?.contractDetails ? { jalons: lireJalonsContrat(lu.data.contractDetails), erreur: null } : { jalons: null, erreur: lu.erreur ?? "réponse vide" };
}

/** Une ligne de « Logs & to do » (onglet To do, ou Issues si `issue`), une seule fois par clé. */
async function aFaire(
  supabase: Supabase,
  o: { cle: string; titre: string; detail?: string | null; issue?: boolean; poster_id?: string | null; contrat_id?: string | null; semaine?: string | null; type?: string; lien?: string | null },
) {
  // Prompt 26 : une fiche dans Needs you, avec le lien du contrat sur Upwork.
  const lien = o.lien ?? (o.contrat_id ? `https://www.upwork.com/nx/wm/workroom/${o.contrat_id}/overview` : null);
  await supabase.from("a_faire").upsert({
    cle: o.cle, type: o.type ?? "paie", gravite: o.issue ? "issue" : "todo", titre: o.titre, detail: o.detail ?? null,
    poster_id: o.poster_id ?? null, contrat_id: o.contrat_id ?? null, semaine: o.semaine ?? null, lien, maj_at: new Date().toISOString(),
  }, { onConflict: "cle" });
}

/** Prompt 26 : le résumé d'une fiche de paie (montant attendu, semaine suivante). */
function resumePaie(l: LigneAuto, raison: string | null): string {
  const suite = l.suivante_montant !== null && FINANCER_PAIE.includes(l.suivante_action ?? "") ? ` · semaine suivante ${l.suivante_montant} $` : "";
  return `${raison ?? "à vérifier"} · ${l.faits} post(s) avec lien · ${l.montant} $ attendus${suite}`;
}

const FINANCER_PAIE = ["financer", "financer_normal", "financer_double"];

/** Prompt 26 : 0 post et gardé le samedi, la milestone financée est renommée pour la semaine suivante. */
const aRenommer = (l: LigneAuto) => l.action === "rien" && l.suivante_action === "renommer";

/** Un DM Slack à Max (canari arrêté, carte refusée, contrat en pause). */
async function dmMax(texte: string): Promise<void> {
  const jeton = Deno.env.get("SLACK_HM_BOT_TOKEN");
  if (!jeton) return;
  await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: { authorization: `Bearer ${jeton}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ channel: SLACK_MAX, text: texte.slice(0, 3500) }),
  }).catch(() => undefined);
}

/** Les lignes de paie fusionnées : payées, et semaine suivante faite. */
async function marquerLignes(supabase: Supabase, ids: string[], par: string | null, quoi: "paye" | "suivante") {
  const maintenant = new Date().toISOString();
  if (quoi === "paye") await supabase.from("paie_semaines").update({ paye_at: maintenant, paye_par: par }).in("id", ids).is("paye_at", null);
  else {
    await supabase.from("paie_semaines").update({ semaine_suivante_faite_at: maintenant, semaine_suivante_faite_par: par })
      .in("id", ids).is("semaine_suivante_faite_at", null);
  }
}

/** Le prénom du posteur (messages Upwork). */
async function prenomPosteur(supabase: Supabase, posterId: string): Promise<string> {
  const { data } = await supabase.from("profiles").select("prenom").eq("id", posterId).maybeSingle();
  return (data?.prenom as string | null)?.trim() || "there";
}

/**
 * Exécute (ou reprend) le paiement d'une ligne. `reprise` : la ligne verrouillée
 * d'un passage précédent (réessai, ligne restée « en cours ») ; sinon le plan
 * vient d'être calculé et la ligne est verrouillée ici.
 */
async function executer(supabase: Supabase, par: string | null, semaine: string, p: LignePlan, repriseLue: PaiementApi | null): Promise<Issue> {
  const { ligne, tenant } = p;
  // 09/12 : sur MK, rien ne part tant que paie_mk_active est éteint (reprises et verrous compris).
  if (tenant === ORG_MK && !(await paieMkActive(supabase))) return { resultat: "refuse", raison: RAISON_PAIE_MK_ETEINTE };
  let reprise = repriseLue;
  if (reprise && !reprise.plan) {
    // Refusée au plan (rien de payé) : on la reprend comme neuve, avec le verrou et le plafond.
    await supabase.from("paie_paiements_api").update({ statut: "libere", libere_raison: "nouvel essai", updated_at: new Date().toISOString() }).eq("id", reprise.id);
    reprise = null;
  }
  const plan = reprise?.plan ?? p.plan;
  if (!reprise && plan.statut === "renommer" && plan.renommer) {
    if (p.bloque) return { resultat: "refuse", raison: p.bloque };
    return await executerRenommage(supabase, par, semaine, p);
  }
  if (!reprise) {
    if (p.bloque) return { resultat: "refuse", raison: p.bloque };
    if (plan.statut === "deja_payee") return { resultat: await noterDejaPayee(supabase, par, semaine, p) as Issue["resultat"], raison: plan.raison };
    if (plan.statut !== "pret" || !plan.approuver || !ligne.id || !ligne.contrat_id) {
      return { resultat: plan.statut === "refuse" || plan.statut === "renommer" ? "refuse" : plan.statut, raison: plan.raison };
    }
  }
  if (!ligne.contrat_id || !plan.approuver) return { resultat: "refuse", raison: "plan incomplet" };
  const contrat = ligne.contrat_id;

  // 1. Le verrou (une seule fois par ligne) et le plafond du jour, avant tout appel.
  let paiementId = reprise?.id ?? null;
  if (!paiementId) {
    const { data, error } = await supabase.rpc("paie_api_reserver", {
      p_paie_semaine_id: ligne.ids[0], p_poster: ligne.poster_id, p_semaine: semaine,
      p_contrat: contrat, p_montant: plan.total, p_par: par,
    });
    if (error || !data) return { resultat: "refuse", raison: error?.message ?? "verrou impossible" };
    paiementId = data as string;
    await supabase.from("paie_paiements_api").update({ plan, lignes: ligne.ids }).eq("id", paiementId);
  }
  const etapes: Record<string, unknown>[] = [...(reprise?.etapes ?? [])];
  let tentatives = Number(reprise?.tentatives ?? 0);
  let jalonApprouve = reprise?.jalon_approuve ?? null;
  let jalonComplement = reprise?.jalon_complement ?? null;
  let jalonFinance = reprise?.jalon_finance ?? null;
  const maj = (champs: Record<string, unknown>) =>
    supabase.from("paie_paiements_api").update({ ...champs, etapes, updated_at: new Date().toISOString() }).eq("id", paiementId!);

  /** Un échec : réessai dans 1 h (problème technique, lundi et mardi) ou To do. */
  const echec = async (raison: string, brute: string | null, typeForce?: TypeErreur): Promise<Issue> => {
    const type = typeForce ?? classerErreur(brute ?? raison);
    // 9/11 : un plafond n'est jamais abandonné (lendemain 0 h 05) ; le reste : 1 h, jusqu'au mardi 20 h.
    const reessai = reessaiPossible(type, new Date(), semaine);
    tentatives++;
    await maj({
      statut: "a_verifier", erreur: raison, type_erreur: type, reessai, tentatives,
      prochain_essai: reessai ? prochainEssai(type) : null,
      jalon_approuve: jalonApprouve, jalon_complement: jalonComplement, jalon_finance: jalonFinance,
    });
    const nom = ligne.poster_nom ?? ligne.poster_id;
    if (type === "carte" || type === "pause_contrat") {
      // P1 : DM Slack immédiat et une ligne dans Issues (une fois par ligne).
      if (tentatives === 1 || !reprise?.reessai) {
        await dmMax(`:rotating_light: Paie ${semaine} — ${nom} (contrat ${contrat}) : ${type === "carte" ? "carte refusée" : "contrat en pause chez Upwork"}. ${raison}`);
      }
      await aFaire(supabase, {
        cle: `paie:${semaine}:${ligne.ids[0]}:${type}`, issue: true, titre: `${nom} : ${type === "carte" ? "carte refusée" : "contrat en pause"}`,
        detail: raison, poster_id: ligne.poster_id, contrat_id: contrat, semaine,
      });
    }
    if (!reessai) {
      await aFaire(supabase, { cle: `paie:${semaine}:${ligne.ids[0]}`, titre: `Paie ${nom} : à vérifier`, detail: raison, poster_id: ligne.poster_id, contrat_id: contrat, semaine });
    }
    return { resultat: reessai ? "reessai" : "a_verifier", raison, type, plan };
  };

  // 0. Les milestones, fraîches.
  let jalons: JalonUpwork[] = p.jalons;
  if (reprise || jalons.length === 0) {
    const relu = await relireJalons(supabase, par, contrat, tenant, "paie_relire_jalons");
    if (!relu.jalons) return await echec(`milestones illisibles : ${relu.erreur}`, relu.erreur);
    jalons = relu.jalons;
  }

  // 2. Approuver la milestone de la semaine payée.
  const a = plan.approuver;
  const cible = jalons.find((j) => j.id === a.jalon_id);
  if (!jalonApprouve) {
    if (cible && PAYEES.includes(cible.etat)) {
      // Déjà payée (par un passage interrompu, ou libérée par Upwork après 14 jours) : jamais repayée.
      etapes.push({ etape: "approuver", jalon: a.jalon_id, deja: cible.etat });
    } else if (!cible || !ETATS_FINANCES.includes(cible.etat)) {
      return await echec(`${a.nom || "milestone"} : état ${cible?.etat ?? "introuvable"}, inattendu`, "état inattendu");
    } else {
      const approuve = await ecrire(supabase, {
        par, action: "paie_approuver", query: MUTATION_APPROUVER, tenant, contrat, montant: a.montant,
        variables: {
          input: { id: a.jalon_id, paidAmount: centimes(a.montant), paymentComment: a.nom || "Weekly posting", ...(a.sous_paiement ? { underpaymentReason: a.sous_paiement } : {}) },
        },
      });
      etapes.push({ etape: "approuver", jalon: a.jalon_id, montant: a.montant, erreur: approuve.erreur, etat: approuve.data?.approveMilestone?.state ?? null });
      if (approuve.erreur || !approuve.data?.approveMilestone) {
        const erreur = approuve.erreur ?? "réponse vide";
        // B10 : pas soumise → le posteur est prévenu une fois, l'OS réessaie toutes les heures.
        if (classerErreur(erreur) === "soumission" && !reprise?.soumission_message_at) {
          const v = await reglagesValeurs(supabase, ["paie_soumettre_texte"]);
          const texte = remplirTexte(texteReglage(v.paie_soumettre_texte, SOUMETTRE_DEFAUT), {
            prenom: await prenomPosteur(supabase, ligne.poster_id), NN: numeroSemaine(semaine),
          });
          // 0684 : la paie de sa dernière semaine passe malgré un STOP.
          const m = await envoyerMessage(supabase, par, contrat, texte, { malgreStop: "paie" });
          etapes.push({ etape: "message_soumettre", ok: m.ok, erreur: m.ok ? null : m.error ?? null });
          if (m.ok) await maj({ soumission_message_at: new Date().toISOString() });
        }
        return await echec(`approbation : ${erreur}`, erreur);
      }
    }
    jalonApprouve = a.jalon_id;
    await marquerLignes(supabase, ligne.ids, par, "paye");
    await maj({ jalon_approuve: jalonApprouve, montant_approuve: a.montant, erreur: null });
  }

  // 3. B9 : le complément du 2e compte (créé, relu, financé, approuvé).
  const c = plan.complement;
  if (c) {
    let jc = jalons.find((j) => (jalonComplement ? j.id === jalonComplement : j.nom === c.nom));
    if (!jc || !PAYEES.includes(jc.etat)) {
      if (!jc) {
        const cree = await ecrire(supabase, {
          par, action: "paie_creer_complement", query: MUTATION_CREER_JALON, tenant, contrat, montant: c.montant,
          variables: { input: { contractId: contrat, description: c.nom, depositAmount: centimes(c.montant), ...(await echeanceJalon(supabase, par, tenant, c.nom)) } },
        });
        jalonComplement = cree.data?.createMilestoneV2?.id ? String(cree.data.createMilestoneV2.id) : null;
        etapes.push({ etape: "creer_complement", jalon: jalonComplement, montant: c.montant, erreur: cree.erreur });
        if (cree.erreur || !jalonComplement) return await echec(`payée ; complément ${c.nom} : ${cree.erreur ?? "réponse vide"}`, cree.erreur);
        await maj({ jalon_complement: jalonComplement });
        const relu = await relireJalons(supabase, par, contrat, tenant, "paie_relire_complement");
        if (!relu.jalons) return await echec(`payée ; complément illisible : ${relu.erreur}`, relu.erreur);
        jalons = relu.jalons;
        jc = jalons.find((j) => j.id === jalonComplement);
      }
      jalonComplement = jc?.id ?? jalonComplement;
      if (!jc) return await echec(`payée ; ${c.nom} introuvable à la relecture`, "état inattendu");
      if (jc.etat === "NotFunded") {
        // B5 : le montant relu, au cent près, avant de financer.
        if (!montantConforme(jc, c.montant)) return await echec(`payée ; ${c.nom} vaut ${jc.depot ?? "?"} $, attendu ${c.montant} $ : pas financée`, null, "autre");
        // 2/11 : jamais de financement par l'API (activateMilestone reste NotFunded) : Max finance à la main.
        etapes.push({ etape: "financer_complement", jalon: jc.id, erreur: null, etat: jc.etat, a_financer: true });
        await aFinancerALaMain(supabase, { ligne, contrat, semaine, jalon: jc, montant: c.montant, raison: "2nd account: fund, then approve" });
        return await echec(`payée ; ${c.nom} : à financer à la main (Who to fund), puis à approuver`, null, "autre");
      }
      if (ETATS_FINANCES.includes(jc.etat)) {
        if (!montantConforme(jc, c.montant)) return await echec(`payée ; ${c.nom} financée à ${jc.depot ?? "?"} $, attendu ${c.montant} $`, null, "autre");
        const ok = await ecrire(supabase, {
          par, action: "paie_approuver_complement", query: MUTATION_APPROUVER, tenant, contrat, montant: c.montant,
          variables: { input: { id: jc.id, paidAmount: centimes(c.montant), paymentComment: c.nom } },
        });
        etapes.push({ etape: "approuver_complement", jalon: jc.id, montant: c.montant, erreur: ok.erreur });
        if (ok.erreur || !ok.data?.approveMilestone) return await echec(`payée ; approbation de ${c.nom} : ${ok.erreur ?? "réponse vide"}`, ok.erreur);
      } else if (!PAYEES.includes(jc.etat)) {
        return await echec(`payée ; ${c.nom} : état ${jc.etat}, inattendu`, "état inattendu");
      }
    }
  }

  // 3 bis. 09/12 (Calyra sur MK) : les jours au prorata (« Days … »), payés avec la 1re semaine. Créé s'il manque,
  // financé à la main (Who to fund), approuvé au montant exact ; jamais deux fois (relu par son nom).
  const dj = plan.jours;
  if (dj) {
    const parNom = (js: JalonUpwork[]) => js.filter((j) => estJalonJours(j.nom) && j.nom === dj.nom);
    let candidats = parNom(jalons);
    if (candidats.length > 1) return await echec(`payée ; ${candidats.length} milestones « ${dj.nom} » : à vérifier`, null, "autre");
    let jj: JalonUpwork | undefined = candidats[0];
    if (!jj) {
      const cree = await ecrire(supabase, {
        par, action: "paie_creer_jours", query: MUTATION_CREER_JALON, tenant, contrat, montant: dj.montant,
        variables: { input: { contractId: contrat, description: dj.nom, depositAmount: centimes(dj.montant), ...(await echeanceJalon(supabase, par, tenant, dj.nom)) } },
      });
      const id = cree.data?.createMilestoneV2?.id ? String(cree.data.createMilestoneV2.id) : null;
      etapes.push({ etape: "creer_jours", jalon: id, montant: dj.montant, erreur: cree.erreur });
      if (cree.erreur || !id) return await echec(`payée ; ${dj.nom} : ${cree.erreur ?? "réponse vide"}`, cree.erreur);
      const relu = await relireJalons(supabase, par, contrat, tenant, "paie_relire_jours");
      if (!relu.jalons) return await echec(`payée ; ${dj.nom} illisible : ${relu.erreur}`, relu.erreur);
      jalons = relu.jalons;
      candidats = parNom(jalons);
      jj = candidats.find((j) => j.id === id);
      if (!jj) return await echec(`payée ; ${dj.nom} introuvable à la relecture`, "état inattendu");
    }
    if (!PAYEES.includes(jj.etat)) {
      if (jj.etat === "NotFunded") {
        if (!montantConforme(jj, dj.montant)) return await echec(`payée ; ${dj.nom} vaut ${jj.depot ?? "?"} $, attendu ${dj.montant} $ : pas financée`, null, "autre");
        etapes.push({ etape: "financer_jours", jalon: jj.id, erreur: null, etat: jj.etat, a_financer: true });
        await aFinancerALaMain(supabase, { ligne, contrat, semaine, jalon: jj, montant: dj.montant, raison: "Calyra: days before the 1st week, fund then approve" });
        return await echec(`payée ; ${dj.nom} : à financer à la main (Who to fund), puis à approuver`, null, "autre");
      }
      if (!ETATS_FINANCES.includes(jj.etat)) return await echec(`payée ; ${dj.nom} : état ${jj.etat}, inattendu`, "état inattendu");
      if (!montantConforme(jj, dj.montant)) return await echec(`payée ; ${dj.nom} financée à ${jj.depot ?? "?"} $, attendu ${dj.montant} $`, null, "autre");
      const ok = await ecrire(supabase, {
        par, action: "paie_approuver_jours", query: MUTATION_APPROUVER, tenant, contrat, montant: dj.montant,
        variables: { input: { id: jj.id, paidAmount: centimes(dj.montant), paymentComment: dj.nom } },
      });
      etapes.push({ etape: "approuver_jours", jalon: jj.id, montant: dj.montant, erreur: ok.erreur });
      if (ok.erreur || !ok.data?.approveMilestone) return await echec(`payée ; approbation de ${dj.nom} : ${ok.erreur ?? "réponse vide"}`, ok.erreur);
    }
  }

  // 4. Kill (partie F) : payée, rien de financé, puis le contrat fermé (états connus, B7).
  if (plan.lien === "fermer") {
    const fin = await fermerApresPaiement(supabase, par, semaine, ligne.poster_id, contrat, tenant);
    etapes.push({ etape: "fermer", ...fin });
    if (!fin.ferme) return await echec(`payée ; ${fin.raison}`, null, "autre");
    await maj({ statut: "paye", financement: "non", erreur: null, reessai: false, prochain_essai: null });
    return { resultat: "paye", plan };
  }

  // 5. Financer la semaine suivante : existante, retrouvée (passage interrompu) ou créée.
  const f = plan.financer;
  if (!f) {
    await maj({ statut: "paye", financement: "non", erreur: null, reessai: false, prochain_essai: null });
    return { resultat: "paye", plan };
  }
  const seqPayee = cible?.sequence ?? 0;
  if (!jalonFinance) jalonFinance = f.mode === "existant" ? f.jalon_id : null;
  if (!jalonFinance) {
    const deja = jalons.find((j) => j.nom === f.nom && j.sequence > seqPayee && !PAYEES.includes(j.etat));
    if (deja) jalonFinance = deja.id;
  }
  if (!jalonFinance) {
    const cree = await ecrire(supabase, {
      par, action: "paie_creer_jalon", query: MUTATION_CREER_JALON, tenant, contrat, montant: f.montant,
      variables: { input: { contractId: contrat, description: f.nom, depositAmount: centimes(f.montant), ...(await echeanceJalon(supabase, par, tenant, f.nom)) } },
    });
    jalonFinance = cree.data?.createMilestoneV2?.id ? String(cree.data.createMilestoneV2.id) : null;
    etapes.push({ etape: "creer", jalon: jalonFinance, nom: f.nom, montant: f.montant, erreur: cree.erreur, reponse: cree.data ?? null });
    if (cree.erreur || !jalonFinance) return await echec(`payée ; création de ${f.nom} : ${cree.erreur ?? "réponse vide"}`, cree.erreur);
  }
  await maj({ jalon_finance: jalonFinance, montant_finance: f.montant });
  // B5 : on relit toujours avant de financer (montant au cent près, état).
  let relu = await relireJalons(supabase, par, contrat, tenant, "paie_relire_jalons");
  if (!relu.jalons) return await echec(`payée ; ${f.nom} illisible : ${relu.erreur}`, relu.erreur);
  let jf = relu.jalons.find((j) => j.id === jalonFinance);
  if (!jf) return await echec(`payée ; ${f.nom} introuvable à la relecture`, "état inattendu");
  if (jf.etat === "NotFunded" && (!montantConforme(jf, f.montant) || jf.nom !== f.nom)) {
    const edite = await ecrire(supabase, {
      par, action: "paie_editer_jalon", query: MUTATION_EDITER_JALON, tenant, contrat, montant: f.montant,
      variables: { input: { id: jalonFinance, description: f.nom, depositAmount: centimes(f.montant) } },
    });
    etapes.push({ etape: "editer", jalon: jalonFinance, montant: f.montant, erreur: edite.erreur });
    if (edite.erreur || !edite.data?.editMilestone) return await echec(`payée ; modification de ${f.nom} : ${edite.erreur ?? "réponse vide"}`, edite.erreur);
    relu = await relireJalons(supabase, par, contrat, tenant, "paie_relire_jalons");
    if (!relu.jalons) return await echec(`payée ; ${f.nom} illisible : ${relu.erreur}`, relu.erreur);
    jf = relu.jalons.find((j) => j.id === jalonFinance);
    if (!jf) return await echec(`payée ; ${f.nom} introuvable à la relecture`, "état inattendu");
  }
  if (jf.etat === "NotFunded") {
    if (!montantConforme(jf, f.montant)) {
      etapes.push({ etape: "garde_fou_montant", jalon: jalonFinance, relu: jf.depot, attendu: f.montant });
      return await echec(`payée ; ${f.nom} relue à ${jf.depot ?? "?"} $, attendu ${f.montant} $ : pas financée`, null, "autre");
    }
    // 2/11 : jamais de financement par l'API (activateMilestone reste NotFunded) : la milestone
    // reste NotFunded et va dans « Who to fund » ; Max la finance à la main.
    etapes.push({ etape: "financer", jalon: jalonFinance, nom: f.nom, montant: f.montant, etat: jf.etat, erreur: null, a_financer: true });
  }
  if (!ETATS_FINANCES.includes(jf.etat)) {
    // 0467 : la semaine est payée ; la suivante va dans « To fund by hand », sans nouvel essai.
    await aFinancerALaMain(supabase, { ligne, contrat, semaine, jalon: jf, montant: f.montant, raison: "fund next week" });
    await maj({ statut: "paye", financement: "a_la_main", erreur: null, reessai: false, prochain_essai: null });
    return { resultat: "paye", jalon_finance: jalonFinance, plan, a_financer: true };
  }
  if (!montantConforme(jf, f.montant)) return await echec(`payée ; ${f.nom} financée à ${jf.depot ?? "?"} $, attendu ${f.montant} $`, null, "autre");
  await marquerLignes(supabase, ligne.ids, par, "suivante");
  await maj({ statut: "paye", financement: "finance", erreur: null, reessai: false, prochain_essai: null });
  return { resultat: "paye", jalon_finance: jalonFinance, plan };
}

// ---------------------------------------------------------------------------
// Prompt 21, B3 à B6 : la paie automatique du lundi (cron `paie-auto`, toutes
// les 10 minutes le lundi et le mardi ; « Pay now »). Canari d'abord, puis des
// lots de 10, enchaînés ; les réessais toutes les heures jusqu'au mardi 20 h.
// ---------------------------------------------------------------------------

/** Lignes que la paie automatique ne touche pas (et pourquoi), sans lire Upwork. */
function horsPaieAuto(l: LigneAuto): string | null {
  if (l.exclu) return "retirée de la liste";
  if (l.paye_at) return "déjà cochée « Payé »";
  if (l.refus) return l.refus;
  // Prompt 26 : plus de Kill sous les 6 posts ; seul le Kill du samedi arrête.
  return null;
}

const BUDGET_MS = 110_000;

async function paieAuto(supabase: Supabase, par: string | null, o: { lancer?: boolean; enchaine?: boolean } = {}) {
  const debut = Date.now();
  // Prompt 22 : le grand interrupteur bloque tout.
  if (await bloquer(supabase, { fonction: "upwork", action: "paie_auto" })) return { ok: false, error: PAUSE };
  const r = await reglagesPaieApi(supabase);
  if (r.mode !== "on") return { ok: true, ignore: `paie_api = ${r.mode} : rien ne part` };
  if (aujourdhuiParis() < r.tous_des) return { ok: true, ignore: `pas avant le ${r.tous_des}` };
  const semaine = semaineAPayer();
  const { data: pris, error: errPris } = await supabase.rpc("paie_auto_prendre", { p_semaine: semaine, p_lancer: o.lancer === true, p_par: par });
  if (errPris) throw errPris;
  const etat = (pris ?? [])[0] as { statut: string; lance_at: string | null; canari_ok: boolean | null; arret_raison: string | null } | undefined;
  if (!etat) return { ok: true, ignore: "un autre passage est en cours" };
  let encore = false;
  try {
    const v = await reglagesValeurs(supabase, ["paie_auto_heure"]);
    const heure = Number.isFinite(Number(v.paie_auto_heure)) ? Number(v.paie_auto_heure) : 9;
    const quand = peutPayer(new Date(), heure, etat.lance_at);
    // 9/11 : hors lundi et mardi, seuls les paiements bloqués par le plafond du jour sont repris.
    let plafondSeul = false;
    if (!quand.ok) {
      if (jourDePaie()) return { ok: true, ignore: quand.raison };
      const { count } = await supabase.from("paie_paiements_api").select("id", { count: "exact", head: true })
        .eq("semaine", semaine).eq("statut", "a_verifier").eq("type_erreur", "plafond").eq("reessai", true)
        .lte("prochain_essai", new Date().toISOString());
      if (!count) return { ok: true, ignore: quand.raison };
      plafondSeul = true;
    }
    if (etat.statut === "arrete") return { ok: true, ignore: `arrêtée après le canari : ${etat.arret_raison ?? "voir Payroll"}` };
    const { lignes: toutes, tenantDe } = await chargerLignes(supabase, semaine);
    const tenant = (l: LigneAuto) => (l.contrat_id ? (tenantDe.get(l.contrat_id) ?? null) : null);
    // 09/12 : les lignes MK n'entrent dans la paie automatique que quand Max a allumé paie_mk_active
    // (sinon : ni canari, ni carte To do, ni refus noté ; elles restent visibles dans Payroll).
    const lignes = r.mk_active ? toutes : toutes.filter((l) => tenant(l) !== ORG_MK);
    await jetonValide(supabase, par);

    // Décisions finales : plus de Kill automatique sous les 6 posts (le samedi, Max décide).

    const { data: verrous } = await supabase.from("paie_paiements_api").select(COLONNES_PAIEMENT).eq("semaine", semaine).neq("statut", "libere");
    const verrouDe = new Map(((verrous ?? []) as PaiementApi[]).map((x) => [x.paie_semaine_id, x]));

    // 1. Le canari (B4) : un seul contrat, relu en entier avant d'aller plus loin.
    if (!etat.canari_ok && !plafondSeul) {
      // 09/12 : le canari est toujours une ligne VIk Studios (le chemin connu).
      const libres = lignes.filter((l) => !verrouDe.has(l.ids[0]) && !horsPaieAuto(l) && l.contrat_id && tenant(l) !== ORG_MK);
      // Le canari : une ligne simple ; à défaut, la 1re ligne « Payer » d'un seul profil.
      const c = choisirCanari(libres) ?? libres.find((l) => l.action === "payer" && l.ids.length === 1) ?? null;
      if (!c) {
        await supabase.from("paie_auto").update({ canari_ok: true, canari_detail: { aucun: "aucune ligne simple à payer" }, maj_at: new Date().toISOString() }).eq("semaine", semaine);
      } else {
        const p = await planLigne(supabase, par, semaine, c, tenant(c), r);
        const issue = await executer(supabase, par, semaine, p, null);
        let ecarts: string[] = [];
        if (issue.resultat !== "paye") ecarts = [`${issue.resultat} : ${issue.raison ?? "?"}`];
        else {
          const relu = await relireJalons(supabase, par, c.contrat_id!, tenant(c), "paie_canari_relire");
          // 2/11 : la suivante est attendue NotFunded et dans « Who to fund » (jamais financée par l'API).
          const jf = issue.jalon_finance ?? null;
          const { data: af } = jf
            ? await supabase.from("paie_a_financer").select("id").eq("contrat_id", c.contrat_id!).eq("jalon_id", jf).is("finance_at", null).maybeSingle()
            : { data: null };
          ecarts = relu.jalons ? ecartsCanari(issue.plan ?? p.plan, jf, relu.jalons, Boolean(af)) : [`relecture impossible : ${relu.erreur}`];
        }
        const detail = { ligne: c.ids[0], poster: c.poster_nom, contrat: c.contrat_id, resultat: issue.resultat, ecarts };
        if (ecarts.length) {
          await supabase.from("paie_auto").update({
            statut: "arrete", canari_ok: false, canari_ligne: c.ids[0], canari_detail: detail,
            arret_raison: ecarts.join(" · "), maj_at: new Date().toISOString(),
          }).eq("semaine", semaine);
          await dmMax(`:octagonal_sign: Paie automatique ${semaine} arrêtée au canari (${c.poster_nom ?? c.poster_id}, contrat ${c.contrat_id}). Rien d'autre n'est parti.\n• ${ecarts.join("\n• ")}\n${OS_URL}/admin/paie`);
          await aFaire(supabase, { cle: `paie:${semaine}:canari`, issue: true, titre: "Paie automatique arrêtée au canari", detail: ecarts.join(" · "), semaine });
          return { ok: false, semaine, canari: detail };
        }
        await supabase.from("paie_auto").update({ statut: "en_cours", canari_ok: true, canari_ligne: c.ids[0], canari_detail: detail, maj_at: new Date().toISOString() }).eq("semaine", semaine);
      }
    }

    // 2. Les réessais dus (P1, B10), puis les lignes pas encore traitées, par lots de 10.
    const maintenant = new Date();
    const finis = reessaisFinis(maintenant, semaine);
    const reprises: { l: LigneAuto; v: PaiementApi }[] = [];
    const nouvelles: LigneAuto[] = [];
    let bilanInhabituels = 0;
    for (const l of lignes) {
      const x = l.ids[0] ? verrouDe.get(l.ids[0]) : undefined;
      if (x) {
        const enCoursMort = x.statut === "en_cours" && Date.now() - new Date(x.updated_at).getTime() > 5 * 60_000;
        const reessaiDu = x.statut === "a_verifier" && x.reessai && (!x.prochain_essai || new Date(x.prochain_essai) <= maintenant);
        if (plafondSeul ? reessaiDu && x.type_erreur === "plafond" : enCoursMort || reessaiDu) reprises.push({ l, v: x });
        continue;
      }
      if (plafondSeul) continue;
      if ((l.action === "legacy" || l.action === "a_verifier") && l.ids[0] && !l.exclu && !l.paye_at) {
        // Prompt 21, S : hors paie automatique, visibles dans To do.
        await aFaire(supabase, {
          cle: `paie:${semaine}:${l.ids[0]}`, poster_id: l.poster_id, contrat_id: l.contrat_id, semaine,
          titre: `Paie ${l.poster_nom ?? l.poster_id} : ${l.action === "legacy" ? "contrat Legacy, à payer en fin de période" : "tarif du contrat à vérifier"}`,
          detail: l.action === "legacy" ? "Payroll → Contract rate (Legacy)" : "Payroll → Contract rate : fixer le tarif",
        });
        continue;
      }
      if ((!ACTIONS_PAYEES.includes(l.action) && !aRenommer(l)) || !l.contrat_id || !l.ids[0]) continue;
      const hors = horsPaieAuto(l);
      if (hors) {
        if (!l.exclu && !l.paye_at) {
          await aFaire(supabase, { cle: `paie:${semaine}:${l.ids[0]}`, titre: `Paie ${l.poster_nom ?? l.poster_id} : à faire à la main`, detail: resumePaie(l, hors), poster_id: l.poster_id, contrat_id: l.contrat_id, semaine });
        }
        continue;
      }
      // 16/11 (Max) : seule la paie normale part seule ; un montant inhabituel attend son OK (Payroll → Pay).
      const inhabituel = aRenommer(l) ? null : motifInhabituel(l, r.plafond_ligne);
      if (inhabituel) {
        await aFaire(supabase, {
          cle: `paie:${semaine}:${l.ids[0]}`, titre: `Paie ${l.poster_nom ?? l.poster_id} : attend ton OK`,
          detail: `${inhabituel} — à payer depuis Payroll si c'est bon`, poster_id: l.poster_id, contrat_id: l.contrat_id, semaine,
        });
        bilanInhabituels++;
        continue;
      }
      nouvelles.push(l);
    }
    const bilan = { semaine, reprises: 0, payees: 0, reessais: 0, a_verifier: 0, refusees: 0, rien: 0, attendent_ok: bilanInhabituels };
    const compter = (i: Issue) => {
      if (i.resultat === "paye" || i.resultat === "deja_payee") bilan.payees++;
      else if (i.resultat === "reessai") bilan.reessais++;
      else if (i.resultat === "a_verifier") bilan.a_verifier++;
      else if (i.resultat === "refuse") bilan.refusees++;
      else bilan.rien++;
    };
    for (const { l, v } of reprises) {
      if (Date.now() - debut > BUDGET_MS) { encore = true; break; }
      if (finis && v.statut === "a_verifier" && v.type_erreur !== "plafond") {
        // Mardi 20 h passé : plus de réessai, la ligne va dans To do.
        await supabase.from("paie_paiements_api").update({ reessai: false, prochain_essai: null, updated_at: new Date().toISOString() }).eq("id", v.id);
        await aFaire(supabase, { cle: `paie:${semaine}:${l.ids[0]}`, titre: `Paie ${l.poster_nom ?? l.poster_id} : à vérifier`, detail: "réessais finis (mardi 20 h)", poster_id: l.poster_id, contrat_id: l.contrat_id, semaine });
        continue;
      }
      if (v.statut === "en_cours") await supabase.from("paie_paiements_api").update({ statut: "a_verifier", updated_at: new Date().toISOString() }).eq("id", v.id);
      const p: LignePlan = v.plan
        ? { ligne: l, tenant: tenant(l), jalons: [], plan: v.plan, bloque: null }
        : await planLigne(supabase, par, semaine, l, tenant(l), r);
      const issue = await executer(supabase, par, semaine, p, v);
      compter(issue);
      if (issue.resultat === "refuse") await noterRefus(supabase, par, semaine, l, issue.raison ?? null);
      bilan.reprises++;
    }
    for (let i = 0; i < nouvelles.length && !encore; i += 10) {
      for (const l of nouvelles.slice(i, i + 10)) {
        if (Date.now() - debut > BUDGET_MS) { encore = true; break; }
        const p = await planLigne(supabase, par, semaine, l, tenant(l), r);
        const issue = await executer(supabase, par, semaine, p, null);
        compter(issue);
        if (issue.resultat === "refuse") await noterRefus(supabase, par, semaine, l, issue.raison ?? null);
      }
    }
    await supabase.from("paie_auto").update({ statut: encore ? "en_cours" : "fini", maj_at: new Date().toISOString(), dernier_bilan: bilan }).eq("semaine", semaine);
    return { ok: true, ...bilan, encore };
  } finally {
    await supabase.rpc("paie_auto_rendre", { p_semaine: semaine });
    // B6 : lots enchaînés, sans attendre le cron suivant.
    if (encore) enchainer("paie_auto");
  }
}

/**
 * Un refus du plan (milestone absente, montant inattendu…) : verrou à 0 $,
 * pour ne pas relire Upwork à chaque passage. Problème technique : nouvel
 * essai dans 1 h ; sinon To do (la réconciliation le reprend).
 */
async function noterRefus(supabase: Supabase, par: string | null, semaine: string, l: LigneAuto, raison: string | null) {
  if (!l.ids[0] || !l.contrat_id) return;
  const { data: id } = await supabase.rpc("paie_api_reserver", {
    p_paie_semaine_id: l.ids[0], p_poster: l.poster_id, p_semaine: semaine, p_contrat: l.contrat_id, p_montant: 0, p_par: par,
  });
  if (!id) return;
  const type = classerErreur(raison);
  const reessai = reessaiPossible(type, new Date(), semaine);
  await supabase.from("paie_paiements_api").update({
    statut: "a_verifier", erreur: raison ?? "refusée", type_erreur: type, reessai, lignes: l.ids,
    prochain_essai: reessai ? prochainEssai(type) : null, updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (!reessai) {
    await aFaire(supabase, {
      cle: `paie:${semaine}:${l.ids[0]}`, titre: `Paie ${l.poster_nom ?? l.poster_id} : à payer à la main`, detail: resumePaie(l, raison),
      poster_id: l.poster_id, contrat_id: l.contrat_id, semaine,
    });
  }
}

/** Le verrou de la paie de la semaine : attendu jusqu'à `essais` × 30 s (un passage dure moins de 2 min). */
async function prendreVerrou(supabase: Supabase, semaine: string, par: string | null, essais: number): Promise<boolean> {
  for (let i = 0; i < essais; i++) {
    const { data } = await supabase.rpc("paie_auto_prendre", { p_semaine: semaine, p_lancer: false, p_par: par });
    if ((data ?? []).length > 0) return true;
    if (i < essais - 1) await new Promise((r) => setTimeout(r, 30_000));
  }
  return false;
}

/** Relance la fonction (cron secret), sans attendre sa réponse. */
function enchainer(action: string) {
  const url = Deno.env.get("SUPABASE_URL");
  const secret = secretCronConnu();
  if (!url || !secret) return;
  const appel = fetch(`${url}/functions/v1/upwork`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-cron-secret": secret },
    body: JSON.stringify({ action, enchaine: true }),
  }).then((r) => r.body?.cancel()).catch(() => undefined);
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(appel);
}

// ---------------------------------------------------------------------------
// Prompt 21, P2 : la réconciliation (lundi 20 h, mardi 12 h, Paris). Chaque
// ligne de la semaine est relue chez Upwork : la semaine finie est-elle
// payée ? la suivante financée au bon montant ? Ce qui peut l'être est
// corrigé (dans les plafonds), le reste va dans To do.
// ---------------------------------------------------------------------------

async function paieReconcilier(supabase: Supabase, par: string | null) {
  const debut = Date.now();
  if (await bloquer(supabase, { fonction: "upwork", action: "paie_reconcilier" })) return { ok: false, error: PAUSE };
  const r = await reglagesPaieApi(supabase);
  if (r.mode !== "on") return { ok: true, ignore: `paie_api = ${r.mode} : rien n'est corrigé` };
  const semaine = semaineAPayer();
  const { data: etatAuto } = await supabase.from("paie_auto").select("canari_ok, statut").eq("semaine", semaine).maybeSingle();
  if (!etatAuto?.canari_ok) return { ok: true, ignore: "le canari n'a pas encore réussi cette semaine" };
  // Jamais en même temps que la paie automatique (même ligne, même milestone).
  if (!(await prendreVerrou(supabase, semaine, par, 6))) return { ok: false, error: "paie automatique en cours : réconciliation pas faite" };
  try {
    return await reconcilier(supabase, par, semaine, r, debut);
  } finally {
    await supabase.rpc("paie_auto_rendre", { p_semaine: semaine });
  }
}

async function reconcilier(supabase: Supabase, par: string | null, semaine: string, r: ReglagesPaieApi, debut: number) {
  const { lignes, tenantDe } = await chargerLignes(supabase, semaine);
  const tenant = (l: LigneAuto) => (l.contrat_id ? (tenantDe.get(l.contrat_id) ?? null) : null);
  const { data: verrous } = await supabase.from("paie_paiements_api").select(COLONNES_PAIEMENT).eq("semaine", semaine).neq("statut", "libere");
  const verrouDe = new Map(((verrous ?? []) as PaiementApi[]).map((x) => [x.paie_semaine_id, x]));
  await jetonValide(supabase, par);
  const bilan = { semaine, relues: 0, corrigees: 0, a_faire: 0, ecarts: [] as string[] };
  const aRelire = lignes.filter((l) => ACTIONS_PAYEES.includes(l.action) && !l.exclu && l.contrat_id && l.ids[0] && !l.refus);
  for (let i = 0; i < aRelire.length; i += 5) {
    if (Date.now() - debut > 200_000) {
      bilan.ecarts.push("temps écoulé : la suite au prochain passage de la paie automatique");
      break;
    }
    await Promise.all(aRelire.slice(i, i + 5).map(async (l) => {
      const v = verrouDe.get(l.ids[0]);
      const nom = l.poster_nom ?? l.poster_id;
      // Rien n'a été payé et la ligne attend une personne : on la reprend de zéro.
      if (v && v.statut === "a_verifier" && !v.jalon_approuve && !v.reessai) {
        await supabase.from("paie_paiements_api").update({ statut: "libere", libere_raison: "réconciliation : nouvel essai", updated_at: new Date().toISOString() }).eq("id", v.id);
        const issue = await executer(supabase, par, semaine, await planLigne(supabase, par, semaine, l, tenant(l), r), null);
        bilan.relues++;
        if (issue.resultat === "paye" || issue.resultat === "deja_payee") bilan.corrigees++;
        else bilan.ecarts.push(`${nom} : ${issue.raison ?? issue.resultat}`);
        return;
      }
      if (v && v.statut === "a_verifier") {
        // En réessai : la réconciliation le fait tout de suite.
        const p: LignePlan = v.plan
          ? { ligne: l, tenant: tenant(l), jalons: [], plan: v.plan, bloque: null }
          : await planLigne(supabase, par, semaine, l, tenant(l), r);
        const issue = await executer(supabase, par, semaine, p, v);
        bilan.relues++;
        if (issue.resultat === "paye") bilan.corrigees++;
        else bilan.ecarts.push(`${nom} : ${issue.raison ?? issue.resultat}`);
        return;
      }
      if (!v && !l.paye_at) {
        // Pas encore payée (la paie automatique ne l'a pas encore prise).
        const issue = await executer(supabase, par, semaine, await planLigne(supabase, par, semaine, l, tenant(l), r), null);
        bilan.relues++;
        if (issue.resultat === "paye" || issue.resultat === "deja_payee") bilan.corrigees++;
        else if (issue.resultat !== "rien") bilan.ecarts.push(`${nom} : ${issue.raison ?? issue.resultat}`);
        return;
      }
      // Payée : on relit Upwork.
      const relu = await relireJalons(supabase, par, l.contrat_id!, tenant(l), "paie_reconcilier_jalons");
      bilan.relues++;
      if (!relu.jalons) {
        bilan.ecarts.push(`${nom} : milestones illisibles`);
        return;
      }
      const ecarts = ecartsReconciliation(l, v ?? null, avecSemainesFixees(relu.jalons, await semainesFixees(supabase, [l.contrat_id!])), semaine);
      if (ecarts.length === 0) return;
      bilan.ecarts.push(`${nom} : ${ecarts.join(" · ")}`);
      bilan.a_faire++;
      await aFaire(supabase, {
        cle: `paie:${semaine}:${l.ids[0]}:reconciliation`, titre: `Paie ${nom} : écart avec Upwork`, detail: ecarts.join(" · "),
        poster_id: l.poster_id, contrat_id: l.contrat_id, semaine,
      });
    }));
  }
  return { ok: true, ...bilan };
}

// ---------------------------------------------------------------------------
// Prompt 21, P3 : un posteur écrit au sujet de sa paie (« not paid », « wrong
// amount », « milestone not funded »). L'OS regarde sa ligne et répond.
// ---------------------------------------------------------------------------

async function paieQuestion(supabase: Supabase, par: string | null, posterId: string, simuler: boolean) {
  if (!posterId) return { ok: false, error: "poster_id requis" };
  const v = await reglagesValeurs(supabase, ["paie_reponse_payee_texte", "paie_reponse_deja_payee_texte", "paie_reponse_financee_texte"]);
  const semaine = semaineAPayer();
  const NN = numeroSemaine(semaine);
  const { lignes, tenantDe } = await chargerLignes(supabase, semaine);
  const l = lignes.find((x) => x.posteurs.includes(posterId));
  const attente = { ok: true, cas: "attente", texte: null as string | null, liste: "paie" };
  // Prompt 26 : ce qu'Upwork montre d'abord : la semaine payée, ou la suivante financée → la réponse part seule.
  const vu = await semaineVueSurUpwork(supabase, par, posterId, semaine).catch(() => null);
  if (vu?.cas === "payee") {
    return { ok: true, cas: "payee", texte: remplirTexte(texteReglage(v.paie_reponse_payee_texte, REPONSE_PAYEE), { montant: vu.montant.toFixed(2).replace(/\.00$/, ""), NN }) };
  }
  if (vu?.cas === "financee") {
    return { ok: true, cas: "financee", texte: remplirTexte(texteReglage(v.paie_reponse_financee_texte, REPONSE_FINANCEE), { NN: NN + 1 }) };
  }
  if (!l || !ACTIONS_PAYEES.includes(l.action) || l.exclu || !l.contrat_id || !l.ids[0]) return attente;
  const { data: x } = await supabase.from("paie_paiements_api").select(COLONNES_PAIEMENT).eq("paie_semaine_id", l.ids[0]).neq("statut", "libere").maybeSingle();
  const verrou = x as (PaiementApi & { montant_approuve: number | null }) | null;
  const payeLe = l.paye_at ?? (verrou?.jalon_approuve ? verrou.updated_at : null);
  const montant = Number(verrou?.montant_approuve ?? l.montant);
  const suiteDue = ["financer", "financer_normal", "financer_double"].includes(l.suivante_action ?? "");
  const r = await reglagesPaieApi(supabase);
  const peutEcrire = !simuler && r.mode === "on" && !(await automationEnPause(supabase));
  const tenant = tenantDe.get(l.contrat_id) ?? null;

  if (payeLe) {
    // Payée : la semaine suivante est-elle financée ?
    if (suiteDue && !l.semaine_suivante_faite_at && verrou?.plan && verrou.statut === "a_verifier" && peutEcrire) {
      if (!(await prendreVerrou(supabase, semaine, par, 1))) return attente;
      try {
        await jetonValide(supabase, par);
        const issue = await executer(supabase, par, semaine, { ligne: l, tenant, jalons: [], plan: verrou.plan, bloque: null }, verrou);
        if (issue.resultat === "paye") {
          return { ok: true, cas: "financee", texte: remplirTexte(texteReglage(v.paie_reponse_financee_texte, REPONSE_FINANCEE), { NN: NN + 1 }) };
        }
      } finally {
        await supabase.rpc("paie_auto_rendre", { p_semaine: semaine });
      }
      return attente;
    }
    const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", day: "numeric", month: "short" }).format(new Date(payeLe));
    return { ok: true, cas: "deja_payee", texte: remplirTexte(texteReglage(v.paie_reponse_deja_payee_texte, REPONSE_DEJA_PAYEE), { montant: montant.toFixed(2).replace(/\.00$/, ""), NN, date }) };
  }
  // Due et pas payée : payée tout de suite (mêmes garde-fous que la paie automatique).
  if (!peutEcrire) return attente;
  const { data: etatAuto } = await supabase.from("paie_auto").select("canari_ok").eq("semaine", semaine).maybeSingle();
  if (!etatAuto?.canari_ok) return attente;
  if (!(await prendreVerrou(supabase, semaine, par, 1))) return attente;
  try {
    return await payerQuestion(supabase, par, semaine, l, verrou, tenant, r, v, NN) ?? attente;
  } finally {
    await supabase.rpc("paie_auto_rendre", { p_semaine: semaine });
  }
}

/**
 * Prompt 26 : la paie d'un posteur vue chez Upwork (lecture seule) : la
 * milestone de la semaine payée (« Week w » payée) ou la suivante financée
 * (« Week w+1 » financée). null : rien de sûr.
 */
async function semaineVueSurUpwork(
  supabase: Supabase,
  par: string | null,
  posterId: string,
  semaine: string,
): Promise<{ cas: "payee"; montant: number } | { cas: "financee" } | null> {
  const { data: pr } = await supabase.from("profiles").select("upwork_contract_id").eq("id", posterId).maybeSingle();
  const contrat = (pr?.upwork_contract_id as string | null) ?? null;
  if (!contrat) return null;
  const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
  const tenant = (uc?.organisation_id as string | null) ?? null;
  if (!tenant) return null;
  await jetonValide(supabase, par);
  const relu = await relireJalons(supabase, par, contrat, tenant, "paie_question_jalons");
  if (!relu.jalons) return null;
  const w = numeroSemaine(semaine);
  const jalons = avecSemainesFixees(relu.jalons, await semainesFixees(supabase, [contrat]));
  const payee = jalons.find((j) => semaineDe(j) === w && PAYEES.includes(j.etat));
  const montant = Number(payee?.paye ?? payee?.depot ?? 0);
  if (payee && montant > 0) return { cas: "payee", montant };
  const n = numeroSemaine(ajouterJours(semaine, 7));
  if (jalons.some((j) => semaineDe(j) === n && ETATS_FINANCES.includes(j.etat))) return { cas: "financee" };
  return null;
}

async function payerQuestion(
  supabase: Supabase,
  par: string | null,
  semaine: string,
  l: LigneAuto,
  verrou: PaiementApi | null,
  tenant: string | null,
  r: ReglagesPaieApi,
  v: Record<string, unknown>,
  NN: number,
) {
  await jetonValide(supabase, par);
  const issue = verrou
    ? (verrou.statut === "a_verifier" && verrou.reessai
      ? await executer(supabase, par, semaine, verrou.plan ? { ligne: l, tenant, jalons: [], plan: verrou.plan, bloque: null } : await planLigne(supabase, par, semaine, l, tenant, r), verrou)
      : { resultat: "a_verifier" as const })
    : await executer(supabase, par, semaine, await planLigne(supabase, par, semaine, l, tenant, r), null);
  if (issue.resultat === "paye" || issue.resultat === "deja_payee") {
    const paye = ("plan" in issue ? issue.plan?.approuver?.montant : null) ?? l.montant;
    return { ok: true, cas: "payee", texte: remplirTexte(texteReglage(v.paie_reponse_payee_texte, REPONSE_PAYEE), { montant: paye.toFixed(2).replace(/\.00$/, ""), NN }) };
  }
  return null;
}

const REPONSE_PAYEE = "You've been paid ${montant} for week {NN}.";
const REPONSE_DEJA_PAYEE = "You were paid ${montant} for week {NN} on {date}. It can take a few days to show in your Upwork balance.";
const REPONSE_FINANCEE = "Your milestone for week {NN} is now funded.";

/** La raison de fin de contrat (réglage `arret_raison_upwork`, 107 par défaut). */
async function raisonFin(supabase: Supabase): Promise<string> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "arret_raison_upwork").maybeSingle();
  return typeof data?.valeur === "string" && data.valeur.trim() ? data.valeur.trim() : RAISON_FIN_DEFAUT;
}

/**
 * Un même posteur peut avoir 2 comptes, donc 2 fiches sur un seul contrat
 * Upwork (0410). Arrêter une fiche ne touche pas au contrat tant qu'une autre
 * fiche active l'utilise.
 */
async function contratPartage(supabase: Supabase, contratId: string, saufPoster: string): Promise<boolean> {
  const { data } = await supabase.from("profiles").select("id").eq("upwork_contract_id", contratId).eq("is_active", true)
    .neq("id", saufPoster).limit(1);
  return (data ?? []).length > 0;
}

/** Fermer un contrat par l'API (endContractByClient), un seul essai. */
async function fermerContrat(
  supabase: Supabase,
  par: string | null,
  contratId: string,
  tenant: string | null,
  raison: string,
  saufPoster: string,
): Promise<{ ferme: boolean; raison: string | null }> {
  if (await contratPartage(supabase, contratId, saufPoster)) {
    return { ferme: false, raison: "contrat partagé avec un autre compte actif du posteur : pas fermé" };
  }
  const r = await ecrire(supabase, {
    par,
    action: "fermer_contrat",
    query: MUTATION_FERMER_CONTRAT,
    variables: { contractId: contratId, input: { reasonRef: raison } },
    tenant,
    contrat: contratId,
  });
  return r.data?.endContractByClient?.success === true
    ? { ferme: true, raison: null }
    : { ferme: false, raison: `fermeture : ${r.erreur ?? "non confirmée par Upwork"}` };
}

/**
 * Le Kill payé (partie F) : on relit les milestones ; s'il ne reste rien de
 * financé, le contrat est fermé, coché « Ended » dans Contracts to end, et
 * l'étape « paie » de son arrêt complet passe faite. Sinon : à vérifier
 * (une milestone financée reste à rembourser à la main).
 */
async function fermerApresPaiement(
  supabase: Supabase,
  par: string | null,
  semaine: string,
  posterId: string,
  contratId: string,
  tenant: string | null,
): Promise<{ ferme: boolean; raison: string | null }> {
  const relu = await lire(supabase, { par, action: "kill_relire_jalons", query: REQUETE_JALONS, variables: { id: contratId }, tenant });
  if (relu.erreur || !relu.data?.contractDetails) return { ferme: false, raison: `milestones illisibles (${relu.erreur ?? "réponse vide"}) : contrat à fermer à la main` };
  const jalons = lireJalonsContrat(relu.data.contractDetails);
  const plan = planUpwork(jalons);
  if (!plan.fermer) {
    return { ferme: false, raison: plan.rembourser.length ? `encore financé : ${decrireJalons(plan.rembourser)} (à rembourser, puis fermer à la main)` : "aucune milestone lue : contrat à fermer à la main" };
  }
  const fin = await fermerContrat(supabase, par, contratId, tenant, await raisonFin(supabase), posterId);
  if (!fin.ferme) return fin;
  await supabase.from("contrats_fins").upsert({ poster_id: posterId, semaine, termine_par: par }, { onConflict: "poster_id,semaine", ignoreDuplicates: true });
  const { data: arrets } = await supabase.from("arrets").select("id, etapes").eq("poster_id", posterId).order("created_at", { ascending: false }).limit(1);
  const a = arrets?.[0];
  if (a) {
    const etapes = ((a.etapes ?? []) as EtapeArret[]).map((e) =>
      e.action === "paie" && e.statut === "a_faire" ? etape("paie", "fait", "payée par l'API, contrat fermé") : e
    );
    await supabase.from("arrets").update({ etapes, maj_at: new Date().toISOString() }).eq("id", a.id);
  }
  return fin;
}

/** Payée à la main sur Upwork : verrou à 0 $, « déjà payée », case « Payé » cochée. */
async function noterDejaPayee(supabase: Supabase, par: string | null, semaine: string, p: LignePlan): Promise<string> {
  if (!p.ligne.id || !p.ligne.contrat_id) return "rien";
  const { data: id, error } = await supabase.rpc("paie_api_reserver", {
    p_paie_semaine_id: p.ligne.id, p_poster: p.ligne.poster_id, p_semaine: semaine,
    p_contrat: p.ligne.contrat_id, p_montant: 0, p_par: par,
  });
  if (error || !id) return "refuse";
  await supabase.from("paie_paiements_api").update({
    statut: "deja_payee", montant_approuve: p.plan.montant_trouve, erreur: p.plan.raison, updated_at: new Date().toISOString(),
  }).eq("id", id);
  await marquerLignes(supabase, p.ligne.ids.length ? p.ligne.ids : [p.ligne.id], par, "paye");
  return "deja_payee";
}

/** Ce que la clé permet de LIRE, testé sur un contrat actif. Aucune écriture. */
async function testerDroits(supabase: Supabase, par: string | null) {
  const { data: c } = await supabase
    .from("upwork_contrats")
    .select("contrat_id, organisation_id")
    .eq("actif", true)
    .not("contrat_id", "is", null)
    .limit(1)
    .maybeSingle();
  if (!c) return { ok: false, error: "aucun contrat lu : lancer d'abord l'action contrats" };
  const jalons = await lire(supabase, {
    par, action: "droits_jalons", query: REQUETE_JALONS, variables: { id: c.contrat_id }, tenant: c.organisation_id,
  });
  const salon = await lire(supabase, {
    par, action: "droits_salon", query: REQUETE_SALON, variables: { id: c.contrat_id }, tenant: c.organisation_id,
  });
  const resultat = {
    lu_at: new Date().toISOString(),
    contrat_teste: c.contrat_id,
    contrats: true,
    jalons: { ok: Boolean(jalons.data?.contractDetails), erreur: jalons.erreur },
    salon: { ok: Boolean(salon.data?.contractRoom), erreur: salon.erreur },
  };
  const { data: conn } = await supabase.from("upwork_connexion").select("droits").eq("compte", COMPTE).maybeSingle();
  await supabase.from("upwork_connexion").update({ droits: { ...(conn?.droits ?? {}), lectures: resultat } }).eq("compte", COMPTE);
  return { ok: true, ...resultat, apercu_jalons: jalons.data?.contractDetails ?? null };
}

// ---------------------------------------------------------------------------
// Messages (prompt 17) : la conversation du contrat, puis le message
// ---------------------------------------------------------------------------

/** Une ÉCRITURE GraphQL : un seul essai, journalisée, jamais relancée. */
/** 21/11 : le refus d'une écriture Upwork pour un posteur payé par Ruul. */
const POSTEUR_RUUL = "posteur Ruul : jamais de contrat, de milestone ni de message Upwork";

/** Le contrat n'appartient-il qu'à des posteurs RUUL (au moins un, aucun posteur Upwork) ? */
async function contratDePosteurRuul(supabase: Supabase, contrat: string | null | undefined): Promise<boolean> {
  if (!contrat) return false;
  const { data, error } = await supabase.from("profiles").select("canal_paie").eq("upwork_contract_id", contrat);
  if (error || !data?.length) return false;
  return data.every((p) => p.canal_paie === "ruul");
}

async function ecrire(
  supabase: Supabase,
  o: {
    par: string | null;
    action: string;
    query: string;
    variables: Record<string, unknown>;
    tenant: string | null;
    contrat: string;
    montant?: number | null;
    /** Prompt 25 v4 : les messages peuvent partir du compte de secours ; tout le reste, du compte de Max. */
    compte?: string;
  },
  // deno-lint-ignore no-explicit-any
): Promise<{ data: any; erreur: string | null }> {
  // Prompt 22 : le grand interrupteur passe avant tout (rien n'est écrit sur Upwork).
  if (await bloquer(supabase, { fonction: "upwork", action: o.action, cible: o.contrat })) return { data: null, erreur: PAUSE };
  // 09/12 : sur MK, aucune écriture de paie (milestone, paiement, kill, fermeture) tant que paie_mk_active est éteint.
  if (o.tenant === ORG_MK && ecritureDePaie(o.action) && !(await paieMkActive(supabase))) {
    await noter(supabase, { par: o.par, action: o.action, contrat: o.contrat, montant: o.montant ?? null,
      requete: { refuse: "paie MK éteinte" }, reponse: null, erreur: RAISON_PAIE_MK_ETEINTE, statut: null, duree: 0 });
    return { data: null, erreur: RAISON_PAIE_MK_ETEINTE };
  }
  // 21/11 (Max) : une plateforme par posteur ; un posteur RUUL n'a jamais de contrat, de milestone ni de message Upwork.
  if (await contratDePosteurRuul(supabase, o.contrat)) {
    await noter(supabase, { par: o.par, action: o.action, contrat: o.contrat, montant: o.montant ?? null,
      requete: { refuse: "posteur Ruul" }, reponse: null, erreur: POSTEUR_RUUL, statut: null, duree: 0 });
    return { data: null, erreur: POSTEUR_RUUL };
  }
  const jeton = await jetonValide(supabase, o.par, o.compte);
  const debut = Date.now();
  let statut: number | null = null;
  // deno-lint-ignore no-explicit-any
  let valeur: any = null;
  // Un 429 n'a rien fait chez Upwork : 10/11 : 3 nouveaux essais, avec un délai qui
  // augmente (5 s, 10 s, 20 s, ou Retry-After s'il est plus long). Toute autre erreur : jamais.
  for (let essai = 1; essai <= ATTENTES_429_MS.length + 1; essai++) {
    let retryAfter: string | null = null;
    try {
      const reponse = await fetch(UPWORK_GRAPHQL, {
        method: "POST",
        headers: {
          authorization: `Bearer ${jeton}`,
          "content-type": "application/json",
          ...(o.tenant ? { "X-Upwork-API-TenantId": o.tenant } : {}),
        },
        body: JSON.stringify({ query: o.query, variables: o.variables }),
      });
      retryAfter = reponse.headers.get("retry-after");
      valeur = await reponse.json().catch(() => null);
      // 10/12 : « Rate limit was exceeded » sous un HTTP 200 = un 429 (rien n'a été fait chez Upwork).
      statut = statutEffectif(reponse.status, valeur);
    } catch (e) {
      statut = null;
      valeur = { errors: [{ message: messageErreur(e) }] };
    }
    if (statut !== 429 || essai > ATTENTES_429_MS.length) break;
    await new Promise((r) => setTimeout(r, attente429(essai - 1, retryAfter)));
  }
  // 10/12 : la carte « trop de requêtes » seulement si le refus tient après les nouveaux essais.
  if (statut === 429) await noter429(supabase, null);
  const erreur = statut !== null && statut >= 400
    ? `HTTP ${statut}${erreurGraphql(valeur) ? ` : ${erreurGraphql(valeur)}` : ""}`
    : erreurGraphql(valeur) ?? (statut === null ? "réseau" : null);
  await noter(supabase, {
    par: o.par,
    action: o.action,
    contrat: o.contrat,
    montant: o.montant ?? null,
    requete: { query: o.query, variables: o.variables, tenant: o.tenant },
    reponse: valeur,
    erreur,
    statut,
    duree: Date.now() - debut,
    compte: o.compte,
  });
  return { data: valeur?.data ?? null, erreur };
}

/**
 * 0553 : les bonus de parrainage (10 $, ligne « a_payer » du lundi) payés par
 * bonus Upwork (sendCustomPayment) sur le contrat du parrain, depuis le compte
 * de Max, VIk Studios seulement. Jamais avant que Max ait validé le test du
 * bonus (upwork_bonus_tests.valide_at), jamais si bonus_parrainage_actif est
 * éteint. Chaque ligne est marquée avant l'envoi (envoi_at) : jamais de second
 * essai à l'aveugle. Un échec ouvre une carte Paie pour le Pay Bot.
 */
async function bonusParrainagePayer(supabase: Supabase, par: string | null) {
  const { data: actif } = await supabase.from("reglages").select("valeur").eq("cle", "bonus_parrainage_actif").maybeSingle();
  if (actif?.valeur !== true) return { ok: true, payes: 0, raison: "bonus_parrainage_actif éteint" };
  const { data: tests } = await supabase.from("upwork_bonus_tests").select("id").eq("statut", "envoye").not("valide_at", "is", null).limit(1);
  if (!tests?.length) return { ok: true, payes: 0, raison: "test du bonus pas encore validé par Max : rien ne part" };
  const { data: lignes } = await supabase.from("bonus").select("id, poster_id, recrue_id, referral_id, montant, detail")
    // 0585 : un bonus « à payer via Ruul » ne part jamais sur Upwork.
    .eq("type", "parrainage").eq("statut", "a_payer").eq("canal_paie", "upwork").is("envoi_at", null).gt("montant", 0).limit(30);
  const resultats: Record<string, unknown>[] = [];
  for (const b of lignes ?? []) {
    const montant = Number(b.montant);
    const echec = async (erreur: string) => {
      await supabase.from("bonus").update({ erreur }).eq("id", b.id);
      await supabase.from("problemes").insert({
        cle_groupe: `bonus_parrainage:${b.id}`, categorie: "paie", niveau: "urgent", niveau_force: true, proprietaire: "pay_bot",
        sujet: "posteur", destinataire: "posteur", poster_id: b.poster_id,
        resume: `Bonus de parrainage ${montant} $ pas payé : ${erreur}`.slice(0, 300),
        diagnostic: `Le bonus de parrainage (${b.detail ?? "filleul"}) n'est pas parti automatiquement : ${erreur}. À payer à la main.`,
        diagnostic_par: "os",
      });
      resultats.push({ bonus: b.id, ok: false, erreur });
    };
    if (!(montant > 0 && montant <= 50)) { await echec(`montant ${montant} $ hors limites`); continue; }
    const { data: pr } = await supabase.from("profiles").select("upwork_contract_id, prenom").eq("id", b.poster_id).maybeSingle();
    const contrat = String(pr?.upwork_contract_id ?? "");
    if (!contrat) { await echec("parrain sans contrat Upwork relié"); continue; }
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id, etat").eq("contrat_id", contrat).maybeSingle();
    if (uc?.organisation_id !== ORG_VIK) { await echec(`contrat ${contrat} hors VIk Studios`); continue; }
    const expediteur = await verifierExpediteur(supabase);
    if (expediteur) { await echec(expediteur); continue; }
    const { data: filleul } = await supabase.from("profiles").select("prenom").eq("id", b.recrue_id).maybeSingle();
    // Marquée avant l'envoi : une erreur réseau ne renvoie jamais un second bonus.
    await supabase.from("bonus").update({ envoi_at: new Date().toISOString() }).eq("id", b.id);
    const comment = `Referral bonus: thank you for bringing ${prenomPourNote(filleul?.prenom as string | null | undefined)} to the team!`;
    const r = await ecrire(supabase, {
      par, action: "bonus_parrainage", query: MUTATION_BONUS, tenant: ORG_VIK, contrat, montant, compte: COMPTE,
      variables: { input: { contractId: contrat, amount: montant, comment, notes: `parrainage ${b.referral_id}`, type: "BONUS" } },
    });
    if (r.erreur) { await echec(`Upwork : ${r.erreur}`); continue; }
    const invoice = (r.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
    await supabase.from("bonus").update({ statut: "paye", paye_at: new Date().toISOString(), upwork_invoice: invoice, erreur: null }).eq("id", b.id);
    // 0561 : le parrain est prévenu (un message, après le paiement). 0913 : seulement si l'ami est encore actif à cet
    // instant (pas désactivé, pas de contrat terminé, pas de STOP) ; le prénom sans possessif (« Antonio's »).
    const ami = await annonceAmiActive(supabase, b.recrue_id as string | null);
    if (ami.annoncer) {
      await messagePosteur(supabase, par, String(b.poster_id), texteAmiActif((filleul as { prenom?: string } | null)?.prenom, montant), "parrainage");
    }
    resultats.push({ bonus: b.id, ok: true, invoice, ...(ami.annoncer ? {} : { message: `pas annoncé : ${ami.raison}` }) });
  }
  return { ok: true, payes: resultats.filter((x) => x.ok).length, resultats };
}

// ---------------------------------------------------------------------------
// 23/11 (Max) : le plan de paie d'une semaine (Control > Paie, carte « Plan W47 »). Chaque jalon est reconnu par son
// NUMÉRO ; on libère toujours avant de fermer ou de killer ; rien ne part sans le clic de Max ; jamais deux fois.
// ---------------------------------------------------------------------------

interface LigneDuPlan {
  id: string;
  groupe: LignePlanPaie["groupe"];
  posteur: string;
  poster_id: string | null;
  contrat_id: string;
  jalon_id: string | null;
  semaine: string;
  fermer: boolean;
  jamais_fermer: boolean;
  note: string | null;
  statut: string;
  resultat: string | null;
  jalon_libere: string | null;
  montant: number | null;
  envoi_at: string | null;
}

async function lignesDuPlan(supabase: Supabase, plan: string): Promise<LigneDuPlan[]> {
  const { data, error } = await supabase.from("paie_plan_lignes").select("*").eq("plan", plan);
  if (error) throw new Error(`plan : ${error.message}`);
  return (data ?? []) as LigneDuPlan[];
}

async function tenantDe(supabase: Supabase, contrat: string): Promise<string | null> {
  const { data } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
  return (data?.organisation_id as string | null) ?? null;
}

async function fichesDuContrat(supabase: Supabase, contrat: string): Promise<string[]> {
  const { data } = await supabase.from("profiles").select("id").eq("upwork_contract_id", contrat);
  return (data ?? []).map((x) => String(x.id));
}

/** La semaine du plan est-elle payée pour ce contrat (toutes ses fiches) ? Dû 0 $ compte comme payé. */
async function semainePlanPayee(supabase: Supabase, contrat: string, semaine: string): Promise<{ payee: boolean; du: number }> {
  const ids = await fichesDuContrat(supabase, contrat);
  if (!ids.length) return { payee: false, du: 0 };
  const { data: ps } = await supabase.from("paie_semaines").select("montant, montant_corrige, paye_at, exclu").in("poster_id", ids).eq("semaine", semaine);
  const lignes = (ps ?? []).filter((x) => !x.exclu);
  const du = (x: { montant: unknown; montant_corrige: unknown }) => Number(x.montant_corrige ?? x.montant ?? 0);
  const restant = lignes.filter((x) => !x.paye_at).reduce((n, x) => n + du(x), 0);
  return { payee: restant <= 0.009, du: Math.round(restant * 100) / 100 };
}

async function planPaieLire(supabase: Supabase, par: string | null, plan: string) {
  const lignes = await lignesDuPlan(supabase, plan);
  const sortie: Record<string, unknown>[] = [];
  for (const l of lignes) {
    if (l.groupe === "kill") {
      sortie.push({ ...l, semaine_payee: await semainePlanPayee(supabase, l.contrat_id, l.semaine) });
      continue;
    }
    if (l.groupe === "bloque" || l.statut === "libere" || l.statut === "ferme") {
      sortie.push({ ...l, etat: l.groupe === "bloque" ? "bloque" : "fait" });
      continue;
    }
    const tenant = await tenantDe(supabase, l.contrat_id);
    // 09/12 : MK se lit toujours (plan) ; il ne s'exécute que quand paie_mk_active est allumé.
    if (!orgPaieOs(tenant, true)) {
      sortie.push({ ...l, etat: "a_voir", raison: "contrat hors VIk Studios et MK, ou non lu" });
      continue;
    }
    // Toujours relu chez Upwork (jamais le cache) : le cache peut dater de plusieurs jours.
    const lu = await relireJalons(supabase, par, l.contrat_id, tenant, "plan_paie_lire");
    if (!lu.jalons) {
      sortie.push({ ...l, etat: "a_voir", raison: `jalons illisibles : ${lu.erreur}` });
      continue;
    }
    const c = ciblePlan(l, lu.jalons);
    sortie.push(c.ok
      ? { ...l, etat: "pret", jalon: { id: c.jalon.id, nom: c.jalon.nom, etat: c.jalon.etat, montant: c.jalon.depot } }
      : { ...l, etat: c.etat, raison: c.raison });
  }
  return { ok: true, plan, lignes: sortie };
}

async function planPaieExecuter(supabase: Supabase, par: string, plan: string, ids: string[]) {
  if (await bloquer(supabase, { fonction: "upwork", action: "plan_paie_executer", cible: plan })) return { ok: false, error: PAUSE };
  if (!ids.length || ids.length > 60) return { ok: false, error: "1 à 60 lignes" };
  const expediteur = await verifierExpediteur(supabase);
  if (expediteur) return { ok: false, error: expediteur };
  const choisies = (await lignesDuPlan(supabase, plan)).filter((l) => ids.includes(l.id))
    .sort((a, b) => ORDRE_GROUPES.indexOf(a.groupe) - ORDRE_GROUPES.indexOf(b.groupe));
  const resultats: Record<string, unknown>[] = [];
  const noter = async (l: LigneDuPlan, maj: Record<string, unknown>) => {
    await supabase.from("paie_plan_lignes").update(maj).eq("id", l.id);
    resultats.push({ id: l.id, posteur: l.posteur, groupe: l.groupe, ...maj });
  };
  const maintenant = () => new Date().toISOString();
  for (const l of choisies) {
    if (l.groupe === "bloque") {
      resultats.push({ id: l.id, posteur: l.posteur, statut: "bloque", resultat: "bloqué : décision de Max" });
      continue;
    }
    const tenant = await tenantDe(supabase, l.contrat_id);
    if (!(await orgPayable(supabase, tenant))) {
      await noter(l, { statut: "erreur", resultat: tenant === ORG_MK ? `${RAISON_PAIE_MK_ETEINTE} : jamais touché` : "contrat hors VIk Studios : jamais touché" });
      continue;
    }

    if (l.groupe === "kill") {
      const posters = await fichesDuContrat(supabase, l.contrat_id);
      for (const pid of posters) {
        await supabase.rpc("plan_kill_desactiver", { p_poster: pid, p_motif: `Kill ${plan} : n'a pas posté (consigne de Max)` });
      }
      // Toujours payer avant de fermer : la semaine du plan relue maintenant ; sinon le kill attend (contrat ouvert).
      const s = await semainePlanPayee(supabase, l.contrat_id, l.semaine);
      if (!s.payee) {
        await noter(l, { statut: "kille", resultat: `désactivé ; contrat laissé ouvert : semaine du ${l.semaine} pas encore payée (${s.du} $)`, fait_at: maintenant(), fait_par: par });
        continue;
      }
      const info = await infoKill(supabase, par, l.contrat_id, posters, null);
      const r = info.plan.decision === "fermer" ? await fermerKill(supabase, par, info) : { ferme: false, rendu: null, erreur: info.plan.raison };
      if (r.ferme) for (const pid of posters) await noterFinKill(supabase, pid);
      await noter(l, {
        statut: r.ferme || info.plan.decision === "deja_ferme" ? "kille_ferme" : "kille",
        resultat: texteKill({ desactive: true, contrat: l.contrat_id, plan: info.plan, ferme: r.ferme, rendu: r.rendu, erreur: r.erreur, case_cochee: true }),
        fait_at: maintenant(),
        fait_par: par,
      });
      continue;
    }

    // Libérer : jalon relu par son numéro (ou le seul financé, pour Grok), marqué avant l'appel, jamais deux fois.
    let jalonLibere = l.statut === "libere" ? l.jalon_libere : null;
    if (!jalonLibere) {
      if (l.envoi_at) {
        resultats.push({ id: l.id, posteur: l.posteur, statut: l.statut, resultat: "déjà tenté : à vérifier à la main sur Upwork" });
        continue;
      }
      const lu = await relireJalons(supabase, par, l.contrat_id, tenant, "plan_paie_relire");
      if (!lu.jalons) {
        await noter(l, { statut: "erreur", resultat: `jalons illisibles : ${lu.erreur}` });
        continue;
      }
      const c = ciblePlan(l, lu.jalons);
      if (!c.ok) {
        await noter(l, { statut: c.etat === "deja_paye" ? "deja_paye" : "a_faire", resultat: c.raison });
        continue;
      }
      const { data: marque } = await supabase.from("paie_plan_lignes").update({ envoi_at: maintenant(), statut: "en_cours", jalon_libere: c.jalon.id })
        .eq("id", l.id).is("envoi_at", null).select("id");
      if (!marque?.length) {
        resultats.push({ id: l.id, posteur: l.posteur, resultat: "déjà en cours" });
        continue;
      }
      const montant = c.jalon.depot as number;
      const ap = await ecrire(supabase, {
        par, action: "plan_paie_liberer", query: MUTATION_APPROUVER, tenant, contrat: l.contrat_id, montant,
        variables: { input: { id: c.jalon.id, paidAmount: centimes(montant), paymentComment: c.jalon.nom || "Weekly posting" } },
      });
      if (ap.erreur || !ap.data?.approveMilestone) {
        await noter(l, { statut: "erreur", resultat: `approbation : ${ap.erreur ?? "réponse vide"}` });
        continue;
      }
      const apres = await relireJalons(supabase, par, l.contrat_id, tenant, "plan_paie_confirmer");
      if (!jalonPaye(apres.jalons, c.jalon.id)) {
        await noter(l, { statut: "erreur", resultat: "approuvé, mais pas encore lu « payé » chez Upwork : à vérifier", montant });
        continue;
      }
      jalonLibere = c.jalon.id;
      const pids = await fichesDuContrat(supabase, l.contrat_id);
      if (pids.length) {
        await supabase.from("paie_semaines").update({ paye_at: maintenant(), paye_par: par }).in("poster_id", pids).eq("semaine", l.semaine).is("paye_at", null);
      }
      await noter(l, { statut: "libere", resultat: `jalon #${c.jalon.id} (${c.jalon.nom}) libéré : ${montant} $`, montant, fait_at: maintenant(), fait_par: par });
    }
    // Fermer seulement après le paiement confirmé, et jamais un contrat que Max garde ouvert (Paganelli, Galacz).
    if (l.fermer && !l.jamais_fermer && jalonLibere) {
      const fe = await ecrire(supabase, {
        par, action: "plan_paie_fermer", query: MUTATION_FERMER_CONTRAT, tenant, contrat: l.contrat_id,
        variables: { contractId: l.contrat_id, input: { reasonRef: await raisonFin(supabase) } },
      });
      const ok = !fe.erreur && fe.data?.endContractByClient?.success === true;
      if (ok) for (const pid of await fichesDuContrat(supabase, l.contrat_id)) await noterFinKill(supabase, pid);
      await noter(l, {
        statut: ok ? "ferme" : "libere",
        resultat: ok ? `jalon #${jalonLibere} libéré puis contrat ${l.contrat_id} fermé` : `libéré ; fermeture : ${fe.erreur ?? "non confirmée par Upwork"}`,
      });
    }
  }
  return { ok: true, plan, faits: resultats.length, resultats };
}

/**
 * 0564 : « Tout envoyer » (carte « Bonus de lundi », Weekly decisions). Seulement
 * au clic de Max : les lignes « à valider » du lundi, par bonus Upwork
 * (sendCustomPayment) sur le contrat du posteur, depuis le compte de Max, VIk
 * Studios seulement, jamais avant le test validé. Chaque ligne est marquée avant
 * l'envoi : jamais de second essai à l'aveugle. Un échec reste sur la ligne.
 */
async function bonusEnvoyer(supabase: Supabase, par: string, lundi: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lundi)) return { ok: false, error: "lundi requis" };
  const { data: tests } = await supabase.from("upwork_bonus_tests").select("id").eq("statut", "envoye").not("valide_at", "is", null).limit(1);
  if (!tests?.length) return { ok: false, error: "test du bonus pas encore validé : rien ne part" };
  const expediteur = await verifierExpediteur(supabase);
  if (expediteur) return { ok: false, error: expediteur };
  const { data: lignes, error } = await supabase.from("bonus")
    .select("id, poster_id, recrue_id, type, montant, quantite, periode_fin, raison")
    // 0585 : les lignes « à payer via Ruul » restent pour le paiement Ruul de Max.
    .eq("lundi_bonus", lundi).eq("statut", "a_valider").eq("canal_paie", "upwork").is("envoi_at", null).gt("montant", 0).limit(60);
  if (error) return { ok: false, error: error.message };
  const resultats: Record<string, unknown>[] = [];
  for (const b of lignes ?? []) {
    const montant = Number(b.montant);
    const echec = async (erreur: string) => {
      await supabase.from("bonus").update({ erreur }).eq("id", b.id);
      resultats.push({ bonus: b.id, ok: false, erreur });
    };
    if (!(montant > 0 && montant <= 100)) { await echec(`montant ${montant} $ hors limites`); continue; }
    const { data: pr } = await supabase.from("profiles").select("upwork_contract_id").eq("id", b.poster_id).maybeSingle();
    const contrat = String(pr?.upwork_contract_id ?? "");
    if (!contrat) { await echec("pas de contrat Upwork relié"); continue; }
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
    if (uc?.organisation_id !== ORG_VIK) { await echec(`contrat ${contrat} hors VIk Studios`); continue; }
    let prenomFilleul: string | null = null;
    if (b.type === "parrainage" && b.recrue_id) {
      const { data: f } = await supabase.from("profiles").select("prenom").eq("id", b.recrue_id).maybeSingle();
      prenomFilleul = (f?.prenom as string | null) ?? null;
    }
    const comment = noteBonus({ type: String(b.type), quantite: b.quantite, periode_fin: b.periode_fin, raison: b.raison, prenom_filleul: prenomFilleul === null ? null : prenomPourNote(prenomFilleul) });
    // Marquée (validée par Max, envoi commencé) avant l'appel : jamais deux fois.
    const maintenant = new Date().toISOString();
    await supabase.from("bonus").update({ envoi_at: maintenant, valide_at: maintenant, valide_par: par }).eq("id", b.id);
    const r = await ecrire(supabase, {
      par, action: `bonus_${b.type}`, query: MUTATION_BONUS, tenant: ORG_VIK, contrat, montant, compte: COMPTE,
      variables: { input: { contractId: contrat, amount: montant, comment, notes: `bonus ${b.id}`, type: "BONUS" } },
    });
    if (r.erreur) { await echec(`Upwork : ${r.erreur}`); continue; }
    const invoice = (r.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
    await supabase.from("bonus").update({ statut: "paye", paye_at: new Date().toISOString(), paye_par: par, upwork_invoice: invoice, erreur: null }).eq("id", b.id);
    if (b.type === "parrainage") {
      // 0913 : annoncé seulement si l'ami est encore actif maintenant ; prénom propre.
      const ami = await annonceAmiActive(supabase, b.recrue_id as string | null);
      if (ami.annoncer) await messagePosteur(supabase, par, String(b.poster_id), texteAmiActif(prenomFilleul, montant), "parrainage");
    }
    resultats.push({ bonus: b.id, ok: true, invoice });
  }
  return { ok: true, payes: resultats.filter((x) => x.ok).length, echecs: resultats.filter((x) => !x.ok).length, resultats };
}

/**
 * 21/11 (Max) : les bonus qui partent seuls, par bonus Upwork (sendCustomPayment) sur le contrat du posteur, VIk Studios
 * seulement, jamais avant le test validé, jamais deux fois (marqué avant l'envoi). `lundiMax` : seulement les bonus de
 * ce lundi ou d'avant (la paie du lundi) ; null : tous (le questionnaire, dès qu'il est fini). Plafond : base de la
 * dernière semaine + bonus au-dessus de paie_plafond_ligne (60 $) → à vérifier, rien ne part.
 */
async function bonusAuto(supabase: Supabase, par: string | null, types: string[], lundiMax: string | null) {
  const { data: tests } = await supabase.from("upwork_bonus_tests").select("id").eq("statut", "envoye").not("valide_at", "is", null).limit(1);
  if (!tests?.length) return { ok: true, payes: 0, raison: "test du bonus pas encore validé : rien ne part" };
  const expediteur = await verifierExpediteur(supabase);
  if (expediteur) return { ok: false, error: expediteur };
  const r = await reglagesPaieApi(supabase);
  let req = supabase.from("bonus").select("id, poster_id, recrue_id, type, montant, quantite, periode_fin, raison, lundi_bonus")
    .in("type", types).in("statut", ["a_valider", "a_payer"]).eq("canal_paie", "upwork").is("envoi_at", null).gt("montant", 0).limit(60);
  if (lundiMax) req = req.lte("lundi_bonus", lundiMax);
  const { data: lignes, error } = await req;
  if (error) return { ok: false, error: error.message };
  const resultats: Record<string, unknown>[] = [];
  for (const b of lignes ?? []) {
    const montant = Number(b.montant);
    const echec = async (erreur: string, verifier = false) => {
      await supabase.from("bonus").update({ erreur, ...(verifier ? { a_verifier: true } : {}) }).eq("id", b.id);
      await aFaire(supabase, { cle: `bonus:${b.id}`, type: "paie", titre: `Bonus ${b.type} ${montant} $ pas envoyé`, detail: erreur, poster_id: b.poster_id });
      resultats.push({ bonus: b.id, ok: false, erreur });
    };
    if (!(montant > 0 && montant <= 50)) { await echec(`montant ${montant} $ hors limites`, true); continue; }
    const { data: base } = await supabase.from("paie_semaines").select("montant, montant_corrige").eq("poster_id", b.poster_id)
      .order("semaine", { ascending: false }).limit(1).maybeSingle();
    const baseSemaine = Number(base?.montant_corrige ?? base?.montant ?? 0);
    if (r.plafond_ligne > 0 && baseSemaine + montant > r.plafond_ligne + 0.009) {
      await echec(`base ${baseSemaine} $ + bonus ${montant} $ au-dessus du plafond (${r.plafond_ligne} $) : à vérifier`, true);
      continue;
    }
    const { data: pr } = await supabase.from("profiles").select("upwork_contract_id").eq("id", b.poster_id).maybeSingle();
    const contrat = String(pr?.upwork_contract_id ?? "");
    if (!contrat) { await echec("pas de contrat Upwork relié"); continue; }
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
    if (uc?.organisation_id !== ORG_VIK) { await echec(`contrat ${contrat} hors VIk Studios`); continue; }
    let prenomFilleul: string | null = null;
    if (b.type === "parrainage" && b.recrue_id) {
      const { data: f } = await supabase.from("profiles").select("prenom").eq("id", b.recrue_id).maybeSingle();
      prenomFilleul = (f?.prenom as string | null) ?? null;
    }
    const comment = noteBonus({ type: String(b.type), quantite: b.quantite, periode_fin: b.periode_fin, raison: b.raison, prenom_filleul: prenomFilleul });
    const maintenant = new Date().toISOString();
    await supabase.from("bonus").update({ envoi_at: maintenant, valide_at: maintenant, valide_par: par }).eq("id", b.id);
    const envoi = await ecrire(supabase, {
      par, action: `bonus_${b.type}`, query: MUTATION_BONUS, tenant: ORG_VIK, contrat, montant, compte: COMPTE,
      variables: { input: { contractId: contrat, amount: montant, comment, notes: `bonus ${b.id}`, type: "BONUS" } },
    });
    if (envoi.erreur) { await echec(`Upwork : ${envoi.erreur}`); continue; }
    const invoice = (envoi.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
    await supabase.from("bonus").update({ statut: "paye", paye_at: new Date().toISOString(), paye_par: par, upwork_invoice: invoice, erreur: null }).eq("id", b.id);
    resultats.push({ bonus: b.id, type: b.type, ok: true, invoice });
  }
  return { ok: true, payes: resultats.filter((x) => x.ok).length, echecs: resultats.filter((x) => !x.ok).length, resultats };
}

/** 0543 : le bonus classique (« Give bonus ») d'Upwork, sans milestone. */
const MUTATION_BONUS = `mutation Bonus($input: CustomPaymentInput!) { sendCustomPayment(input: $input) { invoiceId } }`;

/**
 * 0543 : le test de 1 $ préparé dans une carte décision. Rien ne part sans le
 * clic de Max (option 0), ni deux fois, ni hors de VIk Studios, ni d'un autre
 * compte que le sien. La réponse d'Upwork est gardée telle quelle.
 */
async function bonusTest(supabase: Supabase, par: string | null, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "id requis" };
  const { data: b } = await supabase.from("upwork_bonus_tests").select("*").eq("id", id).maybeSingle();
  if (!b) return { ok: false, error: "test introuvable" };
  if (b.statut !== "en_cours") return { ok: false, error: `test ${b.statut} : rien n'est envoyé` };
  const fin = async (statut: "envoye" | "erreur", reponse: unknown, erreur: string | null) => {
    await supabase.from("upwork_bonus_tests").update({ statut, reponse, erreur, envoye_at: new Date().toISOString() }).eq("id", id);
    const { data: p } = await supabase.from("problemes").select("journal").eq("id", b.probleme_id).maybeSingle();
    if (p) {
      await supabase.from("problemes").update({
        ferme_raison: statut === "envoye" ? `Test bonus 1 $ envoyé (réponse Upwork : ${JSON.stringify(reponse).slice(0, 300)})` : `Test bonus : erreur — ${erreur}`,
        journal: [...((p.journal as unknown[]) ?? []), { at: new Date().toISOString(), par: "upwork", action: "bonus_test_resultat", statut, reponse, erreur }],
      }).eq("id", b.probleme_id);
    }
    return { ok: statut === "envoye", statut, reponse, erreur };
  };
  const { data: carte } = await supabase.from("problemes").select("decision_choisie").eq("id", b.probleme_id).maybeSingle();
  if (carte?.decision_choisie !== 0) return await fin("erreur", null, "la carte n'a pas été validée (« Envoyer le test 1 $ »)");
  if (Number(b.montant) !== 1) return await fin("erreur", null, "montant différent de 1 $ : refusé");
  const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", b.contrat_id).maybeSingle();
  if (uc?.organisation_id !== ORG_VIK) return await fin("erreur", null, `contrat hors VIk Studios (org ${uc?.organisation_id ?? "inconnue"}) : refusé`);
  const expediteur = await verifierExpediteur(supabase);
  if (expediteur) return await fin("erreur", null, expediteur);
  const r = await ecrire(supabase, {
    par, action: "bonus_test", query: MUTATION_BONUS, tenant: ORG_VIK, contrat: String(b.contrat_id), montant: 1, compte: COMPTE,
    variables: { input: { contractId: String(b.contrat_id), amount: 1, comment: String(b.note), notes: String(b.note), type: "BONUS" } },
  });
  return await fin(r.erreur ? "erreur" : "envoye", r.data, r.erreur);
}

/**
 * 0913 (2/12) : « Your friend X is now active » ne part que si l'ami est encore actif au moment de l'envoi (un ami
 * dont le contrat a été terminé la veille ne l'est plus). Le bonus, lui, est payé comme avant.
 */
async function annonceAmiActive(supabase: Supabase, amiId: string | null): Promise<{ annoncer: boolean; raison: string | null }> {
  if (!amiId) return { annoncer: false, raison: "ami inconnu" };
  const { data, error } = await supabase.rpc("relances_bloquees", { p_poster: amiId });
  if (error) {
    // Avant la migration 0913 : au moins le profil actif.
    const { data: p } = await supabase.from("profiles").select("is_active").eq("id", amiId).maybeSingle();
    return p?.is_active ? { annoncer: true, raison: null } : { annoncer: false, raison: "ami désactivé (ou illisible)" };
  }
  return typeof data === "string" && data ? { annoncer: false, raison: `ami plus actif : ${data}` } : { annoncer: true, raison: null };
}

/**
 * « Send on Upwork » (page Pipeline, Relances) : le texte, dans la conversation
 * du contrat du posteur, une fois, puis noté dans `nudges` (canal upwork, à la
 * main) : il apparaît dans l'historique et compte comme une relance.
 */
async function messagePosteur(supabase: Supabase, par: string | null, posterId: string, texte: string, type: unknown) {
  if (!posterId || !texte.trim()) return { ok: false, error: "poster_id et texte requis" };
  const { data: p } = await supabase.from("profiles").select("upwork_contract_id").eq("id", posterId).maybeSingle();
  const contrat = p?.upwork_contract_id as string | undefined;
  if (!contrat) return { ok: false, error: "contrat Upwork non relié à ce posteur" };
  // 0684 : confirmation d'arrêt, paie ou message tapé à la main : permis malgré un STOP ; le reste non.
  const manuel = !!par && par !== "cron";
  // 0913 : une réponse du support (« support_reponse »…) n'est pas une relance : pas de garde relances_bloquees.
  const reponse = typeof type === "string" && type.includes("reponse");
  // 09/12 (Max, relance Calyra « pas connectés ») : {lien_mot_de_passe} devient un lien personnel neuf
  // (usage unique, 14 jours), créé à l'envoi ; sans lui, le garde-fou refuse le message.
  const lien = await avecLienMotDePasse(supabase, posterId, texte.trim(), OS_URL, `message_posteur:${String(type ?? "manuel")}`);
  if (lien.erreur) return { ok: false, error: lien.erreur };
  texte = lien.texte;
  const envoi = await envoyerMessage(supabase, par, contrat, texte.trim(), {
    ...(typeUpworkPermisMalgreStop(type, manuel) ? { malgreStop: String(type ?? "").includes("stop") ? "confirmation_arret" : type === "paie" ? "paie" : "manuel" } as const : {}),
    ...(reponse ? { reponse: true } : {}),
  });
  if (!envoi.ok) return envoi;
  await supabase.from("nudges").insert({
    poster_id: posterId,
    type: typeof type === "string" && type.trim() ? `${type.trim()}_upwork` : "manuel_upwork",
    canal: "upwork",
    texte: texte.trim(),
    cible: "manuel",
    envoye_par: par,
  });
  return envoi;
}

/**
 * Prompt 25 : Upwork bloque après un nombre de conversations par jour (« maximum
 * number of rooms … in one day », 50 le 29/10). Au plus `upwork_conversations_jour_max`
 * (45) conversations distinctes par jour (UTC) et par compte ; relances et nudges
 * s'arrêtent `upwork_reserve_prioritaire` (5) avant, pour la bienvenue, le Kill
 * et l'arrêt. Écrire à une conversation déjà écrite aujourd'hui ne compte pas.
 * Après l'erreur de limite d'Upwork : plus rien sur ce compte jusqu'au
 * lendemain. 10/11 : un message toutes les 2 secondes au plus.
 * 3/11 : le compte de Max seulement (_shared/upwork_comptes.ts ; Adrien ne sert
 * plus qu'à « Run now » sur un contrat de test). Rend le compte, ou l'erreur si
 * rien ne peut partir aujourd'hui.
 */
async function compteDuMessage(
  supabase: Supabase,
  contratId: string,
  prioritaire: boolean,
  exclure: string[] = [],
): Promise<{ compte: string; erreur: null } | { compte: null; erreur: string }> {
  const { data, error } = await supabase.rpc("upwork_budget_jour", { p_contrat: contratId });
  if (error) return { compte: null, erreur: `budget Upwork illisible : ${error.message}` };
  const b = data as { max: number; reserve: number; dernier_ms: number | null; comptes?: CompteDuJour[] };
  const choix = choisirCompte(b.comptes ?? [], { max: b.max, reserve: b.reserve, prioritaire, exclure });
  if (choix.compte === null) return { compte: null, erreur: choix.raison };
  // 10/11 : au moins 2 secondes entre deux messages Upwork (les 429 du 10/11).
  if (b.dernier_ms !== null && b.dernier_ms < ESPACEMENT_MESSAGES_MS) await new Promise((r) => setTimeout(r, ESPACEMENT_MESSAGES_MS - b.dernier_ms!));
  return { compte: choix.compte, erreur: null };
}

async function envoyerMessage(
  supabase: Supabase,
  par: string | null,
  contratId: string,
  texte: string,
  o: { prioritaire?: boolean; exclure?: string[]; forcer?: string; malgreStop?: MalgreStop; reponse?: boolean } = {},
): Promise<{ ok: boolean; error?: string; budget?: boolean; reporter?: boolean; story_id?: string; compte?: string; stop?: boolean }> {
  if (!contratId || !texte.trim()) return { ok: false, error: "contrat_id et texte requis" };
  // 0684 : un posteur qui a dit STOP ne reçoit plus rien sur Upwork, sauf les exceptions nommées.
  if (!o.malgreStop && await stopDuContrat(supabase, contratId)) return { ok: false, error: STOP_POSTEUR, stop: true };
  // 0797 : un posteur arrêté (liste « ne plus contacter ») : plus rien sur Upwork, sauf le message de fin.
  if (!permisApresArret(o.malgreStop) && await nePlusContacterContrat(supabase, contratId)) return { ok: false, error: NE_PLUS_CONTACTER, stop: true };
  // 0913 (2/12) : un envoi automatique (ni réponse, ni paie, ni confirmation d'arrêt, ni message à la main, ni message
  // de fin) ne part pas à un posteur désactivé, au contrat terminé, avec un STOP ouvert ou sans accès au dashboard.
  if (!o.malgreStop && !o.reponse) {
    const bloque = await relancesBloqueesContrat(supabase, contratId);
    if (bloque) return { ok: false, error: `${RELANCE_BLOQUEE} : ${bloque}`, stop: true };
  }
  // 1/11 : jamais de mot de passe sur Upwork, quel que soit le message.
  const refus = refusMotDePasseUpwork(texte);
  if (refus) return { ok: false, error: refus };
  // Run now (contrat de test) : le compte de secours, forcé ; sinon (3/11) le compte de Max seulement.
  const choix = o.forcer ? { compte: o.forcer, erreur: null } : await compteDuMessage(supabase, contratId, o.prioritaire !== false, o.exclure);
  if (choix.compte === null) return { ok: false, error: choix.erreur, budget: true };
  const compte = choix.compte;
  // 3/11 : garde-fou : un message part du compte principal seulement si c'est bien celui de Max.
  if (compte === COMPTE) {
    const mauvais = await verifierExpediteur(supabase);
    if (mauvais) return { ok: false, error: mauvais, compte };
  }
  const { data: c } = await supabase
    .from("upwork_contrats")
    .select("organisation_id")
    .eq("contrat_id", contratId)
    .maybeSingle();
  const tenant = (c?.organisation_id as string | undefined) ?? null;
  // La conversation se lit avec le compte de Max (propriétaire), sinon avec celui qui écrit.
  let salon = await lire(supabase, { par, action: "message_salon", query: REQUETE_SALON, variables: { id: contratId }, tenant });
  if (!salon.data?.contractRoom?.id && compte !== COMPTE) {
    salon = await lire(supabase, { par, action: "message_salon", query: REQUETE_SALON, variables: { id: contratId }, tenant, compte });
  }
  const roomId = salon.data?.contractRoom?.id as string | undefined;
  if (!roomId) return { ok: false, error: salon.erreur ?? "conversation du contrat introuvable" };
  const poster = () =>
    ecrire(supabase, { par, action: "message", query: MUTATION_MESSAGE, variables: { input: { roomId, message: texte } }, tenant, contrat: contratId, compte });
  let r = await poster();
  let storyId = r.data?.createRoomStoryV2?.id as string | undefined;
  if (storyId) return { ok: true, story_id: storyId, compte };
  // Prompt 25 MAJ : Adrien d'abord. Il n'a pas pu écrire : Max l'ajoute à la conversation et un seul
  // nouvel essai ; sinon (ou limite d'Upwork) Max prend le relais (une fois). Max plein : la HM.
  const relais = !o.forcer && !(o.exclure ?? []).includes(COMPTE);
  if (compte === COMPTE_SECOURS && r.erreur !== PAUSE) {
    let ajout: string | null = null;
    if (!estLimiteUpwork(r.erreur)) {
      ajout = await ajouterSecoursAuSalon(supabase, par, roomId, tenant, contratId);
      if (!ajout) {
        r = await poster();
        storyId = r.data?.createRoomStoryV2?.id as string | undefined;
        if (storyId) return { ok: true, story_id: storyId, compte };
      }
      await noter(supabase, {
        par, action: "message_secours_echec", contrat: contratId, compte,
        erreur: `compte de secours : ${r.erreur ?? "message non confirmé"}${ajout ? ` ; ajout à la conversation : ${ajout}` : ""}${relais ? " — relais par le compte principal" : ""}`,
      });
    }
    if (relais) return await envoyerMessage(supabase, par, contratId, texte, { ...o, exclure: [...(o.exclure ?? []), COMPTE_SECOURS] });
    return { ok: false, error: `compte de secours : ${r.erreur ?? "message non confirmé"}`, ...siBudget(r.erreur), compte };
  }
  return { ok: false, error: r.erreur ?? "message non confirmé par Upwork", ...siBudget(r.erreur), compte };
}

/**
 * 05/12 : « budget » n'apparaît dans la réponse que s'il est atteint. upwork_messages_file_passer lit la réponse en
 * texte (content ilike '%budget%') : un « "budget": false » y passait pour la limite du jour, et un refus définitif
 * (« You cannot modify a read-only room », contrat fermé) était remis en tête de file à chaque passage, bloquant tous
 * les messages derrière lui.
 */
function siBudget(erreur: string | null | undefined): { budget?: true } {
  return estLimiteUpwork(erreur) ? { budget: true } : {};
}

/** addUserToRoom (par le compte de Max, propriétaire) : Adrien entre dans la conversation. Rend l'erreur, ou null. */
async function ajouterSecoursAuSalon(supabase: Supabase, par: string | null, roomId: string, tenant: string | null, contratId: string): Promise<string | null> {
  const { data: conn } = await supabase.from("upwork_connexion").select("utilisateur").eq("compte", COMPTE_SECOURS).maybeSingle();
  const userId = (conn?.utilisateur as { id?: string } | null)?.id;
  if (!userId) return "id Upwork d'Adrien inconnu (Diagnostic du compte de secours)";
  if (!tenant) return "organisation du contrat inconnue";
  const r = await ecrire(supabase, {
    par,
    action: "message_ajout_secours",
    query: MUTATION_AJOUT_SALON,
    variables: { roomId, users: [{ userId, organizationId: tenant, role: "participant" }] },
    tenant,
    contrat: contratId,
  });
  return r.data?.addUserToRoom === true ? null : r.erreur ?? "ajout non confirmé par Upwork";
}

const MUTATION_AJOUT_SALON = `mutation AjoutSalon($roomId: ID!, $users: [RoomUserInput!]!) { addUserToRoom(roomId: $roomId, roomUsers: $users) }`;

// ---------------------------------------------------------------------------
// Système du 2 nov., partie A : l'accueil automatique
// ---------------------------------------------------------------------------


/** 0470 : un pays absent de la liste des offres ne remplace pas celui lu sur le profil du freelance. */
function sansPaysVide<T extends { freelancer_pays: string | null }>(c: T): Omit<T, "freelancer_pays"> | T {
  if (c.freelancer_pays) return c;
  const { freelancer_pays: _vide, ...reste } = c;
  return reste;
}

/** 0470 : « Lives in Lithuania, job post Croatia ». */
function ecartPays(e: { vit: string; annonce: string } | undefined): string | null {
  if (!e) return null;
  const nom = (c: string) => {
    try {
      return new Intl.DisplayNames(["en"], { type: "region" }).of(c) ?? c;
    } catch {
      return c;
    }
  };
  return `Lives in ${nom(e.vit)}, job post ${nom(e.annonce)}`;
}

interface Localisation {
  pays: string | null;
  pays_brut: string | null;
  ville: string | null;
  requete: string | null;
  essais: { requete: string; erreur: string | null; pays: string | null }[];
}

/**
 * 0470 : où vit le freelance (lecture seule), avec l'id freelancer du contrat.
 * Les requêtes de REQUETES_LOCALISATION, dans l'ordre ; la première qui rend un
 * pays gagne. Rien n'est écrit sur Upwork.
 */
async function lireLocalisation(
  supabase: Supabase,
  par: string | null,
  o: { contrat: string; freelancer: string | null; tenant: string | null },
): Promise<Localisation> {
  const essais: Localisation["essais"] = [];
  for (const q of REQUETES_LOCALISATION) {
    const id = q.variable === "contrat" ? o.contrat : o.freelancer;
    if (!id) {
      essais.push({ requete: q.nom, erreur: "id freelancer inconnu", pays: null });
      continue;
    }
    const r = await lire(supabase, { par, action: "freelance_localisation", query: q.query, variables: { id }, tenant: o.tenant });
    const l = r.data ? q.lire(r.data) : { pays: null, ville: null };
    const code = codePays(l.pays);
    essais.push({ requete: q.nom, erreur: r.erreur ?? (l.pays ? null : "aucun pays dans la réponse"), pays: code ?? l.pays });
    if (code) return { pays: code, pays_brut: l.pays, ville: l.ville, requete: q.nom, essais };
  }
  return { pays: null, pays_brut: null, ville: null, requete: null, essais };
}

/** 0470 : les HM de l'OS (actives), pour relier la HM du contrat par son nom Upwork. */
async function hmsDeLOs(supabase: Supabase): Promise<{ id: string; prenom: string | null; nom: string | null }[]> {
  const { data: roles } = await supabase.from("user_roles").select("user_id").in("role", ["hiring_manager", "head_of_ops"]);
  const ids = (roles ?? []).map((r) => String(r.user_id));
  if (ids.length === 0) return [];
  const { data } = await supabase.from("profiles").select("id, prenom, nom, is_active").in("id", ids).eq("is_active", true);
  return (data ?? []).filter((p) => normaliserNom(p.prenom) !== "ruul").map((p) => ({ id: String(p.id), prenom: p.prenom, nom: p.nom }));
}

/**
 * 12/11 (Max) : ce qu'il faut à la règle « HM inconnue » : les HM (rôle hiring_manager,
 * actives, hors RUUL) avec leurs pays (hm_pays), leurs langues et leurs posteurs actifs ;
 * les pays fermés au recrutement (parrainage_pays) ; la langue d'un pays.
 */
async function contexteRegle(
  supabase: Supabase,
  languesPays: { pays: string | null; langue: string | null }[],
): Promise<Pick<InfosApi, "hms_regle" | "pays_fermes" | "langue_de">> {
  const [{ data: roles }, { data: zones }, { data: fermes }, actifs] = await Promise.all([
    supabase.from("user_roles").select("user_id").eq("role", "hiring_manager"),
    supabase.from("hm_pays").select("pays, hm_id").not("hm_id", "is", null),
    supabase.from("parrainage_pays").select("pays").eq("recrutement_ouvert", false),
    // 29/11 : paginée, plus de 1000 posteurs actifs avec une HM (plafond PostgREST).
    lireTout<{ id: string; manager_id: string | null }>(
      "Posteurs actifs par HM",
      (curseur, taille) => {
        let q = supabase.from("profiles").select("id, manager_id").eq("is_active", true).not("manager_id", "is", null);
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id", { ascending: true }).limit(taille);
      },
      { ancre: (p) => p.id },
    ),
  ]);
  const ids = (roles ?? []).map((r) => String(r.user_id));
  const { data: profils } = ids.length
    ? await supabase.from("profiles").select("id, prenom, langues").in("id", ids).eq("is_active", true)
    : { data: [] };
  const charge = new Map<string, number>();
  for (const a of actifs ?? []) charge.set(String(a.manager_id), (charge.get(String(a.manager_id)) ?? 0) + 1);
  const hms_regle: HmRegle[] = (profils ?? [])
    .filter((p) => normaliserNom(p.prenom) !== "ruul")
    .map((p) => ({
      id: String(p.id),
      langues: ((p.langues ?? []) as string[]).map(String),
      pays: (zones ?? []).filter((z) => String(z.hm_id) === String(p.id)).map((z) => String(z.pays)),
      actifs: charge.get(String(p.id)) ?? 0,
    }));
  return {
    hms_regle,
    pays_fermes: (fermes ?? []).map((f) => String(f.pays)),
    langue_de: (pays: string) => langueDePays(pays, languesPays) ?? LANGUE_DU_PAYS[pays] ?? null,
  };
}

/** 0470 : la HM de l'OS du contrat : hiringManager, sinon supervisor ; une correspondance notée à la main (hm_upwork) d'abord. */
function hmDuContrat(
  d: { hm_upwork_id: string | null; hm_upwork_nom?: string | null; superviseur_upwork_id?: string | null; superviseur_upwork_nom?: string | null },
  hms: { id: string; prenom: string | null; nom: string | null }[],
  notees: Map<string, string>,
): { hm_id: string | null; hm_nom: string | null } {
  for (const [id, nom] of [[d.hm_upwork_id, d.hm_upwork_nom], [d.superviseur_upwork_id, d.superviseur_upwork_nom]] as const) {
    const trouve = (id && notees.get(id)) || hmDeNomUpwork(nom, hms);
    if (trouve) return { hm_id: trouve, hm_nom: nom ?? null };
  }
  return { hm_id: null, hm_nom: d.hm_upwork_nom ?? d.superviseur_upwork_nom ?? null };
}

/**
 * 0470 : ce que l'API dit d'un contrat à accueillir : la HM (hiringManager /
 * supervisor, avec leurs noms) et le pays du freelance. Lu une fois par
 * contrat (accueils.freelance_lu_at), ou à nouveau sur demande (forcer).
 */
async function lireInfosContrat(
  supabase: Supabase,
  par: string | null,
  c: { contrat_id: string; organisation_id: string | null },
  // deno-lint-ignore no-explicit-any
  connu: any | null,
  forcer: boolean,
): Promise<{ details: DetailsContrat | null; loc: Localisation | null; erreur: string | null }> {
  if (connu?.freelance_lu_at && !forcer) return { details: null, loc: null, erreur: null };
  const lu = await lire(supabase, {
    par, action: "accueil_contrat", query: REQUETE_DETAILS_CONTRAT, variables: { id: c.contrat_id }, tenant: c.organisation_id,
  });
  const details = lireDetailsContrat(lu.data?.contractDetails);
  if (!details) return { details: null, loc: null, erreur: lu.erreur ?? "contrat illisible" };
  const { data: uc } = await supabase.from("upwork_contrats").select("freelancer_id").eq("contrat_id", c.contrat_id).limit(1).maybeSingle();
  const loc = await lireLocalisation(supabase, par, {
    contrat: c.contrat_id, freelancer: details.freelancer_id ?? (uc?.freelancer_id as string | null) ?? null, tenant: c.organisation_id,
  });
  if (loc.pays) {
    await supabase.from("upwork_contrats").update({ freelancer_pays: loc.pays, freelancer_ville: loc.ville }).eq("contrat_id", c.contrat_id);
  }
  return { details, loc, erreur: null };
}

/** Les champs 0470 d'un accueil, depuis ce qui vient d'être lu (ou ce qui était noté). */
function champsInfos(
  details: DetailsContrat | null,
  loc: Localisation | null,
): Record<string, unknown> {
  if (!details || !loc) return {};
  return {
    hm_upwork_nom: details.hm_upwork_nom ?? null,
    superviseur_upwork_id: details.superviseur_upwork_id ?? null,
    superviseur_upwork_nom: details.superviseur_upwork_nom ?? null,
    freelance_pays: loc.pays,
    freelance_ville: loc.ville,
    freelance_requete: loc.requete ?? `aucune : ${loc.essais.map((e) => `${e.requete} (${e.erreur ?? "?"})`).join(" ; ")}`.slice(0, 500),
    freelance_lu_at: new Date().toISOString(),
  };
}

async function accueillir(supabase: Supabase, par: string | null) {
  const { data: regl } = await supabase
    .from("reglages")
    .select("cle, valeur")
    .in("cle", ["accueil_auto", "accueil_contrats_depuis", "accueil_mk_depuis", "accueil_message_texte", "slack_lien_invitation"]);
  const v = Object.fromEntries((regl ?? []).map((r) => [r.cle as string, r.valeur]));
  // Prompt 25 MAJ : plus de mode Approve (un ancien « approve » se lit comme test).
  const mode = lireModeAuto(v.accueil_auto);

  // 1. Les contrats actifs, relus (lecture seule) ; chaque posteur sans
  // contrat est relié au sien (0409), toujours, même en test ou sur off.
  const lecture = await lireContrats(supabase, par);
  const { data: relies, error: errRelier } = await supabase.rpc("contrats_relier");
  const reliage = { relies: (relies ?? []).length, erreur_relier: errRelier?.message ?? null };
  // 31/10 : le pays des nouvelles recrues est vérifié même sur off (lieu du freelance, 10 contrats par passage).
  const localisation = await localiserRecrues(supabase, par).catch((e) => ({ lus: 0, erreur: messageErreur(e) }));
  if (mode === "off") return { ok: true, mode, ignore: "accueil_auto = off", ...reliage, localisation };
  // Prompt 22 : en pause, ni posteur créé ni bienvenue envoyée ; repris au passage suivant.
  if (await automationEnPause(supabase)) {
    await noterBloquee(supabase, { fonction: "upwork", action: "accueil" });
    return { ok: true, mode, ignore: PAUSE, ...reliage };
  }
  const depuis = typeof v.accueil_contrats_depuis === "string" ? v.accueil_contrats_depuis : null;
  if (!depuis) return { ok: false, error: "accueil_contrats_depuis absent" };
  const modele = typeof v.accueil_message_texte === "string" ? v.accueil_message_texte : "";
  // Prompt 21, C8 : un seul lien Slack, le réglage slack_lien_invitation (plus de lien écrit en dur).
  const slack = typeof v.slack_lien_invitation === "string" ? v.slack_lien_invitation.trim() : "";
  // 1/11 : sur On, les recrues créées sans welcome (accueil_auto était sur Off) le reçoivent d'abord.
  const enAttente = mode === "on" ? await envoyerBienvenuesEnAttente(supabase, par, modele, slack) : null;

  const { data: nouveauxVik, error } = await supabase
    .from("upwork_contrats")
    .select("contrat_id, organisation_id, offre_id, debut_at")
    .eq("actif", true)
    .in("organisation_id", [...ORGS_OS])
    .not("contrat_id", "is", null)
    .gte("debut_at", depuis);
  if (error) throw error;
  // 09/12 (Max) : les NOUVEAUX contrats Maximilien Kender (Calyra) reçoivent l'accueil comme ceux de VIk Studios
  // (posteur créé, bienvenue Upwork). Seulement ceux qui commencent après accueil_mk_depuis : les créateurs Calyra
  // déjà en place ne reçoivent rien. Sans ce réglage, rien sur Maximilien Kender.
  // 09/12 : seulement les contrats à prix fixe (un contrat MK à l'heure est une HM, jamais un posteur) : accueilOs.
  const depuisMk = lireMkDepuis(v.accueil_mk_depuis);
  const { data: nouveauxMk, error: errMk } = depuisMk
    ? await supabase
      .from("upwork_contrats")
      .select("contrat_id, organisation_id, offre_id, debut_at, type")
      .eq("actif", true)
      .eq("organisation_id", ORG_MK)
      .not("contrat_id", "is", null)
      .gte("debut_at", depuisMk)
    : { data: [], error: null };
  if (errMk) throw errMk;
  const nouveaux = [
    ...(nouveauxVik ?? []),
    ...(nouveauxMk ?? []).filter((c) => accueilOs(c, depuisMk)).map(({ type: _type, ...c }) => c),
  ];
  const ids = (nouveaux ?? []).map((c) => String(c.contrat_id));
  const { data: connus } = ids.length
    ? await supabase.from("accueils").select("*").in("contrat_id", ids)
    : { data: [] };
  const connuDe = new Map((connus ?? []).map((a) => [String(a.contrat_id), a]));
  // 24/11 : plus de 1000 profils et comptes : lus par pages (le plafond PostgREST cassait chaque passage).
  const [profils, comptesPays, hms, { data: hmNotees }] = await Promise.all([
    lireTout<{ id: string; prenom: string | null; nom: string | null; is_active: boolean; upwork_contract_id: string | null; canal_paie: string | null }>(
      "accueil : profils",
      (curseur, taille) => {
        let q = supabase.from("profiles").select("id, prenom, nom, is_active, upwork_contract_id, canal_paie");
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id", { ascending: true }).limit(taille);
      },
      { ancre: (l) => l.id },
    ),
    lireTout<{ id: string; poster_id: string; pays: string | null; langue: string | null }>(
      "accueil : comptes avec pays",
      (curseur, taille) => {
        let q = supabase.from("comptes").select("id, poster_id, pays, langue").not("pays", "is", null);
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id", { ascending: true }).limit(taille);
      },
      { ancre: (l) => l.id },
    ),
    hmsDeLOs(supabase),
    supabase.from("hm_upwork").select("upwork_id, hm_id").not("hm_id", "is", null),
  ]);
  const notees = new Map((hmNotees ?? []).map((h) => [String(h.upwork_id), String(h.hm_id)]));
  const languesPays = (comptesPays ?? []).map((c) => ({ pays: c.pays as string | null, langue: c.langue as string | null }));
  // 0470 : au plus 30 contrats relus à l'API par passage (HM et pays du freelance), les autres au suivant.
  let lecturesApi = 0;
  const paysDe = new Map((comptesPays ?? []).map((c) => [String(c.poster_id), String(c.pays)]));
  const posteurs: PosteurExistant[] = (profils ?? []).map((p) => ({
    id: p.id, prenom: p.prenom, nom: p.nom, is_active: p.is_active, upwork_contract_id: p.upwork_contract_id,
    pays: paysDe.get(p.id) ?? null, canal_paie: p.canal_paie ?? null,
  }));
  // 12/11 (Max) : plus rien à relier à la main quand la HM du contrat n'est pas une HM de l'OS.
  const regle = await contexteRegle(supabase, languesPays);

  // Prompt 25 v4 (0440) : sur un contrat de test, la bienvenue part pour de vrai même sur Test ou Approve.
  const { data: tests } = await supabase.from("contrats_test").select("contrat_id, poster_id").is("retire_at", null);
  const testDe = new Map((tests ?? []).map((x) => [String(x.contrat_id), (x.poster_id as string | null) ?? null]));

  const bilan = { mode, contrats: lecture.organisations, ...reliage, nouveaux: ids.length, crees: 0, simules: 0, a_relier: 0, doublons: 0, erreurs: [] as string[] };
  for (const c of nouveaux ?? []) {
    const contratId = String(c.contrat_id);
    const test = testDe.has(contratId);
    // Le posteur TEST de ce contrat existe déjà (Overview → Test contracts) : rien à créer.
    if (test && testDe.get(contratId)) continue;
    const connu = connuDe.get(contratId);
    // 1/11 (0493) : classé (autre activité, contrat de HM) : jamais repris, ni profil ni welcome.
    if (connu?.classement) continue;
    // Déjà traité : jamais repris (créé, envoi en cours ou fait, doublon, erreur). Sauf (prompt 25, 16) :
    // une recrue déjà créée par la HM, notée « doublon » avant le passage sur On, sans bienvenue :
    // sur On, la bienvenue part quand même (accueillirExistant).
    if (connu && ["cree", "envoi", "envoye", "doublon", "erreur"].includes(connu.statut) && !bienvenueARattraper(connu, mode)) continue;
    // À relier : le plan est refait à chaque passage (sans appel à Upwork) ; si
    // l'annonce a reçu son pays depuis, le contrat est accueilli.

    // 0470 : la HM du contrat (hiringManager / supervisor) et le pays du freelance, lus une fois.
    if (!connu?.freelance_lu_at && lecturesApi >= 30) continue;
    if (!connu?.freelance_lu_at) lecturesApi++;
    const infos = await lireInfosContrat(supabase, par, { contrat_id: contratId, organisation_id: c.organisation_id }, connu ?? null, false);
    if (infos.erreur) {
      bilan.erreurs.push(`${contratId} : ${infos.erreur}`);
      // Déjà connu : le plan est refait avec ce qui est noté (relu au passage suivant).
      if (!connu) continue;
    }
    const lu0470 = champsInfos(infos.details, infos.loc);
    const details: DetailsContrat = infos.details
      ? { ...infos.details, prenom: infos.details.prenom ?? connu?.prenom ?? null, nom: infos.details.nom ?? connu?.nom ?? null }
      : {
        contrat_id: contratId, offre_id: connu.offre_id, job_id: connu.job_id, job_titre: connu.job_titre,
        prenom: connu.prenom, nom: connu.nom, debut_at: connu.debut_at, hm_upwork_id: connu.hm_upwork_id, statut: null,
        hm_upwork_nom: connu.hm_upwork_nom, superviseur_upwork_id: connu.superviseur_upwork_id, superviseur_upwork_nom: connu.superviseur_upwork_nom,
      };
    const freelancePays = (lu0470.freelance_pays as string | null | undefined) ?? connu?.freelance_pays ?? null;
    const hmContrat = hmDuContrat(details, hms, notees);
    const api: InfosApi = {
      freelance_pays: freelancePays,
      freelance_langue: langueDePays(freelancePays, languesPays) ?? (freelancePays ? LANGUE_DU_PAYS[freelancePays] ?? null : null),
      hm_id: hmContrat.hm_id,
      hm_nom: hmContrat.hm_nom,
      ...regle,
    };
    // L'annonce : vue pour la 1re fois → notée, pays à dire.
    let annonce: Annonce | null = null;
    let errAnnonce: string | null = null;
    if (details.job_id) {
      const { data: a, error: errLu } = await supabase.from("annonces_pays").select("job_id, pays, langue, hm_id, tarif, generique").eq("job_id", details.job_id).maybeSingle();
      if (a) annonce = { ...a, tarif: a.tarif === null ? null : Number(a.tarif) } as Annonce;
      else {
        const { error: errIns } = await supabase.from("annonces_pays").upsert(
          { job_id: details.job_id, titre: details.job_titre },
          { onConflict: "job_id", ignoreDuplicates: true },
        );
        errAnnonce = errLu?.message ?? errIns?.message ?? null;
        if (errAnnonce) bilan.erreurs.push(`annonce ${details.job_id} : ${errAnnonce}`);
      }
    }
    const plan = planAccueil(
      details,
      annonce,
      connu ? { statut: connu.statut, pays: connu.pays, langue: connu.langue, hm_id: connu.hm_id, relie_at: connu.relie_at } : null,
      posteurs,
      api,
    );
    if (errAnnonce && plan.raison) plan.raison = `${plan.raison} (annonce non notée : ${errAnnonce})`;
    // La HM choisie par la règle a une recrue de plus pour le contrat suivant de ce passage.
    if (plan.statut === "a_creer" && plan.hm_id && !hmContrat.hm_id) {
      const h = regle.hms_regle?.find((x) => x.id === plan.hm_id);
      if (h) h.actifs++;
    }
    const base = {
      contrat_id: contratId, organisation_id: c.organisation_id, offre_id: details.offre_id ?? c.offre_id, job_id: details.job_id,
      job_titre: details.job_titre, prenom: details.prenom, nom: details.nom, debut_at: details.debut_at ?? c.debut_at,
      hm_upwork_id: details.hm_upwork_id, pays: plan.pays, langue: plan.langue, hm_id: plan.hm_id, tarif: plan.tarif,
      ...lu0470, pays_source: plan.source ?? null, ecart_pays: ecartPays(plan.ecart),
      updated_at: new Date().toISOString(),
    };
    if (plan.statut === "doublon") {
      // Prompt 25 MAJ : la recrue déjà créée par la HM. Jamais un 2e profil : le contrat est relié au sien
      // et la bienvenue part quand même (un message en double n'est pas grave).
      if (plan.poster_id && (mode === "on" || test)) {
        // 1/11 : créée par la HM et déjà connectée (logins donnés par la HM) : relié, pas de welcome en double.
        if (!test && await dejaConnecte(supabase, plan.poster_id)) {
          await supabase.from("accueils").upsert({ ...base, statut: "doublon", poster_id: plan.poster_id, raison: RAISON_DEJA_CONNECTE });
          bilan.doublons++;
          continue;
        }
        const r = await accueillirExistant(supabase, par, base, plan.poster_id, modele, slack);
        if (r.erreur) bilan.erreurs.push(`${contratId} : ${r.erreur}`);
        else bilan.crees++;
        continue;
      }
      await supabase.from("accueils").upsert({ ...base, statut: "doublon", raison: plan.raison });
      bilan.doublons++;
      continue;
    }
    if (plan.statut === "a_relier") {
      await supabase.from("accueils").upsert({ ...base, statut: "a_relier", raison: plan.raison });
      bilan.a_relier++;
      continue;
    }
    // Prompt 25 MAJ, point 3 : acceptée au plus tard le samedi à 23 h 59, heure de Paris (pour tout le monde).
    const { data: lundi } = await supabase.rpc("cohorte_lundi_de_pays", {
      p_at: new Date(base.debut_at ?? Date.now()).toISOString(),
      p_pays: null,
    });
    const cohorte = String(lundi ?? "");
    if (test) {
      // Un contrat de test : le posteur s'appelle « TEST {prénom} ».
      base.prenom = `TEST ${(base.prenom ?? "").trim()}`.trim();
    }
    if (mode === "test" && !test) {
      // Test : le plan et le message, sans rien créer ni envoyer.
      await supabase.from("accueils").upsert({
        ...base, statut: "simule", raison: "test : rien n'est créé ni envoyé", cohorte_lundi: cohorte || null,
        message_texte: messageAccueil(modele, {
          prenom: details.prenom, url: OS_URL, email: "(login créé à la création)", lien_mot_de_passe: LIEN_APERCU,
          slack, cohorte_lundi: cohorte, handle: "(@ généré à la création)", niche: "(niche du label, choisie à la création)",
        }),
      });
      bilan.simules++;
      continue;
    }
    // On : la ligne d'abord (« envoi »), pour qu'un 2e passage ne recrée rien.
    const { error: errVerrou } = await supabase.from("accueils").upsert({ ...base, statut: "envoi", raison: "création en cours", cohorte_lundi: cohorte || null });
    if (errVerrou) {
      bilan.erreurs.push(`${contratId} : ${errVerrou.message}`);
      continue;
    }
    const resultat = await creerEtAccueillir(supabase, par, { ...base, cohorte_lundi: cohorte }, modele, slack);
    if (resultat.erreur) bilan.erreurs.push(`${contratId} : ${resultat.erreur}`);
    else bilan.crees++;
    if (test) {
      const { data: a } = await supabase.from("accueils").select("poster_id").eq("contrat_id", contratId).maybeSingle();
      if (a?.poster_id) await supabase.from("contrats_test").update({ poster_id: a.poster_id }).eq("contrat_id", contratId);
    }
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, ...(enAttente ? { bienvenues_en_attente: enAttente } : {}) };
}

/**
 * 0470 : « Show the country found » : pour les contrats à relier (ou ceux
 * donnés), relit à l'API la HM du contrat et le pays du freelance, les note
 * dans accueils et upwork_contrats.freelancer_pays, et dit ce que l'OS ferait.
 * Ne crée aucun posteur et n'envoie rien.
 */
/**
 * 31/10 : où vit chaque nouvelle recrue (Onboarding posters → « Country to
 * check »). Les contrats « en lecture » (onboarding_pays), au plus `max` par
 * passage, chacun une fois toutes les 12 h au plus. Lecture seule chez Upwork.
 */
async function localiserRecrues(supabase: Supabase, par: string | null, max = 10) {
  const { data, error } = await supabase.rpc("onboarding_pays");
  if (error) return { lus: 0, erreur: error.message };
  const candidats = [...new Set(((data ?? []) as { verdict: string; contrat_id: string | null }[])
    .filter((r) => r.verdict === "en_lecture" && r.contrat_id).map((r) => String(r.contrat_id)))];
  if (!candidats.length) return { lus: 0 };
  const { data: essais } = await supabase.from("localisations_essais").select("contrat_id, essaye_at").in("contrat_id", candidats);
  const recents = new Set((essais ?? []).filter((e) => Date.now() - new Date(String(e.essaye_at)).getTime() < 12 * 3600_000).map((e) => String(e.contrat_id)));
  const lot = candidats.filter((c) => !recents.has(c)).slice(0, max);
  if (!lot.length) return { lus: 0 };
  await jetonValide(supabase, par);
  const { data: orgs } = await supabase.from("upwork_contrats").select("contrat_id, organisation_id").in("contrat_id", lot);
  const orgDe = new Map((orgs ?? []).map((o) => [String(o.contrat_id), (o.organisation_id as string | null) ?? null]));
  let trouves = 0;
  for (const contrat of lot) {
    const infos = await lireInfosContrat(supabase, par, { contrat_id: contrat, organisation_id: orgDe.get(contrat) ?? null }, null, true);
    const pays = infos.loc?.pays ?? null;
    if (pays) trouves++;
    await supabase.from("localisations_essais").upsert({
      contrat_id: contrat, essaye_at: new Date().toISOString(), resultat: pays ?? infos.erreur ?? "lieu illisible",
    });
    if (pays) {
      await supabase.from("accueils").update({ freelance_pays: pays, freelance_ville: infos.loc?.ville ?? null, freelance_lu_at: new Date().toISOString() })
        .eq("contrat_id", contrat);
    }
  }
  return { lus: lot.length, trouves, restants: candidats.length - lot.length };
}

async function localiserAccueils(supabase: Supabase, par: string | null, contrats: string[] | null) {
  // 0493 : jamais un contrat classé (autre activité, contrat de HM) : aucune lecture à l'API pour lui.
  let q = supabase.from("accueils").select("*").is("classement", null);
  q = contrats?.length ? q.in("contrat_id", contrats) : q.in("statut", ["a_relier", "simule", "a_creer"]);
  const { data: lignes, error } = await q;
  if (error) throw error;
  const [hms, { data: hmNotees }, { data: comptes }, { data: profils }, { data: orgs }] = await Promise.all([
    hmsDeLOs(supabase),
    supabase.from("hm_upwork").select("upwork_id, hm_id").not("hm_id", "is", null),
    supabase.from("comptes").select("poster_id, pays, langue").not("pays", "is", null),
    supabase.from("profiles").select("id, prenom, nom, is_active, upwork_contract_id, canal_paie"),
    supabase.from("upwork_contrats").select("contrat_id, organisation_id, organisation_nom").in("contrat_id", (lignes ?? []).map((l) => l.contrat_id)),
  ]);
  const notees = new Map((hmNotees ?? []).map((h) => [String(h.upwork_id), String(h.hm_id)]));
  const languesPays = (comptes ?? []).map((c) => ({ pays: c.pays as string | null, langue: c.langue as string | null }));
  const paysDe = new Map((comptes ?? []).map((c) => [String(c.poster_id), String(c.pays)]));
  const posteurs: PosteurExistant[] = (profils ?? []).map((p) => ({
    id: p.id, prenom: p.prenom, nom: p.nom, is_active: p.is_active, upwork_contract_id: p.upwork_contract_id, pays: paysDe.get(p.id) ?? null,
    canal_paie: p.canal_paie ?? null,
  }));
  const regle = await contexteRegle(supabase, languesPays);
  const orgDe = new Map((orgs ?? []).map((o) => [String(o.contrat_id), o]));
  const nomHm = new Map(hms.map((h) => [h.id, [h.prenom, h.nom].filter(Boolean).join(" ")]));
  await jetonValide(supabase, par);
  const resultats = [];
  for (const a of lignes ?? []) {
    const org = orgDe.get(String(a.contrat_id));
    const tenant = (org?.organisation_id as string | null) ?? (a.organisation_id as string | null) ?? null;
    const infos = await lireInfosContrat(supabase, par, { contrat_id: String(a.contrat_id), organisation_id: tenant }, a, true);
    if (infos.erreur || !infos.details || !infos.loc) {
      resultats.push({ contrat_id: a.contrat_id, nom: [a.prenom, a.nom].filter(Boolean).join(" "), erreur: infos.erreur });
      continue;
    }
    const champs = champsInfos(infos.details, infos.loc);
    const hm = hmDuContrat(infos.details, hms, notees);
    let annonce: Annonce | null = null;
    if (a.job_id) {
      const { data: an } = await supabase.from("annonces_pays").select("job_id, pays, langue, hm_id, tarif, generique").eq("job_id", a.job_id).maybeSingle();
      if (an) annonce = { ...an, tarif: an.tarif === null ? null : Number(an.tarif) } as Annonce;
    }
    const plan = planAccueil(
      { ...infos.details, prenom: infos.details.prenom ?? a.prenom, nom: infos.details.nom ?? a.nom },
      annonce,
      { statut: a.statut, pays: a.pays, langue: a.langue, hm_id: a.hm_id, relie_at: a.relie_at },
      posteurs,
      { freelance_pays: infos.loc.pays, freelance_langue: langueDePays(infos.loc.pays, languesPays), hm_id: hm.hm_id, hm_nom: hm.hm_nom, ...regle },
    );
    await supabase.from("accueils").update({
      ...champs, pays_source: plan.source ?? null, ecart_pays: ecartPays(plan.ecart), updated_at: new Date().toISOString(),
    }).eq("contrat_id", a.contrat_id);
    // Les noms des HM Upwork vus, pour la correspondance (une HM notée à la main n'est jamais changée).
    for (const [id, nom] of [[infos.details.hm_upwork_id, infos.details.hm_upwork_nom], [infos.details.superviseur_upwork_id, infos.details.superviseur_upwork_nom]]) {
      if (id) await supabase.from("hm_upwork").upsert({ upwork_id: id, nom: nom ?? null, vu_at: new Date().toISOString() }, { onConflict: "upwork_id" });
    }
    resultats.push({
      contrat_id: a.contrat_id,
      nom: [a.prenom, a.nom].filter(Boolean).join(" "),
      equipe: org?.organisation_nom ?? null,
      freelancer_id: infos.details.freelancer_id ?? null,
      freelance: { pays: infos.loc.pays, ville: infos.loc.ville, requete: infos.loc.requete, essais: infos.loc.essais },
      annonce: annonce ? { pays: annonce.pays, generique: annonce.generique } : null,
      hm_contrat: { hiring_manager: infos.details.hm_upwork_nom ?? null, supervisor: infos.details.superviseur_upwork_nom ?? null, hm_os: hm.hm_id ? nomHm.get(hm.hm_id) ?? hm.hm_id : null },
      plan: { statut: plan.statut, pays: plan.pays, langue: plan.langue, source: plan.source ?? null, hm: plan.hm_id ? nomHm.get(plan.hm_id) ?? plan.hm_id : null, raison: plan.raison, ecart: ecartPays(plan.ecart) },
    });
  }
  return { ok: true, contrats: resultats.length, resultats };
}

/**
 * 0470 : la carte « Contract to link » : pays et HM choisis pour le contrat, un
 * clic : le posteur est créé, relié au contrat, la bienvenue part, la carte se
 * ferme. Quel que soit accueil_auto (c'est un clic explicite). L'erreur est
 * rendue telle quelle.
 */
async function creerAccueilMaintenant(
  supabase: Supabase,
  par: string | null,
  o: { contrat: string; pays: string; langue: string | null; hm_id: string | null; tarif?: number | null },
): Promise<{ ok: boolean; error?: string; poster_id?: string | null; statut?: string; raison?: string | null }> {
  const pays = codePays(o.pays);
  if (!o.contrat || !pays) return { ok: false, error: "contrat et pays obligatoires" };
  if (!o.hm_id) return { ok: false, error: "choisis la HM" };
  if (await automationEnPause(supabase)) return { ok: false, error: PAUSE };
  const { data: comptes } = await supabase.from("comptes").select("pays, langue").eq("pays", pays);
  const langue = o.langue || langueDePays(pays, (comptes ?? []) as { pays: string | null; langue: string | null }[]);
  if (!langue) return { ok: false, error: `aucune langue connue pour ${pays} : choisis la langue` };
  const tarif = o.tarif && o.tarif > 0 ? o.tarif : null;
  // Le profil déjà créé par la HM (même contrat) : pas de 2e profil, la bienvenue part avec son login.
  const { data: deja } = await supabase.from("profiles").select("id, prenom, nom, is_active").eq("upwork_contract_id", o.contrat)
    .order("is_active", { ascending: false }).limit(1).maybeSingle();
  if (deja && !deja.is_active) return { ok: false, error: `contrat relié à ${[deja.prenom, deja.nom].filter(Boolean).join(" ")}, profil inactif` };
  // Le verrou : la ligne passe à « envoi » seulement depuis à relier, simulé, à créer, doublon ou erreur.
  const { data: verrou, error: errVerrou } = await supabase.from("accueils").update({
    pays, langue, hm_id: o.hm_id, relie_par: par, relie_at: new Date().toISOString(), pays_source: "main",
    ...(tarif ? { tarif } : {}), statut: "envoi", raison: "création en cours (clic)", updated_at: new Date().toISOString(),
  }).eq("contrat_id", o.contrat).in("statut", ["a_relier", "simule", "a_creer", "doublon", "erreur"]).is("classement", null).select("*");
  if (errVerrou) return { ok: false, error: errVerrou.message };
  const a = verrou?.[0];
  if (!a) return { ok: false, error: "contrat introuvable ou déjà en cours de création" };
  const { data: regl } = await supabase.from("reglages").select("cle, valeur").in("cle", ["accueil_message_texte", "slack_lien_invitation"]);
  const v = Object.fromEntries((regl ?? []).map((r) => [r.cle as string, r.valeur]));
  const modele = typeof v.accueil_message_texte === "string" ? v.accueil_message_texte : "";
  const slack = typeof v.slack_lien_invitation === "string" ? v.slack_lien_invitation.trim() : "";
  if (deja) {
    // La HM et le tarif choisis sur la carte, puis la bienvenue (accueillirExistant).
    await supabase.from("profiles").update({ manager_id: o.hm_id, ...(tarif ? { tarif_hebdo: tarif } : {}) }).eq("id", deja.id);
    const r = await accueillirExistant(
      supabase,
      par,
      { contrat_id: o.contrat, organisation_id: a.organisation_id, prenom: a.prenom, nom: a.nom, pays, langue, hm_id: o.hm_id, tarif: tarif ?? a.tarif },
      String(deja.id),
      modele,
      slack,
    );
    const { data: apres } = await supabase.from("accueils").select("statut, raison, poster_id").eq("contrat_id", o.contrat).maybeSingle();
    if (r.erreur) return { ok: false, error: r.erreur, statut: apres?.statut, poster_id: apres?.poster_id ?? null };
    return { ok: true, statut: apres?.statut, raison: apres?.raison ?? null, poster_id: apres?.poster_id ?? null };
  }
  const { data: lundi } = await supabase.rpc("cohorte_lundi_de_pays", { p_at: new Date(a.debut_at ?? Date.now()).toISOString(), p_pays: null });
  const cohorte = String(lundi ?? "");
  await supabase.from("accueils").update({ cohorte_lundi: cohorte || null }).eq("contrat_id", o.contrat);
  const r = await creerEtAccueillir(
    supabase,
    par,
    {
      contrat_id: o.contrat, organisation_id: a.organisation_id, prenom: a.prenom, nom: a.nom, debut_at: a.debut_at,
      pays, langue, hm_id: o.hm_id, tarif: tarif ?? (a.tarif === null ? null : Number(a.tarif)), cohorte_lundi: cohorte,
    },
    modele,
    slack,
  );
  const { data: apres } = await supabase.from("accueils").select("statut, raison, poster_id").eq("contrat_id", o.contrat).maybeSingle();
  if (r.erreur) return { ok: false, error: r.erreur, statut: apres?.statut, poster_id: apres?.poster_id ?? null };
  return { ok: true, statut: apres?.statut, raison: apres?.raison ?? null, poster_id: apres?.poster_id ?? null };
}

/** 0474 : le message « Not warmed up » (Slack, sinon Upwork). 19/11 : la niche du label de son compte. */
function messagePasChaud(niche: string): string {
  return `You haven't warmed up your account enough. Warm it up tomorrow (Monday): scroll a few minutes, like and follow at least 5 accounts in the ${niche} niche. You start posting on Tuesday.`;
}

/**
 * 0474 : le check du warm-up du dimanche soir. « ok » : rien ne part, elle
 * commence lundi. « pas_chaud » : ses posts commencent mardi (warmup_ends_at),
 * puis le message part sur Slack, sinon sur Upwork ; l'issue est notée.
 */
async function deciderWarmup(supabase: Supabase, par: string | null, posterId: string, lundi: string, decision: "ok" | "pas_chaud") {
  if (!posterId || !/^\d{4}-\d{2}-\d{2}$/.test(lundi)) return { ok: false, error: "poster_id et lundi requis" };
  const { error } = await supabase.rpc("warmup_check_noter", { p_poster: posterId, p_lundi: lundi, p_decision: decision, p_par: par });
  if (error) return { ok: false, error: error.message };
  if (decision === "ok") return { ok: true, decision };
  const { data: p } = await supabase.from("profiles").select("slack_user_id").eq("id", posterId).maybeSingle();
  const message = messagePasChaud(await nicheDuPosteur(supabase, posterId));
  let canal = "slack";
  let statut = "envoye";
  let erreur: string | null = null;
  if (p?.slack_user_id) {
    const r = await ecrireAuPosteur(supabase, posterId, message);
    if (r.statut !== "envoye") {
      statut = "erreur";
      erreur = "erreur" in r ? r.erreur ?? r.statut : r.statut;
    }
  } else {
    canal = "upwork";
    const r = await messagePosteur(supabase, par, posterId, message, "warmup_check");
    if (!r.ok) {
      statut = "erreur";
      erreur = "error" in r ? String(r.error ?? "non envoyé") : "non envoyé";
    }
  }
  await supabase.rpc("warmup_check_noter", { p_poster: posterId, p_lundi: lundi, p_decision: decision, p_par: par, p_canal: canal, p_statut: statut, p_erreur: erreur });
  return { ok: statut === "envoye", decision, canal, ...(erreur ? { error: `posts à partir de mardi, mais message non parti : ${erreur}` } : {}) };
}

/**
 * 31/10 : la bienvenue de recrues déjà créées (par la HM), jamais accueillies :
 * le compte d'Adrien d'abord, puis celui de Max, dans la limite du jour ; au-delà,
 * la HM l'envoie à la main (To send by hand). Mot de passe unique si jamais connecté.
 */
async function envoyerWelcomes(supabase: Supabase, par: string | null, ids: string[]) {
  const { data: regl } = await supabase.from("reglages").select("cle, valeur").in("cle", ["accueil_message_texte", "slack_lien_invitation"]);
  const v = Object.fromEntries((regl ?? []).map((r) => [r.cle as string, r.valeur]));
  const modele = typeof v.accueil_message_texte === "string" ? v.accueil_message_texte : "";
  const slack = typeof v.slack_lien_invitation === "string" ? v.slack_lien_invitation.trim() : "";
  const bilan = { ok: true, envoyes: [] as string[], a_la_main: [] as string[], erreurs: [] as string[], restants: [] as string[] };
  const debut = Date.now();
  for (const id of ids) {
    if (Date.now() - debut > 110_000) {
      bilan.restants.push(id);
      continue;
    }
    const { data: p } = await supabase.from("profiles").select("id, prenom, nom, manager_id, upwork_contract_id, is_active").eq("id", id).maybeSingle();
    const nom = [p?.prenom, p?.nom].filter(Boolean).join(" ") || id;
    if (!p?.is_active || !p.upwork_contract_id) {
      bilan.erreurs.push(`${nom} : profil inactif ou sans contrat`);
      continue;
    }
    const { data: deja } = await supabase.from("accueils").select("message_at").eq("contrat_id", p.upwork_contract_id).not("message_at", "is", null).maybeSingle();
    if (deja) {
      bilan.erreurs.push(`${nom} : bienvenue déjà envoyée`);
      continue;
    }
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", p.upwork_contract_id).limit(1).maybeSingle();
    const r = await accueillirExistant(
      supabase, par,
      { contrat_id: String(p.upwork_contract_id), organisation_id: uc?.organisation_id ?? null, prenom: p.prenom, nom: p.nom, hm_id: p.manager_id ?? null },
      id, modele, slack,
    );
    const { data: a } = await supabase.from("accueils").select("statut, message_at").eq("contrat_id", p.upwork_contract_id).maybeSingle();
    if (r.erreur) bilan.erreurs.push(`${nom} : ${r.erreur}`);
    else if (a?.message_at) bilan.envoyes.push(nom);
    else bilan.a_la_main.push(nom);
  }
  return bilan;
}

/**
 * 31/10 : une milestone créée sans être financée (createMilestoneV2, échéance
 * au dimanche de la semaine). Aucun argent ne part : elle est notée dans
 * « To fund by hand ». Jamais de nouvel essai ; une milestone du même nom
 * déjà présente n'est pas recréée.
 */
async function creerJalonSeul(supabase: Supabase, par: string | null, contrat: string, nom: string, montant: number) {
  if (!contrat || !nom.trim() || !(montant > 0) || montant > 100) return { ok: false, error: "contrat_id, nom et montant (1 à 100 $) requis" };
  const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).limit(1).maybeSingle();
  const tenant = (uc?.organisation_id as string | null) ?? null;
  const lus = await lire(supabase, { par, action: "jalon_creer_lecture", query: REQUETE_JALONS, variables: { id: contrat }, tenant });
  // deno-lint-ignore no-explicit-any
  const existants = ((lus.data?.contractDetails?.terms?.fixedPriceTerms?.milestones ?? []) as any[]);
  if (lus.erreur) return { ok: false, error: `milestones illisibles : ${lus.erreur}` };
  if (existants.some((j) => String(j?.description ?? "").trim().toLowerCase() === nom.trim().toLowerCase())) {
    return { ok: false, error: `une milestone « ${nom} » existe déjà` };
  }
  const cree = await ecrire(supabase, {
    par, action: "jalon_creer", query: MUTATION_CREER_JALON, tenant, contrat, montant,
    variables: { input: { contractId: contrat, description: nom.trim(), depositAmount: centimes(montant), ...(await echeanceJalon(supabase, par, tenant, nom.trim())) } },
  });
  const id = cree.data?.createMilestoneV2?.id ? String(cree.data.createMilestoneV2.id) : null;
  if (cree.erreur || !id) return { ok: false, error: cree.erreur ?? "réponse vide" };
  const { data: p } = await supabase.from("profiles").select("id").eq("upwork_contract_id", contrat).eq("is_active", true).limit(1).maybeSingle();
  await supabase.from("paie_a_financer").upsert({
    poster_id: p?.id ?? null, contrat_id: contrat, jalon_id: id, nom: nom.trim(), montant,
    raison: "créée sans financement (31/10, demande de Max)", etat_lu: cree.data?.createMilestoneV2?.state ?? null,
  }, { onConflict: "contrat_id,jalon_id" });
  return { ok: true, jalon_id: id, etat: cree.data?.createMilestoneV2?.state ?? null };
}

/**
 * 09/12 (Calyra sur MK) : avant la 1re semaine payée par l'OS, ses milestones, créés NON financés et notés
 * dans « To fund by hand » (Max les finance à la main) : « Week NN · … » au tarif × comptes (1re semaine du
 * posteur seulement) et « Days DD–DD/MM » (jours au prorata depuis la fin du mensuel). Jamais en double (relu
 * chez Upwork par le nom). Paie MK éteinte ou sans `confirmer` : la liste seule, rien n'est créé.
 */
async function paieMkPreparer(supabase: Supabase, par: string | null, semaine: string, confirmer: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(semaine) || new Date(`${semaine}T12:00:00Z`).getUTCDay() !== 1) return { ok: false, error: "semaine : un lundi AAAA-MM-JJ" };
  const actif = await paieMkActive(supabase);
  const creer = actif && confirmer;
  const [{ data: premieres, error: e1 }, jours] = await Promise.all([
    supabase.rpc("paie_mk_premiere_semaine", { p_lundi: semaine }),
    joursMk(supabase, semaine),
  ]);
  if (e1) throw new Error(`1re semaine MK : ${e1.message}`);
  type Premiere = { poster_id: string; contrat_id: string; comptes: number; tarif: number; montant: number };
  const parPosteur = new Map<string, { contrat: string; semaine?: Premiere; jours?: JoursMk }>();
  for (const p of (premieres ?? []) as Premiere[]) parPosteur.set(String(p.poster_id), { contrat: String(p.contrat_id), semaine: p });
  for (const j of jours.values()) {
    if (!j.contrat_id) continue;
    const x = parPosteur.get(j.poster_id) ?? { contrat: j.contrat_id };
    parPosteur.set(j.poster_id, { ...x, jours: j });
  }
  const r = await reglagesPaieApi(supabase);
  if (creer) await jetonValide(supabase, par);
  const lignes: Record<string, unknown>[] = [];
  for (const [posterId, x] of parPosteur) {
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", x.contrat).limit(1).maybeSingle();
    if (uc?.organisation_id !== ORG_MK) { lignes.push({ poster_id: posterId, contrat: x.contrat, ignore: "contrat hors MK" }); continue; }
    // 09/12 (soir) : les jours AVANT la semaine. Upwork ne finance qu'un milestone à la fois, dans l'ordre de la
    // liste : « Days » doit passer avant « Week », sinon il attend la fin de la semaine pour être financé.
    const voulus: { nom: string; montant: number; raison: string }[] = [];
    if (x.jours && x.jours.montant > 0) {
      voulus.push({ nom: nomJalonJours(x.jours.debut, x.jours.fin), montant: Math.round(x.jours.montant * 100) / 100, raison: "Calyra: days before the 1st week" });
    }
    if (x.semaine && Number(x.semaine.montant) > 0) {
      voulus.push({ nom: nomJalonSemaine(semaine, Number(x.semaine.comptes) || 1), montant: Math.round(Number(x.semaine.montant) * 100) / 100, raison: "Calyra: 1st weekly milestone on the OS" });
    }
    const ligne: Record<string, unknown> = { poster_id: posterId, contrat: x.contrat, voulus, jours_detail: x.jours?.detail ?? null };
    const trop = voulus.find((v) => v.montant > r.plafond_ligne);
    if (trop) { lignes.push({ ...ligne, refus: `${trop.nom} : ${trop.montant} $ au-dessus du plafond par ligne (${r.plafond_ligne} $)` }); continue; }
    if (!creer) { lignes.push({ ...ligne, simulation: true }); continue; }
    const relu = await relireJalons(supabase, par, x.contrat, ORG_MK, "paie_mk_preparer_lire");
    if (!relu.jalons) { lignes.push({ ...ligne, erreur: `milestones illisibles : ${relu.erreur}` }); continue; }
    const w = semaineIsoDe(semaine);
    // 09/12 (soir) : un ancien mensuel jamais financé devant (des jours travaillés et pas payés) : rien n'est créé,
    // le cas se règle à la main (jours au prorata depuis la fin du dernier mois payé), sinon ces jours seraient perdus.
    const ancien = relu.jalons.find((j) => j.etat === "NotFunded" && !estJalonJours(j.nom) && semaineDe(j) === null);
    if (ancien) {
      const a_verifier = `ancien mensuel non financé « ${ancien.nom} » (${ancien.depot ?? "?"} $) : jours à régler à la main`;
      await aFaire(supabase, { cle: `paie_mk_preparer:${x.contrat}:${semaine}`, titre: `Calyra MK : 1re semaine pas créée (${a_verifier})`, poster_id: posterId, contrat_id: x.contrat, semaine });
      lignes.push({ ...ligne, a_verifier });
      continue;
    }
    const semaineExistante = relu.jalons.find((j) => semaineDe(j) === w && !estJalonJours(j.nom));
    const faits: Record<string, unknown>[] = [];
    for (const v of voulus) {
      const existe = estJalonJours(v.nom) ? relu.jalons.find((j) => j.nom === v.nom) : semaineExistante;
      if (existe) { faits.push({ nom: v.nom, deja: existe.etat, jalon: existe.id }); continue; }
      if (estJalonJours(v.nom) && semaineExistante) {
        // Créé maintenant, il passerait après la semaine : à régler (bonus des jours, ou semaine supprimée puis recréée).
        faits.push({ nom: v.nom, a_verifier: `« ${semaineExistante.nom} » existe déjà : les jours passeraient après elle` });
        continue;
      }
      const cree = await ecrire(supabase, {
        par, action: estJalonJours(v.nom) ? "paie_mk_preparer_jours" : "paie_mk_preparer_semaine", query: MUTATION_CREER_JALON, tenant: ORG_MK, contrat: x.contrat, montant: v.montant,
        variables: { input: { contractId: x.contrat, description: v.nom, depositAmount: centimes(v.montant), ...(await echeanceJalon(supabase, par, ORG_MK, v.nom)) } },
      });
      const id = cree.data?.createMilestoneV2?.id ? String(cree.data.createMilestoneV2.id) : null;
      if (cree.erreur || !id) { faits.push({ nom: v.nom, erreur: cree.erreur ?? "réponse vide" }); continue; }
      await supabase.from("paie_a_financer").upsert({
        poster_id: posterId, contrat_id: x.contrat, jalon_id: id, nom: v.nom, montant: v.montant, semaine,
        raison: v.raison, etat_lu: cree.data?.createMilestoneV2?.state ?? null,
      }, { onConflict: "contrat_id,jalon_id", ignoreDuplicates: true });
      faits.push({ nom: v.nom, cree: id, montant: v.montant });
    }
    lignes.push({ ...ligne, faits });
  }
  const total = Math.round(lignes.reduce((s, l) => s + ((l.voulus as { montant: number }[] | undefined) ?? []).reduce((t, v) => t + v.montant, 0), 0) * 100) / 100;
  return {
    ok: true, semaine, simulation: !creer, ...(actif ? {} : { raison: RAISON_PAIE_MK_ETEINTE }),
    posteurs: lignes.length, total_a_financer: total, lignes,
  };
}

/** 09/12 (soir) : les jours au prorata déjà réglés hors paie auto (bonus, ou « Days » libéré seul). */
async function regleJours(supabase: Supabase, v: Record<string, unknown>) {
  const { error } = await supabase.from("paie_mk_jours_regles").upsert(v, { onConflict: "poster_id,fin" });
  if (error) throw new Error(`paie_mk_jours_regles : ${error.message}`);
}

/** Le posteur actif d'un contrat, et s'il s'est déjà connecté à l'OS. */
async function posteurDuContrat(supabase: Supabase, contrat: string) {
  const { data } = await supabase.from("profiles").select("id, premiere_connexion_at").eq("upwork_contract_id", contrat)
    .eq("is_active", true).limit(1).maybeSingle();
  return data ? { id: String(data.id), connecte: Boolean(data.premiere_connexion_at) } : null;
}

/**
 * 09/12 (soir, Max : « ne paie rien en trop, transition seamless ») : chaque jour, sur les contrats Calyra de MK,
 * libère (1) l'ancien mensuel financé dont la période est finie, puis (2) le « Days … » financé dont la période est
 * finie, si le posteur s'est déjà connecté à l'OS. Ainsi le milestone suivant (Days, puis Week) devient finançable
 * tout de suite. Jamais un milestone non financé, déjà payé ou pas fini ; relu chez Upwork avant et après.
 * Sans `executer` : la liste seule.
 */
async function paieMkLiberer(supabase: Supabase, par: string | null, executer: boolean) {
  if (!(await paieMkActive(supabase))) return { ok: true, ignore: RAISON_PAIE_MK_ETEINTE };
  const r = await reglagesPaieApi(supabase);
  const PLAFOND_MENSUEL = 200;
  const PLAFOND_PASSAGE = 1500;
  const { data: fiches, error } = await supabase.from("calyra_mig_fiches").select("profile_id, upwork_contract_id, nom_calyra, doublon_vik")
    .not("upwork_contract_id", "is", null);
  if (error) throw error;
  const contrats = [...new Set((fiches ?? []).filter((f) => !f.doublon_vik).map((f) => String(f.upwork_contract_id)))];
  if (!contrats.length) return { ok: true, lignes: [] };
  const [{ data: ucs }, { data: caches }] = await Promise.all([
    supabase.from("upwork_contrats").select("contrat_id, organisation_id").in("contrat_id", contrats),
    supabase.from("upwork_jalons").select("contrat_id, jalons").in("contrat_id", contrats),
  ]);
  const mk = new Set((ucs ?? []).filter((u) => u.organisation_id === ORG_MK).map((u) => String(u.contrat_id)));
  const maintenant = new Date();
  // deno-lint-ignore no-explicit-any
  const aLiberer = (j: any): "mensuel" | "jours" | null => {
    const jalon = { id: String(j?.id ?? ""), nom: String(j?.nom ?? ""), echeance: (j?.echeance as string | null) ?? null };
    if (!ETATS_FINANCES.includes(String(j?.etat)) || Number(j?.paye ?? 0) > 0 || !(Number(j?.depot) > 0)) return null;
    if (!echeancePassee(jalon, maintenant).ok) return null;
    if (estJalonJours(jalon.nom)) return Number(j.depot) <= r.plafond_ligne ? "jours" : null;
    return semaineDuNom(jalon.nom) === null && Number(j.depot) <= PLAFOND_MENSUEL ? "mensuel" : null;
  };
  const lignes: Record<string, unknown>[] = [];
  let total = 0;
  for (const c of (caches ?? []) as { contrat_id: string; jalons: unknown }[]) {
    if (!mk.has(String(c.contrat_id))) continue;
    // deno-lint-ignore no-explicit-any
    const candidats = ((Array.isArray(c.jalons) ? c.jalons : []) as any[]).filter((j) => aLiberer(j));
    if (!candidats.length) continue;
    const contrat = String(c.contrat_id);
    const posteur = await posteurDuContrat(supabase, contrat);
    const relu = await relireJalons(supabase, par, contrat, ORG_MK, "paie_mk_liberer_lire");
    if (!relu.jalons) { lignes.push({ contrat, erreur: `milestones illisibles : ${relu.erreur}` }); continue; }
    // Dans l'ordre de la liste : le mensuel, puis les jours.
    for (const cand of candidats.sort((a, b) => Number(a.sequence ?? 0) - Number(b.sequence ?? 0))) {
      const cible = ciblePlan({ groupe: "liberer", jalon_id: String(cand.id) }, relu.jalons);
      if (!cible.ok) { lignes.push({ contrat, jalon: cand.id, nom: cand.nom, ignore: cible.raison }); continue; }
      const j = cible.jalon;
      const genre = aLiberer(j);
      if (!genre) { lignes.push({ contrat, jalon: j.id, nom: j.nom, ignore: "relu : plus à libérer" }); continue; }
      if (genre === "jours" && !posteur?.connecte) {
        lignes.push({ contrat, jalon: j.id, nom: j.nom, retenu: "jamais connecté à l'OS : jours retenus" });
        continue;
      }
      const montant = j.depot as number;
      if (total + montant > PLAFOND_PASSAGE) { lignes.push({ contrat, jalon: j.id, nom: j.nom, retenu: `plafond du passage (${PLAFOND_PASSAGE} $)` }); continue; }
      if (!executer) { lignes.push({ contrat, jalon: j.id, nom: j.nom, montant, genre, simulation: true }); total += montant; continue; }
      const ap = await ecrire(supabase, {
        par, action: genre === "jours" ? "paie_mk_liberer_jours" : "paie_mk_liberer_mensuel", query: MUTATION_APPROUVER, tenant: ORG_MK, contrat, montant,
        variables: { input: { id: j.id, paidAmount: centimes(montant), paymentComment: j.nom || "Monthly posting" } },
      });
      if (ap.erreur || !ap.data?.approveMilestone) { lignes.push({ contrat, jalon: j.id, nom: j.nom, erreur: ap.erreur ?? "réponse vide" }); continue; }
      total += montant;
      const p = genre === "jours" ? periodeJalonJours(j.nom, maintenantParis().jour) : null;
      if (p && posteur) await regleJours(supabase, { poster_id: posteur.id, contrat_id: contrat, nom: j.nom, debut: p.debut, fin: p.fin, montant, mode: "jalon", statut: "fait", ref: j.id });
      lignes.push({ contrat, jalon: j.id, nom: j.nom, montant, genre, libere: true });
    }
  }
  return { ok: true, simulation: !executer, total: Math.round(total * 100) / 100, lignes };
}

/**
 * 09/12 (soir, Max : « oui vas y pour tout ») : les jours au prorata d'un contrat MK dont la 1re semaine est déjà
 * financée devant eux (Upwork ne les financera qu'après elle) : payés en bonus du montant exact du « Days … », une
 * seule fois (noté avant l'envoi dans paie_mk_jours_regles, que la paie auto relit), puis le « Days » non financé
 * supprimé. Seulement une fois sa période finie, et jamais pour qui ne s'est jamais connecté.
 */
async function paieMkJoursBonus(supabase: Supabase, par: string | null, contrat: string, confirmer: boolean) {
  if (!/^\d+$/.test(contrat)) return { ok: false, error: "contrat_id requis" };
  if (!(await paieMkActive(supabase))) return { ok: false, error: RAISON_PAIE_MK_ETEINTE };
  if ((await tenantDe(supabase, contrat)) !== ORG_MK) return { ok: false, error: "contrat hors MK" };
  const r = await reglagesPaieApi(supabase);
  const posteur = await posteurDuContrat(supabase, contrat);
  if (!posteur) return { ok: false, error: "aucun posteur actif sur ce contrat" };
  if (!posteur.connecte) return { ok: false, error: "jamais connecté à l'OS : jours retenus" };
  const relu = await relireJalons(supabase, par, contrat, ORG_MK, "paie_mk_jours_bonus_lire");
  if (!relu.jalons) return { ok: false, error: `milestones illisibles : ${relu.erreur}` };
  const jours = relu.jalons.filter((j) => estJalonJours(j.nom) && !PAYEES.includes(j.etat));
  if (jours.length !== 1) return { ok: false, error: `${jours.length} milestones « Days » à payer : à voir` };
  const j = jours[0];
  if (j.etat !== "NotFunded" || (j.paye ?? 0) > 0) return { ok: false, error: `${j.nom} : ${j.etat}, pas un bonus (à libérer)` };
  const devant = relu.jalons.find((x) => semaineDe(x) !== null && ETATS_FINANCES.includes(x.etat) && !((x.paye ?? 0) > 0) && x.sequence < j.sequence);
  if (!devant) return { ok: false, error: "aucune semaine financée devant : les jours passent par le financement normal" };
  const pj = periodeJalonJours(j.nom, maintenantParis().jour);
  if (!pj) return { ok: false, error: `${j.nom} : période illisible` };
  const garde = echeancePassee(j, new Date());
  if (!garde.ok) return { ok: false, etat: "pas_fini", error: garde.raison };
  // Le montant et la période recalculés aujourd'hui (paie_mk_jours), jamais ceux d'un « Days » créé sur des dates
  // devenues fausses : ni trop, ni trop peu.
  const calc = await joursMk(supabase, ajouterJours(pj.fin, 1));
  const mien = calc.get(posteur.id);
  if (!mien || !(mien.montant > 0)) return { ok: false, error: `jours jusqu'au ${pj.fin} introuvables (déjà réglés ?)` };
  const p = { debut: mien.debut, fin: mien.fin };
  const nom = nomJalonJours(p.debut, p.fin);
  const montant = Math.round(mien.montant * 100) / 100;
  if (montant > r.plafond_ligne) return { ok: false, error: `${nom} : montant ${montant} $ au-dessus du plafond (${r.plafond_ligne} $)` };
  const { data: deja } = await supabase.from("paie_mk_jours_regles").select("statut, mode").eq("poster_id", posteur.id).eq("fin", p.fin).maybeSingle();
  if (deja) return { ok: false, deja: true, error: `jours jusqu'au ${p.fin} déjà réglés (${deja.mode}, ${deja.statut})` };
  if (!confirmer) return { ok: true, simulation: true, contrat, nom, montant, days_actuel: `${j.nom} (${j.depot ?? "?"} $)`, semaine_devant: devant.nom };
  // Noté AVANT l'envoi : jamais deux fois, même si la réponse d'Upwork se perd.
  const { error: e1 } = await supabase.from("paie_mk_jours_regles").insert({
    poster_id: posteur.id, contrat_id: contrat, nom, debut: p.debut, fin: p.fin, montant, mode: "bonus", statut: "envoi", ref: j.id, detail: mien.detail ?? null,
  });
  if (e1) return { ok: false, error: `déjà en cours ou réglé : ${e1.message}` };
  const envoi = await ecrire(supabase, {
    par, action: "paie_mk_jours_bonus", query: MUTATION_BONUS, tenant: ORG_MK, contrat, montant, compte: COMPTE,
    variables: { input: { contractId: contrat, amount: montant, comment: `${nom} (days before your weekly pay)`, notes: `jours ${j.id}`, type: "BONUS" } },
  });
  if (envoi.erreur) {
    await supabase.from("paie_mk_jours_regles").update({ statut: "erreur" }).eq("poster_id", posteur.id).eq("fin", p.fin);
    return { ok: false, error: `Upwork : ${envoi.erreur} (à vérifier avant tout nouvel essai)` };
  }
  const invoice = (envoi.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
  await supabase.from("paie_mk_jours_regles").update({ statut: "fait", ref: invoice ? `${j.id} · facture ${invoice}` : j.id }).eq("poster_id", posteur.id).eq("fin", p.fin);
  const sup = await ecrire(supabase, { par, action: "paie_mk_jours_supprimer", query: MUTATION_SUPPRIMER_JALON, variables: { input: { id: j.id } }, tenant: ORG_MK, contrat });
  return { ok: true, contrat, nom, montant, invoice, days_supprime: !sup.erreur && sup.data?.deleteMilestone === true, ...(sup.erreur ? { erreur_suppression: sup.erreur } : {}) };
}

/** 09/12 (soir) : supprime UN milestone jamais financé (VIk ou MK), relu avant et après. Aucun argent ne bouge. */
async function jalonSupprimerNonFinance(supabase: Supabase, par: string | null, contrat: string, jalonId: string) {
  if (!/^\d+$/.test(contrat) || !/^\d+$/.test(jalonId)) return { ok: false, error: "contrat_id et jalon_id (numéros) requis" };
  const tenant = await tenantDe(supabase, contrat);
  if (tenant !== ORG_VIK && tenant !== ORG_MK) return { ok: false, error: "contrat hors VIk Studios et Maximilien Kender : jamais touché" };
  const lu = await relireJalons(supabase, par, contrat, tenant, "paie_jalon_supprimer_lire");
  if (!lu.jalons) return { ok: false, error: `jalons illisibles : ${lu.erreur}` };
  const j = lu.jalons.find((x) => x.id === jalonId);
  if (!j) return { ok: false, error: `jalon ${jalonId} introuvable (déjà supprimé ?)` };
  if (j.etat !== "NotFunded" || (j.paye ?? 0) > 0) return { ok: false, error: `${j.nom} : ${j.etat}, jamais supprimé (seulement un milestone non financé)` };
  const w = await ecrire(supabase, { par, action: "paie_jalon_supprimer", query: MUTATION_SUPPRIMER_JALON, variables: { input: { id: j.id } }, tenant, contrat });
  if (w.erreur || w.data?.deleteMilestone !== true) return { ok: false, error: `suppression : ${w.erreur ?? "non confirmée"}` };
  return { ok: true, contrat, jalon: j.id, nom: j.nom, montant: j.depot };
}

/**
 * 09/12 (soir) : un « Days DD/MM–DD/MM » de rattrapage (Calyra sur MK : jours jamais payés entre le dernier mensuel
 * payé et la 1re semaine OS), créé non financé AVANT la semaine (aucune semaine à payer ne doit exister), noté
 * dans paie_mk_jours_regles pour que la paie auto ne crée pas en plus les jours calculés.
 */
async function paieMkJoursCreer(supabase: Supabase, par: string | null, contrat: string, debut: string, fin: string, montant: number, detail: unknown) {
  if (!/^\d+$/.test(contrat) || !/^\d{4}-\d{2}-\d{2}$/.test(debut) || !/^\d{4}-\d{2}-\d{2}$/.test(fin) || debut > fin) return { ok: false, error: "contrat_id, debut et fin (AAAA-MM-JJ) requis" };
  if (!(await paieMkActive(supabase))) return { ok: false, error: RAISON_PAIE_MK_ETEINTE };
  if ((await tenantDe(supabase, contrat)) !== ORG_MK) return { ok: false, error: "contrat hors MK" };
  const r = await reglagesPaieApi(supabase);
  if (!(montant > 0) || montant > r.plafond_ligne) return { ok: false, error: `montant ${montant} $ hors bornes (plafond ${r.plafond_ligne} $)` };
  const posteur = await posteurDuContrat(supabase, contrat);
  if (!posteur) return { ok: false, error: "aucun posteur actif sur ce contrat" };
  const relu = await relireJalons(supabase, par, contrat, ORG_MK, "paie_mk_jours_creer_lire");
  if (!relu.jalons) return { ok: false, error: `milestones illisibles : ${relu.erreur}` };
  const nom = nomJalonJours(debut, fin);
  const ouverts = relu.jalons.filter((j) => !PAYEES.includes(j.etat) && (semaineDe(j) !== null || estJalonJours(j.nom) || j.etat === "NotFunded"));
  if (ouverts.length) return { ok: false, error: `à supprimer d'abord (sinon les jours passeraient après) : ${ouverts.map((j) => `${j.nom} (${j.etat})`).join(", ")}` };
  await regleJours(supabase, { poster_id: posteur.id, contrat_id: contrat, nom, debut, fin, montant, mode: "jalon", statut: "prevu", detail: detail ?? null });
  const cree = await ecrire(supabase, {
    par, action: "paie_mk_jours_creer", query: MUTATION_CREER_JALON, tenant: ORG_MK, contrat, montant,
    variables: { input: { contractId: contrat, description: nom, depositAmount: centimes(montant), ...(await echeanceJalon(supabase, par, ORG_MK, nom)) } },
  });
  const id = cree.data?.createMilestoneV2?.id ? String(cree.data.createMilestoneV2.id) : null;
  if (cree.erreur || !id) return { ok: false, error: cree.erreur ?? "réponse vide" };
  await supabase.from("paie_mk_jours_regles").update({ ref: id }).eq("poster_id", posteur.id).eq("fin", fin);
  await supabase.from("paie_a_financer").upsert({
    poster_id: posteur.id, contrat_id: contrat, jalon_id: id, nom, montant, semaine: ajouterJours(fin, 1),
    raison: "Calyra: unpaid days before the 1st week, fund then approve", etat_lu: cree.data?.createMilestoneV2?.state ?? null,
  }, { onConflict: "contrat_id,jalon_id", ignoreDuplicates: true });
  return { ok: true, contrat, jalon_id: id, nom, montant };
}

/** Prompt 13 : le @ TikTok que la recrue doit créer (son 1er compte perso, généré à la création). */
async function handleACreer(supabase: Supabase, posterId: string): Promise<string | null> {
  const { data } = await supabase.from("comptes").select("handle_tiktok").eq("poster_id", posterId).eq("type_compte", "perso")
    .eq("is_active", true).order("created_at").limit(1).maybeSingle();
  return (data?.handle_tiktok as string | null) ?? null;
}

/**
 * 31/10 : accueil_auto = off → les HM créent leurs posteurs et donnent les
 * logins elles-mêmes : l'OS ne crée personne et n'envoie aucun welcome, même
 * sur un clic (carte « Contract to link »). Les contrats de test passent toujours.
 */
async function bienvenueCoupee(supabase: Supabase, contrat: string): Promise<boolean> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "accueil_auto").maybeSingle();
  if (lireModeAuto(data?.valeur) !== "off") return false;
  const { data: t } = await supabase.from("contrats_test").select("contrat_id").eq("contrat_id", contrat).is("retire_at", null).limit(1);
  return !(t ?? []).length;
}

/** Crée le posteur comme /embauche (manage-users), le relie, puis envoie le message de bienvenue (une fois). */
async function creerEtAccueillir(
  supabase: Supabase,
  par: string | null,
  a: {
    contrat_id: string; organisation_id: string | null; prenom: string | null; nom: string | null; debut_at: string | null;
    pays: string | null; langue: string | null; hm_id: string | null; tarif: number | null; cohorte_lundi: string;
  },
  modele: string,
  slack: string,
  opts: { sansBienvenue?: boolean } = {},
): Promise<{ erreur: string | null }> {
  const fin = async (champs: Record<string, unknown>) =>
    await supabase.from("accueils").update({ ...champs, updated_at: new Date().toISOString() }).eq("contrat_id", a.contrat_id);
  if (!opts.sansBienvenue && await bienvenueCoupee(supabase, a.contrat_id)) {
    return { erreur: "Welcome off (accueil_auto = off): the HM creates the poster from the hiring form and gives the logins. The OS links the contract." };
  }
  const base = Deno.env.get("SUPABASE_URL");
  const secret = secretCronConnu();
  const cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!base || !secret) {
    await fin({ statut: "erreur", raison: "SUPABASE_URL ou CRON_SECRET absent" });
    return { erreur: "SUPABASE_URL ou CRON_SECRET absent" };
  }
  const contratUrl = `https://www.upwork.com/nx/wm/workroom/${a.contrat_id}/overview`;
  // 1. Le posteur, comme sur /embauche : 2 posts par jour, identité générée.
  let cree: { userId?: string; email?: string; password?: string; error?: string } | null = null;
  try {
    const r = await fetch(`${base}/functions/v1/manage-users`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-cron-secret": secret,
        ...(cle ? { authorization: `Bearer ${cle}`, apikey: cle } : {}),
      },
      body: JSON.stringify({
        action: "create",
        prenom: a.prenom ?? "",
        nom: a.nom ?? "",
        password: "auto",
        langue: a.langue,
        ...(a.pays ? { pays: a.pays } : {}),
        type_compte: "perso",
        posts_par_jour: 2,
        upwork_contrat_url: contratUrl,
      }),
    });
    cree = await r.json().catch(() => null);
    // 31/10 : un seul profil par contrat. La HM l'a déjà créé : l'OS ne crée
    // rien, il relie le contrat à ce profil et envoie son welcome.
    const existant = posteurExistantDeErreur(cree?.error);
    if (r.status === 409 && existant && opts.sansBienvenue) {
      await fin({ statut: "doublon", raison: "profil déjà créé pour ce contrat : rien créé (1/11)", poster_id: existant });
      return { erreur: null };
    }
    if (r.status === 409 && existant) {
      return await accueillirExistant(
        supabase, par,
        { contrat_id: a.contrat_id, organisation_id: a.organisation_id, prenom: a.prenom, nom: a.nom, hm_id: a.hm_id },
        existant, modele, slack,
      );
    }
    // Une création du même contrat est en cours (formulaire HM) : rien n'est fait, reprise au prochain passage.
    if (r.status === 409 && cree?.error === "POSTER_EN_COURS") return { erreur: "création du même contrat en cours (formulaire HM) : reprise au prochain passage" };
    if (!r.ok || !cree?.userId) throw new Error(cree?.error ?? `HTTP ${r.status}`);
  } catch (e) {
    const erreur = `création du posteur : ${messageErreur(e)}`;
    await fin({ statut: "erreur", raison: erreur });
    return { erreur };
  }
  // 2. Relié : HM de l'annonce, contrat, tarif, cohorte depuis le début du contrat.
  await supabase.from("profiles").update({
    manager_id: a.hm_id,
    upwork_contract_id: a.contrat_id,
    upwork_contrat_url: contratUrl,
    offre_acceptee_le: a.debut_at,
    cohorte_lundi: a.cohorte_lundi || null,
    ...(a.tarif ? { tarif_hebdo: a.tarif } : {}),
  }).eq("id", cree.userId);
  await fin({ statut: "cree", raison: null, poster_id: cree.userId, email: cree.email ?? null });
  // 1/11 : créé et relié sans welcome ; il part quand Automatic onboarding passe sur On.
  if (opts.sansBienvenue) {
    await fin({ statut: "cree", raison: RAISON_BIENVENUE_ATTENTE, bienvenue_attente: true });
    return { erreur: null };
  }
  // 3. Le message de bienvenue, une seule fois (accueils.message_at). 1/11 : sans mot de passe, avec le lien « Set my password ».
  const pret = await texteBienvenue(supabase, cree.userId, messageAccueil(modele, {
    prenom: a.prenom, url: OS_URL, email: cree.email ?? "", slack,
    cohorte_lundi: a.cohorte_lundi, handle: await handleACreer(supabase, cree.userId),
    niche: await nicheDuPosteur(supabase, cree.userId),
  }));
  if (pret.erreur) {
    const erreur = `message de bienvenue : ${pret.erreur}`;
    await fin({ statut: "erreur", raison: erreur });
    return { erreur };
  }
  const texte = pret.texte;
  const envoi = await envoyerMessage(supabase, par, a.contrat_id, texte);
  if (!envoi.ok && envoi.budget) {
    // 10/11 : Upwork plein : la bienvenue part en premier demain à 8 h (Paris) ; la HM est prévenue sur Slack.
    await fin({ statut: "cree", ...(await bienvenueDemain(supabase, a.hm_id, a.prenom, a.contrat_id)), message_texte: texte });
    return { erreur: null };
  }
  if (!envoi.ok) {
    const erreur = `message de bienvenue : ${"error" in envoi ? envoi.error : "non envoyé"}`;
    await fin({ statut: "erreur", raison: erreur, message_texte: texte });
    return { erreur };
  }
  await fin({ statut: "envoye", message_texte: texte, message_at: new Date().toISOString() });
  return { erreur: null };
}

/**
 * 1/11 : le welcome prêt à partir : aucune mention de paiement (sauf la phrase
 * admise), puis le lien « Set my password » créé, et jamais de mot de passe.
 */
async function texteBienvenue(supabase: Supabase, posterId: string, brut: string): Promise<{ texte: string; erreur: string | null }> {
  const paiement = refusPaiementUpwork(brut);
  if (paiement) return { texte: brut, erreur: paiement };
  const lien = await avecLienMotDePasse(supabase, posterId, brut, OS_URL, "accueil");
  if (lien.erreur) return lien;
  return { texte: lien.texte, erreur: refusMotDePasseUpwork(lien.texte) };
}

const RAISON_DEJA_CONNECTE = "créée par la HM et déjà connectée à l'OS (logins de la HM) : pas de welcome de l'OS";

const RAISON_BIENVENUE_ATTENTE =
  "créé et relié sans welcome (Automatic onboarding sur Off) : le welcome part au passage sur On";

/** Le lundi qui suit aujourd'hui (heure de Paris) : la prochaine cohorte. */
function prochainLundiParis(d = new Date()): string {
  const { jour, isoJour } = maintenantParis(d);
  return ajouterJours(jour, 8 - isoJour);
}

/**
 * 1/11 : les contrats « To link » (VIk Studios, sans profil) : pays = où vit le
 * freelance (API, lecture seule), sinon sa réponse à « Which country do you live
 * in? », sinon le pays du titre de l'annonce ; HM = celle qui a envoyé l'offre ;
 * cohorte = celle du contrat, jamais avant le prochain lundi. Sans confirmer :
 * l'aperçu seul. Avec confirmer : le profil est créé et relié comme l'accueil
 * automatique (un seul par contrat), sans aucun message : le welcome attend On.
 */
async function relierContrats(supabase: Supabase, par: string | null, contrats: string[] | null, confirmer: boolean) {
  const { data: liste, error } = await supabase.rpc("contrats_sans_posteur");
  if (error) return { ok: false, error: error.message };
  type Ligne = { contrat_id: string; organisation_id: string | null; nom: string | null; titre: string | null; debut_at: string | null; proposition: string };
  const cibles = ((liste ?? []) as Ligne[]).filter((c) => c.proposition === "relier" && (!contrats || contrats.includes(String(c.contrat_id))));
  if (confirmer && await automationEnPause(supabase)) return { ok: false, error: PAUSE };
  const [hms, { data: hmNotees }, { data: comptesPays }] = await Promise.all([
    hmsDeLOs(supabase),
    supabase.from("hm_upwork").select("upwork_id, hm_id").not("hm_id", "is", null),
    supabase.from("comptes").select("pays, langue").not("pays", "is", null),
  ]);
  const notees = new Map((hmNotees ?? []).map((h) => [String(h.upwork_id), String(h.hm_id)]));
  const languesPays = (comptesPays ?? []) as { pays: string | null; langue: string | null }[];
  const nomHm = new Map(hms.map((h) => [h.id, [h.prenom, h.nom].filter(Boolean).join(" ")]));
  const prochain = prochainLundiParis();
  const lignes: Record<string, unknown>[] = [];
  for (const c of cibles) {
    const contrat = String(c.contrat_id);
    const ligne: Record<string, unknown> = { contrat_id: contrat, nom: c.nom, titre: c.titre };
    lignes.push(ligne);
    const { data: deja } = await supabase.from("profiles").select("id").eq("upwork_contract_id", contrat).limit(1);
    if ((deja ?? []).length) {
      ligne.erreur = "un profil est déjà relié à ce contrat : rien créé";
      continue;
    }
    const { data: connu } = await supabase.from("accueils").select("*").eq("contrat_id", contrat).maybeSingle();
    ligne.avant = connu
      ? { statut: connu.statut, pays: connu.pays, hm: connu.hm_id ? nomHm.get(String(connu.hm_id)) ?? connu.hm_id : null, cohorte: connu.cohorte_lundi }
      : null;
    const infos = await lireInfosContrat(supabase, par, { contrat_id: contrat, organisation_id: c.organisation_id }, connu ?? null, true);
    const details = infos.details;
    if (!details) {
      ligne.erreur = infos.erreur ?? "contrat illisible";
      continue;
    }
    const { data: salon } = await supabase.from("upwork_salons").select("messages").eq("contrat_id", contrat).maybeSingle();
    let pays = infos.loc?.pays ?? null;
    let source: string | null = pays ? "lieu Upwork" : null;
    if (!pays) {
      pays = paysDeReponse(Array.isArray(salon?.messages) ? salon.messages : null);
      if (pays) source = "réponse « Which country »";
    }
    if (!pays) {
      pays = paysDansTexte(details.job_titre ?? c.titre);
      if (pays) source = "titre de l'annonce";
    }
    const hm = hmDuContrat(details, hms, notees);
    const debut = details.debut_at ?? c.debut_at;
    const { data: lundiContrat } = await supabase.rpc("cohorte_lundi_de_pays", { p_at: new Date(debut ?? Date.now()).toISOString(), p_pays: null });
    const cohorte = cohorteRecrue(lundiContrat ? String(lundiContrat) : null, prochain);
    const langue = langueDePays(pays, languesPays);
    const manque = [!pays && "pays", !hm.hm_id && `HM (offre de ${hm.hm_nom ?? "?"})`, pays && !langue && "langue"].filter(Boolean);
    ligne.apres = { pays, source, hm: hm.hm_id ? nomHm.get(hm.hm_id) ?? hm.hm_nom : null, hm_upwork: hm.hm_nom, cohorte, langue, accepte_le: debut };
    if (manque.length) ligne.manque = manque;
    if (!confirmer || manque.length) continue;
    if (connu && !["a_relier", "simule", "a_creer", "erreur"].includes(String(connu.statut))) {
      ligne.erreur = `accueil déjà « ${connu.statut} » : rien créé`;
      continue;
    }
    if (connu?.classement) {
      ligne.erreur = `classé « ${connu.classement} » (${connu.classement_raison ?? "—"}) : rien créé`;
      continue;
    }
    const maintenant = new Date().toISOString();
    const { error: errVerrou } = await supabase.from("accueils").upsert({
      contrat_id: contrat, organisation_id: c.organisation_id, offre_id: details.offre_id, job_id: details.job_id,
      job_titre: details.job_titre, prenom: details.prenom ?? connu?.prenom ?? null, nom: details.nom ?? connu?.nom ?? null,
      debut_at: debut, hm_upwork_id: details.hm_upwork_id, pays, langue, hm_id: hm.hm_id, ...champsInfos(details, infos.loc),
      pays_source: source, cohorte_lundi: cohorte, relie_par: par, relie_at: maintenant,
      statut: "envoi", raison: "création en cours (relier sans welcome)", updated_at: maintenant,
    });
    if (errVerrou) {
      ligne.erreur = errVerrou.message;
      continue;
    }
    const r = await creerEtAccueillir(
      supabase, par,
      {
        contrat_id: contrat, organisation_id: c.organisation_id, prenom: details.prenom ?? connu?.prenom ?? null,
        nom: details.nom ?? connu?.nom ?? null, debut_at: debut, pays, langue, hm_id: hm.hm_id, tarif: null, cohorte_lundi: cohorte,
      },
      "", "", { sansBienvenue: true },
    );
    const { data: apres } = await supabase.from("accueils").select("statut, raison, poster_id, email").eq("contrat_id", contrat).maybeSingle();
    ligne.resultat = { statut: apres?.statut ?? null, poster_id: apres?.poster_id ?? null, email: apres?.email ?? null, raison: apres?.raison ?? null };
    if (r.erreur) ligne.erreur = r.erreur;
  }
  return { ok: lignes.every((l) => !l.erreur), confirmer, prochain_lundi: prochain, lignes };
}

/**
 * 1/11 : la HM a-t-elle déjà donné le login dans la conversation Upwork du
 * contrat (login @sophia.com, email du posteur ou lien du dashboard, envoyé de
 * notre côté) ? Lecture seule ; toute la conversation lue, pas seulement les 10
 * derniers messages.
 */
async function hmADonneLeLogin(
  supabase: Supabase,
  par: string | null,
  contrat: string,
  organisation: string | null,
  email: string | null,
): Promise<{ deja: boolean; extrait: string | null; erreur: string | null }> {
  try {
    const { data: s } = await supabase.from("upwork_salons").select("room_id, freelance_id").eq("contrat_id", contrat).maybeSingle();
    let room = (s?.room_id as string | null) ?? null;
    let freelance = (s?.freelance_id as string | null) ?? null;
    if (!room || !freelance) {
      const salon = await lire(supabase, { par, action: "contexte_salon", query: REQUETE_SALON_POSTEUR, variables: { id: contrat }, tenant: organisation });
      room = (salon.data?.contractRoom?.id as string | undefined) ?? null;
      freelance = (salon.data?.contractDetails?.freelancer?.id as string | undefined) ?? null;
      if (!room || !freelance) return { deja: false, extrait: null, erreur: salon.erreur ?? "conversation introuvable" };
    }
    const msgs = await lire(supabase, { par, action: "contexte_messages", query: REQUETE_MESSAGES_SALON, variables: { r: room }, tenant: organisation });
    if (msgs.erreur) return { deja: false, extrait: null, erreur: msgs.erreur };
    // deno-lint-ignore no-explicit-any
    const tous = derniersMessagesSalon(((msgs.data?.roomStories?.edges ?? []) as any[]).map((e) => e?.node), freelance, 1000);
    const m = loginDejaDonne(tous, email, new URL(OS_URL).host);
    return { deja: m !== null, extrait: m ? `${m.at.slice(0, 10)} : ${m.texte.slice(0, 120)}` : null, erreur: null };
  } catch (e) {
    return { deja: false, extrait: null, erreur: messageErreur(e) };
  }
}

/**
 * 1/11 : qui recevra un welcome au passage sur On (bienvenues_a_envoyer), et
 * pour un profil créé par la HM, si elle a déjà donné le login dans la
 * conversation. Lecture seule : rien n'est envoyé ni changé.
 */
async function apercuBienvenues(supabase: Supabase, par: string | null) {
  const { data, error } = await supabase.rpc("bienvenues_a_envoyer");
  if (error) return { ok: false, error: error.message };
  const lignes: Record<string, unknown>[] = [];
  for (const b of (data ?? []) as { contrat_id: string; poster_id: string; nom: string | null; hm_nom: string | null; pays: string | null; cas: string }[]) {
    const ligne: Record<string, unknown> = { ...b };
    lignes.push(ligne);
    if (b.cas === "os_sans_welcome") {
      ligne.verdict = "os_envoie";
      continue;
    }
    const { data: p } = await supabase.from("profiles").select("email").eq("id", b.poster_id).maybeSingle();
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", b.contrat_id).limit(1).maybeSingle();
    const lu = await hmADonneLeLogin(supabase, par, b.contrat_id, (uc?.organisation_id as string | null) ?? null, (p?.email as string | null) ?? null);
    ligne.verdict = lu.erreur ? "illisible" : lu.deja ? "deja_hm" : p?.email ? "os_envoie_login_existant" : "pas_de_login";
    ligne.extrait = lu.extrait;
    ligne.erreur = lu.erreur;
  }
  return { ok: true, lignes };
}

/** 1/11 : sur On, le welcome des recrues créées sans welcome (au plus 20 par passage). */
async function envoyerBienvenuesEnAttente(supabase: Supabase, par: string | null, modele: string, slack: string) {
  // 10/11 : une bienvenue repoussée (Upwork plein) attend son heure (le lendemain 8 h Paris) ; les plus anciennes d'abord.
  const { data } = await supabase.from("accueils").select("contrat_id, organisation_id, prenom, nom, hm_id, poster_id")
    .eq("bienvenue_attente", true).is("message_at", null).not("poster_id", "is", null)
    .or(`bienvenue_apres.is.null,bienvenue_apres.lte.${new Date().toISOString()}`)
    .order("updated_at").limit(20);
  const bilan = { envoyes: 0, erreurs: [] as string[] };
  for (const a of data ?? []) {
    const r = await accueillirExistant(
      supabase, par,
      { contrat_id: String(a.contrat_id), organisation_id: a.organisation_id, prenom: a.prenom, nom: a.nom, hm_id: a.hm_id },
      String(a.poster_id), modele, slack, { creePar: "os" },
    );
    if (r.erreur) {
      bilan.erreurs.push(`${a.contrat_id} : ${r.erreur}`);
      continue;
    }
    await supabase.from("accueils").update({ bienvenue_attente: false }).eq("contrat_id", a.contrat_id);
    bilan.envoyes++;
  }
  return bilan;
}

/** 10/11 : demain 8 h à Paris (l'heure où partent les bienvenues repoussées). */
export function demainHuitHeuresParis(maintenant = new Date()): string {
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(maintenant.getTime() + 86_400_000));
  // 8 h Paris = 7 h UTC en hiver, 6 h UTC en été : l'heure exacte vient du décalage de Paris ce jour-là.
  const midi = new Date(`${jour}T12:00:00Z`);
  const heureParis = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(midi));
  return new Date(Date.UTC(midi.getUTCFullYear(), midi.getUTCMonth(), midi.getUTCDate(), 8 - (heureParis - 12))).toISOString();
}

/**
 * 10/11 : Upwork plein (réserve des 15 bienvenues comprise) : la bienvenue passe
 * en file d'attente et part en premier le lendemain à 8 h (Paris). La HM du
 * contrat est prévenue sur Slack (rien à faire de sa part).
 */
async function bienvenueDemain(supabase: Supabase, hmId: string | null, prenom: string | null, contrat: string) {
  const apres = demainHuitHeuresParis();
  if (hmId) {
    const nom = (prenom ?? "").trim() || "the new recruit";
    await ecrireAuPosteur(supabase, hmId,
      `Upwork daily limit reached: the welcome message for ${nom} (contract ${contrat}) will be sent automatically tomorrow at 8:00 (Paris time). Nothing to do.`)
      .catch((e) => console.error("[upwork] alerte HM bienvenue", messageErreur(e)));
  }
  return { raison: RAISON_BIENVENUE_DEMAIN, bienvenue_attente: true, bienvenue_apres: apres };
}

const RAISON_BIENVENUE_DEMAIN = "Upwork plein : la bienvenue part demain à 8 h (Paris)";

/** Le posteur s'est-il déjà connecté à l'OS (auth.users.last_sign_in_at, ou une connexion notée) ? */
async function dejaConnecte(supabase: Supabase, posterId: string): Promise<boolean> {
  const { data } = await supabase.auth.admin.getUserById(posterId).catch(() => ({ data: null }));
  if (data?.user?.last_sign_in_at) return true;
  const { count } = await supabase.from("recrue_evenements").select("poster_id", { count: "exact", head: true })
    .eq("poster_id", posterId).eq("type", "connexion");
  return (count ?? 0) > 0;
}

/**
 * Prompt 25 MAJ : le profil existe déjà (créé par la HM, même contrat ou même
 * nom et même pays). Le contrat lui est relié (s'il n'en a pas), la bienvenue
 * part avec son login. Un profil relié à un autre contrat : rien (doublon).
 */
async function accueillirExistant(
  supabase: Supabase,
  par: string | null,
  base: Record<string, unknown> & { contrat_id: string; hm_id: string | null },
  posterId: string,
  modele: string,
  slack: string,
  opts: { creePar?: "hm" | "os" } = {},
): Promise<{ erreur: string | null }> {
  // 1/11 : par défaut, un profil existant a été créé par la HM ; « os » : créé par l'OS sans welcome (relier_contrats).
  const creeParHm = (opts.creePar ?? "hm") === "hm";
  const { data: p } = await supabase.from("profiles")
    .select("id, prenom, email, cohorte_lundi, upwork_contract_id, must_change_password, is_active")
    .eq("id", posterId).maybeSingle();
  if (!p?.is_active || (p.upwork_contract_id && String(p.upwork_contract_id) !== base.contrat_id)) {
    await supabase.from("accueils").upsert({ ...base, statut: "doublon", raison: "profil existant inactif ou relié à un autre contrat" });
    return { erreur: null };
  }
  if (!p.upwork_contract_id) {
    const { error } = await supabase.from("profiles").update({ upwork_contract_id: base.contrat_id }).eq("id", posterId).is("upwork_contract_id", null);
    if (error) return { erreur: `liaison du contrat : ${error.message}` };
  }
  const cohorte = String(p.cohorte_lundi ?? "");
  // 31/10 : welcome coupé : le contrat est relié, rien n'est envoyé, le mot de passe ne change pas (la HM a donné les logins).
  if (await bienvenueCoupee(supabase, base.contrat_id)) {
    await supabase.from("accueils").upsert({
      ...base, statut: "cree", poster_id: posterId, cohorte_lundi: cohorte || null,
      raison: "accueil_auto = off : recrue créée par la HM, contrat relié, pas de welcome de l'OS", relie_at: new Date().toISOString(),
    });
    return { erreur: null };
  }
  if (creeParHm) {
    // 1/11 : la HM a-t-elle déjà donné le login dans la conversation Upwork ? Alors pas de welcome en double.
    const lu = await hmADonneLeLogin(supabase, par, base.contrat_id, (base.organisation_id as string | null) ?? null, (p.email as string | null) ?? null);
    if (lu.erreur) return { erreur: `conversation Upwork illisible, welcome non envoyé (repris au prochain passage) : ${lu.erreur}` };
    if (lu.deja) {
      await supabase.from("accueils").upsert({
        ...base, statut: "doublon", poster_id: posterId, cohorte_lundi: cohorte || null, raison: RAISON_WELCOME_HM,
        relie_at: new Date().toISOString(), bienvenue_attente: false,
      });
      return { erreur: null };
    }
    // Pas de login connu : pas de welcome (on ne crée jamais un mot de passe pour un posteur de la HM).
    if (!p.email) {
      await supabase.from("accueils").upsert({
        ...base, statut: "doublon", poster_id: posterId, cohorte_lundi: cohorte || null,
        raison: "créée par la HM, aucun login connu : pas de welcome de l'OS", relie_at: new Date().toISOString(),
      });
      return { erreur: null };
    }
  }
  await supabase.from("accueils").upsert({
    ...base, statut: "envoi", poster_id: posterId, cohorte_lundi: cohorte || null,
    raison: creeParHm ? "recrue déjà créée par la HM : contrat relié, bienvenue envoyée (login existant, lien Set my password)" : "créée par l'OS : bienvenue envoyée",
    relie_at: new Date().toISOString(),
  });
  const fin = async (champs: Record<string, unknown>) =>
    await supabase.from("accueils").update({ ...champs, updated_at: new Date().toISOString() }).eq("contrat_id", base.contrat_id);
  // 1/11 : aucun mot de passe n'est changé ni écrit (Upwork) : le welcome donne le login et le lien
  // « Set my password » (usage unique, 14 jours) ; la recrue choisit son mot de passe.
  const pret = await texteBienvenue(supabase, posterId, messageAccueil(modele, {
    prenom: (p.prenom as string | null) ?? (base.prenom as string | null) ?? null, url: OS_URL, email: (p.email as string | null) ?? "",
    slack, cohorte_lundi: cohorte,
    handle: await handleACreer(supabase, posterId),
    niche: await nicheDuPosteur(supabase, posterId),
  }));
  if (pret.erreur) {
    const erreur = `message de bienvenue : ${pret.erreur}`;
    await fin({ statut: "erreur", raison: erreur });
    return { erreur };
  }
  const texte = pret.texte;
  const envoi = await envoyerMessage(supabase, par, base.contrat_id, texte);
  if (!envoi.ok && envoi.budget) {
    // 10/11 : Upwork plein : la bienvenue part en premier demain à 8 h (Paris) ; la HM est prévenue sur Slack.
    await fin({ statut: "cree", ...(await bienvenueDemain(supabase, base.hm_id, (p?.prenom as string | null) ?? (base.prenom as string | null) ?? null, base.contrat_id)), message_texte: texte });
    return { erreur: null };
  }
  if (!envoi.ok) {
    const erreur = `message de bienvenue : ${"error" in envoi ? envoi.error : "non envoyé"}`;
    await fin({ statut: "erreur", raison: erreur, message_texte: texte });
    return { erreur };
  }
  await fin({ statut: "envoye", message_texte: texte, message_at: new Date().toISOString() });
  return { erreur: null };
}

// ---------------------------------------------------------------------------
// Vérification quotidienne
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Système du 2 nov., partie A : les annonces depuis les posteurs déjà embauchés
// ---------------------------------------------------------------------------

const REQUETE_ANNONCE_CONTRAT = `query AnnonceContrat($id: ID!) { contractDetails(id: $id) { id job { id content { title } } } }`;

async function amorcerAnnonces(supabase: Supabase, par: string | null) {
  const { data: posteurs, error } = await supabase
    .from("profiles")
    .select("id, manager_id, tarif_hebdo, upwork_contract_id")
    .eq("is_active", true)
    .not("upwork_contract_id", "is", null);
  if (error) throw error;
  const ids = (posteurs ?? []).map((p) => p.id as string);
  const [{ data: comptes }, { data: contrats }, { data: connues }] = await Promise.all([
    // 29/11 : par lots (468 posteurs Upwork actifs), puis remis dans l'ordre de création.
    lireParLots<{ poster_id: string; pays: string | null; langue: string | null; created_at: string }>(ids, "annonces : comptes", (lot) =>
      supabase.from("comptes").select("poster_id, pays, langue, created_at").in("poster_id", lot).eq("type_compte", "perso"))
      .then((data) => ({ data: data.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))) })),
    supabase.from("upwork_contrats").select("contrat_id, organisation_id").not("contrat_id", "is", null),
    supabase.from("annonces_pays").select("job_id, pays, generique, maj_par"),
  ]);
  const compteDe = new Map<string, { pays: string | null; langue: string | null }>();
  for (const c of comptes ?? []) if (!compteDe.has(c.poster_id)) compteDe.set(c.poster_id, { pays: c.pays, langue: c.langue });
  const tenantDe = new Map((contrats ?? []).map((c) => [String(c.contrat_id), (c.organisation_id as string | null) ?? null]));

  // Le jeton renouvelé une fois, puis les lectures par paquets de 8.
  await jetonValide(supabase, par);
  const lignes: PosteurAnnonce[] = [];
  const erreurs: string[] = [];
  const liste = posteurs ?? [];
  for (let i = 0; i < liste.length; i += 8) {
    await Promise.all(liste.slice(i, i + 8).map(async (p) => {
      const contrat = String(p.upwork_contract_id);
      const r = await lire(supabase, { par, action: "annonce_contrat", query: REQUETE_ANNONCE_CONTRAT, variables: { id: contrat }, tenant: tenantDe.get(contrat) ?? null });
      const job = r.data?.contractDetails?.job;
      if (!job?.id) {
        erreurs.push(`${contrat} : ${r.erreur ?? "annonce introuvable"}`);
        return;
      }
      const c = compteDe.get(p.id as string);
      lignes.push({
        job_id: String(job.id),
        titre: job.content?.title ?? null,
        pays: c?.pays ?? null,
        langue: c?.langue ?? null,
        hm_id: (p.manager_id as string | null) ?? null,
        tarif: p.tarif_hebdo === null ? null : Number(p.tarif_hebdo),
      });
    }));
  }

  // Une annonce déjà dite (pays, générique ou modifiée à la main) ne change jamais.
  const dites = new Set((connues ?? []).filter((a) => a.pays || a.generique || a.maj_par).map((a) => a.job_id as string));
  const deduites = annoncesDepuisPosteurs(lignes).filter((a) => !dites.has(a.job_id));
  if (deduites.length > 0) {
    const { error: errUp } = await supabase.from("annonces_pays").upsert(
      deduites.map(({ posteurs: _n, ...a }) => ({ ...a, maj_at: new Date().toISOString() })),
      { onConflict: "job_id" },
    );
    if (errUp) throw errUp;
  }
  return {
    ok: erreurs.length === 0,
    posteurs: liste.length,
    lus: lignes.length,
    annonces: deduites.length,
    avec_pays: deduites.filter((a) => a.pays).length,
    generiques: deduites.filter((a) => a.generique).length,
    deja_dites: dites.size,
    erreurs: erreurs.slice(0, 20),
  };
}

// ---------------------------------------------------------------------------
// Système du 2 nov., partie E : les messages des posteurs sur Upwork
// ---------------------------------------------------------------------------

/** La conversation d'un contrat et l'id du freelancer (vérifiés le 28/10 : story.user.id = freelancer.id). */
const REQUETE_SALON_POSTEUR = `query SalonPosteur($id: ID!) {
  contractDetails(id: $id) { id freelancer { id } }
  contractRoom(contractId: $id) { id }
}`;
const REQUETE_MESSAGES_SALON = `query MessagesSalon($r: ID!) {
  roomStories(filter: { roomId_eq: $r }) { edges { node { id createdDateTime message user { id } } } }
}`;

/**
 * 0503 : toute la conversation que l'OS vient de lire → upwork_messages (les
 * deux sens, l'auteur Upwork), sans aucun appel de plus. La base filtre (VIk
 * Studios seulement, depuis le 1er octobre et le début du contrat) et masque
 * les mots de passe. Une erreur ici ne bloque jamais la lecture.
 */
async function garderConversation(
  supabase: Supabase,
  c: { contrat_id: string; poster_id: string | null },
  room: string,
  freelance: string,
  // deno-lint-ignore no-explicit-any
  noeuds: any[],
  source: string,
): Promise<void> {
  const messages = noeuds
    .filter((n) => n?.id && String(n.message ?? "").trim() && !Number.isNaN(Date.parse(n.createdDateTime)))
    .map((n) => ({
      id: String(n.id),
      at: new Date(n.createdDateTime).toISOString(),
      texte: decoderHtml(String(n.message).trim()).slice(0, 4000),
      de: n.user?.id === freelance ? "posteur" : "nous",
      auteur_id: n.user?.id ? String(n.user.id) : null,
    }));
  if (messages.length === 0) return;
  const { error } = await supabase.rpc("upwork_messages_garder", {
    p_contrat: c.contrat_id, p_poster: c.poster_id, p_room: room, p_messages: messages, p_source: source,
  });
  if (error) console.error("[upwork] garder conversation", c.contrat_id, error.message);
}

/**
 * 0504 : la reprise de l'historique, une seule fois par conversation : au plus
 * `upwork_reprise_par_passage` conversations VIk Studios jamais lues en entier,
 * une à la fois (2 appels de lecture au plus chacune), la nuit (cron), jamais
 * en pause, et on s'arrête à la 1re limite d'Upwork. Aucun message n'est envoyé.
 */
async function repriseConversations(supabase: Supabase, par: string | null) {
  if (await automationEnPause(supabase)) return { ok: true, ignore: PAUSE };
  const heure = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/Paris" }).format(new Date()));
  if (heure < 1 || heure >= 5) return { ok: true, ignore: "la reprise ne tourne que la nuit (01:00–05:00, Paris)" };
  const { data: regl } = await supabase.from("reglages").select("valeur").eq("cle", "upwork_reprise_par_passage").maybeSingle();
  const max = Number.isFinite(Number(regl?.valeur)) ? Math.max(0, Math.min(50, Number(regl?.valeur))) : 20;
  const { data, error } = await supabase.rpc("upwork_reprise_a_faire", { p_limite: max });
  if (error) throw error;
  const liste = (data ?? []) as { contrat_id: string; poster_id: string | null; organisation_id: string | null; room_id: string | null; freelance_id: string | null }[];
  const bilan = { a_lire: liste.length, lues: 0, erreurs: [] as string[], arret: null as string | null };
  for (const c of liste) {
    const noterErreur = async (e: string) => {
      const { data: r } = await supabase.from("upwork_reprise").select("essais").eq("contrat_id", c.contrat_id).maybeSingle();
      await supabase.from("upwork_reprise").upsert({ contrat_id: c.contrat_id, erreur: e.slice(0, 500), essais: Number(r?.essais ?? 0) + 1 });
      bilan.erreurs.push(`${c.contrat_id} : ${e}`);
    };
    let room = c.room_id;
    let freelance = c.freelance_id;
    if (!room || !freelance) {
      const salon = await lire(supabase, { par, action: "reprise_salon", query: REQUETE_SALON_POSTEUR, variables: { id: c.contrat_id }, tenant: c.organisation_id });
      room = (salon.data?.contractRoom?.id as string | undefined) ?? null;
      freelance = (salon.data?.contractDetails?.freelancer?.id as string | undefined) ?? null;
      if (!room || !freelance) {
        await noterErreur(salon.erreur ?? "conversation introuvable");
        if (salon.erreur && /limit|429|too many/i.test(salon.erreur)) { bilan.arret = salon.erreur; break; }
        continue;
      }
    }
    const msgs = await lire(supabase, { par, action: "reprise_messages", query: REQUETE_MESSAGES_SALON, variables: { r: room }, tenant: c.organisation_id });
    if (msgs.erreur) {
      await noterErreur(msgs.erreur);
      if (/limit|429|too many/i.test(msgs.erreur)) { bilan.arret = msgs.erreur; break; }
      continue;
    }
    // deno-lint-ignore no-explicit-any
    await garderConversation(supabase, c, room, freelance, ((msgs.data?.roomStories?.edges ?? []) as any[]).map((e) => e?.node), "reprise");
    await supabase.from("upwork_reprise").upsert({ contrat_id: c.contrat_id, lu_at: new Date().toISOString(), source: "reprise", erreur: null });
    bilan.lues++;
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

/** 10/11 : la liste des salons du compte (le plus récent d'abord) et la date de leur dernier message. */
const REQUETE_LISTE_SALONS = `query ListeSalons($after: String) {
  roomList(pagination: { first: 100, after: $after }, sortOrder: DESC) {
    edges { node { id contractId latestStory { createdDateTime } } }
    pageInfo { endCursor hasNextPage }
  }
}`;

/** 10/11 : au plus 10 pages (1 000 salons) par passage. */
const LISTE_SALONS_PAGES_MAX = 10;

/**
 * 10/11 (Upwork saturé) : quels contrats relire. Un appel par page de la liste
 * des salons : un contrat est relu si son salon a un message plus récent que
 * notre dernière lecture (upwork_lectures), ou s'il n'est pas dans la liste et
 * n'a pas été lu depuis 6 h. Liste illisible : null (on relit tout, comme avant).
 */
async function triParActivite(supabase: Supabase, par: string | null, type: string, contrats: string[]) {
  if (contrats.length === 0) return { aLire: new Set<string>(), salons: new Map<string, string>(), activites: new Map<string, string>(), source: "vide" };
  const voulus = new Set(contrats);
  const salons = new Map<string, string>();
  const activites = new Map<string, string>();
  // 11/11 : la liste des salons est lue dans l'organisation de chaque contrat (en-tête tenant) ;
  // sans elle, Upwork renvoie les salons de l'organisation par défaut (aucun contrat actuel).
  const orgs = new Map<string, number>();
  for (let i = 0; i < contrats.length; i += 200) {
    const { data } = await supabase.from("upwork_contrats").select("contrat_id, organisation_id").in("contrat_id", contrats.slice(i, i + 200));
    for (const x of data ?? []) if (x.organisation_id) orgs.set(String(x.organisation_id), (orgs.get(String(x.organisation_id)) ?? 0) + 1);
  }
  let lue = false;
  for (const tenant of [...orgs.entries()].sort((a, b) => b[1] - a[1]).map(([o]) => o)) {
    let apres: string | null = null;
    for (let page = 0; page < LISTE_SALONS_PAGES_MAX; page++) {
      const r = await lire(supabase, { par, action: `${type}_liste_salons`, query: REQUETE_LISTE_SALONS, variables: { after: apres }, tenant });
      const liste = r.data?.roomList;
      if (!liste) break;
      lue = true;
      // deno-lint-ignore no-explicit-any
      for (const e of (liste.edges ?? []) as any[]) {
        const id = e?.node?.contractId ? String(e.node.contractId) : null;
        if (!id || !voulus.has(id)) continue;
        salons.set(id, String(e.node.id));
        if (e.node.latestStory?.createdDateTime) activites.set(id, new Date(e.node.latestStory.createdDateTime).toISOString());
      }
      if (salons.size >= voulus.size || !liste.pageInfo?.hasNextPage) break;
      apres = liste.pageInfo.endCursor ?? null;
    }
    if (salons.size >= voulus.size) break;
  }
  if (!lue) return null;
  return await finTri();

  async function finTri() {
    const { data: lus } = await supabase.from("upwork_lectures").select("cle, lu_at, activite_at")
      .in("cle", contrats.map((c) => `${type}:${c}`));
    const dernier = new Map((lus ?? []).map((x) => [String(x.cle).slice(type.length + 1), x as { lu_at: string; activite_at: string | null }]));
    const aLire = new Set<string>();
    const sixHeures = Date.now() - 6 * 3_600_000;
    for (const c of contrats) {
      const act = activites.get(c);
      const lu = dernier.get(c);
      if (act) {
        if (!lu?.activite_at || new Date(act).getTime() > new Date(lu.activite_at).getTime()) aLire.add(c);
      } else if (!lu || new Date(lu.lu_at).getTime() < sixHeures) aLire.add(c);
    }
    return { aLire, salons, activites, source: "liste_salons" };
  }
}

/** 10/11 : le salon et le freelance déjà connus de chaque contrat (upwork_salons). */
async function salonsDeContrats(supabase: Supabase, contrats: string[]): Promise<Map<string, { room_id: string | null; freelance_id: string | null }>> {
  const m = new Map<string, { room_id: string | null; freelance_id: string | null }>();
  for (let i = 0; i < contrats.length; i += 200) {
    const { data } = await supabase.from("upwork_salons").select("contrat_id, room_id, freelance_id").in("contrat_id", contrats.slice(i, i + 200));
    for (const x of data ?? []) m.set(String(x.contrat_id), { room_id: x.room_id ?? null, freelance_id: x.freelance_id ?? null });
  }
  return m;
}

/** Prompt 21, A2 : 5 conversations à la fois au plus (Upwork : 10 requêtes par seconde). */
const REPONSES_EN_PARALLELE = 5;

async function lireReponsesUpwork(supabase: Supabase, par: string | null, posteurs: string[] | null = null) {
  // Toutes les conversations où l'OS a écrit depuis 14 jours (0413) ; `posteurs` : juste avant un Kill.
  const { data: cibles, error } = await supabase.rpc("reponses_cibles_upwork_v2", { p_posteurs: posteurs });
  if (error) throw error;
  const toutes = (cibles ?? []) as { poster_id: string; contrat_id: string; organisation_id: string | null; depuis: string }[];
  // 10/11 (Upwork saturé) : un seul appel (la liste des salons et leur dernier message), puis seulement
  // les salons qui ont un message plus récent que notre dernière lecture. `posteurs` (avant un Kill) : tout.
  const tri = posteurs ? null : await triParActivite(supabase, par, "reponses", toutes.map((c) => c.contrat_id));
  const liste = tri ? toutes.filter((c) => tri.aLire.has(c.contrat_id)) : toutes;
  const bilan = { cibles: toutes.length, a_lire: liste.length, sans_nouveau: toutes.length - liste.length, liste_salons: tri?.source ?? "toutes", nouveaux: 0, erreurs: [] as string[], posteurs_nouveaux: [] as string[] };
  const salonsConnus = await salonsDeContrats(supabase, liste.map((c) => c.contrat_id));
  const lireUne = async (c: (typeof liste)[number]) => {
    try {
      // 10/11 : le salon et le freelance déjà connus (upwork_salons, liste des salons) : pas d'appel « salon ».
      const connu = salonsConnus.get(c.contrat_id);
      let roomId = tri?.salons.get(c.contrat_id) ?? connu?.room_id ?? undefined;
      let freelancer = connu?.freelance_id ?? undefined;
      if (!roomId || !freelancer) {
        const salon = await lire(supabase, { par, action: "reponses_salon", query: REQUETE_SALON_POSTEUR, variables: { id: c.contrat_id }, tenant: c.organisation_id });
        roomId = salon.data?.contractRoom?.id as string | undefined;
        freelancer = salon.data?.contractDetails?.freelancer?.id as string | undefined;
        if (!roomId || !freelancer) {
          bilan.erreurs.push(`${c.contrat_id} : ${salon.erreur ?? "conversation introuvable"}`);
          return;
        }
      }
      const msgs = await lire(supabase, { par, action: "reponses_messages", query: REQUETE_MESSAGES_SALON, variables: { r: roomId }, tenant: c.organisation_id });
      if (msgs.erreur) {
        bilan.erreurs.push(`${c.contrat_id} : ${msgs.erreur}`);
        return;
      }
      const depuis = new Date(c.depuis).getTime();
      await noterLecture(supabase, "reponses", c.contrat_id, tri?.activites.get(c.contrat_id) ?? null);
      // deno-lint-ignore no-explicit-any
      await garderConversation(supabase, c, roomId, freelancer, ((msgs.data?.roomStories?.edges ?? []) as any[]).map((e) => e?.node), "reponses");
      // deno-lint-ignore no-explicit-any
      const nouveaux = ((msgs.data?.roomStories?.edges ?? []) as any[])
        .map((e) => e?.node)
        .filter((n) => n?.id && n.user?.id === freelancer && String(n.message ?? "").trim() && new Date(n.createdDateTime).getTime() > depuis);
      for (const n of nouveaux) {
        const { error: errIns } = await supabase.from("posteur_reponses").insert({
          poster_id: c.poster_id,
          canal: "upwork",
          source_id: String(n.id),
          texte: String(n.message).slice(0, 4000),
          recu_at: new Date(n.createdDateTime).toISOString(),
        });
        if (!errIns) {
          bilan.nouveaux++;
          if (!bilan.posteurs_nouveaux.includes(c.poster_id)) bilan.posteurs_nouveaux.push(c.poster_id);
        } else if (errIns.code !== "23505") bilan.erreurs.push(`${c.contrat_id} : ${errIns.message}`);
      }
    } catch (e) {
      bilan.erreurs.push(`${c.contrat_id} : ${messageErreur(e)}`);
    }
  };
  for (let i = 0; i < liste.length; i += REPONSES_EN_PARALLELE) {
    await Promise.all(liste.slice(i, i + REPONSES_EN_PARALLELE).map(lireUne));
  }
  return { ok: bilan.erreurs.length === 0, ...bilan };
}

/**
 * Prompt 27 : la conversation Upwork de chaque contrat actif (masterlist,
 * colonne Context). Lecture seule : les 10 derniers messages des deux côtés
 * sont gardés dans `upwork_salons`, sans rien classer ni répondre. Le salon
 * (room) est retenu après la 1re lecture : une seule requête ensuite.
 */
/** Les derniers messages de la conversation d'un contrat (lecture seule) → upwork_salons. null : lu. */
async function lireSalon(
  supabase: Supabase,
  par: string | null,
  c: { poster_id: string | null; contrat_id: string; organisation_id: string | null; room_id: string | null; freelance_id: string | null },
): Promise<string | null> {
  const noter = async (champs: Record<string, unknown>) =>
    await supabase.from("upwork_salons").upsert({ contrat_id: c.contrat_id, poster_id: c.poster_id, lu_at: new Date().toISOString(), ...champs });
  try {
    let room = c.room_id;
    let freelance = c.freelance_id;
    if (!room || !freelance) {
      const salon = await lire(supabase, { par, action: "contexte_salon", query: REQUETE_SALON_POSTEUR, variables: { id: c.contrat_id }, tenant: c.organisation_id });
      room = (salon.data?.contractRoom?.id as string | undefined) ?? null;
      freelance = (salon.data?.contractDetails?.freelancer?.id as string | undefined) ?? null;
      if (!room || !freelance) {
        await noter({ erreur: salon.erreur ?? "conversation introuvable" });
        return salon.erreur ?? "conversation introuvable";
      }
    }
    const msgs = await lire(supabase, { par, action: "contexte_messages", query: REQUETE_MESSAGES_SALON, variables: { r: room }, tenant: c.organisation_id });
    if (msgs.erreur) {
      await noter({ room_id: room, freelance_id: freelance, erreur: msgs.erreur });
      return msgs.erreur;
    }
    // deno-lint-ignore no-explicit-any
    const noeuds = ((msgs.data?.roomStories?.edges ?? []) as any[]).map((e) => e?.node);
    await garderConversation(supabase, c, room, freelance, noeuds, "salon");
    const derniers = derniersMessagesSalon(noeuds, freelance);
    await noter({
      room_id: room, freelance_id: freelance, messages: derniers, erreur: null,
      dernier_posteur_at: derniers.find((m) => m.de === "posteur")?.at ?? null,
      dernier_nous_at: derniers.find((m) => m.de === "nous")?.at ?? null,
    });
    return null;
  } catch (e) {
    return messageErreur(e);
  }
}

/**
 * 0464 : les contrats actifs de VIk Studios sans profil OS (masterlist du samedi,
 * « Contracts with no poster ») : leurs milestones et leur conversation, relues
 * (lecture seule). Cron `contrats-sans-posteur`, chaque jour ; admin.
 */
async function lireContratsSansPosteur(supabase: Supabase, par: string | null) {
  const { data, error } = await supabase.rpc("contrats_sans_posteur");
  if (error) throw error;
  const liste = (data ?? []) as { contrat_id: string; organisation_id: string | null }[];
  const { data: salons } = liste.length
    ? await supabase.from("upwork_salons").select("contrat_id, room_id, freelance_id").in("contrat_id", liste.map((c) => c.contrat_id))
    : { data: [] };
  const salonDe = new Map((salons ?? []).map((x) => [String(x.contrat_id), x]));
  await jetonValide(supabase, par);
  const bilan = { contrats: liste.length, jalons: 0, salons: 0, erreurs: [] as string[] };
  for (let i = 0; i < liste.length; i += 5) {
    await Promise.all(liste.slice(i, i + 5).map(async (c) => {
      const r = await lire(supabase, { par, action: "sans_posteur_jalons", query: REQUETE_JALONS, variables: { id: c.contrat_id }, tenant: c.organisation_id });
      const cd = r.data?.contractDetails;
      await supabase.from("upwork_jalons").upsert({
        contrat_id: c.contrat_id, organisation_id: c.organisation_id, ...jalonAApprouver(cd),
        jalons: cd ? lireJalonsContrat(cd) : null, erreur: cd ? null : (r.erreur ?? "réponse sans contractDetails"), lu_at: new Date().toISOString(),
      }, { onConflict: "contrat_id" });
      if (cd) bilan.jalons++;
      else bilan.erreurs.push(`${c.contrat_id} : ${r.erreur ?? "milestones illisibles"}`);
      const s = salonDe.get(c.contrat_id);
      const e = await lireSalon(supabase, par, {
        poster_id: null, contrat_id: c.contrat_id, organisation_id: c.organisation_id,
        room_id: (s?.room_id as string | null) ?? null, freelance_id: (s?.freelance_id as string | null) ?? null,
      });
      if (e) bilan.erreurs.push(`${c.contrat_id} : ${e}`);
      else bilan.salons++;
    }));
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

/**
 * 07/12 (Max, Calyra) : les contrats actifs de Maximilien Kender, lus comme ceux de VIk Studios :
 * milestones (upwork_jalons) et conversation (upwork_salons, upwork_messages). Lecture seule :
 * rien n'est payé, fermé ni envoyé. Les moins récemment lus d'abord ; ~3 min par passage, la suite
 * au passage suivant. `contrats` : seulement ceux-là.
 */
async function lireOrgMk(supabase: Supabase, par: string | null, seulement: string[] | null) {
  const debut = Date.now();
  let q = supabase.from("upwork_contrats").select("contrat_id, organisation_id")
    .eq("organisation_id", ORG_MK).eq("actif", true).not("contrat_id", "is", null);
  if (seulement?.length) q = q.in("contrat_id", seulement);
  const { data, error } = await q;
  if (error) throw error;
  const ids = [...new Set((data ?? []).map((c) => String(c.contrat_id)))];
  const [{ data: jl }, { data: salons }, { data: profils }] = ids.length
    ? await Promise.all([
      supabase.from("upwork_jalons").select("contrat_id, lu_at").in("contrat_id", ids),
      supabase.from("upwork_salons").select("contrat_id, room_id, freelance_id").in("contrat_id", ids),
      supabase.from("profiles").select("id, upwork_contract_id").in("upwork_contract_id", ids),
    ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const luAt = new Map((jl ?? []).map((x) => [String(x.contrat_id), x.lu_at ? new Date(x.lu_at).getTime() : 0]));
  const salonDe = new Map((salons ?? []).map((x) => [String(x.contrat_id), x]));
  const posteurDe = new Map((profils ?? []).map((x) => [String(x.upwork_contract_id), String(x.id)]));
  const liste = ids.sort((a, b) => (luAt.get(a) ?? 0) - (luAt.get(b) ?? 0));
  if (liste.length) await jetonValide(supabase, par);
  const bilan = { contrats: liste.length, jalons: 0, salons: 0, restants: 0, erreurs: [] as string[] };
  for (let i = 0; i < liste.length; i += LOT_LECTURES) {
    if (Date.now() - debut > 180_000) { bilan.restants = liste.length - i; break; }
    await Promise.all(liste.slice(i, i + LOT_LECTURES).map(async (contrat) => {
      const r = await lire(supabase, { par, action: "mk_jalons", query: REQUETE_JALONS, variables: { id: contrat }, tenant: ORG_MK });
      const cd = r.data?.contractDetails;
      await supabase.from("upwork_jalons").upsert({
        contrat_id: contrat, organisation_id: ORG_MK, ...jalonAApprouver(cd),
        jalons: cd ? lireJalonsContrat(cd) : null, erreur: cd ? null : (r.erreur ?? "réponse sans contractDetails"), lu_at: new Date().toISOString(),
      }, { onConflict: "contrat_id" });
      if (cd) bilan.jalons++;
      else bilan.erreurs.push(`${contrat} : ${r.erreur ?? "milestones illisibles"}`);
      const s = salonDe.get(contrat);
      const e = await lireSalon(supabase, par, {
        poster_id: posteurDe.get(contrat) ?? null, contrat_id: contrat, organisation_id: ORG_MK,
        room_id: (s?.room_id as string | null) ?? null, freelance_id: (s?.freelance_id as string | null) ?? null,
      });
      if (e) bilan.erreurs.push(`${contrat} : ${e}`);
      else bilan.salons++;
    }));
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

/**
 * 0464 : fermer, sur un clic de l'admin (avec confirmation), un contrat de VIk
 * Studios sans profil OS. Seulement si le test de fermeture est bon et s'il ne
 * reste aucune milestone financée (relue juste avant) ; aucun message.
 */
async function fermerContratSansPosteur(supabase: Supabase, par: string | null, contratId: string) {
  if (await bloquer(supabase, { fonction: "upwork", action: "contrat_sans_posteur_fermer", cible: contratId })) return { ok: false, error: PAUSE };
  const { data, error } = await supabase.rpc("contrats_sans_posteur");
  if (error) throw error;
  const c = ((data ?? []) as { contrat_id: string; organisation_id: string | null }[]).find((x) => x.contrat_id === contratId);
  if (!c) return { ok: false, error: "ce contrat n'est pas dans « Contracts with no poster »" };
  if (!(await fermetureTestee(supabase))) return { ok: false, error: "le test de fermeture (Overview → Test contracts) n'a pas encore réussi" };
  await jetonValide(supabase, par);
  const r = await lire(supabase, { par, action: "sans_posteur_relire", query: REQUETE_JALONS, variables: { id: contratId }, tenant: c.organisation_id });
  if (!r.data?.contractDetails) return { ok: false, error: `milestones illisibles : ${r.erreur ?? "réponse vide"}` };
  const finances = lireJalonsContrat(r.data.contractDetails).filter((j) => ETATS_FINANCES.includes(j.etat));
  if (finances.length) return { ok: false, error: `encore financé : ${decrireJalons(finances)} (payer ou rembourser d'abord)` };
  const fe = await ecrire(supabase, {
    par, action: "sans_posteur_fermer", query: MUTATION_FERMER_CONTRAT, tenant: c.organisation_id, contrat: contratId,
    variables: { contractId: contratId, input: { reasonRef: await raisonFin(supabase) } },
  });
  if (fe.erreur || fe.data?.endContractByClient?.success !== true) return { ok: false, error: `fermeture : ${fe.erreur ?? "non confirmée par Upwork"}` };
  return { ok: true, ferme: true };
}

async function lireContexteUpwork(supabase: Supabase, par: string | null, posteurs: string[] | null, max: number) {
  // 11/11 : le passage du cron prend tous les contrats (400 au plus), trie par activité, puis lit `max` au plus ;
  // sinon les contrats sautés (sans nouveau message) gardent leur vieille date et reprennent les 120 places.
  const { data, error } = await supabase.rpc("contexte_cibles_upwork", { p_posteurs: posteurs, p_max: posteurs ? max : 400 });
  if (error) throw error;
  // 0469 : une room demandée par une page peut venir d'un contrat sans posteur (poster_id null).
  const toutes = (data ?? []) as { poster_id: string | null; contrat_id: string; organisation_id: string | null; room_id: string | null; freelance_id: string | null }[];
  // 10/11 (Upwork saturé) : le passage du cron relit seulement les salons qui ont un nouveau message.
  const tri = posteurs ? null : await triParActivite(supabase, par, "contexte", toutes.map((c) => c.contrat_id));
  const aLire = tri ? toutes.filter((c) => tri.aLire.has(c.contrat_id)).map((c) => ({ ...c, room_id: c.room_id ?? tri.salons.get(c.contrat_id) ?? null })) : toutes;
  const liste = aLire.slice(0, max);
  const bilan = { cibles: toutes.length, a_lire: aLire.length, sans_nouveau: toutes.length - aLire.length, lus: 0, erreurs: [] as string[] };
  const lireUn = async (c: (typeof liste)[number]) => {
    const erreur = await lireSalon(supabase, par, c);
    if (erreur) bilan.erreurs.push(`${c.contrat_id} : ${erreur}`);
    else {
      bilan.lus++;
      await noterLecture(supabase, "contexte", c.contrat_id, tri?.activites.get(c.contrat_id) ?? null);
    }
  };
  for (let i = 0; i < liste.length; i += REPONSES_EN_PARALLELE) {
    await Promise.all(liste.slice(i, i + REPONSES_EN_PARALLELE).map(lireUn));
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

// ---------------------------------------------------------------------------
// Prompt 25, mises à jour, point 8 : la HM a-t-elle vraiment envoyé ?
// ---------------------------------------------------------------------------

interface TacheMain {
  poster_id: string;
  type: string;
  periode: string;
  statut: string;
  texte: string | null;
  main_at: string;
  main_envoye_at: string | null;
  contrat_id: string;
  organisation_id: string | null;
}

/**
 * Les messages confiés aux HM (Upwork plein) : la conversation du contrat est
 * relue (30 min au plus entre deux lectures ; lire ne compte pas dans la
 * limite). Un nouveau message du côté client après l'heure de la tâche (pas
 * le freelance, pas un message parti par l'API) : envoyé, vérifié — même sans
 * « Sent ». « Sent » cliqué et rien 1 h après : « Sent cliqué, message
 * introuvable » (Needs you).
 */
async function verifierEnvoisMain(supabase: Supabase, par: string | null) {
  const bilan = { lues: 0, verifiees: 0, introuvables: 0, erreurs: [] as string[] };
  const { data, error } = await supabase.rpc("envois_main_a_verifier");
  if (error) throw error;
  const taches = (data ?? []) as TacheMain[];
  const parContrat = new Map<string, TacheMain[]>();
  for (const t of taches) parContrat.set(t.contrat_id, [...(parContrat.get(t.contrat_id) ?? []), t]);
  const maintenant = Date.now();
  const lireUn = async ([contrat, liste]: [string, TacheMain[]]) => {
    const tenant = liste[0]!.organisation_id;
    const salon = await lire(supabase, { par, action: "verif_main_salon", query: REQUETE_SALON_POSTEUR, variables: { id: contrat }, tenant });
    const roomId = salon.data?.contractRoom?.id as string | undefined;
    const freelancer = salon.data?.contractDetails?.freelancer?.id as string | undefined;
    if (!roomId || !freelancer) {
      bilan.erreurs.push(`${contrat} : ${salon.erreur ?? "conversation introuvable"}`);
      return;
    }
    const msgs = await lire(supabase, { par, action: "verif_main_messages", query: REQUETE_MESSAGES_SALON, variables: { r: roomId }, tenant });
    if (msgs.erreur) {
      bilan.erreurs.push(`${contrat} : ${msgs.erreur}`);
      return;
    }
    bilan.lues++;
    // Les messages partis par l'API (comptes de Max et d'Adrien) : pas ceux de la HM.
    const debut = liste.reduce((m, t) => (t.main_at < m ? t.main_at : m), liste[0]!.main_at);
    const { data: appels } = await supabase.from("upwork_appels").select("at").eq("action", "message").eq("contrat", contrat)
      .is("erreur", null).gte("at", debut);
    const parApi = (appels ?? []).map((a) => Date.parse(a.at as string));
    // deno-lint-ignore no-explicit-any
    const cote = ((msgs.data?.roomStories?.edges ?? []) as any[]).map((e) => e?.node)
      .filter((n) => n?.id && n.user?.id && n.user.id !== freelancer && String(n.message ?? "").trim())
      .map((n) => ({ at: Date.parse(n.createdDateTime), texte: String(n.message) }))
      .filter((n) => !parApi.some((a) => Math.abs(a - n.at) < 120_000));
    for (const t of liste) {
      const vu = cote.some((n) => n.at > Date.parse(t.main_at));
      if (vu) {
        const { error: errV } = await supabase.rpc("envoi_main_verifie", { p_poster: t.poster_id, p_type: t.type, p_periode: t.periode });
        if (errV) bilan.erreurs.push(`${contrat} ${t.type} : ${errV.message}`);
        else bilan.verifiees++;
        continue;
      }
      const maj: Record<string, unknown> = { main_lu_at: new Date().toISOString() };
      if (t.statut === "deja_envoye" && t.main_envoye_at && maintenant - Date.parse(t.main_envoye_at) >= 3_600_000) {
        maj.main_verif = "sent_introuvable";
        maj.main_verif_at = new Date().toISOString();
        bilan.introuvables++;
        await supabase.from("nudges").update({ verif: "sent_introuvable" })
          .eq("poster_id", t.poster_id).eq("type", t.type).eq("cible", "hm");
      }
      await supabase.from("relances_prevues").update(maj).match({ poster_id: t.poster_id, type: t.type, periode: t.periode });
    }
  };
  const entrees = [...parContrat.entries()];
  for (let i = 0; i < entrees.length; i += 5) await Promise.all(entrees.slice(i, i + 5).map(lireUn));
  return { ok: bilan.erreurs.length === 0, ...bilan };
}

// ---------------------------------------------------------------------------
// Système du 2 nov., partie C : l'arrêt complet
// ---------------------------------------------------------------------------

async function traiterArrets(supabase: Supabase, par: string | null) {
  const { data: regl } = await supabase
    .from("reglages")
    .select("cle, valeur")
    .in("cle", ["arret_auto", "arret_raison_upwork"]);
  const v = Object.fromEntries((regl ?? []).map((r) => [r.cle as string, r.valeur]));
  // 0463 : samedi, à Validate, l'arrêt se fait dans la base (trigger arrets_immediat :
  // désactivé, « To remove from Slack »), sans API. Une ligne restée « à faire » le rattrape ici.
  const { data: restes } = await supabase.from("arrets").select("id").eq("statut", "a_faire").is("annule_at", null).limit(50);
  for (const a of restes ?? []) await supabase.rpc("arret_immediat", { p_id: a.id });
  const mode = lireModeAuto(v.arret_auto);
  if (mode === "off") return { ok: true, mode, rattrapes: restes?.length ?? 0, ignore: "arret_auto = off" };
  // Prompt 22 : en pause, aucune fin de contrat ; la file reste.
  if (await automationEnPause(supabase)) {
    await noterBloquee(supabase, { fonction: "upwork", action: "arrets" });
    return { ok: true, mode, ignore: PAUSE };
  }
  const raison = typeof v.arret_raison_upwork === "string" && v.arret_raison_upwork.trim()
    ? v.arret_raison_upwork.trim()
    : RAISON_FIN_DEFAUT;
  // Lundi, après la paie : le contrat fermé par l'API, seulement si le test de fermeture est bon.
  const fins = await finsDeContrat(supabase, par, mode === "on", raison)
    .catch((e) => ({ terminees: 0, attente: 0, bloquees: 0, simulees: 0, sans_test: 0, erreurs: [`fins de contrat : ${messageErreur(e)}`] }));
  return { ok: fins.erreurs.length === 0, mode, rattrapes: restes?.length ?? 0, fins };
}

/**
 * 0463 : le dernier test de fermeture (Overview → Test contracts) a-t-il fermé le
 * contrat sans erreur ? Sinon, aucune fermeture par l'API.
 */
async function fermetureTestee(supabase: Supabase): Promise<boolean> {
  // 16/11 : le résultat du dernier test, gardé dans Réglages (la réponse brute de l'API est purgée après
  // 24 h, conditions de l'API : depuis le 31/10, plus aucun contrat n'était fermé, faute de preuve).
  const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "test_fermeture").maybeSingle();
  const garde = r?.valeur as { contrat_ferme?: boolean } | null | undefined;
  if (garde && typeof garde.contrat_ferme === "boolean") return garde.contrat_ferme;
  const { data } = await supabase
    .from("upwork_appels")
    .select("at, erreur, reponse")
    .eq("action", "test_fermeture_bilan")
    .order("at", { ascending: false })
    .limit(1);
  const d = (data ?? [])[0] as { at: string; erreur: string | null; reponse: { bilan?: { contrat_ferme?: boolean } } | null } | undefined;
  if (!d || d.erreur) return false;
  if (d.reponse) return d.reponse.bilan?.contrat_ferme === true;
  // Réponse purgée : la preuve est une vraie fermeture réussie par l'API après ce test.
  const { count } = await supabase.from("upwork_appels").select("id", { count: "exact", head: true })
    .in("action", ["fermer_contrat", "sans_posteur_fermer"]).is("erreur", null).gt("at", d.at);
  return (count ?? 0) > 0;
}

/**
 * 0464 : le lundi 20 h et le mardi 12 h (Paris), chaque contrat tué ces 10
 * derniers jours est relu sur Upwork (lecture seule). Pas fermé, ou une
 * milestone encore financée sans remboursement demandé : une ligne
 * `arrets_verifs` avec le problème → carte Needs you « arret_a_verifier ».
 */
async function verifierArrets(supabase: Supabase, par: string | null, passage: string) {
  const depuis = new Date(Date.now() - 10 * 86_400_000).toISOString();
  const { data: arrets, error } = await supabase.from("arrets").select("id, poster_id, etapes")
    .in("statut", ["fait", "erreur"]).is("annule_at", null).gte("created_at", depuis);
  if (error) throw error;
  const liste = (arrets ?? []) as { id: string; poster_id: string; etapes: EtapeArret[] | null }[];
  const { data: profils } = liste.length
    ? await supabase.from("profiles").select("id, upwork_contract_id").in("id", liste.map((a) => a.poster_id))
    : { data: [] };
  const contratDe = new Map((profils ?? []).map((p) => [String(p.id), (p.upwork_contract_id as string | null) ?? null]));
  const { data: regl } = await supabase.from("reglages").select("valeur").eq("cle", "arret_auto").maybeSingle();
  const mode = lireModeAuto(regl?.valeur);
  const testOk = liste.length ? await fermetureTestee(supabase) : false;
  if (liste.length) await jetonValide(supabase, par);
  const bilan = { arrets: liste.length, relus: 0, problemes: 0, erreurs: [] as string[] };
  for (const a of liste) {
    const contrat = contratDe.get(a.poster_id) ?? null;
    if (!contrat || (await contratPartage(supabase, contrat, a.poster_id))) continue;
    const { data: uc } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
    const tenant = (uc?.organisation_id as string | null) ?? null;
    const st = await lire(supabase, { par, action: "arret_verif_statut", query: REQUETE_STATUT_CONTRAT, variables: { id: contrat }, tenant });
    const jl = await lire(supabase, { par, action: "arret_verif_jalons", query: REQUETE_JALONS, variables: { id: contrat }, tenant });
    if (st.erreur || !jl.data?.contractDetails) {
      bilan.erreurs.push(`${contrat} : ${st.erreur ?? jl.erreur ?? "illisible"}`);
      continue;
    }
    const statut = (st.data?.contractDetails?.status as string | undefined) ?? null;
    const ferme = contratFerme(statut);
    const finances = lireJalonsContrat(jl.data.contractDetails).filter((j) => ETATS_FINANCES.includes(j.etat));
    const etapes = a.etapes ?? [];
    const rembourser = etapes.some((e) => e.action === "remboursement" && e.statut === "a_faire");
    const problemes: string[] = [];
    if (!ferme) {
      const pourquoi = mode !== "on"
        ? `Full stop is ${mode}`
        : !testOk
        ? "the contract-closing test has not passed"
        : etapes.find((e) => e.action === "fermeture" && e.statut !== "fait")?.detail ?? "not closed by the OS yet";
      problemes.push(`still open on Upwork (${statut ?? "?"}; ${pourquoi})`);
    }
    if (finances.length && !rembourser) problemes.push(`milestone still funded: ${decrireJalons(finances)}`);
    await supabase.from("arrets_verifs").insert({
      arret_id: a.id, poster_id: a.poster_id, contrat_id: contrat, passage, statut_contrat: statut, ferme,
      finances: finances.map((j) => ({ nom: j.nom, depot: j.depot, etat: j.etat })), probleme: problemes.join(" · ") || null,
    });
    bilan.relus++;
    if (problemes.length) bilan.problemes++;
  }
  return { ok: bilan.erreurs.length === 0, passage, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

/**
 * Prompt 21, partie F (0414) : un posteur arrêté qui avait posté (Kill du
 * samedi, « je ne veux plus », Arrêter). Dès que la ligne de paie de sa
 * dernière semaine est payée (par l'API ou cochée « Payé ») — ou si la semaine
 * est à 0 $ —, au passage suivant : milestones non financées supprimées, rien
 * de financé, contrat terminé (endContractByClient, motif arret_raison_upwork),
 * noté dans recrue_evenements (« Contract ended »). Jamais avec une milestone
 * financée restante, sauf à 0 $ (remboursement à demander). Test : simulé.
 */
async function finsDeContrat(supabase: Supabase, par: string | null, reel: boolean, raison: string) {
  const { data, error } = await supabase.rpc("arrets_fins_a_faire");
  if (error) throw error;
  const bilan = { terminees: 0, attente: 0, bloquees: 0, simulees: 0, sans_test: 0, erreurs: [] as string[] };
  const lignes = (data ?? []) as { arret_id: string; poster_id: string; contrat_id: string | null; semaine: string; montant: number | string | null; paye_at: string | null; posts: number }[];
  const testOk = reel && lignes.length > 0 ? await fermetureTestee(supabase) : false;
  for (const f of lignes) {
    const semaine = etatSemaineKill({ montant: f.montant === null ? null : Number(f.montant), paye_at: f.paye_at, posts: Number(f.posts ?? 0) });
    if (semaine === "attendre") {
      bilan.attente++;
      continue;
    }
    // 0463 : pas de test de fermeture réussi → rien chez Upwork, la ligne attend.
    if (reel && !testOk) {
      bilan.sans_test++;
      continue;
    }
    if (!reel) {
      // En test : simulé une fois ; la ligne reste dans la file (elle partira pour de vrai sur on).
      const { data: deja } = await supabase.from("arrets").select("etapes").eq("id", f.arret_id).maybeSingle();
      if (((deja?.etapes ?? []) as EtapeArret[]).some((e) => e.action === "fermeture" && e.statut === "simule")) continue;
    }
    const nouvelles: EtapeArret[] = [];
    let termine = false;
    // 0574 : un posteur payé par Ruul n'a pas de contrat Upwork à fermer.
    const { data: canal } = f.contrat_id ? { data: null } : await supabase.from("profiles").select("canal_paie").eq("id", f.poster_id).maybeSingle();
    if (!f.contrat_id && canal?.canal_paie === "ruul") {
      nouvelles.push(etape("fermeture", "sans_objet", "posteur Ruul : pas de contrat Upwork (retiré de Ruul à la main si besoin)"));
      termine = true;
    } else if (!f.contrat_id) {
      nouvelles.push(etape("fermeture", "erreur", "contrat Upwork non relié"));
    } else if (await contratPartage(supabase, f.contrat_id, f.poster_id)) {
      nouvelles.push(etape("fermeture", "sans_objet", "contrat partagé avec un autre compte actif du posteur"));
    } else {
      const { data: c } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", f.contrat_id).maybeSingle();
      const tenant = (c?.organisation_id as string | undefined) ?? null;
      const lu = await lire(supabase, { par, action: "fin_jalons", query: REQUETE_JALONS, variables: { id: f.contrat_id }, tenant });
      if (lu.erreur || !lu.data?.contractDetails) {
        nouvelles.push(etape("fermeture", "erreur", `milestones illisibles (${lu.erreur ?? "réponse vide"})`));
      } else {
        const plan = planUpwork(lireJalonsContrat(lu.data.contractDetails));
        if (plan.supprimer.length && !reel) {
          nouvelles.push(etape("jalons", "simule", `à supprimer : ${decrireJalons(plan.supprimer)}`));
        } else if (plan.supprimer.length) {
          const echecs: string[] = [];
          for (const j of plan.supprimer) {
            const r = await ecrire(supabase, { par, action: "fin_supprimer_jalon", query: MUTATION_SUPPRIMER_JALON, variables: { input: { id: j.id } }, tenant, contrat: f.contrat_id });
            if (r.erreur || r.data?.deleteMilestone !== true) echecs.push(`${j.nom ?? j.id} : ${r.erreur ?? "non confirmé"}`);
          }
          nouvelles.push(echecs.length ? etape("jalons", "erreur", echecs.join(" ; ")) : etape("jalons", "fait", `supprimées : ${decrireJalons(plan.supprimer)}`));
        }
        if (semaine === "zero" && plan.rembourser.length) {
          nouvelles.push(etape("remboursement", "a_faire", `Ask for a refund : ${decrireJalons(plan.rembourser)} (liste de paie)`));
        }
        // 16/11 (Max) : une milestone encore financée au Kill → « payer ou rembourser » dans sa liste.
        if (reel && plan.rembourser.length) {
          const { data: pr } = await supabase.from("profiles").select("prenom, nom").eq("id", f.poster_id).maybeSingle();
          const nom = [pr?.prenom, pr?.nom].filter(Boolean).join(" ") || f.poster_id;
          await aFaire(supabase, {
            cle: `kill:${f.poster_id}:${f.semaine}`,
            titre: `Kill ${nom} : milestone financée, payer ou rembourser`,
            detail: semaine === "zero"
              ? `${decrireJalons(plan.rembourser)} : rien n'est dû pour la semaine, demander le remboursement ; le contrat se termine`
              : `${decrireJalons(plan.rembourser)} : la payer ou demander le remboursement, puis terminer le contrat`,
            poster_id: f.poster_id, contrat_id: f.contrat_id, semaine: f.semaine,
          });
        }
        const fin = planFinContrat(plan, semaine);
        if (!fin.fermer) {
          nouvelles.push(etape("fermeture", "a_faire", fin.raison));
          bilan.bloquees++;
        } else if (!reel) {
          nouvelles.push(etape("fermeture", "simule", `endContractByClient, raison ${raison}`));
          bilan.simulees++;
        } else {
          const r = await fermerContrat(supabase, par, f.contrat_id, tenant, raison, f.poster_id);
          nouvelles.push(r.ferme ? etape("fermeture", "fait", "contrat terminé") : etape("fermeture", "erreur", r.raison));
          termine = r.ferme;
        }
      }
    }
    if (termine) {
      bilan.terminees++;
      await supabase.from("contrats_fins").upsert({ poster_id: f.poster_id, semaine: f.semaine, termine_par: par }, { onConflict: "poster_id,semaine", ignoreDuplicates: true });
      await supabase.from("recrue_evenements").upsert(
        { poster_id: f.poster_id, type: "contrat_termine", at: new Date().toISOString(), detail: semaine === "zero" ? "semaine à 0 $" : "dernière semaine payée", cle: `contrat_termine:${f.semaine}` },
        { onConflict: "poster_id,type,cle", ignoreDuplicates: true },
      );
    }
    const erreur = nouvelles.filter((e) => e.statut === "erreur").map((e) => `${e.action} : ${e.detail}`).join(" · ") || null;
    if (erreur) bilan.erreurs.push(`${f.poster_id} : ${erreur}`);
    const { data: a } = await supabase.from("arrets").select("etapes").eq("id", f.arret_id).maybeSingle();
    const paie = semaine === "zero" ? "semaine à 0 $" : "dernière semaine payée";
    const etapes = [
      ...((a?.etapes ?? []) as EtapeArret[]).map((e) => reel && e.action === "paie" && e.statut === "a_faire" ? etape("paie", "fait", paie) : e),
      ...nouvelles,
    ];
    await supabase.from("arrets").update({ etapes, erreur, statut: erreur ? "erreur" : "fait", maj_at: new Date().toISOString() }).eq("id", f.arret_id);
  }
  return bilan;
}

// ---------------------------------------------------------------------------
// 20/11 (Max) : le kill automatique des inactifs (0797), sans validation, chaque samedi.
// ---------------------------------------------------------------------------

interface LigneInactif {
  id: string;
  samedi: string;
  poster_id: string;
  categorie: "A" | "B" | "alerte";
  canal_paie: string | null;
  statut: string;
  etapes: EtapeInactif[] | null;
  tentatives: number;
  detail: { prenom?: string | null; contrat_id?: string | null; comptes_sans_posts?: string[] } | null;
}

const etapeInactif = (action: EtapeInactif["action"], statut: EtapeInactif["statut"], detail: string | null): EtapeInactif =>
  ({ action, statut, detail: detail ? detail.slice(0, 400) : null, at: new Date().toISOString() });

/** Le samedi traité : aujourd'hui (samedi), la veille (reprise du dimanche) ; en simulation, le samedi qui vient. */
function samediInactifs(p: { jour: string; isoJour: number }, reprise: boolean): string {
  if (reprise) return ajouterJours(p.jour, -((p.isoJour + 1) % 7));
  return ajouterJours(p.jour, (6 - p.isoJour + 7) % 7);
}

async function inactifsTraiter(supabase: Supabase, par: string | null, o: { reprise: boolean; simuler: boolean; jour: string | null }) {
  const debut = Date.now();
  const p = maintenantParis();
  const { data: regl } = await supabase.from("reglages").select("valeur").eq("cle", "inactifs_auto").maybeSingle();
  const r = (regl?.valeur ?? {}) as { mode?: string; canal_alertes?: string };
  const simuler = o.simuler || r.mode !== "on";
  const samedi = o.jour ?? samediInactifs(p, o.reprise);
  // Sécurité : uniquement le samedi (et la reprise le dimanche), jamais un autre jour.
  if (!simuler && !o.reprise && p.isoJour !== 6) return { ok: true, ignore: "uniquement le samedi" };
  if (!simuler && o.reprise && p.isoJour !== 7) return { ok: true, ignore: "la reprise n'a lieu que le dimanche" };
  if (!simuler && await automationEnPause(supabase)) {
    await noterBloquee(supabase, { fonction: "upwork", action: "inactifs" });
    return { ok: true, ignore: PAUSE };
  }

  // 1. Le samedi : la détection (une ligne par posteur et par samedi, jamais deux fois).
  if (!o.reprise) {
    const { data: cands, error } = await supabase.rpc("inactifs_detecter", { p_jour: samedi });
    if (error) throw error;
    const liste = (cands ?? []) as { poster_id: string; categorie: "A" | "B" | "alerte"; canal_paie: string; prenom: string | null;
      signe_le: string; debut: string | null; connecte: boolean; prevus: number; comptes_sans_posts: string[]; contrat_id: string | null }[];
    if (simuler) {
      const compte = (c: string) => liste.filter((x) => x.categorie === c).length;
      return { ok: true, simulation: true, samedi, A: compte("A"), B: compte("B"), alertes: compte("alerte"),
        detail: liste.map((x) => ({ categorie: x.categorie, canal: x.canal_paie, prenom: x.prenom, debut: x.debut, signe_le: x.signe_le, prevus: x.prevus })) };
    }
    for (const c of liste) {
      const { data: langue } = await supabase.rpc("email_langue_poster", { p_poster: c.poster_id });
      await supabase.from("inactifs_auto").upsert({
        samedi, poster_id: c.poster_id, categorie: c.categorie, canal_paie: c.canal_paie, langue: (langue as string | null) ?? null,
        detail: { prenom: c.prenom, contrat_id: c.contrat_id, debut: c.debut, signe_le: c.signe_le, prevus: c.prevus, comptes_sans_posts: c.comptes_sans_posts },
      }, { onConflict: "samedi,poster_id", ignoreDuplicates: true });
    }
  }
  if (simuler) return { ok: true, simulation: true, samedi, ignore: "reprise simulée : rien à faire" };

  const { data: lignes, error: errL } = await supabase.from("inactifs_auto").select("*").eq("samedi", samedi)
    .in("statut", o.reprise ? ["erreur", "a_faire", "en_cours"] : ["a_faire", "en_cours"]).order("cree_at");
  if (errL) throw errL;
  const bilan = { samedi, arretes: 0, alertes: 0, erreurs: [] as string[], max_prevenu: 0 };
  const cacheTexte = new Map<string, string>();
  const testFermeture = await fermetureTestee(supabase);
  for (const l of (lignes ?? []) as LigneInactif[]) {
    if (Date.now() - debut > 240_000) break;
    if (l.categorie === "alerte") {
      await alerteAssignation(supabase, l, r.canal_alertes ?? "ops-alertes");
      bilan.alertes++;
      continue;
    }
    const etapes = await inactifUn(supabase, par, l, cacheTexte, testFermeture);
    const statut = statutInactif(etapes);
    const tentatives = (l.tentatives ?? 0) + 1;
    const echecs = etapesEnEchec(etapes);
    const erreur = echecs.map((e) => `${e.action} : ${e.detail ?? "échec"}`).join(" · ") || null;
    await supabase.from("inactifs_auto").update({ etapes, statut, tentatives, erreur, maj_at: new Date().toISOString(),
      prochain_essai: statut === "erreur" && tentatives < 2 ? ajouterJours(samedi, 1) : null }).eq("id", l.id);
    if (statut === "fait") bilan.arretes++;
    else bilan.erreurs.push(`${l.detail?.prenom ?? l.poster_id} : ${erreur}`);
    // Max n'est prévenu qu'au 2e échec.
    if (prevenirMax(tentatives, etapes)) {
      await dmMax(`:warning: Inactif arrêté automatiquement (${l.detail?.prenom ?? l.poster_id}, ${l.canal_paie === "ruul" ? "Ruul" : "Upwork"}) : ` +
        `étape en échec deux fois : ${erreur}. ${OS_URL}/admin/auto/rapport-kills`);
      await supabase.from("inactifs_auto").update({ max_prevenu_at: new Date().toISOString() }).eq("id", l.id);
      bilan.max_prevenu++;
    }
  }
  return { ok: bilan.erreurs.length === 0, ...bilan, erreurs: bilan.erreurs.slice(0, 20) };
}

/** Un inactif, dans l'ordre de Max ; chaque étape déjà faite n'est jamais refaite. */
async function inactifUn(supabase: Supabase, par: string | null, l: LigneInactif, cache: Map<string, string>, testFermeture: boolean): Promise<EtapeInactif[]> {
  const etapes: EtapeInactif[] = [...(l.etapes ?? [])];
  const ruul = l.canal_paie === "ruul";
  const { data: pr } = await supabase.from("profiles")
    .select("prenom, upwork_contract_id, slack_user_id, email_perso, ruul_email").eq("id", l.poster_id).maybeSingle();
  const contrat = (pr?.upwork_contract_id as string | null) ?? null;
  // Avant tout : dans la liste « ne plus contacter » (plus rien d'autre ne part, même pendant les étapes).
  await supabase.from("ne_plus_contacter").upsert({ poster_id: l.poster_id, source: "inactif_auto" }, { onConflict: "poster_id", ignoreDuplicates: true });

  // 1. Le message de fin, dans sa langue (Upwork : la conversation du contrat ; Ruul : email + page de fin).
  if (etapeAFaire(etapes, "message")) {
    try {
      const { data: lg } = await supabase.rpc("email_langue_poster", { p_poster: l.poster_id });
      const langue = normaliserLangue((lg as string | null) ?? "en");
      let modele = cache.get(langue);
      if (!modele) {
        const { champs } = await traduireChamps(supabase, langue, { texte: TEXTE_FIN_INACTIF, objet: OBJET_FIN_INACTIF });
        modele = `${champs.texte}\u0000${champs.objet}`;
        cache.set(langue, modele);
      }
      const [corpsModele, objet] = modele.split("\u0000") as [string, string];
      const texte = texteFinInactif(corpsModele, pr?.prenom as string | null);
      let canal: string | null = null;
      let erreur: string | null = null;
      if (!ruul) {
        if (!contrat) erreur = "contrat Upwork non relié";
        else {
          const env = await envoyerMessage(supabase, par, contrat, texte, { prioritaire: true, malgreStop: "message_fin" });
          if (env.ok) canal = "upwork";
          else erreur = `Upwork : ${env.error ?? "non envoyé"}`;
        }
      } else {
        const { data: hub } = await supabase.from("hub_posteurs").select("email_perso").eq("profile_id", l.poster_id).maybeSingle();
        const email = [hub?.email_perso, pr?.email_perso, pr?.ruul_email]
          .map((x) => String(x ?? "").trim()).find((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x) && !/@sophia\.com$/i.test(x)) ?? null;
        // La page de fin du dashboard (le bandeau), même texte.
        await supabase.rpc("texte_poster_ecrire", { p_poster: l.poster_id, p_cle: "fin", p_en: texteFinInactif(TEXTE_FIN_INACTIF, pr?.prenom as string | null), p_texte: texte, p_langue: langue });
        if (!email) erreur = "pas d'email connu (page de fin écrite)";
        else {
          const e = rendreEmailRuul({ objet, titre: "Vik Studios", corps: texte, lienStop: OS_URL, sansPied: true });
          const r = await envoyerEmailSite(email, objet, e.html, e.texte, OS_URL, ["fin_collaboration", "message_fin", "inactif_auto"]);
          if (r.ok) canal = "email+bandeau";
          else erreur = `email : ${r.erreur ?? "échec"}`;
        }
        await supabase.rpc("texte_poster_envoye", { p_poster: l.poster_id, p_cle: "fin", p_erreur: erreur });
      }
      if (canal) await supabase.from("ne_plus_contacter").update({ message_fin_at: new Date().toISOString(), message_fin_canal: canal }).eq("poster_id", l.poster_id);
      etapes.push(erreur ? etapeInactif("message", "erreur", erreur) : etapeInactif("message", "fait", `${canal} (${langue})`));
    } catch (e) {
      etapes.push(etapeInactif("message", "erreur", messageErreur(e)));
    }
  }

  // 2. Upwork : le contrat terminé, sans paiement (après le message ; le financé non payé revient à la fermeture).
  if (etapeAFaire(etapes, "upwork")) {
    if (ruul) etapes.push(etapeInactif("upwork", "sans_objet", "posteur Ruul"));
    else if (etapeAFaire(etapes, "message")) etapes.push(etapeInactif("upwork", "erreur", "le message de fin n'est pas parti : contrat pas encore terminé"));
    else if (!contrat) etapes.push(etapeInactif("upwork", "erreur", "contrat Upwork non relié"));
    else if (!testFermeture) etapes.push(etapeInactif("upwork", "erreur", "le test de fermeture des contrats n'a pas réussi"));
    else {
      try {
        const { data: c } = await supabase.from("upwork_contrats").select("organisation_id").eq("contrat_id", contrat).maybeSingle();
        const tenant = (c?.organisation_id as string | undefined) ?? null;
        const lu = await lire(supabase, { par, action: "inactif_jalons", query: REQUETE_JALONS, variables: { id: contrat }, tenant });
        if (lu.erreur || !lu.data?.contractDetails) throw new Error(`milestones illisibles (${lu.erreur ?? "réponse vide"})`);
        const plan = planUpwork(lireJalonsContrat(lu.data.contractDetails));
        const echecs: string[] = [];
        for (const j of plan.supprimer) {
          const w = await ecrire(supabase, { par, action: "inactif_supprimer_jalon", query: MUTATION_SUPPRIMER_JALON, variables: { input: { id: j.id } }, tenant, contrat });
          if (w.erreur || w.data?.deleteMilestone !== true) echecs.push(`${j.nom ?? j.id} : ${w.erreur ?? "non confirmé"}`);
        }
        const { data: rg } = await supabase.from("reglages").select("valeur").eq("cle", "arret_raison_upwork").maybeSingle();
        const raison = typeof rg?.valeur === "string" && rg.valeur.trim() ? rg.valeur.trim() : RAISON_FIN_DEFAUT;
        const f = await fermerContrat(supabase, par, contrat, tenant, raison, l.poster_id);
        if (!f.ferme) throw new Error(f.raison ?? "contrat non terminé");
        const rendu = plan.rembourser.length ? ` ; financé rendu à la fermeture : ${decrireJalons(plan.rembourser)}` : "";
        etapes.push(etapeInactif("upwork", "fait", `contrat terminé sans paiement${echecs.length ? ` (milestones non supprimées : ${echecs.join(" ; ")})` : ""}${rendu}`));
      } catch (e) {
        etapes.push(etapeInactif("upwork", "erreur", messageErreur(e)));
      }
    }
  }

  // 3. Ruul : pas d'API pour retirer un workmate (aucun paiement ne part : il n'est plus dans le lot).
  if (etapeAFaire(etapes, "ruul")) {
    etapes.push(ruul
      ? etapeInactif("ruul", "a_la_main", "Ruul n'a pas d'API pour retirer un workmate : aucun paiement ne part ; à retirer de Ruul à la main si besoin")
      : etapeInactif("ruul", "sans_objet", "posteur Upwork"));
  }

  // 4. L'OS : l'arrêt (posteur et comptes désactivés, relances périmées, « To remove from Slack ») ; le compte TikTok libéré.
  if (etapeAFaire(etapes, "os")) {
    try {
      const motif = l.categorie === "A" ? "Inactif automatique : jamais connecté (14 jours)" : "Inactif automatique : n'a jamais posté (14 jours)";
      if (ruul) {
        const { error } = await supabase.rpc("ruul_desactiver", { p_poster: l.poster_id, p_source: "manuel", p_motif: motif });
        if (error) throw error;
      } else {
        const { data: a, error } = await supabase.from("arrets").insert({ poster_id: l.poster_id, source: "manuel", motif, statut: "a_faire" }).select("id").single();
        if (error) throw error;
        // Le contrat est déjà terminé ici (ou le sera à la reprise) : la fin de contrat du lundi ne le refait pas.
        const { data: ar } = await supabase.from("arrets").select("etapes").eq("id", a.id).maybeSingle();
        const fin = derniereEtape(etapes, "upwork")?.statut === "fait"
          ? { action: "fermeture", statut: "fait", detail: "contrat terminé sans paiement (inactif automatique)", at: new Date().toISOString() }
          : { action: "fermeture", statut: "a_faire", detail: "inactif automatique : reprise le lendemain", at: new Date().toISOString() };
        await supabase.from("arrets").update({ etapes: [...((ar?.etapes ?? []) as unknown[]), fin] }).eq("id", a.id);
        await supabase.from("inactifs_auto").update({ arret_id: a.id }).eq("id", l.id);
      }
      const { data: verif } = await supabase.from("profiles").select("is_active").eq("id", l.poster_id).maybeSingle();
      etapes.push(verif?.is_active === false ? etapeInactif("os", "fait", "posteur et comptes désactivés") : etapeInactif("os", "erreur", "posteur encore actif"));
    } catch (e) {
      etapes.push(etapeInactif("os", "erreur", messageErreur(e)));
    }
  }

  // 5. Slack : retiré de ses canaux (le compte reste dans « To remove from Slack » pour la désactivation).
  if (etapeAFaire(etapes, "slack")) {
    const slackUser = (pr?.slack_user_id as string | null) ?? null;
    if (!slackUser) etapes.push(etapeInactif("slack", "sans_objet", "pas de compte Slack relié"));
    else {
      const jeton = Deno.env.get("SLACK_BOT_TOKEN") ?? Deno.env.get("SLACK_BOT_TOKEN2") ?? Deno.env.get("SLACK_HM_BOT_TOKEN");
      if (!jeton) etapes.push(etapeInactif("slack", "erreur", "jeton Slack absent"));
      else {
        const b = await retirerDesCanaux(appelSlack(jeton), slackUser, true);
        etapes.push(b.erreur || b.echecs.length
          ? etapeInactif("slack", "erreur", `${b.erreur ?? ""} ${b.echecs.join(" ; ")}`.trim())
          : etapeInactif("slack", "fait", b.retires.length ? `retiré de ${b.retires.join(", ")}` : "dans aucun canal"));
      }
    }
  }

  // 6. Ses tickets ouverts, fermés.
  if (etapeAFaire(etapes, "tickets")) {
    const maintenant = new Date().toISOString();
    const [a, b] = await Promise.all([
      supabase.from("problemes").update({ statut: "ferme_auto", ferme_raison: "posteur arrêté (inactif automatique)", ferme_at: maintenant, maj_at: maintenant })
        .eq("poster_id", l.poster_id).eq("statut", "ouvert").select("id"),
      supabase.from("support_demandes").update({ statut: "resolu" }).eq("poster_id", l.poster_id).in("statut", ["bot", "ouvert", "attente_posteur"]).select("id"),
    ]);
    const err = a.error?.message ?? b.error?.message ?? null;
    etapes.push(err ? etapeInactif("tickets", "erreur", err) : etapeInactif("tickets", "fait", `${(a.data ?? []).length + (b.data ?? []).length} fermé(s)`));
  }
  return etapes;
}

/** L'alerte « bug d'assignation » : #ops-alertes (sinon un DM à Max), puis l'assignation relancée pour ces comptes. */
async function alerteAssignation(supabase: Supabase, l: LigneInactif, canal: string) {
  const comptes = l.detail?.comptes_sans_posts ?? [];
  const texte = `:rotating_light: Bug d'assignation : ${l.detail?.prenom ?? l.poster_id} (${l.canal_paie === "ruul" ? "Ruul" : "Upwork"}) ` +
    `a ${comptes.length} compte(s) sorti(s) du warm-up sans aucun post prévu. Pas arrêté ; l'OS relance l'assignation.`;
  const jeton = Deno.env.get("SLACK_HM_BOT_TOKEN") ?? Deno.env.get("SLACK_BOT_TOKEN");
  let poste = false;
  if (jeton) {
    const res = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: { authorization: `Bearer ${jeton}`, "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ channel: canal, text: texte }),
    }).then((x) => x.json()).catch(() => null) as { ok?: boolean } | null;
    poste = res?.ok === true;
  }
  if (!poste) await dmMax(`${texte} (#${canal} introuvable pour le bot)`);
  // L'OS corrige l'assignation : la fonction d'assignation, compte par compte, pour aujourd'hui.
  const resultats: string[] = [];
  const url = Deno.env.get("SUPABASE_URL");
  const secret = secretCronConnu();
  for (const compteId of comptes) {
    if (!url || !secret) break;
    const r = await fetch(`${url}/functions/v1/assignation`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-cron-secret": secret },
      body: JSON.stringify({ compteId, manuel: true }),
    }).then((x) => `${x.status}`).catch((e) => messageErreur(e));
    resultats.push(`${compteId} : ${r}`);
  }
  await supabase.from("inactifs_auto").update({
    statut: "alerte", tentatives: (l.tentatives ?? 0) + 1, maj_at: new Date().toISOString(),
    etapes: [{ action: "alerte", statut: poste ? "fait" : "dm_max", detail: canal, at: new Date().toISOString() },
      { action: "assignation", statut: "relancee", detail: resultats.join(" ; ") || "aucun compte", at: new Date().toISOString() }],
  }).eq("id", l.id);
}

async function verifier(supabase: Supabase) {
  // Prompt 25 v4 : chaque compte connecté (Max, et Adrien s'il a connecté le sien).
  const { data: comptes } = await supabase.from("upwork_connexion").select("compte, statut, alerte_at, access_secret_id");
  const resultats: Record<string, { ok: boolean; error?: string; ignore?: string }> = {};
  for (const c of comptes ?? []) {
    const compte = String(c.compte);
    if (!c.access_secret_id) {
      resultats[compte] = { ok: true, ignore: "pas encore connecté" };
      continue;
    }
    try {
      const r = await lire(supabase, {
        par: null,
        action: "verification",
        query: "query Verification { companySelector { items { organizationId } } }",
        compte,
      });
      if (r.erreur) throw new Error(r.erreur);
      await supabase.from("upwork_connexion").update({ statut: "connecte", derniere_erreur: null }).eq("compte", compte);
      resultats[compte] = { ok: true };
    } catch (e) {
      const message = messageErreur(e);
      const deja = c.alerte_at && Date.now() - new Date(c.alerte_at).getTime() < 20 * 3_600_000;
      await supabase.from("upwork_connexion").update({
        statut: "erreur",
        derniere_erreur: message.slice(0, 500),
        ...(deja ? {} : { alerte_at: new Date().toISOString() }),
      }).eq("compte", compte);
      if (!deja) await alerterMax(message, compte);
      resultats[compte] = { ok: false, error: message };
    }
  }
  if (!resultats[COMPTE]) return { ok: true, ignore: "pas encore connecté", comptes: resultats };
  return { ok: Object.values(resultats).every((r) => r.ok), ...(resultats[COMPTE].error ? { error: resultats[COMPTE].error } : {}), comptes: resultats };
}

async function alerterMax(message: string, compte: string = COMPTE): Promise<void> {
  const jeton = Deno.env.get("SLACK_HM_BOT_TOKEN");
  if (!jeton) return;
  await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: { authorization: `Bearer ${jeton}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      channel: SLACK_MAX,
      text: compte === COMPTE
        ? `:warning: La connexion Upwork de l'OS ne marche plus (${message.slice(0, 300)}). Reconnecte-la : ${OS_URL}/admin/reglages#upwork`
        : `:warning: Le compte Upwork de secours (${compte}) ne marche plus (${message.slice(0, 300)}). ` +
          `Les messages passent par le compte principal seulement. Reconnecter : ${OS_URL}/admin/auto`,
    }),
  }).catch(() => undefined);
}

// ---------------------------------------------------------------------------
// 3/11 : Kill depuis la page Problèmes, branché sur Upwork
// ---------------------------------------------------------------------------

interface InfoKill {
  contrat_id: string | null;
  titre: string | null;
  organisation: string | null;
  statut: string | null;
  jalons: { nom: string; etat: string; depot: number | null; paye: number | null }[];
  plan: PlanKill;
  tenant: string | null;
}

/** La semaine passée (lundi de Paris − 7 j) des posteurs du contrat : payée ? (le kill attend la paie du lundi) */
async function semainePasseeKill(supabase: Supabase, posters: string[]) {
  const jour = maintenantParis().jour;
  const lundi = ajouterJours(jour, -(maintenantParis().isoJour - 1));
  const passee = ajouterJours(lundi, -7);
  if (!posters.length) return null;
  const { data } = await supabase.from("paie_semaines").select("poster_id, montant, montant_corrige, paye_at, exclu").in("poster_id", posters).eq("semaine", passee);
  const { data: api } = await supabase.from("paie_paiements_api").select("poster_id, statut").in("poster_id", posters).eq("semaine", passee);
  const payeApi = new Set((api ?? []).filter((a) => ["paye", "deja_payee"].includes(String(a.statut))).map((a) => String(a.poster_id)));
  const lignes = (data ?? []) as { poster_id: string; montant: number | string | null; montant_corrige: number | string | null; paye_at: string | null; exclu: boolean | null }[];
  if (!lignes.length) return null;
  const dues = lignes.map((l) => ({ montant: Number(l.montant_corrige ?? l.montant ?? 0), payee: Boolean(l.paye_at) || Boolean(l.exclu) || payeApi.has(l.poster_id) }));
  const due = dues.find((d) => !d.payee && d.montant > 0);
  const [, m, j] = passee.split("-");
  return { semaine: `${j}/${m}`, montant: due ? due.montant : 0, payee: !due } as const;
}

/** Ce que l'OS sait du contrat, relu chez Upwork (lecture seule), et la décision. */
async function infoKill(supabase: Supabase, par: string | null, contratId: string | null, posters: string[], saufPoster: string | null): Promise<InfoKill> {
  const { data: uc } = contratId
    ? await supabase.from("upwork_contrats").select("organisation_id, organisation_nom, titre").eq("contrat_id", contratId).maybeSingle()
    : { data: null };
  const tenant = (uc?.organisation_id as string | null) ?? null;
  // 09/12 : MK compte comme VIk quand paie_mk_active est allumé (payer avant de fermer : planKill attend la paie).
  const vik = await orgPayable(supabase, tenant);
  const { data: conn } = await supabase.from("upwork_connexion").select("utilisateur").eq("compte", COMPTE).maybeSingle();
  const compteMax = estCompteDeMax(conn?.utilisateur);
  let partage = false;
  if (contratId) {
    let q = supabase.from("profiles").select("id").eq("upwork_contract_id", contratId).eq("is_active", true);
    if (saufPoster) q = q.neq("id", saufPoster);
    const { data: autres } = await q.limit(1);
    partage = (autres ?? []).length > 0;
  }
  let statut: string | null = null;
  let jalons: JalonUpwork[] | null = null;
  if (contratId && vik && compteMax) {
    const st = await lire(supabase, { par, action: "kill_statut", query: REQUETE_STATUT_CONTRAT, variables: { id: contratId }, tenant });
    const jl = await lire(supabase, { par, action: "kill_jalons", query: REQUETE_JALONS, variables: { id: contratId }, tenant });
    statut = (st.data?.contractDetails?.status as string | undefined) ?? null;
    jalons = jl.data?.contractDetails ? lireJalonsContrat(jl.data.contractDetails) : null;
  }
  const plan = planKill({
    contrat_id: contratId, vik, compte_max: compteMax, partage, statut, ferme: contratFerme(statut), jalons,
    semaine_passee: await semainePasseeKill(supabase, posters),
  });
  return {
    contrat_id: contratId, titre: (uc?.titre as string | null) ?? null, organisation: (uc?.organisation_nom as string | null) ?? null, statut,
    jalons: (jalons ?? []).map((x) => ({ nom: x.nom, etat: x.etat, depot: x.depot, paye: x.paye })), plan, tenant,
  };
}

/** Fermer (endContractByClient, sans avis public), puis relire : ce qui est revenu. */
async function fermerKill(supabase: Supabase, par: string | null, info: InfoKill): Promise<{ ferme: boolean; rendu: number | null; erreur: string | null }> {
  if (!info.contrat_id || info.plan.decision !== "fermer") return { ferme: false, rendu: null, erreur: info.plan.raison };
  const avant = info.plan.montant;
  const r = await ecrire(supabase, {
    par, action: "kill_fermer", query: MUTATION_FERMER_CONTRAT, tenant: info.tenant, contrat: info.contrat_id, montant: avant,
    variables: { contractId: info.contrat_id, input: { reasonRef: await raisonFin(supabase) } },
  });
  if (r.erreur || r.data?.endContractByClient?.success !== true) {
    return { ferme: false, rendu: null, erreur: r.erreur ?? "fermeture non confirmée par Upwork" };
  }
  const jl = await lire(supabase, { par, action: "kill_jalons_apres", query: REQUETE_JALONS, variables: { id: info.contrat_id }, tenant: info.tenant });
  const apres = jl.data?.contractDetails ? lireJalonsContrat(jl.data.contractDetails) : null;
  // Ce qui était financé et ne l'est plus, sans avoir été payé : rendu.
  const encore = apres ? apres.filter((x) => ETATS_FINANCES.includes(x.etat)).reduce((n, x) => n + Math.max(0, (x.depot ?? 0) - (x.paye ?? 0)), 0) : null;
  return { ferme: true, rendu: encore === null ? avant : Math.round((avant - encore) * 100) / 100, erreur: null };
}

async function killProbleme(supabase: Supabase, par: string | null, problemeId: string, fermerContrat: boolean, executer: boolean) {
  if (!/^[0-9a-f-]{36}$/i.test(problemeId)) return { ok: false, error: "probleme_id requis" };
  const { data: p } = await supabase.from("problemes").select("id, poster_id, contrat_id, statut").eq("id", problemeId).maybeSingle();
  if (!p?.poster_id) return { ok: false, error: "carte introuvable ou sans posteur" };
  const { data: pr } = await supabase.from("profiles").select("upwork_contract_id").eq("id", p.poster_id).maybeSingle();
  const contratId = (pr?.upwork_contract_id as string | null) ?? (p.contrat_id as string | null) ?? null;
  const info = await infoKill(supabase, par, contratId, [String(p.poster_id)], String(p.poster_id));
  const { data: regl } = await supabase.from("reglages").select("valeur").eq("cle", "problemes_mode").maybeSingle();
  const test = (regl?.valeur ?? "test") !== "on";
  if (!executer) return { ok: true, apercu: true, mode: test ? "test" : "on", ...info, tenant: undefined };
  if (p.statut !== "ouvert") return { ok: false, error: "carte déjà fermée" };
  if (test) {
    // Mode test : rien n'est exécuté depuis la page (ni désactivation, ni fermeture).
    return { ok: true, test: true, texte: `Mode test : rien n'est exécuté. ${texteKill({ desactive: false, contrat: contratId, plan: info.plan, ferme: false, rendu: null, erreur: null, case_cochee: fermerContrat, test: true })}`, ...info, tenant: undefined };
  }
  const { error: errKill } = await supabase.rpc("probleme_kill", { p_probleme: problemeId, p_par: par });
  if (errKill) return { ok: false, error: `désactivation : ${errKill.message}` };
  let r = { ferme: false, rendu: null as number | null, erreur: null as string | null };
  if (fermerContrat) {
    r = info.plan.decision === "fermer" ? await fermerKill(supabase, par, info) : { ferme: false, rendu: null, erreur: info.plan.raison };
    if (!r.ferme && info.plan.decision !== "deja_ferme") {
      await supabase.rpc("probleme_kill_a_la_main", {
        p_poster: p.poster_id, p_contrat: contratId, p_montant: info.plan.montant, p_raison: r.erreur ?? info.plan.raison ?? "fermeture impossible",
      });
    }
    if (r.ferme) await noterFinKill(supabase, String(p.poster_id));
  }
  const texte = texteKill({ desactive: true, contrat: contratId, plan: info.plan, ferme: r.ferme, rendu: r.rendu, erreur: r.erreur, case_cochee: fermerContrat });
  await supabase.rpc("probleme_kill_terminer", { p_probleme: problemeId, p_texte: texte, p_par: par });
  return { ok: true, texte, ferme: r.ferme, rendu: r.rendu, ...info, tenant: undefined };
}

/** Le contrat terminé : noté comme les fins du lundi (le lundi ne le refera pas). */
async function noterFinKill(supabase: Supabase, posterId: string) {
  const jour = maintenantParis().jour;
  await supabase.from("recrue_evenements").upsert(
    { poster_id: posterId, type: "contrat_termine", at: new Date().toISOString(), detail: "Kill : contrat fermé par l'API", cle: `contrat_termine:kill:${jour}` },
    { onConflict: "poster_id,type,cle", ignoreDuplicates: true },
  );
  const { data: a } = await supabase.from("arrets").select("id, etapes").eq("poster_id", posterId).is("annule_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (a) {
    const etapes = [...((a.etapes ?? []) as EtapeArret[]).map((e) => e.action === "paie" && e.statut === "a_faire" ? etape("paie", "sans_objet", "contrat fermé au Kill") : e),
      etape("fermeture", "fait", "contrat fermé au Kill (page Problèmes ou lot)")];
    await supabase.from("arrets").update({ etapes, statut: "fait", maj_at: new Date().toISOString() }).eq("id", a.id);
  }
}

/**
 * 0546 : le kill immédiat d'un lot de STOP jamais postés, après le clic de Max
 * (carte « Killer les N maintenant »). 1. La réponse gentille de sa carte à qui
 * attend encore une réponse (relu juste avant : jamais deux fois). 2. Compte et
 * profil désactivés, arrêt sans message, cartes fermées. 3. kill_lot : contrat
 * fermé, milestone financé récupéré ; échec → carte Paie (Pay Bot).
 */
async function killImmediat(supabase: Supabase, par: string | null, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "id requis" };
  const { data: k } = await supabase.from("kills_immediats").select("*").eq("id", id).maybeSingle();
  if (!k) return { ok: false, error: "lot introuvable" };
  if (k.statut !== "en_cours") return { ok: false, error: `lot ${k.statut} : rien n'est fait` };
  const { data: carte } = await supabase.from("problemes").select("decision_choisie, journal").eq("id", k.probleme_id).maybeSingle();
  if (carte?.decision_choisie !== 0) {
    await supabase.from("kills_immediats").update({ statut: "erreur", resultat: { erreur: "carte pas validée" } }).eq("id", id);
    return { ok: false, error: "la carte n'a pas été validée" };
  }
  const lignes = ((k.contrats ?? []) as { poster_id: string; contrat_id: string; nom?: string }[]).filter((l) => l.poster_id && l.contrat_id);
  // 1. La réponse gentille, seulement à qui attend encore (relu maintenant).
  const messages: Record<string, unknown>[] = [];
  for (const l of lignes) {
    const { data: attend } = await supabase.rpc("probleme_sans_reponse", { p_poster: l.poster_id });
    if (!attend) continue;
    const { data: c } = await supabase.from("problemes").select("proposition_reponse").eq("poster_id", l.poster_id).eq("statut", "ouvert")
      .not("proposition_reponse", "is", null).order("created_at").limit(1).maybeSingle();
    const texte = String(c?.proposition_reponse ?? "").trim();
    if (!texte) {
      messages.push({ nom: l.nom ?? null, envoye: false, raison: "pas de réponse proposée" });
      continue;
    }
    const envoi = await messagePosteur(supabase, par, l.poster_id, texte, "stop");
    messages.push({ nom: l.nom ?? null, envoye: envoi.ok, erreur: envoi.ok ? null : (envoi as { error?: string }).error ?? null });
  }
  // 2. Désactiver, noter l'arrêt sans message, fermer leurs cartes.
  const { error: errDesactiver } = await supabase.rpc("kill_immediat_desactiver", { p_id: id });
  if (errDesactiver) {
    await supabase.from("kills_immediats").update({ statut: "erreur", resultat: { messages, erreur: errDesactiver.message } }).eq("id", id);
    return { ok: false, error: `désactivation : ${errDesactiver.message}`, messages };
  }
  // 3. Fermer les contrats et récupérer les milestones financés (échec → carte Paie).
  const r = await killLot(supabase, par, lignes.map((l) => ({ contrat_id: l.contrat_id, poster_id: l.poster_id })), true);
  const resultat = { messages, lignes: (r as { lignes?: unknown[] }).lignes ?? [], erreur: (r as { error?: string }).error ?? null };
  await supabase.from("kills_immediats").update({ statut: r.ok ? "fait" : "erreur", resultat, fait_at: new Date().toISOString() }).eq("id", id);
  const resume = ((resultat.lignes ?? []) as { nom?: string; texte?: string }[]).map((x) => `${x.nom ?? "?"} : ${x.texte ?? "?"}`).join(" | ");
  await supabase.from("problemes").update({
    ferme_raison: `Kill immédiat fait. ${resume}`.slice(0, 2000),
    journal: [...((carte?.journal as unknown[]) ?? []), { at: new Date().toISOString(), par: "upwork", action: "kill_immediat_resultat", resultat }],
  }).eq("id", k.probleme_id);
  return { ok: r.ok, ...resultat };
}

async function killLot(supabase: Supabase, par: string | null, contrats: { contrat_id: string; poster_id: string | null }[], executer: boolean) {
  if (!contrats.length || contrats.length > 30) return { ok: false, error: "1 à 30 contrats" };
  const lignes: Record<string, unknown>[] = [];
  for (const c of contrats) {
    const { data: profils } = await supabase.from("profiles").select("id, prenom, nom, is_active").eq("upwork_contract_id", c.contrat_id);
    const posters = [...new Set([...(profils ?? []).map((x) => String(x.id)), ...(c.poster_id ? [c.poster_id] : [])])];
    const info = await infoKill(supabase, par, c.contrat_id, posters, null);
    const nom = (profils ?? []).map((x) => [x.prenom, x.nom].filter(Boolean).join(" ")).join(", ") || null;
    if (!executer) {
      lignes.push({ nom, ...info, tenant: undefined });
      continue;
    }
    const r = info.plan.decision === "fermer" ? await fermerKill(supabase, par, info) : { ferme: false, rendu: null, erreur: info.plan.raison };
    if (!r.ferme && info.plan.decision !== "deja_ferme") {
      await supabase.rpc("probleme_kill_a_la_main", {
        p_poster: posters[0] ?? null, p_contrat: c.contrat_id, p_montant: info.plan.montant, p_raison: r.erreur ?? info.plan.raison ?? "fermeture impossible",
      });
    }
    if (r.ferme) for (const pid of posters) await noterFinKill(supabase, pid);
    lignes.push({ nom, contrat_id: c.contrat_id, ferme: r.ferme, rendu: r.rendu, texte: texteKill({ desactive: false, contrat: c.contrat_id, plan: info.plan, ferme: r.ferme, rendu: r.rendu, erreur: r.erreur, case_cochee: true }) });
  }
  return { ok: true, executer, lignes };
}

const ORG_VIK_OFFRES = "2074065383597823773";

/**
 * 7/11 : les offres HM incomplètes des cohortes en cours (VIk Studios) sont
 * corrigées sans rien financer : milestone sans semaine → « Week NN » de la
 * cohorte, « week 46 - … » → « Week 46 », semaines manquantes créées au tarif
 * de la zone (4 au total). Un seul passage automatique par contrat
 * (offres_completions) ; une liste de contrats force un nouveau passage.
 * Réussi : les alertes et cartes « offre incomplète » du contrat sont fermées.
 */
async function offresCompleter(supabase: Supabase, par: string | null, contrats: string[] | null) {
  const auj = maintenantParis().jour;
  let q = supabase.from("accueils").select("contrat_id, poster_id, pays, cohorte_lundi, organisation_id, classement, statut")
    .eq("organisation_id", ORG_VIK_OFFRES).gte("cohorte_lundi", ajouterJours(auj, -7));
  if (contrats?.length) q = q.in("contrat_id", contrats);
  const { data: accueils, error } = await q;
  if (error) return { ok: false, error: error.message };
  const { data: deja } = await supabase.from("offres_completions").select("contrat_id");
  const faits = new Set((deja ?? []).map((x) => String(x.contrat_id)));
  // 10/11 (Upwork saturé) : un contrat déjà vérifié depuis moins de 6 h (rien à faire) n'est pas relu à chaque passage.
  const cacheH = await reglageNombre(supabase, "upwork_jalons_cache_h", 6, 1, 48);
  const recents = contrats?.length ? new Set<string>() : await lecturesRecentes(supabase, "offre", cacheH);
  const bilan: Record<string, unknown>[] = [];
  for (const a of accueils ?? []) {
    const contrat = String(a.contrat_id ?? "");
    if (!contrat || ["autre_activite", "hm"].includes(String(a.classement ?? "")) || a.statut === "doublon") continue;
    if (!contrats?.length && (faits.has(contrat) || recents.has(contrat))) continue;
    // 0867 (26/11) : un contrat au tarif figé (posteurs US d'avant les 30 $, Israël…) se complète à SON tarif ;
    // sinon le tarif de la zone du pays (États-Unis : zone US, 30 $ pour les nouvelles recrues).
    const { data: fige } = await supabase.from("contrats_tarifs").select("force_tarif").eq("contrat_id", contrat).maybeSingle();
    const { data: zp } = await supabase.from("zones_paie_pays").select("zone").eq("pays", String(a.pays ?? "").toUpperCase()).is("retire_at", null).maybeSingle();
    const { data: z } = zp ? await supabase.from("zones_paie").select("tarif").eq("zone", zp.zone).maybeSingle() : { data: null };
    const tarif = fige?.force_tarif != null ? Number(fige.force_tarif)
      : z?.tarif !== undefined && z?.tarif !== null ? Number(z.tarif) : null;
    const relu = await relireJalons(supabase, par, contrat, ORG_VIK_OFFRES, "offre_completer_lecture");
    await noterLecture(supabase, "offre", contrat);
    if (!relu.jalons) {
      bilan.push({ contrat, erreur: `milestones illisibles : ${relu.erreur}` });
      continue;
    }
    const plan = planCompleterOffre(relu.jalons, semainesDepuis(String(a.cohorte_lundi)), tarif);
    if (plan.refus || plan.actions.length === 0) {
      if (plan.actions.length === 0 && !plan.refus) bilan.push({ contrat, rien: true });
      else bilan.push({ contrat, refus: plan.refus });
      if (!contrats?.length && plan.refus) {
        await supabase.from("offres_completions").upsert({ contrat_id: contrat, statut: "refus", actions: [], erreur: plan.refus, at: new Date().toISOString() }, { onConflict: "contrat_id" });
      }
      continue;
    }
    const faites: Record<string, unknown>[] = [];
    let erreur: string | null = null;
    for (const act of plan.actions) {
      if (act.type === "compter") {
        // Financé : Upwork refuse de le renommer ; la paie le compte pour la semaine de la cohorte.
        const { error: e } = await supabase.from("paie_jalons_semaine").upsert({
          jalon_id: act.jalon_id, contrat_id: contrat, nom: act.nom, semaine: String(a.cohorte_lundi),
          raison: `offre HM : « ${act.nom} » compté Week ${act.semaine} (7/11, financé, non renommable)`, annule_at: null,
        }, { onConflict: "jalon_id" });
        if (e) { erreur = `compter « ${act.nom} » : ${e.message}`; break; }
        faites.push(act);
      } else if (act.type === "renommer") {
        const r = await ecrire(supabase, {
          par, action: "offre_renommer_jalon", query: MUTATION_EDITER_JALON, tenant: ORG_VIK_OFFRES, contrat, montant: 0,
          variables: { input: { id: act.jalon_id, description: act.vers } },
        });
        if (r.erreur || !r.data?.editMilestone) { erreur = `renommer « ${act.de} » : ${r.erreur ?? "réponse vide"}`; break; }
        faites.push(act);
      } else {
        const r = await ecrire(supabase, {
          par, action: "offre_creer_jalon", query: MUTATION_CREER_JALON, tenant: ORG_VIK_OFFRES, contrat, montant: act.montant,
          variables: { input: { contractId: contrat, description: act.nom, depositAmount: centimes(act.montant), ...(await echeanceJalon(supabase, par, ORG_VIK_OFFRES, act.nom)) } },
        });
        const id = r.data?.createMilestoneV2?.id ? String(r.data.createMilestoneV2.id) : null;
        if (r.erreur || !id) { erreur = `créer ${act.nom} : ${r.erreur ?? "réponse vide"}`; break; }
        faites.push({ ...act, jalon_id: id, etat: r.data?.createMilestoneV2?.state ?? null });
      }
    }
    // Les milestones relus et gardés (lecture de l'OS à jour).
    const apres = await relireJalons(supabase, par, contrat, ORG_VIK_OFFRES, "offre_completer_relecture");
    if (apres.jalons) {
      await supabase.from("upwork_jalons").upsert({ contrat_id: contrat, organisation_id: ORG_VIK_OFFRES, jalons: apres.jalons, erreur: null, lu_at: new Date().toISOString() }, { onConflict: "contrat_id" });
    }
    await supabase.from("offres_completions").upsert({
      contrat_id: contrat, statut: erreur ? "erreur" : "fait", actions: faites, erreur, at: new Date().toISOString(),
    }, { onConflict: "contrat_id" });
    if (!erreur) {
      const note = `Offre complétée par l'OS (${faites.length} changement(s), rien financé)`;
      await supabase.from("offres_alertes").update({ ferme_at: new Date().toISOString(), ferme_raison: note })
        .eq("contrat_id", contrat).is("ferme_at", null).in("motif", ["nb_milestones", "nom_1er"]);
      await supabase.from("problemes").update({ statut: "ferme_auto", ferme_at: new Date().toISOString(), ferme_raison: note, maj_at: new Date().toISOString() })
        .eq("contrat_id", contrat).eq("categorie", "offre_hm_incorrecte").eq("statut", "ouvert");
    }
    bilan.push({ contrat, faites, erreur });
  }
  return { ok: true, contrats: bilan };
}

/**
 * 7/11 : « Fermer le 2e contrat » : seulement ce contrat, seulement si la
 * personne a un autre contrat VIk actif et que ce n'est pas celui de sa fiche.
 * Le milestone financé éventuel revient (comme un kill) ; échec → carte Paie.
 */
async function deuxiemeContratFermer(supabase: Supabase, par: string | null, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "id requis" };
  const { data: carte } = await supabase.from("problemes").select("id, categorie, decision_choisie, contrat_id, poster_id, journal").eq("id", id).maybeSingle();
  if (!carte || carte.categorie !== "deuxieme_contrat" || carte.decision_choisie !== 1 || !carte.contrat_id) return { ok: false, error: "carte non validée pour fermer" };
  const contrat = String(carte.contrat_id);
  const { data: uc } = await supabase.from("upwork_contrats").select("freelancer_id").eq("contrat_id", contrat).maybeSingle();
  const { data: autres } = await supabase.from("upwork_contrats").select("contrat_id").eq("freelancer_id", uc?.freelancer_id ?? "-")
    .eq("organisation_id", ORG_VIK_OFFRES).eq("actif", true).eq("etat", "Active").neq("contrat_id", contrat);
  const { data: fiche } = await supabase.from("profiles").select("upwork_contract_id").eq("id", carte.poster_id ?? "").maybeSingle();
  if (!autres?.length || fiche?.upwork_contract_id === contrat) {
    return { ok: false, error: "pas d'autre contrat actif, ou c'est le contrat de sa fiche : rien fermé" };
  }
  const r = await killLot(supabase, par, [{ contrat_id: contrat, poster_id: null }], true);
  await supabase.from("problemes").update({
    ferme_raison: r.ok ? `2e contrat ${contrat} fermé` : `2e contrat ${contrat} : ${(r as { error?: string }).error ?? "à fermer à la main"}`,
    journal: [...((carte.journal as unknown[]) ?? []), { at: new Date().toISOString(), par: "upwork", action: "deuxieme_contrat_fermer", resultat: r }],
  }).eq("id", id);
  return r;
}

const LIEN_DASHBOARD = "https://sophia-marketing-orga.vercel.app";

/**
 * 0559 : l'offre d'un 2e compte (posteur_messages type 'double').
 *  - pas ouverte 24 h après (dashboard jamais ouvert) : le même texte + le lien
 *    du dashboard, sur Upwork depuis le compte de Max, une seule fois ;
 *  - acceptée pour un posteur qui l'avait demandé (upwork_statut a_confirmer) :
 *    la confirmation avec le @ du 2e compte.
 * Rien d'autre ; une offre retenue (visible en 2099) n'est jamais relancée.
 */
async function doublesMessages(supabase: Supabase, par: string | null) {
  const maintenant = new Date();
  const il24h = new Date(maintenant.getTime() - 24 * 3600_000).toISOString();
  const { data: offres, error } = await supabase.from("posteur_messages")
    .select("id, poster_id, proposition_id, texte, reponse, lu_at, visible_de, expire_at, upwork_statut")
    .eq("type", "double")
    .or(`and(reponse.is.null,lu_at.is.null,upwork_statut.is.null,visible_de.lte.${il24h},expire_at.gt.${maintenant.toISOString()}),upwork_statut.eq.a_confirmer`)
    .limit(30);
  if (error) return { ok: false, error: error.message };
  const bilan: Record<string, unknown>[] = [];
  for (const m of offres ?? []) {
    let texte: string;
    if (m.upwork_statut === "a_confirmer") {
      const { data: p } = await supabase.from("ckd_propositions").select("nouveau_compte_id").eq("id", m.proposition_id).maybeSingle();
      const { data: c } = p?.nouveau_compte_id
        ? await supabase.from("comptes").select("handle_tiktok").eq("id", p.nouveau_compte_id).maybeSingle()
        : { data: null };
      const handle = (c?.handle_tiktok as string | null) ?? null;
      texte = `Great! Your second account${handle ? ` @${handle}` : ""} is on your dashboard. Create it on TikTok, do the warm-up, and you'll start posting on it the day after.`;
    } else {
      texte = `${String(m.texte ?? "").trim()}\n\nOpen your dashboard to accept: ${LIEN_DASHBOARD}`;
    }
    const envoi = await messagePosteur(supabase, par, String(m.poster_id), texte, "double");
    await supabase.from("posteur_messages").update({
      upwork_statut: envoi.ok ? "envoye" : "erreur",
      upwork_at: new Date().toISOString(),
      upwork_erreur: envoi.ok ? null : String((envoi as { error?: string }).error ?? "envoi impossible").slice(0, 500),
    }).eq("id", m.id);
    bilan.push({ id: m.id, ok: envoi.ok, type: m.upwork_statut === "a_confirmer" ? "confirmation" : "relance" });
  }
  return { ok: true, messages: bilan };
}


// ---------------------------------------------------------------------------
// 10/11 (Upwork saturé) : le bilan du soir à Max sur Slack
// ---------------------------------------------------------------------------

const MAX_PROFIL = "dde5916a-89b8-4fc3-897b-dc7f0d88e20e";

/**
 * Chaque soir à 21 h (Paris), une fois : les appels Upwork du jour par compte,
 * les 429 et les bienvenues en attente, en message privé Slack à Max (réglages
 * upwork_rapport_soir « on » / « off », upwork_rapport_destinataire : un profil).
 */
/** 0675 : les cartes que l'OS ferme dès leur création (un compteur par type dans le point du soir). */
const LIBELLES_RETIREES: Record<string, string> = {
  autre: "autre",
  pas_poste_aujourdhui: "pas posté aujourd'hui",
  login_sans_contrat: "login sans contrat ni Slack",
  payroll_api: "Payroll API à vérifier",
  slack_non_relie: "Slack non relié",
};

/** Point 12 (parcours Ruul) : prêts / pas prêts, emails par type, désactivés, erreurs, à faire. */
async function lignesRuulDuSoir(supabase: Supabase, depuis: string): Promise<string[]> {
  const [{ data: etats, error: e1 }, { data: envois, error: e2 }, { data: arrets, error: e3 }] = await Promise.all([
    supabase.rpc("ruul_parcours_etat"),
    supabase.from("ruul_parcours_envois").select("type, ok").gte("envoye_at", depuis),
    supabase.from("arrets").select("source, profiles!inner(canal_paie)").gte("created_at", depuis).eq("profiles.canal_paie", "ruul"),
  ]);
  const err = e1 ?? e2 ?? e3;
  if (err) throw new Error(err.message);
  return lignesPointSoirRuul({
    etats: (etats ?? []) as EtatParcours[],
    envois: (envois ?? []) as { type: string; ok: boolean }[],
    arrets: (arrets ?? []) as { source: string }[],
  });
}

async function rapportSoir(supabase: Supabase, forcer: boolean) {
  const { data: regl } = await supabase.from("reglages").select("cle, valeur").in("cle", ["upwork_rapport_soir", "upwork_rapport_destinataire"]);
  const v = Object.fromEntries((regl ?? []).map((r) => [r.cle as string, r.valeur]));
  const paris = maintenantParis();
  const heure = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(new Date()));
  if (!forcer) {
    if (v.upwork_rapport_soir !== "on") return { ok: true, ignore: "upwork_rapport_soir n'est pas sur on" };
    if (heure !== 21) return { ok: true, ignore: "pas 21 h à Paris" };
    const { data: deja } = await supabase.from("upwork_lectures").select("cle").eq("cle", `rapport:${paris.jour}`).maybeSingle();
    if (deja) return { ok: true, ignore: "déjà envoyé ce soir" };
  }
  // Le début de la journée à Paris (minuit), en UTC.
  const debut = new Date(`${paris.jour}T00:00:00Z`);
  const decalage = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(debut));
  const depuis = new Date(debut.getTime() - decalage * 3_600_000).toISOString();
  const compter = async (compte: string, seuls429: boolean) => {
    let q = supabase.from("upwork_appels").select("id", { count: "exact", head: true }).gte("at", depuis).eq("compte", compte);
    if (seuls429) q = q.eq("statut_http", 429);
    const { count } = await q;
    return count ?? 0;
  };
  const [p, p429, s, s429] = await Promise.all([compter(COMPTE, false), compter(COMPTE, true), compter(COMPTE_SECOURS, false), compter(COMPTE_SECOURS, true)]);
  const { data: attente } = await supabase.from("accueils").select("prenom, nom, bienvenue_apres")
    .eq("bienvenue_attente", true).is("message_at", null).not("poster_id", "is", null);
  const noms = (attente ?? []).map((a) => [a.prenom, a.nom].filter(Boolean).join(" ").trim() || "?");
  const jourCourt = paris.jour.split("-").reverse().slice(0, 2).join("/");
  // 11/11 (0671) : le support dans le même point du soir (ouverts, en retard).
  const [{ data: sup }, { data: jour }] = await Promise.all([supabase.rpc("support_compteurs"), supabase.rpc("support_compteurs_jour")]);
  const c = (sup ?? {}) as { problemes?: number; questions?: number; en_retard?: number };
  // 12/11 (Support propre, 0675) : les cartes que l'OS ne montre plus, comptées par type, et les 3 niveaux.
  const j = (jour ?? {}) as { cartes_retirees?: Record<string, number>; regles_par_bot?: number; adrien_ouverts?: number; max_ouverts?: number };
  const r = j.cartes_retirees ?? {};
  const retirees = Object.entries(LIBELLES_RETIREES).map(([cle, lib]) => `${lib} ${r[cle] ?? 0}`).join(" · ");
  // 12/11 (parcours Ruul, point 12) : le point du soir Ruul en 5 lignes.
  const ruul = await lignesRuulDuSoir(supabase, depuis).catch((e) => [`Ruul : point du soir illisible (${e instanceof Error ? e.message : String(e)})`]);
  const texte = [
    `Upwork : bilan du ${jourCourt}`,
    `• Compte principal : ${p} appels, dont ${p429} erreurs 429`,
    `• Compte secours : ${s} appels, dont ${s429} erreurs 429`,
    `• Bienvenues en attente : ${noms.length}${noms.length ? ` (${noms.join(", ")})` : ""}`,
    `Support : ${c.problemes ?? 0} problèmes et ${c.questions ?? 0} questions ouverts, dont ${c.en_retard ?? 0} en retard`,
    ...(jour ? [
      `• Réglé par le bot aujourd'hui : ${j.regles_par_bot ?? 0} · ouverts pour Adrien : ${j.adrien_ouverts ?? 0} · pour Max : ${j.max_ouverts ?? 0}`,
      `• Cartes retirées aujourd'hui : ${retirees}`,
    ] : []),
    ...ruul,
  ].join("\n");
  const destinataire = typeof v.upwork_rapport_destinataire === "string" && v.upwork_rapport_destinataire ? v.upwork_rapport_destinataire : MAX_PROFIL;
  const issue = await ecrireAuPosteur(supabase, destinataire, texte);
  const ok = issue.statut === "envoye";
  if (ok && !forcer) await supabase.from("upwork_lectures").upsert({ cle: `rapport:${paris.jour}`, lu_at: new Date().toISOString() });
  return { ok, texte, ...(ok ? {} : { erreur: "erreur" in issue ? issue.erreur : issue.statut }) };
}

/** 09/12 (Max) : libère un jalon financé d'un contrat (VIk ou MK), relu chez Upwork avant et après. */
async function jalonLiberer(supabase: Supabase, par: string | null, contrat: string, jalonId: string) {
  if (!/^\d+$/.test(contrat) || !/^\d+$/.test(jalonId)) return { ok: false, error: "contrat_id et jalon_id (numéros) requis" };
  const tenant = await tenantDe(supabase, contrat);
  if (tenant !== ORG_VIK && tenant !== ORG_MK) return { ok: false, error: "contrat hors VIk Studios et Maximilien Kender : jamais touché" };
  const lu = await relireJalons(supabase, par, contrat, tenant, "jalon_liberer_relire");
  if (!lu.jalons) return { ok: false, error: `jalons illisibles : ${lu.erreur}` };
  const c = ciblePlan({ groupe: "liberer", jalon_id: jalonId }, lu.jalons);
  if (!c.ok) return { ok: false, etat: c.etat, error: c.raison };
  const garde = echeancePassee(c.jalon, new Date());
  if (!garde.ok) return { ok: false, etat: "pas_fini", error: garde.raison };
  const montant = c.jalon.depot as number;
  const ap = await ecrire(supabase, {
    par, action: "jalon_liberer", query: MUTATION_APPROUVER, tenant, contrat, montant,
    variables: { input: { id: c.jalon.id, paidAmount: centimes(montant), paymentComment: c.jalon.nom || "Weekly posting" } },
  });
  if (ap.erreur || !ap.data?.approveMilestone) return { ok: false, error: `approbation : ${ap.erreur ?? "réponse vide"}` };
  const apres = await relireJalons(supabase, par, contrat, tenant, "jalon_liberer_confirmer");
  const paye = jalonPaye(apres.jalons, c.jalon.id);
  return { ok: paye, contrat, jalon: c.jalon.id, nom: c.jalon.nom, montant, ...(paye ? {} : { error: "approuvé, mais pas encore lu « payé » chez Upwork : à vérifier" }) };
}

/**
 * 10/12 (Max, rapport du 10/12) : un bonus ponctuel validé par Max (table bonus_ponctuels, migration 1070), par bonus
 * Upwork sur le contrat du posteur. Jamais deux fois : la ligne passe de « valide » à « envoi » avant l'appel (une
 * seule requête l'obtient). Jamais plus de 20 $, jamais hors VIk Studios et Maximilien Kender, jamais un contrat qui
 * n'est plus celui du posteur. Aucun message.
 */
async function bonusPonctuel(supabase: Supabase, par: string | null, cle: string, executer: boolean) {
  if (!cle) return { ok: false, error: "cle requise" };
  const { data: b } = await supabase.from("bonus_ponctuels").select("*").eq("cle", cle).maybeSingle();
  if (!b) return { ok: false, error: "bonus absent du plan validé" };
  if (b.statut !== "valide") return { ok: b.statut === "fait", deja: true, statut: b.statut, facture: b.facture };
  const montant = Math.round(Number(b.montant) * 100) / 100;
  if (!(montant > 0 && montant <= 20)) return { ok: false, error: `montant ${montant} $ hors limites` };
  const contrat = String(b.contrat_id);
  const tenant = await tenantDe(supabase, contrat);
  if (tenant !== b.organisation_id || (tenant !== ORG_VIK && tenant !== ORG_MK)) return { ok: false, error: `contrat ${contrat} : organisation ${tenant ?? "inconnue"}` };
  const { data: pr } = await supabase.from("profiles").select("upwork_contract_id").eq("id", b.poster_id).maybeSingle();
  if (String(pr?.upwork_contract_id ?? "") !== contrat) return { ok: false, error: "le contrat n'est plus celui du posteur" };
  const expediteur = await verifierExpediteur(supabase);
  if (expediteur) return { ok: false, error: expediteur };
  const apercu = { cle, contrat, montant, motif: b.motif };
  if (!executer) return { ok: true, simulation: true, ...apercu };
  const { data: pris } = await supabase.from("bonus_ponctuels").update({ statut: "envoi" }).eq("cle", cle).eq("statut", "valide").select("cle");
  if (!pris?.length) return { ok: false, error: "déjà pris par un autre envoi" };
  const envoi = await ecrire(supabase, {
    par, action: "bonus_ponctuel", query: MUTATION_BONUS, tenant, contrat, montant, compte: COMPTE,
    variables: { input: { contractId: contrat, amount: montant, comment: String(b.motif), notes: `bonus ${cle}`, type: "BONUS" } },
  });
  if (envoi.erreur) {
    await supabase.from("bonus_ponctuels").update({ statut: "erreur", reponse: { erreur: envoi.erreur } }).eq("cle", cle);
    return { ok: false, ...apercu, error: `Upwork : ${envoi.erreur} (à vérifier avant tout nouvel essai)` };
  }
  const facture = (envoi.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
  await supabase.from("bonus_ponctuels").update({ statut: "fait", facture, reponse: envoi.data, fait_at: new Date().toISOString() }).eq("cle", cle);
  return { ok: true, ...apercu, facture };
}

/**
 * 16/12 (Max) : kill au prorata (plan validé dans kill_prorata_plan, migration 1113). Payer la part due des milestones
 * financées (libération partielle, le reste revient à la fermeture), le bonus du plan (20 $ au plus), puis fermer sans
 * avis public. Chaque paiement est noté AVANT l'appel dans kill_prorata_etapes : jamais deux fois. VIk Studios et
 * Maximilien Kender seulement. Aucun message.
 */
async function killProrata(supabase: Supabase, par: string | null, contrat: string, executer: boolean) {
  if (!/^\d+$/.test(contrat)) return { ok: false, contrat, error: "contrat_id requis" };
  const { data: plan } = await supabase.from("kill_prorata_plan").select("*").eq("contrat_id", contrat).maybeSingle();
  if (!plan) return { ok: false, contrat, error: "pas dans le plan validé" };
  if (plan.execute) return { ok: true, contrat, deja: true };
  const tenant = await tenantDe(supabase, contrat);
  if (tenant !== plan.organisation_id || (tenant !== ORG_VIK && tenant !== ORG_MK)) return { ok: false, contrat, error: `organisation ${tenant ?? "inconnue"}` };
  const { data: deja } = await supabase.from("kill_prorata_etapes").select("etape, statut").eq("contrat_id", contrat);
  const etat = new Map((deja ?? []).map((e) => [String(e.etape), String(e.statut)]));
  if ([...etat.values()].some((s) => s !== "fait")) return { ok: false, contrat, error: `étape en suspens : ${JSON.stringify(Object.fromEntries(etat))} (à vérifier à la main)` };
  const noter = async (etape: string, montant: number | null, statut: "envoi" | "fait" | "erreur", reponse: unknown = null) => {
    const { error } = await supabase.from("kill_prorata_etapes").upsert({ contrat_id: contrat, etape, montant, statut, reponse, at: new Date().toISOString() });
    return error?.message ?? null;
  };
  const lu = await relireJalons(supabase, par, contrat, tenant, "kill_prorata_lire");
  if (!lu.jalons) return { ok: false, contrat, error: `milestones illisibles : ${lu.erreur}` };
  const approuver = (Array.isArray(plan.approuver) ? plan.approuver : []) as { depot: number; montant: number }[];
  const pris = new Set<string>();
  const cibles: { etape: string; jalon: JalonUpwork; montant: number }[] = [];
  for (const [i, a] of approuver.entries()) {
    const etape = `approuver_${i}`;
    if (etat.get(etape) === "fait") continue;
    const j = lu.jalons.find((x) => !pris.has(x.id) && ETATS_FINANCES.includes(x.etat) && Math.abs((x.depot ?? 0) - Number(a.depot)) < 0.01 && !((x.paye ?? 0) > 0));
    if (!j) return { ok: false, contrat, error: `milestone financée de ${a.depot} $ introuvable (déjà payée ou rendue ?)`, jalons: lu.jalons };
    if (!(Number(a.montant) > 0) || Number(a.montant) > (j.depot ?? 0) + 0.001) return { ok: false, contrat, error: `montant ${a.montant} $ hors du financé (${j.depot} $)` };
    pris.add(j.id);
    cibles.push({ etape, jalon: j, montant: Math.round(Number(a.montant) * 100) / 100 });
  }
  const bonus = Math.round(Number(plan.bonus ?? 0) * 100) / 100;
  if (bonus > 20) return { ok: false, contrat, error: `bonus ${bonus} $ au-dessus de 20 $` };
  const faireBonus = bonus > 0 && etat.get("bonus") !== "fait";
  const financeAvant = lu.jalons.filter((x) => ETATS_FINANCES.includes(x.etat)).reduce((n, x) => n + Math.max(0, (x.depot ?? 0) - (x.paye ?? 0)), 0);
  const aRendre = Math.round((financeAvant - cibles.reduce((n, c) => n + c.montant, 0)) * 100) / 100;
  const apercu = {
    contrat, nom: plan.nom,
    approuver: cibles.map((c) => ({ jalon: c.jalon.id, nom: c.jalon.nom, etat: c.jalon.etat, depot: c.jalon.depot, montant: c.montant })),
    bonus: faireBonus ? bonus : 0, rendu_attendu: aRendre, fermer: plan.fermer === true,
    finances: lu.jalons.filter((x) => ETATS_FINANCES.includes(x.etat)).map((x) => ({ nom: x.nom, etat: x.etat, depot: x.depot, paye: x.paye })),
  };
  if (!executer) return { ok: true, simulation: true, ...apercu };
  if (faireBonus) {
    const expediteur = await verifierExpediteur(supabase);
    if (expediteur) return { ok: false, contrat, error: expediteur };
  }
  const resultat: Record<string, unknown> = { ...apercu, payes: [] as unknown[] };
  for (const c of cibles) {
    const e0 = await noter(c.etape, c.montant, "envoi");
    if (e0) return { ok: false, contrat, error: `journal : ${e0}` };
    const partiel = c.montant < (c.jalon.depot ?? 0) - 0.001;
    const ap = await ecrire(supabase, {
      par, action: "kill_prorata_approuver", query: MUTATION_APPROUVER, tenant, contrat, montant: c.montant,
      variables: { input: { id: c.jalon.id, paidAmount: centimes(c.montant), paymentComment: c.jalon.nom || "Content posting",
        ...(partiel ? { underpaymentReason: "Paid for the posts made until the end of the contract" } : {}) } },
    });
    if (ap.erreur || !ap.data?.approveMilestone) {
      await noter(c.etape, c.montant, "erreur", { erreur: ap.erreur });
      return { ok: false, contrat, error: `approbation ${c.jalon.id} : ${ap.erreur ?? "réponse vide"}`, ...resultat };
    }
    await noter(c.etape, c.montant, "fait", ap.data);
    (resultat.payes as unknown[]).push({ jalon: c.jalon.id, montant: c.montant, partiel });
  }
  if (faireBonus) {
    const e0 = await noter("bonus", bonus, "envoi");
    if (e0) return { ok: false, contrat, error: `journal : ${e0}` };
    const envoi = await ecrire(supabase, {
      par, action: "kill_prorata_bonus", query: MUTATION_BONUS, tenant, contrat, montant: bonus, compte: COMPTE,
      variables: { input: { contractId: contrat, amount: bonus, comment: String(plan.bonus_motif ?? "Posts of the week"), notes: "kill prorata", type: "BONUS" } },
    });
    if (envoi.erreur) {
      await noter("bonus", bonus, "erreur", { erreur: envoi.erreur });
      return { ok: false, contrat, error: `bonus : ${envoi.erreur} (à vérifier avant tout nouvel essai)`, ...resultat };
    }
    await noter("bonus", bonus, "fait", envoi.data);
    resultat.bonus_facture = (envoi.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
  }
  if (plan.fermer === true && etat.get("fermer") !== "fait") {
    const e0 = await noter("fermer", aRendre, "envoi");
    if (e0) return { ok: false, contrat, error: `journal : ${e0}` };
    const fe = await ecrire(supabase, {
      par, action: "kill_prorata_fermer", query: MUTATION_FERMER_CONTRAT, tenant, contrat, montant: aRendre,
      variables: { contractId: contrat, input: { reasonRef: await raisonFin(supabase) } },
    });
    if (fe.erreur || fe.data?.endContractByClient?.success !== true) {
      await noter("fermer", aRendre, "erreur", { erreur: fe.erreur });
      return { ok: false, contrat, error: `fermeture : ${fe.erreur ?? "non confirmée par Upwork"}`, ...resultat };
    }
    await noter("fermer", aRendre, "fait", fe.data);
    const apres = await relireJalons(supabase, par, contrat, tenant, "kill_prorata_relire");
    resultat.jalons_apres = apres.jalons?.map((x) => ({ id: x.id, nom: x.nom, etat: x.etat, depot: x.depot, paye: x.paye })) ?? null;
    resultat.encore_finance = apres.jalons ? apres.jalons.filter((x) => ETATS_FINANCES.includes(x.etat)).reduce((n, x) => n + Math.max(0, (x.depot ?? 0) - (x.paye ?? 0)), 0) : null;
  }
  await supabase.from("kill_prorata_plan").update({ execute: true, execute_at: new Date().toISOString(), resultat }).eq("contrat_id", contrat);
  return { ok: true, ...resultat };
}

/**
 * 10/12 (Max) : fermetures Calyra (contrats MK des créateurs non gardés). Le plan validé est dans
 * calyra_mig_fermeture_plan (migration 1069) : payer la part due des milestones financées (le reste revient à la
 * fermeture), payer les jours dus hors escrow en bonus du montant exact (l'API ne finance plus), puis fermer sans
 * avis public. Chaque paiement est noté AVANT l'appel dans calyra_mig_fermeture_etapes : jamais deux fois. Jamais un
 * contrat gardé (calyra_mig_fiches), jamais hors MK. `execute` n'est mis sur la ligne que si tout a réussi. Aucun message.
 */
async function calyraFermer(supabase: Supabase, par: string | null, contrat: string, executer: boolean) {
  if (!/^\d+$/.test(contrat)) return { ok: false, contrat, error: "contrat_id requis" };
  const { data: plan } = await supabase.from("calyra_mig_fermeture_plan").select("*").eq("contrat_id", contrat).maybeSingle();
  if (!plan) return { ok: false, contrat, error: "pas dans le plan validé" };
  const { data: ligne } = await supabase.from("calyra_mig_fermeture").select("execute, a_part").eq("contrat_id", contrat).maybeSingle();
  if (!ligne || ligne.a_part) return { ok: false, contrat, error: "ligne absente ou à part" };
  if (ligne.execute) return { ok: true, contrat, deja: true };
  const { data: garde } = await supabase.from("calyra_mig_fiches").select("profile_id").eq("upwork_contract_id", contrat).limit(1);
  if ((garde ?? []).length) return { ok: false, contrat, error: "contrat gardé : jamais fermé" };
  if ((await tenantDe(supabase, contrat)) !== ORG_MK) return { ok: false, contrat, error: "contrat hors MK" };

  const { data: deja } = await supabase.from("calyra_mig_fermeture_etapes").select("etape, statut").eq("contrat_id", contrat);
  const etat = new Map((deja ?? []).map((e) => [String(e.etape), String(e.statut)]));
  if ([...etat.values()].some((s) => s !== "fait")) return { ok: false, contrat, error: `étape en suspens : ${JSON.stringify(Object.fromEntries(etat))} (à vérifier à la main)` };
  const noter = async (etape: string, montant: number | null, statut: "envoi" | "fait" | "erreur", reponse: unknown = null) => {
    const { error } = await supabase.from("calyra_mig_fermeture_etapes").upsert({ contrat_id: contrat, etape, montant, statut, reponse, at: new Date().toISOString() });
    return error?.message ?? null;
  };

  const lu = await relireJalons(supabase, par, contrat, ORG_MK, "calyra_fermer_lire");
  if (!lu.jalons) return { ok: false, contrat, error: `milestones illisibles : ${lu.erreur}` };
  const approuver = (Array.isArray(plan.approuver) ? plan.approuver : []) as { depot: number; montant: number; nom?: string }[];
  const pris = new Set<string>();
  const cibles: { etape: string; jalon: JalonUpwork; montant: number }[] = [];
  for (const [i, a] of approuver.entries()) {
    const etape = `approuver_${i}`;
    if (etat.get(etape) === "fait") continue;
    const j = lu.jalons.find((x) => !pris.has(x.id) && ETATS_FINANCES.includes(x.etat) && Math.abs((x.depot ?? 0) - Number(a.depot)) < 0.01 && !((x.paye ?? 0) > 0));
    if (!j) return { ok: false, contrat, error: `milestone financée de ${a.depot} $ introuvable (déjà payée ou rendue ?)`, jalons: lu.jalons };
    if (!(Number(a.montant) > 0) || Number(a.montant) > (j.depot ?? 0) + 0.001) return { ok: false, contrat, error: `montant ${a.montant} $ hors du financé (${j.depot} $)` };
    pris.add(j.id);
    cibles.push({ etape, jalon: j, montant: Math.round(Number(a.montant) * 100) / 100 });
  }
  const bonus = Math.round(Number(plan.bonus ?? 0) * 100) / 100;
  const faireBonus = bonus > 0 && etat.get("bonus") !== "fait";
  const financeAvant = lu.jalons.filter((x) => ETATS_FINANCES.includes(x.etat)).reduce((n, x) => n + Math.max(0, (x.depot ?? 0) - (x.paye ?? 0)), 0);
  const aRendre = Math.round((financeAvant - cibles.reduce((n, c) => n + c.montant, 0)) * 100) / 100;
  const apercu = {
    contrat, createur: plan.createur,
    approuver: cibles.map((c) => ({ jalon: c.jalon.id, nom: c.jalon.nom, depot: c.jalon.depot, montant: c.montant })),
    bonus: faireBonus ? bonus : 0, rendu_attendu: aRendre, fermer: plan.fermer === true,
  };
  if (!executer) return { ok: true, simulation: true, ...apercu };

  const resultat: Record<string, unknown> = { ...apercu, payes: [] as unknown[] };
  for (const c of cibles) {
    const e0 = await noter(c.etape, c.montant, "envoi");
    if (e0) return { ok: false, contrat, error: `journal : ${e0}` };
    const partiel = c.montant < (c.jalon.depot ?? 0) - 0.001;
    const ap = await ecrire(supabase, {
      par, action: "paie_calyra_fermer_approuver", query: MUTATION_APPROUVER, tenant: ORG_MK, contrat, montant: c.montant,
      variables: { input: { id: c.jalon.id, paidAmount: centimes(c.montant), paymentComment: c.jalon.nom || "Content posting",
        ...(partiel ? { underpaymentReason: "Paid for the days posted until the end of the contract" } : {}) } },
    });
    if (ap.erreur || !ap.data?.approveMilestone) {
      await noter(c.etape, c.montant, "erreur", { erreur: ap.erreur });
      return { ok: false, contrat, error: `approbation ${c.jalon.id} : ${ap.erreur ?? "réponse vide"}`, ...resultat };
    }
    await noter(c.etape, c.montant, "fait", ap.data);
    (resultat.payes as unknown[]).push({ jalon: c.jalon.id, montant: c.montant, partiel });
  }
  if (faireBonus) {
    const e0 = await noter("bonus", bonus, "envoi");
    if (e0) return { ok: false, contrat, error: `journal : ${e0}` };
    const envoi = await ecrire(supabase, {
      par, action: "bonus_calyra_fermer", query: MUTATION_BONUS, tenant: ORG_MK, contrat, montant: bonus, compte: COMPTE,
      variables: { input: { contractId: contrat, amount: bonus, comment: String(plan.bonus_motif ?? "Days posted"), notes: "calyra fermeture", type: "BONUS" } },
    });
    if (envoi.erreur) {
      await noter("bonus", bonus, "erreur", { erreur: envoi.erreur });
      return { ok: false, contrat, error: `bonus : ${envoi.erreur} (à vérifier avant tout nouvel essai)`, ...resultat };
    }
    await noter("bonus", bonus, "fait", envoi.data);
    resultat.bonus_facture = (envoi.data as { sendCustomPayment?: { invoiceId?: string } } | null)?.sendCustomPayment?.invoiceId ?? null;
  }
  if (plan.fermer === true && etat.get("fermer") !== "fait") {
    const e0 = await noter("fermer", aRendre, "envoi");
    if (e0) return { ok: false, contrat, error: `journal : ${e0}` };
    const fe = await ecrire(supabase, {
      par, action: "fermer_calyra", query: MUTATION_FERMER_CONTRAT, tenant: ORG_MK, contrat, montant: aRendre,
      variables: { contractId: contrat, input: { reasonRef: await raisonFin(supabase) } },
    });
    if (fe.erreur || fe.data?.endContractByClient?.success !== true) {
      await noter("fermer", aRendre, "erreur", { erreur: fe.erreur });
      return { ok: false, contrat, error: `fermeture : ${fe.erreur ?? "non confirmée par Upwork"}`, ...resultat };
    }
    await noter("fermer", aRendre, "fait", fe.data);
    const apres = await relireJalons(supabase, par, contrat, ORG_MK, "calyra_fermer_relire");
    resultat.jalons_apres = apres.jalons?.map((x) => ({ id: x.id, etat: x.etat, depot: x.depot, paye: x.paye })) ?? null;
    resultat.encore_finance = apres.jalons ? apres.jalons.filter((x) => ETATS_FINANCES.includes(x.etat)).reduce((n, x) => n + Math.max(0, (x.depot ?? 0) - (x.paye ?? 0)), 0) : null;
  }
  await supabase.from("calyra_mig_fermeture").update({ execute: true, execute_at: new Date().toISOString(), resultat }).eq("contrat_id", contrat);
  return { ok: true, ...resultat };
}
