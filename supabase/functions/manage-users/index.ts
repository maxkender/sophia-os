import { motDePasseCreation } from "../_shared/mot_de_passe.ts";
import { contratDeUrl, erreurPosteurExistant } from "../_shared/contrat_unique.ts";
import {
  applicationParId,
  applicationSophia,
  type ApplicationRow,
  SLUG_SOPHIA,
} from "../_shared/applications.ts";
import {
  consommerFileSlideshow,
  estLabelFileSlideshow,
  estLabelInterditCompte,
  estLabelSysteme,
} from "../_shared/labels_file.ts";
import { retirerContentCredentialsBytes } from "../_shared/c2pa.ts";
import { baseLogin } from "../_shared/login_email.ts";
import { lireProfilTiktokFiable } from "../_shared/profil_tiktok.ts";
import { type StatutVerificationStart, verifierHandleStart } from "../_shared/start_warmup.ts";
import { lireContactPoster } from "../_shared/contact_poster.ts";
import { separerNomComplet } from "../_shared/nom_complet.ts";
import {
  applicationsRequises,
  type ChoixCompte,
  choixApplicableAuCompte,
  entreeCompteApplication,
  labelChoisiCompatible,
  lireChoixCompte,
  modeChoixCompte,
  validerParts,
} from "../_shared/creation_compte_apps.ts";
import {
  avecSliceApplication,
  type FileLabelItem,
  type FileLabelQueued,
  type FileLabelsValeur,
  normaliserFileLabelsValeur,
  remettreEnTete,
  sliceFileLabels,
  valeurFileLabels,
} from "../_shared/file_labels_comptes.ts";
import { filtrerPoolParApplication } from "../_shared/labels_repli.ts";
import { choisirLabel, classerLabels, labelsFermesConnus } from "../_shared/choix_label_equilibre.ts";
import {
  type ApplicationCandidate,
  candidatsAllumes,
  classerApplications,
  type EtatApplication,
  gelOuvert,
  lireCibleApplications,
  type MarcheApplications,
  partsPourApplication,
  premiereApplicationAvecPlacePodz,
} from "../_shared/choix_application.ts";
import { chargerReglagesChoixLabel, statsChoixLabel } from "../_shared/fermeture_labels.ts";
import { canoniserLangue } from "../_shared/langues_cibles.ts";
import { lireTout } from "../_shared/lots.ts";
import { ID_SOPHIA, type PartsApplications } from "../_shared/multi_app.ts";
import { appliquerIdentiteInstantanee } from "../_shared/persona.ts";
import { cibleComptePapier, motDePasseComptePapier } from "../_shared/papier_cm_compte.ts";
import { applicationImposeeParMarche } from "../_shared/application_par_marche.ts";
import {
  creationPosteurCoupee,
  estRoleManager,
  MESSAGE_HM_NE_CREE_PLUS,
  rattachementNouvelHm,
  refuseAuHm,
  roleACreer,
} from "../_shared/roles.ts";
import {
  assertRole,
  corsHeaders,
  json,
  messageErreur,
  serviceClient,
} from "../_shared/supabase.ts";

type Supabase = ReturnType<typeof serviceClient>;
const DOMAINE = "sophia.com";
const BUCKET = "medias";

interface PersonaUgcLibre {
  id: string;
  nom: string;
  image_face_url: string;
  image_profile_url: string | null;
}

/**
 * Marché du compte envoyé par le front, en ISO-3166-1 alpha-2.
 *
 * Le front ne l'envoie QUE lorsque la langue ne désigne pas un seul marché
 * (en, ar, es-419, ru). Pour les 24 autres langues, la clé est absente et le
 * trigger `comptes_pays_defaut` (migration 0281) la déduit : une seule source
 * de vérité, donc rien à resynchroniser le jour où un marché s'ajoute.
 *
 * On normalise en majuscules et on refuse tout ce qui n'est pas deux lettres,
 * plutôt que de laisser la contrainte CHECK de la table faire échouer la
 * création entière d'un poster sur une faute de frappe.
 */
function paysSaisi(body: unknown): string | null {
  const brut = String((body as { pays?: unknown } | null)?.pays ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(brut) ? brut : null;
}

/** Aligné sur `resoudrePremierCompte` (src/features/moteur/comptesCm.ts). */
function resoudrePremierCompte(
  type: unknown,
  langue: string,
): "perso" | "cm" | "aucun" {
  const t = String(type ?? "").trim().toLowerCase();
  if (t === "aucun" || t === "none") return "aucun";
  if (!langue) return "aucun";
  if (t === "cm") return "cm";
  return "perso";
}

/**
 * Gestion des posters / recruteurs.
 *
 *   { action: "create", prenom, nom, password, langue?, type_compte?, … }
 *     type_compte: perso (défaut si langue) | cm | aucun
 *   { action: "ensure_compte", userId, langue, posts_par_jour? } — 1er compte perso (idempotent)
 *   { action: "ajouter_compte", userId, type_compte, langue, … } — compte supplémentaire perso ou CM
 *   { action: "ajouter_compte_cm", userId, langue, … } — Instagram + Gmail via le contrat
 *   { action: "maj_identifiants_cm", compteId, tiktok_email, tiktok_password, … }
 *   { action: "deplacer_compte", compteId, destPosterId } — rattache le compte à un autre créateur (même id)
 *   { action: "start_warmup", compteId, handle? }  — créateur (son compte perso) ou admin ;
 *       prompt 25 MAJ : `handle` (le @ tapé) est lu sur TikTok avant de démarrer
 *   { action: "skip_warmup", compteId }   — admin : compte actif immédiat
 *   { action: "delete", userId }
 *
 * Création poster : premier compte perso, CM, ou aucun (login seul).
 * File FIFO `file_labels_comptes` :
 *   { items: [...], par_langue: { fr: [...], de: [...] } }
 * Priorité : file de la langue du poster → file générale (`items`) → choix
 * équilibré (`labelMoinsUtiliseParLangue`).
 * Les labels manuels (`labels.manuel`, ex. UGCV) sont exclus de la file et du
 * fallback : jamais tirés, l'admin les pose à la main (page Posters).
 * Hook n'est JAMAIS posé sur un créateur.
 * UGC slideshow → persona libre, nom + avatar (profil 1:1 si dispo, sinon face)
 * sans métadonnées ; label forcé parmi ceux qui ont des slideshows ugc_compatible.
 *
 * Application du compte (admin, head_of_ops, DM, HM) à la création d'un compte
 * perso slideshow (create, ensure_compte, ajouter_compte) : on choisit
 * l'APPLICATION, pas le label (cf. `_shared/creation_compte_apps.ts`).
 *   - rien d'envoyé (Sophia) : chemin historique ci-dessus, inchangé ;
 *   - `parts_applications = { <slug>: 100 }` : File des créateurs de CETTE
 *     application (tranche `par_application[slug]`, langue puis générale), puis
 *     le choix équilibré parmi les labels qui la servent (aucun → 409
 *     NO_LABELS_APPLICATION). Hors Sophia, jamais UGC. `{ sophia: 100 }` =
 *     chemin historique, répartition écrite telle quelle ;
 *   - répartition à plusieurs applications : pas de File, choix équilibré
 *     parmi les labels qui les servent toutes ;
 *   - `label_id` (vieux client) : ce label, validé, sans File.
 * Éligibilité d'un label à une File et au repli : `label_applications` (un
 * label sans application cochée ne sert personne), jamais la colonne historique
 * `labels.application_id`.
 */
/** 31/10 : le posteur actif qui a déjà ce contrat (n° relié, ou dans l'URL saisie). */
async function posteurDuContrat(
  supabase: ReturnType<typeof serviceClient>,
  contratId: string,
): Promise<{ id: string; nom: string | null; email: string | null } | null> {
  const { data } = await supabase.from("profiles")
    .select("id, prenom, nom, email, created_at")
    .eq("is_active", true)
    .or(`upwork_contract_id.eq.${contratId},upwork_contrat_url.ilike.%/${contratId}/%,upwork_contrat_url.ilike.%/${contratId}`)
    .order("created_at", { ascending: true })
    .limit(5);
  for (const p of (data ?? []) as { id: string; prenom: string | null; nom: string | null; email: string | null }[]) {
    const { data: role } = await supabase.from("user_roles").select("role").eq("user_id", p.id).eq("role", "poster").maybeSingle();
    if (role) return { id: p.id, nom: [p.prenom, p.nom].filter(Boolean).join(" ") || null, email: p.email };
  }
  return null;
}

Deno.serve(async (request) => {
  // Préflight CORS : doit répondre 2xx AVANT tout parse JSON, sinon le
  // navigateur bloque avec « Failed to send a request to the Edge Function ».
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  try {
    return await gererRequete(request);
  } catch (error) {
    return json({ error: messageErreur(error) }, 500);
  }
});

async function gererRequete(request: Request): Promise<Response> {
  const supabase = serviceClient();

  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: "corps JSON attendu" }, 400);
  }

  // 1/11 : « Set my password » (page publique /set-password) : le lien personnel du welcome, sans session.
  if (body.action === "lien_mot_de_passe_lire" || body.action === "lien_mot_de_passe_definir") {
    return await lienMotDePasse(supabase, body);
  }

  // 14/12 : la page de connexion accepte aussi l'email perso (beaucoup se connectaient avec lui et voyaient
  // « Incorrect email or password »). Le login @sophia.com n'est jamais renvoyé : seulement la session, si le mot de passe est bon.
  if (body.action === "connexion_email_perso") {
    return await connexionEmailPerso(supabase, body);
  }

  // Start warmup : le créateur lui-même (ou admin). Plus le HM.
  if (body.action === "start_warmup") {
    const acces = await assertRole(request, ["admin", "poster"]);
    if (acces instanceof Response) return acces;

    const compteId = String(body.compteId ?? "").trim();
    if (!compteId) return json({ error: "compteId requis" }, 400);

    const { data: compte, error } = await supabase
      .from("comptes")
      .select("id, poster_id, type_compte, warmup_started_at, warmup_ends_at, handle_tiktok")
      .eq("id", compteId)
      .maybeSingle();
    if (error) return json({ error: error.message }, 400);
    if (!compte) return json({ error: "compte introuvable" }, 404);
    if (compte.type_compte === "cm") {
      return json({ error: "Un compte CM n'a pas de warmup" }, 400);
    }

    if (acces.role === "poster" && acces.userId !== "cron") {
      if (compte.poster_id !== acces.userId) {
        return json({ error: "forbidden" }, 403);
      }
    }

    // Prompt 25 MAJ, point 7b : la recrue tape son @ exactement comme sur TikTok ; l'OS le lit tout de
    // suite (2 lectures si la page est illisible). Trouvé : le @ de l'OS est mis à jour s'il diffère.
    // Introuvable : le warm-up ne démarre pas. Illisible deux fois : le warm-up démarre (jamais bloqué
    // par un relevé), le @ reste à vérifier par les relevés suivants. 08/12 : un posteur Mellow qui confirme
    // son @ (`confirmer: true`) démarre aussi quand il est introuvable (voir _shared/start_warmup.ts).
    let verification: { statut: StatutVerificationStart; handle: string } | null = null;
    if (body.handle !== undefined && !compte.warmup_started_at) {
      const issue = await verifierHandleStart({
        lire: (h) => lireProfilTiktokFiable(h),
        canalPaie: async () => {
          const { data } = await supabase.from("profiles").select("canal_paie").eq("id", compte.poster_id).maybeSingle();
          return (data?.canal_paie as string | null | undefined) ?? null;
        },
        noterReleve: async (ligne) => {
          await supabase.from("ckd_warmup_releves").insert(ligne);
        },
        majHandle: async (h) => {
          const { error: errH } = await supabase.from("comptes").update({ handle_tiktok: h }).eq("id", compteId);
          return errH ? errH.message : null;
        },
      }, compte, body);
      if (!issue.ok) {
        if ("erreurBase" in issue) return json({ error: issue.erreurBase }, 400);
        return json({ ok: false, error: issue.error, ...(issue.handle ? { handle: issue.handle } : {}) });
      }
      verification = issue.verification;
    }

    if (compte.warmup_started_at && compte.warmup_ends_at) {
      return json({
        ok: true,
        deja: true,
        warmup_started_at: compte.warmup_started_at,
        warmup_ends_at: compte.warmup_ends_at,
      });
    }

    // Prompt 21, C8 : le réglage « warmup.heures » est retiré. La fin du
    // warm-up suit le lundi (0301) et la cohorte (0413) ; 24 h n'est qu'un
    // point de départ que ces déclencheurs repoussent.
    const heures = WARMUP_HEURES_DEPART;
    const start = new Date();
    const end = new Date(start.getTime() + heures * 3600_000);
    const { error: updErr } = await supabase
      .from("comptes")
      .update({
        warmup_started_at: start.toISOString(),
        warmup_ends_at: end.toISOString(),
      })
      .eq("id", compteId);
    if (updErr) return json({ error: updErr.message }, 400);

    // 1136 : un compte FANTÔME (1129, passé inactif le mercredi) qui lance enfin son warm-up revient : sans
    // ça, le warm-up tournerait sur un compte inactif, que le tirage et minuit sautent. Sans fantôme ouvert
    // (le cas courant), la fonction ne fait rien. Jamais bloquant : le warm-up est lancé quoi qu'il arrive.
    try {
      const { error: errF } = await supabase.rpc("fantome_revenir", { p_compte: compteId, p_raison: "warmup_lance" });
      if (errF) console.warn(`[start_warmup] fantome_revenir : ${errF.message}`);
    } catch (e) {
      console.warn(`[start_warmup] fantome_revenir : ${e instanceof Error ? e.message : String(e)}`);
    }

    return json({
      ok: true,
      warmup_started_at: start.toISOString(),
      warmup_ends_at: end.toISOString(),
      heures,
      ...(verification ? { verification } : {}),
    });
  }

  // Admin : coupe le timer warmup → compte immédiatement actif (en process).
  if (body.action === "skip_warmup") {
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;

    const compteId = String(body.compteId ?? "").trim();
    if (!compteId) return json({ error: "compteId requis" }, 400);

    const { data: compte, error } = await supabase
      .from("comptes")
      .select("id, type_compte, warmup_started_at, warmup_ends_at")
      .eq("id", compteId)
      .maybeSingle();
    if (error) return json({ error: error.message }, 400);
    if (!compte) return json({ error: "compte introuvable" }, 404);
    if (compte.type_compte === "cm") {
      return json({ error: "Un compte CM n'a pas de warmup" }, 400);
    }

    const now = new Date().toISOString();
    const { error: updErr } = await supabase
      .from("comptes")
      .update({
        warmup_started_at: compte.warmup_started_at ?? now,
        warmup_ends_at: now,
      })
      .eq("id", compteId);
    if (updErr) return json({ error: updErr.message }, 400);

    return json({
      ok: true,
      warmup_started_at: compte.warmup_started_at ?? now,
      warmup_ends_at: now,
    });
  }

  const acces = await assertRole(request, [
    "admin",
    "hiring_manager",
    "directing_manager",
    // Oublié quand le rôle a été créé : sans lui, le Head of Ops voyait les
    // boutons « Créer un poster » et « Créer un recruteur » et récoltait un 403.
    "head_of_ops",
  ]);
  if (acces instanceof Response) return acces;
  // 1/11 : une HM (ou une DM) ne crée plus de posteur : l'OS le crée à l'offre acceptée.
  // La base refuse aussi (poster_creation_reserver, statut refuse_hm) ; on rend le posteur
  // qui existe déjà pour ce contrat ou ce nom, pour le lien « My cohort ».
  if (creationPosteurCoupee(acces.role, body.action)) {
    const contrat = contratDeUrl(typeof body.upwork_contrat_url === "string" ? body.upwork_contrat_url : null);
    const { data: resa } = await supabase.rpc("poster_creation_reserver", { p_contrat: contrat, p_par: `${acces.role}:${acces.userId}` });
    const r = resa as { poster_id?: string | null; nom?: string | null } | null;
    let existant = r?.poster_id ? { id: r.poster_id, nom: r.nom ?? "" } : null;
    const prenom = String(body.prenom ?? "").trim();
    const nom = String(body.nom ?? "").trim();
    if (!existant && prenom) {
      let q = supabase.from("profiles").select("id, prenom, nom").eq("is_active", true).ilike("prenom", prenom);
      if (nom) q = q.ilike("nom", nom);
      const { data: memes } = await q.limit(1);
      if (memes?.[0]) existant = { id: String(memes[0].id), nom: [memes[0].prenom, memes[0].nom].filter(Boolean).join(" ") };
    }
    return json({ error: `HM_NE_CREE_PLUS|${existant?.id ?? ""}|${existant?.nom ?? ""}`, message: MESSAGE_HM_NE_CREE_PLUS }, 403);
  }
  // Prompt 15, point 1 : ajouter un compte, (dés)activer un posteur et créer
  // un hiring manager sont retirés aux HMs (admin et Head of Ops les gardent).
  if (refuseAuHm(acces.role, body.action, body.role)) {
    return json({ error: "Réservé à l'admin et au Head of Ops" }, 403);
  }

  if (body.action === "create") {
    const prenom = String(body.prenom ?? "").trim();
    const nom = String(body.nom ?? "").trim();
    const langue = canoniserLangue(body.langue as string | null | undefined);
    const typePremier = resoudrePremierCompte(body.type_compte, langue);
    const languesRecues = Array.isArray(body.langues)
      ? (body.langues as unknown[])
        .map((l) => canoniserLangue(String(l ?? "")))
        .filter(Boolean)
      : [];
    // Un recruteur peut désormais en recruter un autre, comme l'admin. Le
    // plafond vit dans `roleACreer` (testé) : personne ne se fabrique un admin,
    // un DM ou un Head of Ops par ce chemin, quoi qu'il envoie.
    const roleVoulu = roleACreer(body.role, acces.role);
    const creerCm = roleVoulu === "poster" && typePremier === "cm";
    const creerPerso = roleVoulu === "poster" && typePremier === "perso";
    // 31/10 : un posteur a son propre mot de passe (plus 12345678 pour tous), à changer à la 1re connexion.
    const password = roleVoulu === "poster" ? motDePasseCreation(body.password as string | undefined) : String(body.password ?? "");

    if (!prenom || password.length < 8) {
      return json({ error: "Prénom requis et mot de passe d'au moins 8 caractères" }, 400);
    }
    // Liens Upwork et email perso (0358), vérifiés avant de créer le login.
    const lectureContact = lireContactPoster(body);
    if (!lectureContact.ok) return json({ error: lectureContact.erreur }, 400);
    // Prompt 21, A5 : accueil automatique sur « on » → un contrat qu'il a déjà
    // pris ne se crée pas à la main (doublon). L'accueil lui-même passe (cron).
    if (acces.userId !== "cron" && lectureContact.contact.upwork_contrat_url) {
      const { data: auto, error: errAuto } = await supabase.rpc("accueil_contrat_auto", {
        p_url: lectureContact.contact.upwork_contrat_url,
      });
      if (errAuto) return json({ error: `accueil_contrat_auto : ${errAuto.message}` }, 500);
      if (auto === true) return json({ error: "ACCUEIL_AUTO" }, 409);
    }
    // 31/10 : un seul profil par contrat Upwork, vérifié en base, avant de
    // consommer quoi que ce soit (formulaire HM comme onboarding de l'OS).
    const contratId = contratDeUrl(lectureContact.contact.upwork_contrat_url);
    if (contratId) {
      const existant = await posteurDuContrat(supabase, contratId);
      if (existant) return json({ error: erreurPosteurExistant(existant) }, 409);
    }

    // Label / répartition imposés par le recruteur. `null` = chemin historique.
    const lecture = lireChoixCompte(body, acces.role);
    if (!lecture.ok) return json({ error: lecture.erreur }, lecture.statut);
    const choix = lecture.choix;

    // Tout refus tombe AVANT createUser : un choix rejeté ne laisse ni login
    // orphelin ni entrée de File consommée.
    if (
      choix &&
      !choixApplicableAuCompte({
        typeCompte: creerPerso ? "perso" : creerCm ? "cm" : "aucun",
      })
    ) {
      return json({ error: "CHOIX_COMPTE_INCOMPATIBLE" }, 400);
    }
    // Tout compte naît Sophia (identité, file labels, référence), quoi que dise
    // body.application_id / application_slug : un compte porte des LABELS, et
    // ce sont eux qui décident des applications qu'il promeut
    // (docs/multi-applications.md). L'ancien front pouvait encore envoyer
    // micabo, supprimé en 0257 — on l'ignore.
    const application = await applicationSophia(supabase);

    // File admin uniquement pour un premier compte perso (pas CM, pas login seul).
    let fileItem: FileLabelItem | null = null;
    let fileItemQueue: FileLabelQueued | null = null;
    let personaUgc: PersonaUgcLibre | null = null;
    let partsApplications: PartsApplications | null = null;
    if (creerPerso) {
      if (choix) {
        // Application choisie : SA File (remise en tête de SA tranche si la
        // création échoue plus bas), puis le choix équilibré parmi ses labels.
        const res = await resoudreChoixCompte(supabase, choix, langue, paysSaisi(body));
        if (!res.ok) return res.reponse;
        fileItem = res.fileItem;
        fileItemQueue = res.fileItemQueue;
        personaUgc = res.personaUgc;
        partsApplications = res.parts;
      } else {
        // Aucun choix explicite : c'est ICI que le moteur décide, et nulle
        // part ailleurs. Le refus éventuel tombe encore avant createUser
        // (ligne plus bas), comme l'exige le commentaire du haut.
        //
        // `application` n'est PAS remplacée : elle reste Sophia et part telle
        // quelle dans `preparerCompte`, exactement comme quand le recruteur
        // choisit lui-même. `comptes.application_id` est une colonne
        // historique ; ce sont les LABELS et `parts_applications` qui disent
        // ce que le compte promeut. Seule la File et le pool de labels
        // suivent l'application choisie.
        //
        // Vaut aussi pour une recrue du site (hub-posteurs) depuis le 19/11 :
        // le site n'envoie plus d'application, son corps est celui d'un
        // recruteur qui n'a rien coché.
        const auto = await choisirApplicationPourCompte(supabase, {
          langue,
          pays: paysSaisi(body),
          defaut: application,
        });
        const prep = await preparerFileEtPersona(
          supabase,
          langue,
          auto.application,
          paysSaisi(body),
        );
        if (!prep.ok) return json({ error: prep.error }, 409);
        fileItem = prep.fileItem;
        fileItemQueue = prep.fileItemQueue;
        personaUgc = prep.personaUgc;
        partsApplications = auto.parts;
      }
    }

    // Référence source : best-effort (plus bloquant).
    let referenceId: string | null = null;
    if (creerPerso) {
      referenceId = await referenceLibre(supabase, langue, application.id);
    }

    // 31/10 : la réservation du contrat, en base et sous verrou : deux créations
    // simultanées du même contrat passent l'une après l'autre, la 2e est refusée.
    if (contratId) {
      const { data: resa, error: errResa } = await supabase.rpc("poster_creation_reserver", {
        p_contrat: contratId,
        p_par: acces.userId === "cron" ? "os" : `${acces.role}:${acces.userId}`,
      });
      const r = resa as { statut?: string; poster_id?: string; nom?: string | null; email?: string | null } | null;
      if (errResa || r?.statut !== "ok") {
        if (fileItemQueue) await unshiftLabelFile(supabase, fileItemQueue);
        if (errResa) return json({ error: `poster_creation_reserver : ${errResa.message}` }, 500);
        if (r?.statut === "existe" && r.poster_id) {
          return json({ error: erreurPosteurExistant({ id: r.poster_id, nom: r.nom ?? null, email: r.email ?? null }) }, 409);
        }
        return json({ error: "POSTER_EN_COURS" }, 409);
      }
    }
    const libererContrat = async (posterId: string | null) => {
      if (contratId) await supabase.rpc("poster_creation_terminer", { p_contrat: contratId, p_poster: posterId });
    };

    const email = await emailDisponible(supabase, prenom, nom);

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { prenom },
    });

    if (error) {
      await libererContrat(null);
      if (fileItemQueue) await unshiftLabelFile(supabase, fileItemQueue);
      const detail = [error.message, error.code, error.status].filter(Boolean).join(" · ");
      return json({ error: detail || `Création refusée pour ${email}` }, 400);
    }

    // 24/11 : tout ou rien. Du 23/11 au 24/11, l'étape identité plantait APRÈS createUser : la réponse était
    // un 500, le login et le compte restaient, et l'appelant (hub-posteurs) recréait un posteur complet à chaque
    // essai : 417 coquilles vides pour 32 recrues (0851). Désormais, une erreur après createUser annule ce que
    // CETTE requête vient de créer (le login qu'elle a créé, rien d'autre), rend l'entrée de File et libère le
    // contrat : un 500 avec `annule` veut dire « rien n'a été créé », et l'appelant peut réessayer sans risque.
    // `fileARendre` : l'entrée de File est-elle encore à rendre si on annule (preparerCompte la rend lui-même
    // quand son insert échoue, la branche « ni perso ni CM » plus bas aussi).
    let compte: {
      id: string;
      type_compte?: string;
      reference: string | null;
      persona: boolean;
      labelId: string | null;
      ugc: boolean;
    } | null = null;
    let fileARendre = Boolean(fileItemQueue);
    try {
      if (data.user) {
        await supabase
          .from("profiles")
          .update({
            prenom,
            nom: nom || null,
            is_active: true,
            // 9/11 (Max) : 12345678 pour l'instant, pas de changement obligatoire.
            must_change_password: false,
            ...lectureContact.contact,
            // 31/10 : relié au contrat tout de suite (plus d'attente de contrats_relier).
            ...(contratId ? { upwork_contract_id: contratId } : {}),
          })
          .eq("id", data.user.id);
        await libererContrat(data.user.id);

        if (roleVoulu === "hiring_manager") {
          await supabase.from("user_roles").delete().eq("user_id", data.user.id);
          await supabase.from("user_roles").insert({ user_id: data.user.id, role: "hiring_manager" });
          const ensemble = [
            ...new Set(languesRecues.length > 0 ? languesRecues : (langue ? [langue] : [])),
          ];
          const patchHm: Record<string, unknown> = {};
          if (ensemble.length > 0) {
            patchHm.nationalite = ensemble[0];
            patchHm.langues = ensemble;
          }
          const rattachement = rattachementNouvelHm(
            acces.role,
            acces.userId,
            await managerDe(supabase, acces),
          );
          if (rattachement !== undefined) patchHm.manager_id = rattachement;
          if (Object.keys(patchHm).length > 0) {
            await supabase.from("profiles").update(patchHm).eq("id", data.user.id);
          }
        } else if (estRoleManager(acces.role) && acces.userId !== "cron") {
          await supabase
            .from("profiles")
            .update({ manager_id: acces.userId })
            .eq("id", data.user.id);
        }
      }

      if (data.user && creerPerso) {
        const postsParJour = normaliserPostsParJour(body.posts_par_jour);
        compte = {
          ...(await preparerCompte(
            supabase,
            data.user.id,
            langue,
            referenceId,
            fileItem,
            postsParJour,
            personaUgc,
            fileItemQueue,
            { application, partsApplications, pays: paysSaisi(body) },
          )),
          type_compte: "perso",
        };
        if (!compte.id) fileARendre = false;
        if (compte.id) await ajouterLangueProfil(supabase, data.user.id, langue);
        const handlePerso = String(body.handle_tiktok ?? "").trim().replace(/^@+/, "");
        if (compte.id && handlePerso) {
          await supabase.from("comptes").update({ handle_tiktok: handlePerso }).eq("id", compte.id);
        }
      } else if (data.user && creerCm) {
        const cm = await creerCompteCmPourPoster(supabase, acces, data.user.id, langue, body);
        if (!cm.ok) {
          // Même règle : le login que cette requête vient de créer ne reste pas sans son compte.
          const annule = await annulerCreation(supabase, data.user.id);
          await libererContrat(null);
          console.error(`[manage-users] create : compte CM refusé (${email}), création annulée (${annule})`);
          return cm;
        }
        try {
          const payload = await cm.clone().json() as { compteId?: string };
          compte = {
            id: payload.compteId ?? "",
            type_compte: "cm",
            reference: null,
            persona: false,
            labelId: null,
            ugc: false,
          };
        } catch {
          compte = {
            id: "",
            type_compte: "cm",
            reference: null,
            persona: false,
            labelId: null,
            ugc: false,
          };
        }
      } else if (fileItemQueue) {
        fileARendre = false;
        await unshiftLabelFile(supabase, fileItemQueue);
      }

      if (roleVoulu === "poster" && langue) {
        await etendreLanguesManager(supabase, acces, langue);
      }
    } catch (e) {
      const cause = messageErreur(e);
      const annule = data.user ? await annulerCreation(supabase, data.user.id) : "rien_cree";
      await libererContrat(null);
      if (fileItemQueue && fileARendre) await unshiftLabelFile(supabase, fileItemQueue);
      console.error(`[manage-users] create : erreur après createUser (${email}), création annulée (${annule}) : ${cause}`);
      return json({ error: `creation_annulee : ${cause}`, annule }, 500);
    }

    return json({
      ok: true,
      userId: data.user?.id,
      email,
      // Le mot de passe de départ, montré une fois (bienvenue, écran de création).
      password,
      compte,
      type_compte: creerCm ? "cm" : creerPerso ? "perso" : null,
      role: roleVoulu,
    });
  }

  // Poster existant sans compte : consomme la file admin (label + UGC) comme à la création.
  if (body.action === "ensure_compte") {
    const userId = String(body.userId ?? "").trim();
    const langue = canoniserLangue(body.langue as string | null | undefined);
    if (!userId || !langue) {
      return json({ error: "userId et langue requis" }, 400);
    }
    if (estRoleManager(acces.role) && acces.userId !== "cron") {
      const { data: cible } = await supabase
        .from("profiles")
        .select("manager_id")
        .eq("id", userId)
        .maybeSingle();
      if (!cible || cible.manager_id !== acces.userId) {
        return json({ error: "forbidden" }, 403);
      }
    }
    const lecture = lireChoixCompte(body, acces.role);
    if (!lecture.ok) return json({ error: lecture.erreur }, lecture.statut);

    const { data: deja } = await supabase
      .from("comptes")
      .select("id")
      .eq("poster_id", userId)
      .eq("type_compte", "perso")
      .limit(1)
      .maybeSingle();
    if (deja?.id) {
      return json({ ok: true, deja: true, compteId: deja.id });
    }

    const application = await applicationSophia(supabase);
    await etendreLanguesManager(supabase, acces, langue);
    return await creerComptePersoPourPoster(
      supabase,
      acces,
      userId,
      langue,
      body.posts_par_jour,
      "",
      application,
      lecture.choix,
      paysSaisi(body),
    );
  }

  if (body.action === "ajouter_compte" || body.action === "ajouter_compte_perso") {
    const userId = String(body.userId ?? "").trim();
    const langue = canoniserLangue(body.langue as string | null | undefined);
    const typeCompte = body.action === "ajouter_compte_perso"
      ? "perso"
      : (String(body.type_compte ?? "perso") === "cm" ? "cm" : "perso");
    if (!userId || !langue) return json({ error: "userId et langue requis" }, 400);

    const interdit = await refuserSiHorsEquipe(supabase, acces, userId);
    if (interdit) return interdit;
    const lecture = lireChoixCompte(body, acces.role);
    if (!lecture.ok) return json({ error: lecture.erreur }, lecture.statut);
    if (lecture.choix && !choixApplicableAuCompte({ typeCompte })) {
      return json({ error: "CHOIX_COMPTE_INCOMPATIBLE" }, 400);
    }
    await etendreLanguesManager(supabase, acces, langue);

    if (typeCompte === "cm") {
      return await creerCompteCmPourPoster(supabase, acces, userId, langue, body);
    }

    const application = await applicationSophia(supabase);
    return await creerComptePersoPourPoster(
      supabase,
      acces,
      userId,
      langue,
      body.posts_par_jour,
      String(body.handle_tiktok ?? "").trim().replace(/^@+/, ""),
      application,
      lecture.choix,
      paysSaisi(body),
    );
  }

  if (body.action === "ajouter_compte_cm") {
    const userId = String(body.userId ?? "").trim();
    const langue = canoniserLangue(body.langue as string | null | undefined);
    if (!userId || !langue) return json({ error: "userId et langue requis" }, 400);

    const interdit = await refuserSiHorsEquipe(supabase, acces, userId);
    if (interdit) return interdit;
    const lecture = lireChoixCompte(body, acces.role);
    if (!lecture.ok) return json({ error: lecture.erreur }, lecture.statut);
    // Un compte CM n'a pas de moteur : ni label slideshow ni répartition.
    if (lecture.choix) return json({ error: "CHOIX_COMPTE_INCOMPATIBLE" }, 400);
    await etendreLanguesManager(supabase, acces, langue);

    return await creerCompteCmPourPoster(supabase, acces, userId, langue, body);
  }

  if (body.action === "maj_identifiants_cm") {
    const compteId = String(body.compteId ?? "").trim();
    const emailTiktok = String(body.tiktok_email ?? "").trim();
    const passwordTiktok = String(body.tiktok_password ?? "");
    const deuxFa = String(body.tiktok_2fa_note ?? "").trim();
    const notesHm = String(body.notes_hm ?? "").trim();
    if (!compteId) return json({ error: "compteId requis" }, 400);
    if (!emailTiktok || passwordTiktok.length < 1) {
      return json({ error: "Identifiants TikTok (email + mot de passe) requis" }, 400);
    }

    const { data: compte } = await supabase
      .from("comptes")
      .select("id, poster_id, type_compte")
      .eq("id", compteId)
      .maybeSingle();
    if (!compte) return json({ error: "compte introuvable" }, 404);
    if (compte.type_compte !== "cm") {
      return json({ error: "Identifiants réservés aux comptes CM" }, 400);
    }

    const interdit = await refuserSiHorsEquipe(supabase, acces, compte.poster_id);
    if (interdit) return interdit;

    const { error } = await supabase.from("compte_identifiants").upsert(
      {
        compte_id: compteId,
        tiktok_email: emailTiktok,
        tiktok_password: passwordTiktok,
        tiktok_2fa_note: deuxFa || null,
        notes_hm: notesHm || null,
        renseigne_par: acces.userId === "cron" ? null : acces.userId,
        renseigne_at: new Date().toISOString(),
      },
      { onConflict: "compte_id" },
    );
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }

  if (body.action === "deplacer_compte") {
    const compteId = String(body.compteId ?? "").trim();
    const destPosterId = String(body.destPosterId ?? "").trim();
    if (!compteId || !destPosterId) {
      return json({ error: "compteId et destPosterId requis" }, 400);
    }

    const { data: compte } = await supabase
      .from("comptes")
      .select("id, poster_id, type_compte, langue")
      .eq("id", compteId)
      .maybeSingle();
    if (!compte) return json({ error: "compte introuvable" }, 404);

    if (compte.poster_id === destPosterId) {
      return json({ ok: true, deja: true, compteId: compte.id, poster_id: destPosterId });
    }

    const interditSource = await refuserSiHorsEquipe(supabase, acces, compte.poster_id);
    if (interditSource) return interditSource;
    const interditDest = await refuserSiHorsEquipe(supabase, acces, destPosterId);
    if (interditDest) return interditDest;

    const { data: roleDest } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", destPosterId)
      .maybeSingle();
    if (roleDest?.role !== "poster") {
      return json({ error: "DEST_PAS_CREATEUR" }, 403);
    }

    if (compte.type_compte === "cm") {
      const { data: conflit } = await supabase
        .from("comptes")
        .select("id")
        .eq("poster_id", destPosterId)
        .eq("type_compte", "cm")
        .eq("langue", compte.langue)
        .eq("is_active", true)
        .maybeSingle();
      if (conflit?.id) return json({ error: "CM_LANGUE_PRISE" }, 409);
    }

    // UPDATE du rattachement seulement — on ne recrée pas le compte.
    const { error: updErr } = await supabase
      .from("comptes")
      .update({ poster_id: destPosterId })
      .eq("id", compteId);
    if (updErr) {
      if (/comptes_cm_un_par_langue/.test(updErr.message)) {
        return json({ error: "CM_LANGUE_PRISE" }, 409);
      }
      return json({ error: updErr.message }, 400);
    }

    const { data: postsCompte } = await supabase
      .from("posts")
      .select("id")
      .eq("compte_id", compteId);
    const postIds = (postsCompte ?? []).map((p) => p.id as string).filter(Boolean);
    if (postIds.length > 0) {
      await supabase.from("reviews").update({ poster_id: destPosterId }).in("post_id", postIds);
    }

    if (compte.langue) await ajouterLangueProfil(supabase, destPosterId, compte.langue);

    return json({
      ok: true,
      compteId: compte.id,
      poster_id: destPosterId,
      depuis: compte.poster_id,
    });
  }

  if (body.action === "activer") {
    if (!body.userId || typeof body.actif !== "boolean") {
      return json({ error: "userId et actif requis" }, 400);
    }
    if (acces.role !== "admin" && acces.role !== "head_of_ops") {
      const { data: cible } = await supabase
        .from("profiles")
        .select("manager_id")
        .eq("id", body.userId)
        .single();
      if (!cible || cible.manager_id !== acces.userId) return json({ error: "forbidden" }, 403);
    }
    const { error } = await supabase
      .from("profiles")
      .update({ is_active: body.actif })
      .eq("id", body.userId);
    if (error) return json({ error: error.message }, 400);
    // Désactiver le créateur met aussi ses comptes en dormant : le moteur ne
    // lit que les comptes actifs, sans quoi il continuerait de leur générer
    // des posts que personne ne publie. Réactiver les réveille.
    const { error: errComptes } = await supabase
      .from("comptes")
      .update({ is_active: body.actif })
      .eq("poster_id", body.userId);
    if (errComptes) return json({ error: errComptes.message }, 400);
    // Prompt 21, C2 : « Deactivate » passe partout par l'arrêt complet (file
    // `arrets`, comme un Kill : Upwork et Slack selon arret_auto). Réactiver
    // annule un arrêt pas encore commencé. Posteurs seulement, jamais RUUL.
    const { data: arret, error: errArret } = await supabase.rpc("desactivation_arret", {
      p_poster: body.userId,
      p_actif: body.actif,
      p_par: acces.userId === "cron" ? null : acces.userId,
    });
    if (errArret) return json({ ok: true, arret: null, arret_erreur: errArret.message });
    return json({ ok: true, arret });
  }

  if (body.action === "renommer") {
    // Le nom complet d'un poster, modifiable après sa création : le premier
    // mot va dans `prenom`, le reste dans `nom`. L'email de connexion ne
    // change pas. Mêmes droits que « activer ».
    const { prenom, nom } = separerNomComplet(body.nom_complet);
    if (!body.userId || !prenom) return json({ error: "userId et nom_complet requis" }, 400);
    if (acces.role !== "admin" && acces.role !== "head_of_ops") {
      const { data: cible } = await supabase
        .from("profiles")
        .select("manager_id")
        .eq("id", body.userId)
        .single();
      if (!cible || cible.manager_id !== acces.userId) return json({ error: "forbidden" }, 403);
    }
    const { error } = await supabase
      .from("profiles")
      .update({ prenom, nom: nom || null })
      .eq("id", body.userId);
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true, prenom, nom });
  }

  if (body.action === "delete") {
    if (!body.userId) return json({ error: "userId requis" }, 400);
    // Supprimer efface tout l'historique du créateur en cascade : réservé à
    // l'admin et au Head of Ops. Un recruteur désactive (action « activer »).
    if (acces.role !== "admin" && acces.role !== "head_of_ops") {
      return json({ error: "forbidden" }, 403);
    }
    await supabase
      .from("profiles")
      .update({ manager_id: null })
      .eq("manager_id", body.userId);

    const { error } = await supabase.rpc("supprimer_auth_user", { uid: body.userId });
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }

  return json({ error: "action inconnue" }, 400);
}


/** Recruteur qui embauche dans une langue nouvelle : on l'ajoute à ses
 *  langues gérées + à la fiche Recrutements (carte pays). */
async function etendreLanguesManager(
  supabase: Supabase,
  acces: { userId: string; role: string },
  langue: string,
): Promise<void> {
  if (!estRoleManager(acces.role) || acces.userId === "cron") return;
  const code = canoniserLangue(langue);
  if (!code) return;

  const { data: hm } = await supabase
    .from("profiles")
    .select("langues")
    .eq("id", acces.userId)
    .maybeSingle();
  const actuelles = [...new Set(((hm?.langues as string[] | null) ?? []).map(canoniserLangue))];
  if (!actuelles.includes(code)) {
    await supabase
      .from("profiles")
      .update({ langues: [...actuelles, code] })
      .eq("id", acces.userId);
  }

  const { data: fiche } = await supabase
    .from("recrutement_hms")
    .select("id, pays")
    .eq("profile_id", acces.userId)
    .maybeSingle();
  if (!fiche) return;
  const pays = [...new Set(((fiche.pays as string[] | null) ?? []).map(canoniserLangue))];
  if (pays.includes(code)) return;
  await supabase
    .from("recrutement_hms")
    .update({ pays: [...pays, code] })
    .eq("id", fiche.id);
}

async function ajouterLangueProfil(
  supabase: Supabase,
  userId: string,
  langue: string,
): Promise<void> {
  const { data: prof } = await supabase
    .from("profiles")
    .select("langues")
    .eq("id", userId)
    .maybeSingle();
  const code = canoniserLangue(langue);
  const actuelles = [...new Set(((prof?.langues as string[] | null) ?? []).map(canoniserLangue))];
  if (actuelles.includes(code)) return;
  await supabase
    .from("profiles")
    .update({ langues: [...actuelles, code] })
    .eq("id", userId);
}

async function creerComptePersoPourPoster(
  supabase: Supabase,
  acces: { userId: string; role: string },
  userId: string,
  langue: string,
  postsParJourBrut: unknown,
  handleTiktok = "",
  application?: ApplicationRow | null,
  /** Application choisie (ou label d'un vieux client) ; `null` = File Sophia puis repli, comme avant. */
  choix: ChoixCompte | null = null,
  /** Marché saisi par le HM ; `null` = déduit de la langue par le trigger 0281. */
  pays: string | null = null,
): Promise<Response> {
  if (choix && !choixApplicableAuCompte({ typeCompte: "perso" })) {
    return json({ error: "CHOIX_COMPTE_INCOMPATIBLE" }, 400);
  }
  let fileItem: FileLabelItem | null = null;
  let fileItemQueue: FileLabelQueued | null = null;
  let personaUgc: PersonaUgcLibre | null = null;
  let partsApplications: PartsApplications | null = null;

  if (choix) {
    // Application choisie : SA File, remise en tête de SA tranche si l'insert échoue.
    const res = await resoudreChoixCompte(supabase, choix, langue, pays);
    if (!res.ok) return res.reponse;
    fileItem = res.fileItem;
    fileItemQueue = res.fileItemQueue;
    personaUgc = res.personaUgc;
    partsApplications = res.parts;
  } else {
    // Même greffe que dans `create` : le moteur choisit l'application.
    const auto = await choisirApplicationPourCompte(supabase, {
      langue,
      pays,
      defaut: application ?? await applicationSophia(supabase),
    });
    const prep = await preparerFileEtPersona(supabase, langue, auto.application, pays);
    if (!prep.ok) return json({ error: prep.error }, 409);
    fileItem = prep.fileItem;
    fileItemQueue = prep.fileItemQueue;
    personaUgc = prep.personaUgc;
    partsApplications = auto.parts;
  }

  const referenceId = await referenceLibre(supabase, langue, application?.id ?? null);
  const postsParJour = normaliserPostsParJour(postsParJourBrut);
  const compte = await preparerCompte(
    supabase,
    userId,
    langue,
    referenceId,
    fileItem,
    postsParJour,
    personaUgc,
    fileItemQueue,
    { application, partsApplications, pays },
  );
  if (!compte.id) return json({ error: "CREATION_COMPTE_ECHOUEE" }, 500);
  if (handleTiktok) {
    await supabase.from("comptes").update({ handle_tiktok: handleTiktok }).eq("id", compte.id);
  }
  await ajouterLangueProfil(supabase, userId, langue);
  return json({ ok: true, compte });
}

async function creerCompteCmPourPoster(
  supabase: Supabase,
  acces: { userId: string; role: string },
  userId: string,
  langue: string,
  // deno-lint-ignore no-explicit-any
  body: any,
): Promise<Response> {
  const cible = cibleComptePapier(langue);
  const emailTiktok = String(body.tiktok_email ?? "").trim() || cible.email;
  const passwordTiktok = String(body.tiktok_password ?? "") || motDePasseComptePapier();
  const deuxFa = String(body.tiktok_2fa_note ?? "").trim();
  const notesHm = String(body.notes_hm ?? "").trim();
  const handle = String(body.handle_tiktok ?? "").trim().replace(/^@+/, "") || cible.instagram;
  const personaNom = String(body.persona_nom ?? "").trim();
  const pays = paysSaisi(body);

  const { data: deja } = await supabase
    .from("comptes")
    .select("id")
    .eq("poster_id", userId)
    .eq("type_compte", "cm")
    .eq("langue", langue)
    .eq("is_active", true)
    .maybeSingle();
  if (deja?.id) {
    return json({ error: "CM_LANGUE_PRISE", message: `Un compte CM ${langue} existe déjà` }, 409);
  }

  const { data: compte, error } = await supabase
    .from("comptes")
    .insert({
      poster_id: userId,
      type_compte: "cm",
      langue,
      application_id: (await applicationSophia(supabase)).id,
      posts_par_jour: 1,
      warmup_started_at: null,
      warmup_ends_at: null,
      is_active: true,
      ugc_ai: false,
      ugc_persona_id: null,
      ...(pays ? { pays } : {}),
      handle_tiktok: handle || null,
      persona_nom: personaNom || null,
    })
    .select("id")
    .single();
  if (error || !compte) {
    const msg = error?.message ?? "CREATION_COMPTE_CM_ECHOUEE";
    if (/comptes_cm_un_par_langue/.test(msg)) {
      return json({ error: "CM_LANGUE_PRISE" }, 409);
    }
    return json({ error: msg }, 400);
  }

  const { error: idErr } = await supabase.from("compte_identifiants").insert({
    compte_id: compte.id,
    tiktok_email: emailTiktok,
    tiktok_password: passwordTiktok,
    tiktok_2fa_note: deuxFa || null,
    notes_hm: notesHm || null,
    renseigne_par: acces.userId === "cron" ? null : acces.userId,
  });
  if (idErr) {
    await supabase.from("comptes").delete().eq("id", compte.id);
    return json({ error: idErr.message }, 400);
  }

  await ajouterLangueProfil(supabase, userId, langue);
  return json({ ok: true, compteId: compte.id });
}

/** Admin : tout. HM : ses créateurs. DM : créateurs des HM de son équipe. */
async function refuserSiHorsEquipe(
  supabase: Supabase,
  acces: { userId: string; role: string },
  posterId: string,
): Promise<Response | null> {
  if (acces.role === "admin" || acces.userId === "cron") return null;

  const { data: cible } = await supabase
    .from("profiles")
    .select("manager_id")
    .eq("id", posterId)
    .maybeSingle();
  if (!cible) return json({ error: "forbidden" }, 403);

  if (cible.manager_id === acces.userId) return null;

  if (acces.role === "directing_manager" && cible.manager_id) {
    const { data: hm } = await supabase
      .from("profiles")
      .select("manager_id")
      .eq("id", cible.manager_id)
      .maybeSingle();
    if (hm?.manager_id === acces.userId) return null;
  }

  return json({ error: "forbidden" }, 403);
}

async function emailDisponible(
  supabase: ReturnType<typeof serviceClient>,
  prenom: string,
  nom: string,
): Promise<string> {
  // 12/11 : grec et cyrillique translittérés ; rien de lisible → « poster » (jamais « @sophia.com »).
  const base = baseLogin(prenom, nom);

  for (let suffixe = 0; suffixe < 50; suffixe += 1) {
    const email = `${base}${suffixe || ""}@${DOMAINE}`;
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (!data) return email;
  }

  return `${base}${Date.now()}@${DOMAINE}`;
}

/** La fin de warm-up provisoire au clic ; les déclencheurs 0301 et 0413 la repoussent au lundi. */
const WARMUP_HEURES_DEPART = 24;

/** Lit la File des créateurs (toutes tranches, cf. `_shared/file_labels_comptes.ts`). */
async function lireFileLabels(
  supabase: Supabase,
  opts: { leverSiErreur?: boolean } = {},
): Promise<FileLabelsValeur> {
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", "file_labels_comptes")
    .maybeSingle();
  if (error && opts.leverSiErreur) throw new Error(`File des créateurs : ${error.message}`);
  return normaliserFileLabelsValeur(data?.valeur);
}

async function ecrireFileLabels(
  supabase: Supabase,
  file: FileLabelsValeur,
): Promise<void> {
  await supabase.from("reglages").upsert(
    {
      cle: "file_labels_comptes",
      valeur: valeurFileLabels(file),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "cle" },
  );
}

/**
 * Labels slideshow (ni système ni manuel comme UGCV), toutes applications. La
 * colonne historique `labels.application_id` n'est plus lue : elle vaut Sophia
 * pour tout label créé dans l'OS, même « Unswipe seul ». Qui un label sert, c'est
 * `label_applications` (cf. `idsLabelsEligiblesFile`, `labelMoinsUtiliseParLangue`).
 *
 * Une lecture ratée LÈVE. Elle rendait un ensemble vide, que `popLabelFile`
 * passait à `consommerFileSlideshow` : toute entrée absente de l'ensemble y
 * est sautée, donc RETIRÉE de la File — une erreur réseau vidait la File des
 * créateurs en silence. Lue avant toute écriture de la File : rien n'est perdu.
 */
async function idsLabelsFileSlideshow(supabase: Supabase): Promise<Set<string>> {
  const { data, error } = await supabase.from("labels").select("id, slug, nom, manuel");
  if (error) throw new Error(`Labels slideshow : ${error.message}`);
  return new Set(
    (data ?? [])
      .filter((l) => estLabelFileSlideshow(l))
      .map((l) => l.id as string)
      .filter(Boolean),
  );
}

/**
 * Labels qu'une File peut donner : slideshow ET qui servent l'application de la
 * tranche (cochée dans `label_applications`). Deux lectures,
 * qui LÈVENT si elles ratent — toujours AVANT la moindre écriture de la File.
 */
async function idsLabelsEligiblesFile(
  supabase: Supabase,
  applicationId: string | null,
): Promise<Set<string>> {
  const slideshow = await idsLabelsFileSlideshow(supabase);
  return new Set(await filtrerPoolParApplication(supabase, [...slideshow], applicationId));
}

/** Rejette Hook et les labels manuels (UGCV) : seuls les labels slideshow se posent à la création. */
async function filtrerLabelsCompte(
  supabase: Supabase,
  labelIds: string[],
): Promise<string[]> {
  const ids = [...new Set(labelIds.filter(Boolean))];
  if (ids.length === 0) return [];
  const { data } = await supabase
    .from("labels")
    .select("id, slug, nom, manuel")
    .in("id", ids);
  const byId = new Map((data ?? []).map((l) => [l.id as string, l]));
  const out: string[] = [];
  for (const id of ids) {
    const lab = byId.get(id);
    if (!lab || estLabelInterditCompte(lab)) continue;
    if (!estLabelFileSlideshow(lab)) continue;
    out.push(id);
  }
  return out;
}

/**
 * Tire la première entrée slideshow (FIFO) de la tranche de `application`
 * (Sophia par défaut) :
 *   1) file de la langue (surpasse la générale)
 *   2) sinon file générale
 *   3) sinon choix équilibré parmi les labels qui servent l'application (ne
 *      consomme pas les files ; cf. `labelMoinsUtiliseParLangue`)
 * Une entrée non éligible en tête (système, manuel comme UGCV, ou label qui ne sert
 * pas l'application de la tranche selon `label_applications`) est sautée :
 * retirée, pas assignée. L'ensemble éligible est lu AVANT toute écriture.
 */
async function popLabelFile(
  supabase: Supabase,
  langue: string,
  application?: ApplicationRow | null,
  /** Marché du compte (saisi par le HM) ; vide = celui de la langue. */
  pays: string | null = null,
): Promise<
  | { ok: true; item: FileLabelItem; fromQueue: false }
  | { ok: true; item: FileLabelItem; fromQueue: true; queueKey: string }
  | { ok: false; error: string }
> {
  const file = await lireFileLabels(supabase);
  const slug = application?.slug ?? SLUG_SOPHIA;
  const slice = sliceFileLabels(file, slug);
  const lang = canoniserLangue(langue);
  // Un label fermé (fermeture forcée ou décidée par la nuit) ne sort plus de la
  // File : l'entrée est sautée et retirée, comme un label qui ne sert pas
  // l'application. Sinon la nuit le retirerait au compte dès le lendemain.
  const reglagesChoix = await chargerReglagesChoixLabel(supabase);
  const fermes = labelsFermesConnus(reglagesChoix, application?.id ?? ID_SOPHIA);
  const eligible = new Set(
    [...await idsLabelsEligiblesFile(supabase, application?.id ?? null)].filter((id) => !fermes.has(id)),
  );

  let parLangueActuel = { ...slice.par_langue };
  const fileLangue = lang ? (parLangueActuel[lang] ?? []) : [];
  const languePop = consommerFileSlideshow(fileLangue, eligible);
  if (languePop.skipped.length > 0 || languePop.item) {
    parLangueActuel = { ...parLangueActuel, [lang]: languePop.rest };
    if (languePop.rest.length === 0) delete parLangueActuel[lang];
    await ecrireFileLabels(
      supabase,
      avecSliceApplication(file, slug, { items: slice.items, par_langue: parLangueActuel }),
    );
  }
  if (languePop.item) {
    const ok = await filtrerLabelsCompte(supabase, [languePop.item.label_id]);
    if (ok[0]) {
      return { ok: true, item: languePop.item, fromQueue: true, queueKey: lang };
    }
  }

  const generalPop = consommerFileSlideshow(slice.items, eligible);
  if (generalPop.skipped.length > 0 || generalPop.item) {
    await ecrireFileLabels(
      supabase,
      avecSliceApplication(file, slug, {
        items: generalPop.rest,
        par_langue: parLangueActuel,
      }),
    );
  }
  if (generalPop.item) {
    const ok = await filtrerLabelsCompte(supabase, [generalPop.item.label_id]);
    if (ok[0]) {
      return { ok: true, item: generalPop.item, fromQueue: true, queueKey: "general" };
    }
  }

  const labelId = await labelMoinsUtiliseParLangue(supabase, langue, {
    ugcOnly: false,
    applicationId: application?.id ?? null,
    pays,
  });
  if (!labelId) return { ok: false, error: "NO_LABELS" };
  const ok = await filtrerLabelsCompte(supabase, [labelId]);
  if (!ok[0]) return { ok: false, error: "NO_LABELS" };
  return { ok: true, item: { label_id: ok[0], ugc: false }, fromQueue: false };
}

/**
 * Le DM du créateur, quand il en faut un pour rattacher le recruteur créé.
 *
 * Lecture évitée pour les rôles qui n'en ont pas l'usage : `rattachementNouvelHm`
 * ignore cette valeur pour l'admin (aucun rattachement) et pour le DM (qui se
 * rattache lui-même), inutile de payer une requête pour la jeter.
 */
async function managerDe(
  supabase: ReturnType<typeof serviceClient>,
  acces: { userId: string; role: string },
): Promise<string | null> {
  if (acces.userId === "cron") return null;
  if (acces.role !== "hiring_manager" && acces.role !== "head_of_ops") return null;
  const { data } = await supabase
    .from("profiles")
    .select("manager_id")
    .eq("id", acces.userId)
    .maybeSingle();
  return (data?.manager_id as string | null) ?? null;
}

/** `reglages.choix_application_auto` : l'interrupteur de la bascule. */
const CLE_CHOIX_APPLICATION_AUTO = "choix_application_auto";
/** `reglages.repartition_applications` : la cible posée par les admins. */
const CLE_REPARTITION_APPLICATIONS = "repartition_applications";

async function lireValeurReglage(supabase: Supabase, cle: string): Promise<unknown> {
  const { data, error } = await supabase
    .from("reglages")
    .select("valeur")
    .eq("cle", cle)
    .maybeSingle();
  if (error) throw new Error(`reglages.${cle} : ${error.message}`);
  return (data as { valeur?: unknown } | null)?.valeur ?? null;
}

/**
 * Le moteur choisit-il l'application ? Éteint par défaut, et éteint aussi si
 * le réglage est illisible : on ne bascule pas la production sur un doute.
 */
async function choixApplicationAutoActif(supabase: Supabase): Promise<boolean> {
  try {
    const v = await lireValeurReglage(supabase, CLE_CHOIX_APPLICATION_AUTO);
    return !!(v && typeof v === "object" && (v as { actif?: unknown }).actif === true);
  } catch (e) {
    console.warn(
      `[choix application] interrupteur illisible, reste éteint : ${
        e instanceof Error ? e.message : String(e)
      }`,
    );
    return false;
  }
}

/** Les candidats du marché, déjà filtrés par langue côté SQL (0313). */
async function statsChoixApplication(
  supabase: Supabase,
  args: { langue: string; pays: string | null },
): Promise<Array<{ application_id: string; slug: string; comptes: number }>> {
  const { data, error } = await supabase.rpc("stats_choix_application", {
    p_langue: args.langue,
    p_pays: args.pays,
  });
  if (error) throw new Error(`stats_choix_application : ${error.message}`);
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    application_id: String(r.application_id ?? ""),
    slug: String(r.slug ?? ""),
    comptes: Number(r.comptes ?? 0) || 0,
  }));
}

/**
 * 26/11 : l'état des applications (allumée, gel ouvert), pour sauter une application gelée ou coupée
 * (`candidatsAllumes`). Une lecture ratée lève : l'appelant rend alors l'application par défaut.
 */
async function etatsApplications(supabase: Supabase): Promise<EtatApplication[]> {
  const [apps, gels] = await Promise.all([
    supabase.from("applications").select("id, actif"),
    // Un journal court (un gel par lancement gelé) : lu en entier, le tri des gels ouverts se fait ici.
    supabase.from("applications_gels").select("application_id, debut, fin"),
  ]);
  if (apps.error) throw new Error(`applications : ${apps.error.message}`);
  if (gels.error) throw new Error(`applications_gels : ${gels.error.message}`);
  const gelees = new Set(
    ((gels.data ?? []) as { application_id: string; debut: string | null; fin: string | null }[])
      .filter((g) => gelOuvert(g, new Date()))
      .map((g) => g.application_id),
  );
  return ((apps.data ?? []) as { id: string; actif: boolean | null }[]).map((a) => ({
    id: a.id,
    actif: a.actif === true,
    gelee: gelees.has(a.id),
  }));
}

/**
 * La File de cette application a-t-elle une entrée utilisable pour ce marché ?
 *
 * LECTURE SEULE, et c'est tout l'intérêt : `popLabelFile` consomme, lui. On ne
 * peut pas s'en servir pour choisir l'application puisqu'il faudrait d'abord
 * savoir laquelle. On rejoue donc la même décision sur une copie.
 *
 * POURQUOI ÇA EXISTE. Un label neuf n'a pas d'historique : le moteur ne le
 * choisira jamais de lui-même, et il n'aura donc jamais d'historique. La File
 * est la sortie de cette boucle — on y met un label pour l'amorcer sur deux ou
 * trois comptes. Si le choix d'application passait avant la File, mettre
 * `mentalmaxxing` (Unswipe seul) dans la File d'Unswipe ne servirait à rien :
 * le moteur enverrait les recrues ailleurs et la File ne serait jamais lue.
 */
function fileAUneEntree(
  file: FileLabelsValeur,
  slug: string,
  langue: string,
  eligibles: Set<string>,
): boolean {
  const slice = sliceFileLabels(file, slug);
  const lang = canoniserLangue(langue);
  const fileLangue = lang ? (slice.par_langue[lang] ?? []) : [];
  if (consommerFileSlideshow([...fileLangue], eligibles).item) return true;
  return !!consommerFileSlideshow([...slice.items], eligibles).item;
}

/**
 * L'application du nouveau compte, choisie par le moteur.
 *
 * DEUX RAISONS DE NE RIEN CHOISIR, et toutes rendent l'application par
 * défaut (Sophia), c'est-à-dire le comportement d'avant la bascule :
 *
 *  1. l'interrupteur est éteint ;
 *  2. aucune cible n'est posée. `lireCibleApplications` retombe alors sur des
 *     parts ÉGALES avec `source: "defaut"`, ce qui est un choix de PLAYGROUND
 *     destiné à montrer le manque à l'écran. Appliqué ici, il enverrait un
 *     compte sur trois vers Micabo dès la première création. Le moteur
 *     s'abstient donc tant que personne n'a décidé.
 *
 * LES RECRUES DU SITE Y PASSENT AUSSI (19/11). Jusque-là le site choisissait
 * l'application de ses candidats et un marqueur (`source: "hub-posteurs"`)
 * faisait sauter cette fonction : il demandait toujours Sophia, donc une
 * recrue sur trois échappait à la cible. Le marqueur n'existe plus.
 *
 * ET LA FILE PASSE AVANT. Si une application a une entrée utilisable dans sa
 * File pour ce marché, c'est elle qui prend le compte, même si Sainte-Laguë
 * aurait préféré une autre. Une entrée de File est une décision humaine
 * explicite ; le classement n'est qu'un équilibrage.
 *
 * PUIS LES PODZ (08/12, décision de Max). Sans entrée de File, une application
 * qui a une PLACE DE PODZ libre dans la langue du compte (langue ouverte par un
 * podz actif de l'un de ses labels 100 % podz, sous la cible de son palier) prend
 * le compte avant le classement par cible. Si plusieurs applications en ont
 * une, la plus en retard sur sa cible passe d'abord (l'ordre du classement).
 * Aucune limite de part : une appli peut dépasser sa cible le temps de remplir
 * ses podz. Le label est ensuite choisi comme d'habitude, où les places de podz
 * passent avant tout, le podz le plus performant d'abord
 * (`choix_label_equilibre.ts`). Une appli imposée à la main ne passe pas par ici.
 *
 * Toute erreur de lecture rend l'application par défaut. Une recrue n'est
 * jamais bloquée par le moteur, c'est la même règle que `jamaisSansLabel`.
 */
async function choisirApplicationPourCompte(
  supabase: Supabase,
  args: {
    langue: string;
    pays: string | null;
    defaut: ApplicationRow;
  },
): Promise<{ application: ApplicationRow; parts: PartsApplications | null }> {
  const rien = { application: args.defaut, parts: null };

  try {
    // 17/12 (Max) : un marché réservé à une application (Corée → Sophia seule) passe avant tout le reste.
    const imposee = applicationImposeeParMarche(
      await lireValeurReglage(supabase, "application_par_marche"),
      args.langue,
      args.pays,
    );
    if (imposee) {
      const { data: app } = await supabase.from("applications").select("id").eq("slug", imposee).maybeSingle();
      const row = app?.id ? await applicationParId(supabase, app.id as string) : null;
      if (row) return { application: row, parts: partsPourApplication(row.slug, SLUG_SOPHIA) };
    }

    if (!(await choixApplicationAutoActif(supabase))) return rien;

    // 26/11 (Max) : jamais une application gelée ou coupée (même définition que le contrôle du lundi, 0859) :
    // ses parts vont aux autres applications du marché, et elle reprend les siennes dès qu'elle est rallumée.
    const candidats = candidatsAllumes(
      await statsChoixApplication(supabase, {
        langue: args.langue,
        pays: args.pays,
      }),
      await etatsApplications(supabase),
    );
    if (candidats.length === 0) return rien;

    const cible = lireCibleApplications(
      await lireValeurReglage(supabase, CLE_REPARTITION_APPLICATIONS),
      candidats.map((c) => c.slug),
    );
    if (cible.source === "defaut") return rien;

    // Le SQL a déjà écarté les applications qui ne servent pas la langue :
    // `langues: null` ici veut donc dire « déjà éligible », pas « sert tout ».
    const applications: ApplicationCandidate[] = candidats.map((c) => ({
      id: c.application_id,
      slug: c.slug,
      langues: null,
    }));
    const marche: MarcheApplications = {
      langue: args.langue,
      pays: args.pays,
      parts: candidats.map((c) => ({
        application_id: c.application_id,
        slug: c.slug,
        comptes: c.comptes,
      })),
    };

    const classement = classerApplications(marche, cible, applications);
    if (classement.length === 0) return rien;

    // La File d'abord : le premier du classement qui en a une utilisable.
    let gagnant = classement[0];
    let parFile = false;
    try {
      const file = await lireFileLabels(supabase);
      const reglagesChoix = await chargerReglagesChoixLabel(supabase);
      for (const candidat of classement) {
        const fermes = labelsFermesConnus(reglagesChoix, candidat.application_id);
        const eligibles = new Set(
          [...await idsLabelsEligiblesFile(supabase, candidat.application_id)].filter(
            (id) => !fermes.has(id),
          ),
        );
        if (fileAUneEntree(file, candidat.slug, args.langue, eligibles)) {
          gagnant = candidat;
          parFile = true;
          break;
        }
      }
    } catch (e) {
      // File illisible : on garde le classement seul, c'est dégradé mais juste.
      console.warn(
        `[choix application] File illisible, classement seul : ${
          e instanceof Error ? e.message : String(e)
        }`,
      );
    }

    // 08/12 (Max) : puis les podz. La première application du classement (la
    // plus en retard sur sa cible) qui a une place de podz dans la langue.
    if (!parFile) {
      const podz = await premiereApplicationAvecPlacePodz(
        classement,
        (applicationId) => applicationAPlacePodz(supabase, { ...args, applicationId }),
      );
      if (podz) gagnant = podz;
    }

    const row = await applicationParId(supabase, gagnant.application_id);
    if (!row) return rien;
    return { application: row, parts: partsPourApplication(row.slug, SLUG_SOPHIA) };
  } catch (e) {
    console.warn(
      `[choix application] échec, Sophia par défaut : ${
        e instanceof Error ? e.message : String(e)
      }`,
    );
    return rien;
  }
}

/**
 * PODZ D'ABORD (08/12) : l'application a-t-elle une place de podz libre dans
 * la langue du compte ? Exactement la question que se posera le choix de label
 * juste après (`labelMoinsUtiliseParLangue`) : mêmes labels (slideshow, qui
 * servent l'application), mêmes chiffres (`statsChoixLabel`), même classement
 * (`classerLabels`, qui écarte les labels fermés et les paliers pleins). Oui si
 * le premier label classé est une place de podz. Lève en cas de lecture ratée
 * (`premiereApplicationAvecPlacePodz` la compte comme « pas de place »).
 */
async function applicationAPlacePodz(
  supabase: Supabase,
  args: { langue: string; pays: string | null; applicationId: string },
): Promise<boolean> {
  const langue = String(args.langue ?? "").trim().toLowerCase();
  if (!langue) return false;
  const pool = await filtrerPoolParApplication(
    supabase,
    [...await idsLabelsFileSlideshow(supabase)],
    args.applicationId,
  );
  if (pool.length === 0) return false;
  const [stats, reglages] = await Promise.all([
    statsChoixLabel(supabase, {
      labels: pool,
      application: args.applicationId,
      langue,
      pays: String(args.pays ?? "").trim().toUpperCase() || null,
      recents: RECENTS_LABEL_LANGUE,
    }),
    chargerReglagesChoixLabel(supabase),
  ]);
  const premier = classerLabels(
    stats.filter((st) => pool.includes(st.label_id)),
    reglages,
    { applicationId: args.applicationId },
  )[0];
  return premier?.placeLibre === true;
}

/**
 * Consomme la file admin (langue > générale) + persona UGC si besoin.
 * `fileItemQueue` = entrée exacte à remettre dans LA MÊME file en cas d'échec.
 */
async function preparerFileEtPersona(
  supabase: Supabase,
  langue: string,
  application?: ApplicationRow | null,
  pays: string | null = null,
): Promise<
  | {
    ok: true;
    fileItem: FileLabelItem;
    fileItemQueue: FileLabelQueued | null;
    personaUgc: PersonaUgcLibre | null;
  }
  | { ok: false; error: string }
> {
  const popped = await popLabelFile(supabase, langue, application, pays);
  if (!popped.ok) return { ok: false, error: popped.error };

  let fileItem = popped.item;
  const fileItemQueue: FileLabelQueued | null = popped.fromQueue
    ? {
      item: { ...popped.item },
      queueKey: popped.queueKey,
      applicationSlug: application?.slug,
    }
    : null;
  const autorises = await filtrerLabelsCompte(supabase, [fileItem.label_id]);
  if (!autorises[0]) {
    return { ok: false, error: "NO_LABELS" };
  }
  fileItem = { ...fileItem, label_id: autorises[0] };
  let personaUgc: PersonaUgcLibre | null = null;

  if (fileItem.ugc) {
    const labelOk = await labelADesContenusUgc(supabase, fileItem.label_id);
    if (!labelOk) {
      let fallback: string | null;
      try {
        fallback = await labelMoinsUtiliseParLangue(supabase, langue, {
          ugcOnly: true,
          applicationId: application?.id ?? null,
          pays,
        });
      } catch (error) {
        // Lecture ratée : l'entrée tirée de la file y retourne avant l'erreur.
        if (fileItemQueue) await unshiftLabelFile(supabase, fileItemQueue);
        throw error;
      }
      if (!fallback) {
        if (fileItemQueue) await unshiftLabelFile(supabase, fileItemQueue);
        return { ok: false, error: "NO_UGC_LABEL" };
      }
      const okFallback = await filtrerLabelsCompte(supabase, [fallback]);
      if (!okFallback[0]) {
        if (fileItemQueue) await unshiftLabelFile(supabase, fileItemQueue);
        return { ok: false, error: "NO_UGC_LABEL" };
      }
      fileItem = { label_id: okFallback[0], ugc: true };
    }
    personaUgc = await personaUgcLibre(supabase, application?.id ?? null);
    if (!personaUgc) {
      if (fileItemQueue) await unshiftLabelFile(supabase, fileItemQueue);
      return { ok: false, error: "NO_UGC_PERSONA" };
    }
  }

  return { ok: true, fileItem, fileItemQueue, personaUgc };
}

/**
 * Application choisie à la création (ou label d'un vieux client) → entrée de
 * label du compte. Une lecture ratée lève (500), un refus rend la réponse à
 * renvoyer. Trois chemins (`modeChoixCompte`) :
 *
 *   - `application` (une seule application à 100 %) : File des créateurs de
 *     CETTE application (sa tranche : langue du compte, puis générale), puis le
 *     choix équilibré parmi les labels qui la servent (aucun → 409
 *     NO_LABELS_APPLICATION). Sophia = `preparerFileEtPersona`, exactement le
 *     chemin historique (UGC compris). Hors Sophia : jamais UGC, pas de persona.
 *     L'entrée tirée revient dans `fileItemQueue` (avec SA tranche) : l'appelant
 *     la remet en tête si la création échoue ensuite ;
 *   - `repartition` (plusieurs applications) : pas de File, le choix
 *     équilibré dans la langue parmi les labels slideshow qui les servent
 *     toutes ;
 *   - `label` (`label_id` d'un vieux client) : ce label, s'il est slideshow et
 *     sert toutes les applications à part > 0 (sinon LABEL_INCOMPATIBLE).
 *
 * Validation (répartition, label) avant toute écriture de la File.
 */
async function resoudreChoixCompte(
  supabase: Supabase,
  choix: ChoixCompte,
  langue: string,
  pays: string | null = null,
): Promise<
  | {
    ok: true;
    fileItem: FileLabelItem;
    fileItemQueue: FileLabelQueued | null;
    personaUgc: PersonaUgcLibre | null;
    parts: PartsApplications | null;
  }
  | { ok: false; reponse: Response }
> {
  let parts: PartsApplications | null = null;
  let requises: string[] = [];
  let liste: ApplicationRow[] = [];
  if (choix.partsBrutes !== null) {
    const { data: apps, error } = await supabase.from("applications").select("id, slug, nom");
    if (error) throw new Error(`Applications : ${error.message}`);
    liste = (apps ?? []) as ApplicationRow[];
    parts = validerParts(choix.partsBrutes, liste.map((a) => a.slug));
    if (!parts) return { ok: false, reponse: json({ error: "REPARTITION_INVALIDE" }, 400) };
    requises = applicationsRequises(parts, liste);
  }

  const mode = modeChoixCompte(choix.labelId, parts, liste);

  if (mode.mode === "label") {
    const { data: label, error } = await supabase
      .from("labels")
      .select("id, slug, nom, manuel")
      .eq("id", mode.labelId)
      .maybeSingle();
    if (error) throw new Error(`Label choisi : ${error.message}`);
    const { data: liens, error: errLiens } = await supabase
      .from("label_applications")
      .select("label_id, application_id")
      .eq("label_id", mode.labelId);
    if (errLiens) throw new Error(`Applications du label choisi : ${errLiens.message}`);
    if (!label || !labelChoisiCompatible(label, liens ?? [], requises)) {
      return { ok: false, reponse: json({ error: "LABEL_INCOMPATIBLE" }, 400) };
    }
    return {
      ok: true,
      fileItem: { label_id: label.id as string, ugc: false },
      fileItemQueue: null,
      personaUgc: null,
      parts,
    };
  }

  if (mode.mode === "application") {
    const app = mode.application;
    if (app.slug === SLUG_SOPHIA) {
      // `{ sophia: 100 }` : le chemin historique, File Sophia et UGC compris.
      const prep = await preparerFileEtPersona(supabase, langue, app, pays);
      if (!prep.ok) return { ok: false, reponse: json({ error: prep.error }, 409) };
      return {
        ok: true,
        fileItem: prep.fileItem,
        fileItemQueue: prep.fileItemQueue,
        personaUgc: prep.personaUgc,
        parts,
      };
    }
    const popped = await popLabelFile(supabase, langue, app, pays);
    if (!popped.ok) {
      return { ok: false, reponse: json({ error: "NO_LABELS_APPLICATION" }, 409) };
    }
    return {
      ok: true,
      fileItem: entreeCompteApplication(popped.item, app.slug),
      fileItemQueue: popped.fromQueue
        ? { item: { ...popped.item }, queueKey: popped.queueKey, applicationSlug: app.slug }
        : null,
      personaUgc: null,
      parts,
    };
  }

  const labelId = await labelMoinsUtiliseParLangue(supabase, langue, {
    ugcOnly: false,
    applicationsRequises: requises,
    pays,
  });
  const autorise = labelId ? (await filtrerLabelsCompte(supabase, [labelId]))[0] : undefined;
  if (!autorise) return { ok: false, reponse: json({ error: "NO_LABELS_APPLICATION" }, 409) };
  return {
    ok: true,
    fileItem: { label_id: autorise, ugc: false },
    fileItemQueue: null,
    personaUgc: null,
    parts,
  };
}

/** Derniers comptes de la langue (et du pays) regardés contre les rafales (cf. choix équilibré). */
const RECENTS_LABEL_LANGUE = 3;

/**
 * Label d'un compte créé quand la File des créateurs n'impose rien, parmi les
 * labels slideshow qui servent l'application (`label_applications`, Sophia par
 * défaut) — `applicationsRequises` (répartition à plusieurs applications) : le
 * label doit les servir TOUTES.
 *
 * Choix ÉQUILIBRÉ, sans hasard (`_shared/choix_label_equilibre.ts`) : les
 * labels fermés (performance sous 0,75 de la flotte sur 150 posts, ou fermés à
 * la main) sont écartés ; chaque label pèse sa performance au carré × sa
 * réserve restante (plafonnée à 14 jours) ; la langue ET le pays du compte
 * suivent ces parts (plafonnées à 1/2), jamais 3 fois le même label sur 4
 * comptes de la langue, puis du pays ; un label à court de réserve passe après
 * les autres. Les chiffres viennent de `stats_choix_label` (0287) en une
 * lecture, les réglages de `reglages.choix_labels` ; si la lecture échoue,
 * repli sur l'ancien « moins de comptes actifs dans la langue » : une création
 * ne casse jamais pour ça. Aucun label ouvert : on choisit quand même parmi
 * les fermés (une recrue ne reste pas sans label), la nuit l'en sortira.
 *
 * Limite connue : deux créations dans la même langue à la même seconde lisent
 * les mêmes chiffres et reçoivent le même label (le lien compte ↔ label n'est
 * écrit qu'après) ; la création suivante rééquilibre.
 *
 * La colonne historique `labels.application_id` n'est jamais lue : elle vaut
 * Sophia pour tout label créé dans l'OS, même « Unswipe seul ».
 */
async function labelMoinsUtiliseParLangue(
  supabase: Supabase,
  langue: string,
  opts: {
    ugcOnly: boolean;
    applicationId?: string | null;
    applicationsRequises?: readonly string[];
    /** Marché saisi par le HM ; vide = celui de la langue (`pays_defaut_langue`). */
    pays?: string | null;
  },
): Promise<string | null> {
  const requises = opts.applicationsRequises?.length ? opts.applicationsRequises : null;
  let pool: string[] = [];
  if (opts.ugcOnly) {
    const ugc = await labelIdsAvecContenusUgc(supabase, opts.applicationId);
    const slideshow = await idsLabelsFileSlideshow(supabase);
    pool = ugc.filter((id) => slideshow.has(id));
  } else {
    pool = [...await idsLabelsFileSlideshow(supabase)];
  }
  if (requises) {
    // Une application après l'autre : le pool rétrécit à chaque passe et ne
    // garde que les labels qui les servent toutes.
    for (const app of requises) {
      pool = await filtrerPoolParApplication(supabase, pool, app);
    }
  } else {
    pool = await filtrerPoolParApplication(supabase, pool, opts.applicationId);
  }
  if (pool.length === 0) return null;

  // Sans langue (jamais à la création : elle est requise), l'ancien choix global.
  const langueStats = String(langue ?? "").trim().toLowerCase();
  if (!langueStats) return await labelMoinsUtiliseRepli(supabase, langue, pool);
  // Stock et performance : ceux de l'application du compte. Répartition à
  // plusieurs applications : Sophia si elle en est, sinon la première.
  const appStats = requises
    ? (requises.includes(ID_SOPHIA) ? ID_SOPHIA : requises[0])
    : (opts.applicationId ?? null);
  const application = appStats ?? ID_SOPHIA;
  let raison = "aucune ligne";
  try {
    const [stats, reglages] = await Promise.all([
      statsChoixLabel(supabase, {
        labels: pool,
        application,
        langue: langueStats,
        pays: String(opts.pays ?? "").trim().toUpperCase() || null,
        recents: RECENTS_LABEL_LANGUE,
      }),
      chargerReglagesChoixLabel(supabase),
    ]);
    const choix = choisirLabel(
      stats.filter((st) => pool.includes(st.label_id)),
      reglages,
      { applicationId: application, jamaisSansLabel: true },
    );
    if (choix) return choix;
  } catch (error) {
    raison = error instanceof Error ? error.message : String(error);
  }
  console.warn(`[manage-users] choix équilibré indisponible (${raison}) : repli « moins utilisé »`);
  return await labelMoinsUtiliseRepli(supabase, langue, pool);
}

/** L'ancien choix : moins de comptes actifs dans la langue, égalités au hasard. */
async function labelMoinsUtiliseRepli(
  supabase: Supabase,
  langue: string,
  pool: readonly string[],
): Promise<string | null> {
  const counts = new Map<string, number>(pool.map((id) => [id, 0]));
  let q = supabase
    .from("compte_labels")
    .select("label_id, comptes!inner(langue, is_active)")
    .eq("comptes.is_active", true)
    .in("label_id", [...pool]);
  if (langue) q = q.eq("comptes.langue", langue);
  const { data: usages } = await q;
  for (const u of usages ?? []) {
    const id = u.label_id as string;
    if (!counts.has(id)) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  let min = Infinity;
  const candidats: string[] = [];
  for (const [id, n] of counts) {
    if (n < min) {
      min = n;
      candidats.length = 0;
      candidats.push(id);
    } else if (n === min) {
      candidats.push(id);
    }
  }
  if (candidats.length === 0) return null;
  return candidats[Math.floor(Math.random() * candidats.length)] ?? null;
}

/**
 * Labels qui ont au moins un slideshow UGC.
 *
 * On ne lit plus toute la table de liaison pour n'en garder qu'un ensemble de
 * `label_id`. `contenu_labels` compte 3369 liens et la part UGC peut franchir
 * le plafond PostgREST : tronquée, la lecture aurait fait DISPARAÎTRE de la
 * file d'assignation UGC un label peu fourni, dominé dans les 1000 premières
 * lignes par alpha_male et smart_girl. Un label absent ne produit pas d'erreur,
 * il produit des créateurs qui ne reçoivent plus rien — une absence, donc
 * invisible.
 *
 * La sortie n'est pas une pagination mais une reformulation : la question
 * posée est « ce label a-t-il au moins un contenu UGC ? », et elle se répond
 * label par label avec un `.limit(1)`, sans jamais rapatrier l'inventaire.
 * Les labels sont une poignée. Même forme que `labelADesContenusUgc` juste
 * en dessous, qui la posait déjà correctement.
 *
 * L'erreur est désormais RELUE : elle était ignorée, et une requête ratée
 * rendait « aucun label UGC », c'est-à-dire le pool vide du 20/08.
 */
async function labelIdsAvecContenusUgc(
  supabase: Supabase,
  applicationId?: string | null,
): Promise<string[]> {
  const labels = await lireTout<{ id: string }>(
    "Labels",
    (curseur, taille) => {
      let q = supabase.from("labels").select("id");
      if (curseur) q = q.gt("id", curseur.id);
      return q.order("id", { ascending: true }).limit(taille);
    },
    { ancre: (l) => l.id },
  );

  const out: string[] = [];
  for (const label of labels) {
    let q = supabase
      .from("contenu_labels")
      .select("contenu_id, contenus!inner(ugc_compatible, application_id)")
      .eq("label_id", label.id)
      .eq("contenus.ugc_compatible", true);
    if (applicationId) q = q.eq("contenus.application_id", applicationId);
    const { data, error } = await q.limit(1);
    if (error) throw new Error(`Labels avec contenus UGC (${label.id}) : ${error.message}`);
    if ((data?.length ?? 0) > 0) out.push(label.id);
  }
  return out;
}

async function labelADesContenusUgc(supabase: Supabase, labelId: string): Promise<boolean> {
  const { data } = await supabase
    .from("contenu_labels")
    .select("contenu_id, contenus!inner(ugc_compatible)")
    .eq("label_id", labelId)
    .eq("contenus.ugc_compatible", true)
    .limit(1);
  return (data?.length ?? 0) > 0;
}

/**
 * Remet une entrée en tête de la file d’où elle a été tirée (langue ou
 * générale), dans la tranche de SON application (`applicationSlug`).
 */
async function unshiftLabelFile(
  supabase: Supabase,
  queued: FileLabelQueued,
): Promise<void> {
  // Relecture ratée : ne RIEN écrire. Réécrire depuis une File lue vide
  // effacerait toutes les tranches (Sophia comprise) pour remettre une entrée.
  let file: FileLabelsValeur;
  try {
    file = await lireFileLabels(supabase, { leverSiErreur: true });
  } catch (e) {
    console.error("[manage-users] entrée de File non remise en tête", queued, e);
    return;
  }
  await ecrireFileLabels(supabase, remettreEnTete(file, queued));
}

async function personaUgcLibre(
  supabase: Supabase,
  applicationId?: string | null,
): Promise<PersonaUgcLibre | null> {
  let q = supabase.from("ugc_personas").select("id, nom, image_face_url, image_profile_url");
  if (applicationId) q = q.eq("application_id", applicationId);
  const { data: personas } = await q;
  if (!personas?.length) return null;

  const { data: pris } = await supabase
    .from("comptes")
    .select("ugc_persona_id")
    .not("ugc_persona_id", "is", null);
  const used = new Set((pris ?? []).map((c) => c.ugc_persona_id as string).filter(Boolean));

  const libres = personas.filter(
    (p) =>
      !used.has(p.id as string) &&
      typeof p.image_face_url === "string" &&
      p.image_face_url.length > 0 &&
      typeof p.nom === "string" &&
      p.nom.trim().length > 0,
  ) as PersonaUgcLibre[];
  if (libres.length === 0) return null;
  return libres[Math.floor(Math.random() * libres.length)] ?? null;
}

/** Télécharge la PDP persona (profil 1:1 ou face), strip C2PA, upload avatar compte. */
async function avatarDepuisFacePersona(
  supabase: Supabase,
  compteId: string,
  faceUrl: string,
): Promise<string | null> {
  try {
    const res = await fetch(faceUrl);
    if (!res.ok) return null;
    const raw = new Uint8Array(await res.arrayBuffer());
    const strip = await retirerContentCredentialsBytes(raw);
    const mime =
      strip.mime === "application/octet-stream"
        ? (res.headers.get("content-type") || "image/png")
        : strip.mime;
    const ext = mime.includes("jpeg") || mime.includes("jpg")
      ? "jpg"
      : mime.includes("webp")
        ? "webp"
        : "png";
    const path = `avatars/ugc/${compteId}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, strip.bytes, {
      contentType: mime || "image/png",
      upsert: true,
      cacheControl: "3600",
    });
    if (error) return null;
    const pub = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    return `${pub}?v=${Date.now()}`;
  } catch {
    return null;
  }
}

/**
 * Compte créé avec warmup NON démarré (started/ends null).
 * Label posé tout de suite ; identité instantanée.
 * UGC slideshow : ugc_ai + persona + nom persona + avatar face stripée.
 */
/** Quota d'assignation journalier : 1–3, défaut 2 à la création. */
function normaliserPostsParJour(n: unknown): number {
  const v = Number(n);
  if (!Number.isFinite(v)) return 2;
  return Math.min(3, Math.max(1, Math.round(v)));
}

/**
 * 24/11 : annule une création qui a échoué en route (voir `create`). Ne touche QUE le login que la requête en
 * cours vient de créer avec createUser : sa suppression emporte le profil, ses rôles et ses comptes (clés
 * étrangères en cascade). Si la suppression est refusée (une ligne qui la bloque), le profil et ses comptes sont
 * désactivés : un posteur inactif n'est compté nulle part (répartition, labels, accueils).
 */
async function annulerCreation(
  supabase: Supabase,
  userId: string,
): Promise<"supprime" | "desactive" | "echec"> {
  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (!error) return "supprime";
  console.error(`[manage-users] annulerCreation ${userId} : suppression refusée (${error.message}), désactivation`);
  const comptes = await supabase.from("comptes").update({ is_active: false }).eq("poster_id", userId);
  const profil = await supabase.from("profiles").update({ is_active: false }).eq("id", userId);
  return comptes.error || profil.error ? "echec" : "desactive";
}

async function preparerCompte(
  supabase: Supabase,
  posterId: string,
  langue: string,
  referenceId: string | null,
  fileItem: FileLabelItem | null,
  postsParJour: number,
  personaUgc: PersonaUgcLibre | null,
  /** Entrée admin à restaurer si l'insert échoue (pas le fallback label). */
  fileItemQueue: FileLabelQueued | null = null,
  opts: {
    application?: ApplicationRow | null;
    /** Répartition choisie par l'admin ; absente = clé omise de l'insert (NULL en base). */
    partsApplications?: PartsApplications | null;
    /**
     * Marché du compte, saisi par le HM quand la langue ne le désigne pas
     * (en, ar, es-419, ru). Absent = clé omise, et le trigger
     * `comptes_pays_defaut` (0281) le déduit de la langue. Ne jamais écrire
     * une valeur devinée ici : un pays faux ne se voit pas, un pays vide si.
     */
    pays?: string | null;
  } = {},
): Promise<{
  id: string;
  reference: string | null;
  persona: boolean;
  labelId: string | null;
  ugc: boolean;
}> {
  const ugc = Boolean(fileItem?.ugc && personaUgc);
  const avecPersona = Boolean(ugc && personaUgc);
  const labelId = fileItem?.label_id
    ? (await filtrerLabelsCompte(supabase, [fileItem.label_id]))[0] ?? null
    : null;
  const aRestaurer = fileItemQueue;

  const { data: compte, error } = await supabase
    .from("comptes")
    .insert({
      poster_id: posterId,
      type_compte: "perso",
      compte_reference_id: referenceId,
      langue,
      application_id: opts.application?.id ?? (await applicationSophia(supabase)).id,
      posts_par_jour: postsParJour,
      warmup_started_at: null,
      warmup_ends_at: null,
      is_active: true,
      ugc_ai: ugc,
      ugc_persona_id: avecPersona ? personaUgc!.id : null,
      persona_nom: avecPersona ? personaUgc!.nom.trim() : null,
      ...(opts.partsApplications ? { parts_applications: opts.partsApplications } : {}),
      ...(opts.pays ? { pays: opts.pays } : {}),
    })
    .select("id")
    .single();
  if (error || !compte) {
    if (aRestaurer) await unshiftLabelFile(supabase, aRestaurer);
    return {
      id: "",
      reference: referenceId,
      persona: false,
      labelId,
      ugc,
    };
  }

  let labelNom: string | null = null;
  if (labelId) {
    await supabase.from("compte_labels").insert({ compte_id: compte.id, label_id: labelId });
    const { data: lab } = await supabase
      .from("labels")
      .select("nom, slug")
      .eq("id", labelId)
      .maybeSingle();
    labelNom = (lab?.nom as string | undefined) ?? (lab?.slug as string | undefined) ?? null;
  }

  if (avecPersona && personaUgc) {
    const sourceAvatar =
      (typeof personaUgc.image_profile_url === "string" &&
        personaUgc.image_profile_url.length > 0
        ? personaUgc.image_profile_url
        : null) || personaUgc.image_face_url;
    const avatarUrl = await avatarDepuisFacePersona(
      supabase,
      compte.id,
      sourceAvatar,
    );
    if (avatarUrl) {
      await supabase
        .from("comptes")
        .update({
          avatar_url: avatarUrl,
          avatar_source: "ugc_persona",
          persona_nom: personaUgc.nom.trim(),
        })
        .eq("id", compte.id);
    }
  }

  const { applique } = await appliquerIdentiteInstantanee(supabase, compte.id, {
    labelId,
    labelNom,
  });

  // Sécurité : le nom UGC ne doit pas être écrasé si déjà posé (?? côté persona).
  if (avecPersona && personaUgc) {
    await supabase
      .from("comptes")
      .update({
        persona_nom: personaUgc.nom.trim(),
        ugc_ai: ugc,
        ugc_persona_id: personaUgc.id,
      })
      .eq("id", compte.id);
  }

  return {
    id: compte.id,
    reference: referenceId,
    persona: applique,
    labelId,
    ugc,
  };
}

async function referenceLibre(
  supabase: Supabase,
  langue: string,
  applicationId?: string | null,
): Promise<string | null> {
  let q = supabase
    .from("comptes_reference")
    .select("id, langue, ordre_assignation, ordre_par_langue, created_at")
    .eq("is_active", true)
    .is("parent_id", null);
  if (applicationId) q = q.eq("application_id", applicationId);
  const { data: refs } = await q;
  if (!refs || refs.length === 0) return null;

  // 24/11 : lu par pages (keyset sur id) : une langue peut dépasser le plafond de 1000 lignes.
  const comptes = await lireTout<{ id: string; compte_reference_id: string | null }>(
    `références prises (${langue})`,
    (curseur, taille) => {
      let q = supabase.from("comptes").select("id, compte_reference_id").eq("langue", langue).not("compte_reference_id", "is", null);
      if (curseur) q = q.gt("id", curseur.id);
      return q.order("id", { ascending: true }).limit(taille);
    },
    { ancre: (c) => c.id },
  );
  const prisDansCetteLangue = new Set(comptes.map((c) => c.compte_reference_id));

  const libres = refs.filter((r) => !prisDansCetteLangue.has(r.id));
  if (libres.length === 0) return null;

  // deno-lint-ignore no-explicit-any
  const rang = (r: any) =>
    (r.ordre_par_langue?.[langue] as number | undefined) ?? r.ordre_assignation ?? 9999;
  libres.sort(
    (a, b) => rang(a) - rang(b) || String(a.created_at).localeCompare(String(b.created_at)),
  );
  return libres[0].id;
}

/**
 * 14/12 : connexion avec l'email perso (celui donné sur « Set my password ») : si un seul posteur actif
 * l'a, on tente son login @sophia.com avec ce mot de passe. Ne rend que la session, jamais le login.
 */
// deno-lint-ignore no-explicit-any
async function connexionEmailPerso(supabase: Supabase, body: any): Promise<Response> {
  const email = String(body.email ?? "").trim().toLowerCase();
  const motDePasse = String(body.password ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith(`@${DOMAINE}`) || !motDePasse) return json({ ok: false });
  const { data } = await supabase.from("profiles").select("email").eq("email_perso", email).eq("is_active", true).limit(2);
  const lignes = (data ?? []) as { email: string | null }[];
  if (lignes.length !== 1 || !lignes[0].email) return json({ ok: false });
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anon) return json({ ok: false });
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: anon },
    body: JSON.stringify({ email: lignes[0].email, password: motDePasse }),
  });
  if (!r.ok) return json({ ok: false });
  const s = await r.json() as { access_token?: string; refresh_token?: string };
  if (!s.access_token || !s.refresh_token) return json({ ok: false });
  return json({ ok: true, access_token: s.access_token, refresh_token: s.refresh_token });
}

/**
 * 1/11 : le lien « Set my password » (migration 0491), sans session : le jeton
 * du lien est la preuve. lire : le login du lien et son état. definir : le mot
 * de passe choisi (8 caractères au moins) et l'email perso (Slack), puis le lien
 * est marqué utilisé (une seule fois). Jamais un mot de passe dans un message.
 * Les refus répondent 200 avec ok: false (la page les affiche).
 */
// deno-lint-ignore no-explicit-any
async function lienMotDePasse(supabase: Supabase, body: any): Promise<Response> {
  const jeton = String(body.jeton ?? "").trim();
  if (!/^[0-9a-f]{48}$/.test(jeton)) return json({ ok: false, statut: "inconnu" });
  const { data: lu, error } = await supabase.rpc("mot_de_passe_lien_lire", { p_jeton: jeton });
  if (error) return json({ ok: false, error: error.message }, 500);
  const l = ((lu ?? []) as { statut: string; poster_id: string | null; email: string | null; prenom: string | null }[])[0];
  if (!l || l.statut !== "ok" || !l.poster_id || !l.email) return json({ ok: false, statut: l?.statut ?? "inconnu" });
  if (body.action === "lien_mot_de_passe_lire") return json({ ok: true, statut: "ok", email: l.email, prenom: l.prenom });
  const motDePasse = String(body.password ?? "");
  if (motDePasse.length < 8 || motDePasse.length > 72) return json({ ok: false, error: "8 characters minimum" });
  const emailPerso = String(body.email_perso ?? "").trim().toLowerCase();
  if (emailPerso && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailPerso)) return json({ ok: false, error: "invalid email" });
  const { error: errMdp } = await supabase.auth.admin.updateUserById(l.poster_id, { password: motDePasse });
  if (errMdp) return json({ ok: false, error: errMdp.message });
  await supabase.rpc("mot_de_passe_lien_utiliser", { p_jeton: jeton });
  await supabase.from("profiles")
    .update(emailPerso ? { must_change_password: false, email_perso: emailPerso } : { must_change_password: false })
    .eq("id", l.poster_id);
  return json({ ok: true, email: l.email });
}
