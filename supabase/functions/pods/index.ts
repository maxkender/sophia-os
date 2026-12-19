/**
 * Pods — guichet entre les ateliers de production et l'OS (migration 0259).
 *
 *   { action: "deposer", pod, source_url, source_id, source_vues, titre,
 *     langue_source, musique_url, musique_titre, textes, decks }
 *       Agent du pod, en-tête `x-pod-jeton` (comparé à pods.jeton_hash).
 *       Range les images finies (JPEG sans métadonnées) dans le stockage et
 *       met la livraison dans la file de validation. Ne crée AUCUN contenu.
 *       `decks_applications` (facultatif, 0276) : variantes du deck pour une
 *       autre application que Sophia, servies sur SES seuls créneaux :
 *         { "unswipe": { "fr": { "hashtags": "…", "slides": [
 *             { "position": 1, "reprendre": true },        ← image Sophia fr #1
 *             { "position": 6, "position_app": true, "jpeg_base64": "…" } ] } } }
 *       Mêmes positions que le deck Sophia de la langue, une seule slide de
 *       l'app (jamais la couverture), label du pod lié à l'application. Un
 *       post déjà validé peut ne recevoir QUE des decks d'application.
 *       Label qui ne sert PAS Sophia (pod 6, UnSwipe seul) : un seul deck par
 *       langue dans `decks`, la slide de l'application marquée `position_app`
 *       (jamais la couverture), sans `decks_applications` : l'OS en tire la
 *       variante de l'application. La validation note alors la pertinence
 *       avec `pertinence_<app>`, laisse le rang Sophia à D / 0 et donne le
 *       rang calculé à l'application.
 *       Label qui ne sert PAS Sophia mais PLUSIEURS applications (décision
 *       d'Adrien du 24/11, podz 100 % podz, ex. Atala + Artura) : toujours un
 *       seul deck par langue, sans `decks_applications`, mais UNE slide par
 *       application, marquée de son slug : `position_app: "atala"`,
 *       `position_app: "artura"` (jamais la couverture, une application par
 *       slide ; `position_app: true` est ambigu, refusé ; un slug que le label
 *       ne sert pas aussi). L'OS tire une variante par application : les
 *       mêmes images, seule la slide de CETTE application marquée, celle de
 *       l'autre restant une slide de contenu. Chaque compte du label reçoit
 *       la variante de l'application qu'il promeut. À la validation, chaque
 *       application est notée avec SON prompt (`pertinence_<app>`) et reçoit
 *       SON rang, comme l'application seule d'un label ; une application sous
 *       le seuil ne sert pas le post (ligne `contenu_pertinences` non
 *       éligible), la livraison n'est écartée que si aucune ne passe. Un
 *       label d'une seule application accepte aussi `position_app: "<son slug>"`.
 *
 *   { action: "deposer", type: "original", pod, source_id, titre,
 *     langue_source, musique_url?, musique_titre?, inspirations?, slides }
 *       ORIGINAL écrit par l'agent : texte de base dans la langue source (sans
 *       appli), une slide avec sa version Sophia, images propres de la banque
 *       du label (media_id) et slide TikTok d'inspiration par position
 *       (reference_url). Validé, il devient un contenu CLASSIQUE au rang
 *       TIER_ORIGINAL : images sans texte, texte à part, traduit et placé à
 *       l'assignation pour les autres langues.
 *       Label qui ne sert PAS Sophia (pod 12, micabo et UnSwipe) : aucune
 *       slide Sophia ; rang Sophia D / 0, le rang de l'original va aux
 *       applications du label, placées par l'OS dans chaque langue.
 *       Pods de PODS_AVEC_PREUVE (pods 4, 5, 7, 8, 9 et 12) : `preuve` obligatoire,
 *         { schema, references: [{ type: "tiktok", url, vues, publie_le },
 *                                { type: "os", contenu_id }] }
 *       Il faut un post de la niche à 200 k vues ou plus publié dans les
 *       30 derniers jours, ou un contenu du label à r ≥ 2 (recalculé ici).
 *
 *   { action: "label", pod, limite? }   — agent : contenus du label avec texte
 *       source, rang et vues chez nous (de quoi voir ce qui marche).
 *   { action: "images", pod }   — agent : banque d'images propres du label.
 *   { action: "photos", pod, cherche, limite?, personnes?, label? }   — agent :
 *       photos propres de TOUTE la banque (ou de la banque d'un label :
 *       `label`, son slug, ex. « male-run ») dont la description (en anglais)
 *       contient chaque mot cherché en début de mot, sans visage
 *       reconnaissable ni texte restant (pod 10 : son label n'a pas de banque
 *       à lui). Sans personne entière, sauf `personnes: true` (podz 20 : des
 *       filles, sans visage mis en avant).
 *   { action: "top_posts", pod, compte?, limite? }   — agent : nos posts
 *       publiés (avec la slide Sophia) les plus vus, avec leur texte, leurs
 *       images et les slides TikTok d'origine du contenu (modèles de mise en page).
 *
 *   { action: "valider", id, tier? }   — admin (tier A/B/C : rang imposé)
 *       Note d'import classique (30 % pertinence + 70 % vues, prompt
 *       `pertinence`), rang d'entrée C/B/A — ou écartée sous le seuil ; un
 *       original en images finies (sans source_url) entre au rang
 *       TIER_ORIGINAL. Crée un
 *       contenu `livre` dans le label du pod, avec un deck par langue livrée.
 *
 *   { action: "rejeter", id, motif? }   — admin
 *
 *   { action: "auto_valider" }   — cron horaire `pods-auto-validation` (0323)
 *       Podz sûrs (`pods.auto_validation`) : chaque livraison en attente depuis
 *       `auto_validation_heures` (12 h) après son dépôt est validée au rang B,
 *       comme « Tout valider en B ». Un échec est noté dans `auto_erreur` et
 *       n'est plus retenté : la livraison reste à décider à la main.
 *
 *   { action: "ouvrir_applications_originaux" }   — admin, rattrapage rejouable
 *       Ouvre les originaux déjà validés aux applications de leur label autres
 *       que Sophia (UnSwipe, Micabo), comme le fait désormais la validation.
 *
 *   { action: "releves_modeles" }   — admin (la page, à l'ajout d'un compte
 *       modèle) ou cron `podz-releves-modeles` (chaque minute, s'il y a un
 *       relevé en attente, 1020) : lance les runs Apify des comptes modèles
 *       à relever (`podz_releves_modeles`) et écrit les posts des runs finis
 *       dans `podz_posts_modeles`. Voir `releves_modeles.ts`.
 *
 *   { action: "etat", pod }   — agent du pod (lecture seule) : file, rangs et
 *       vues des contenus en ligne (avec le r de chaque passage mûr), comptes
 *       du label par langue.
 *
 *   { action: "langues", pod, langues? }   — agent du pod (0654, remakes) :
 *       déclare les langues que le podz sait livrer (`LANGUES` de son
 *       atelier ; l'attribution des comptes les lit) et rend ses langues à
 *       livrer : les déclarées où son label a un compte actif.
 *
 * Redéposer un post en attente remplace ses langues redéposées. Déposer une
 * langue pour un post déjà validé crée une livraison « langues » (à valider)
 * qui l'ajoutera au contenu existant (label de plusieurs applications : aux
 * seules applications que le post sert déjà).
 *
 * Le pod ne choisit ni les comptes ni la fréquence : c'est la tierlist qui
 * diffuse le contenu validé, comme n'importe quel autre.
 */

import { genererHashtagsSlideshow, scoreRelevance } from "../_shared/gemini.ts";
import { eloParLangue, lireScoring } from "../_shared/import_contenu.ts";
import {
  applicationsDesLanguesLivrees,
  applicationsHorsSophia,
  BANQUE_PODZ,
  CHEMIN_POD,
  controlerImageBanque,
  decksApplicationsDepuisBase,
  ecarterApplicationLivraison,
  fusionnerDecksApps,
  livraisonsAutoValidables,
  type LivraisonEnAttente,
  ouvrirApplicationsOriginal,
  ecrireDecksApplications,
  estSlideApp,
  rangsApplicationsLivraison,
  rapportApplicationsLivraison,
  resumeDecksApps,
  slugSlideApp,
  LEGENDE_A_ECARTER,
  LEGENDE_A_ECARTER_PERSONNES,
  motifDebutDeMot,
  metadonneesJpeg,
  PODS_AVEC_PREUVE,
  PREUVE_JOURS_MAX,
  PREUVE_R_MIN,
  PREUVE_VUES_MIN,
  prochainJour,
  motsCherches,
  sha256Hex,
  TIER_ORIGINAL,
  verifierVideo,
  type ItemVideo,
  verifierDepot,
  verifierOriginal,
  verifierPreuve,
  type DeckDepose,
  type DecksApplicationsDeposes,
  type DecksApplicationsLivres,
  type SlideAppLivree,
  type SlideEnvoyee,
  type PreuveOriginal,
  type SlideOriginale,
  verifierDecksApplications,
} from "../_shared/pods.ts";
import { applicationsDuLabel, ID_SOPHIA } from "../_shared/multi_app.ts";
import {
  accrocheDuDeck,
  accrocheDuTitre,
  accrochesEnAttente,
  debutJourParis,
  fullTestsDuJour,
  lireDeclarationBleo,
  lireLanguesDeclarees,
  lireRemakeDe,
} from "../_shared/bleo_guichet.ts";
import { lireParLots, lireTout } from "../_shared/lots.ts";
import {
  cleMusique,
  compterMemeMusique,
  imagesDesDecks,
  lireReglesRepetition,
  type ReglesRepetition,
} from "../_shared/pods_repetition.ts";
import { assertRole, aujourdhuiParis, chargerPrompt, corsHeaders, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { effetDeclaration } from "../_shared/podz_langues.ts";
import { passagesPourTier, tierImport } from "../_shared/tierlist.ts";
import { relevesModeles } from "./releves_modeles.ts";
import { deposerImageFinApp, etatFinApp } from "./fin_app.ts";
import { estJetonAgentTribus, refusDepotAgent } from "./agent_tribus.ts";

const BUCKET = "medias";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...corsHeaders, "access-control-allow-headers": `${corsHeaders["access-control-allow-headers"]}, x-pod-jeton` },
    });
  }

  // Sans aucune forme d'authentification : 401 d'emblée, comme les autres
  // fonctions (le test de fumée du déploiement s'appuie dessus).
  const authentifie = request.headers.get("x-pod-jeton") || request.headers.get("Authorization") ||
    request.headers.get("x-cron-secret");
  if (!authentifie) return json({ ok: false, error: "unauthorized" }, 401);

  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "corps JSON requis" }, 400);
  }

  const supabase = serviceClient();
  try {
    if (body?.action === "deposer" && body?.type === "original") return await deposerOriginal(request, supabase, body);
    if (body?.action === "deposer" && body?.type === "video") return await deposerVideo(request, supabase, body);
    if (body?.action === "upload_url") return await urlEnvoi(request, supabase, body);
    if (body?.action === "persona") return await enregistrerPersona(request, supabase, body);
    if (body?.action === "comptes") return await comptesDuPod(request, supabase, body);
    if (body?.action === "valider_persona" || body?.action === "rejeter_persona") {
      const acces = await assertRole(request, ["admin"]);
      if (acces instanceof Response) return acces;
      return await deciderPersona(supabase, String(body.id ?? ""), body.action === "valider_persona", body.motif ? String(body.motif) : null);
    }
    if (body?.action === "deposer") return await deposer(request, supabase, body);
    if (body?.action === "etat") return await etat(request, supabase, String(body.pod ?? ""));
    if (body?.action === "boite") return await boite(request, supabase, body);
    if (body?.action === "langues") return await languesDuPod(request, supabase, body);
    if (body?.action === "boite_tribus") return await boiteTribus(request, supabase);
    if (body?.action === "label") return await contenusDuLabel(request, supabase, body);
    if (body?.action === "images") return await imagesDuLabel(request, supabase, String(body.pod ?? ""));
    if (body?.action === "ajouter_image") return await ajouterImageBanque(request, supabase, body);
    if (body?.action === "fin_app_image" || body?.action === "fin_app_etat") {
      // 1078 : la banque de la slide de fin de l'application du podz (atelier pods/fins-calyra).
      const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
      if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
      return body.action === "fin_app_etat" ? await etatFinApp(supabase, pod) : await deposerImageFinApp(supabase, pod, body);
    }
    if (body?.action === "photos") return await photosDeLaBanque(request, supabase, body);
    if (body?.action === "top_posts") return await topPosts(request, supabase, body);
    if (body?.action === "auto_valider" || body?.action === "ouvrir_applications_originaux") {
      const acces = await assertRole(request, ["admin"]);
      if (acces instanceof Response) return acces;
      return body.action === "auto_valider" ? await autoValider(supabase) : await ouvrirApplicationsOriginaux(supabase);
    }
    if (body?.action === "releves_modeles") {
      // 1020 : les relevés des comptes modèles ajoutés (page d'un label, Bible), lancés et ramassés.
      const acces = await assertRole(request, ["admin"]);
      if (acces instanceof Response) return acces;
      return await relevesModeles(supabase);
    }
    if (body?.action === "valider" || body?.action === "rejeter") {
      const acces = await assertRole(request, ["admin"]);
      if (acces instanceof Response) return acces;
      const userId = acces.userId === "cron" ? null : acces.userId;
      // Rang imposé par l'admin (« Tout valider en B ») : la note est calculée
      // et gardée, mais ne décide plus du rang ni n'écarte la livraison.
      const tierForce = TIERS_FORCABLES.find((t) => t === body.tier) ?? null;
      return body.action === "valider"
        ? await valider(supabase, String(body.id ?? ""), userId, tierForce)
        : await rejeter(supabase, String(body.id ?? ""), userId, body.motif ? String(body.motif) : null);
    }
    return json({ ok: false, error: "action inconnue (deposer | etat | boite | boite_tribus | label | images | ajouter_image | photos | top_posts | upload_url | persona | comptes | valider | rejeter | auto_valider | ouvrir_applications_originaux | valider_persona | rejeter_persona | releves_modeles)" }, 400);
  } catch (e) {
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});

// ---------------------------------------------------------------------------

// deno-lint-ignore no-explicit-any
type Supabase = any;

/**
 * Légende d'un deck : 3 hashtags dans la langue du compte, générés comme pour
 * un contenu classique à partir du texte des slides. Repli : la légende fournie
 * par le pod (jamais vide si on peut l'éviter : le poster la recopie telle quelle).
 */
async function legendeLocale(textes: string[], titre: string | null, langue: string, repli: string): Promise<string> {
  const genere = await genererHashtagsSlideshow({
    slides: textes.map((texte, i) => ({ position: i + 1, texte })),
    sourceTitle: titre,
    langue,
  }).catch(() => "");
  return genere || repli.trim();
}

/** Une application servie par le label d'un pod. */
type AppDuLabel = { id: string; slug: string };

/**
 * Applications du label d'un pod quand ce label ne sert PAS Sophia, leur id et
 * leur slug, triées par slug. Une seule (pod 6, label UnSwipe seul ; podz
 * d'Atala) : le deck déposé porte SA slide (`position_app: true`). Plusieurs
 * (décision d'Adrien du 24/11 : un podz 100 % podz pour Atala ET Artura) :
 * une slide par application, marquée de son slug. `null` : le label sert
 * Sophia, le cas de tous les pods d'avant (ou aucune application cochée :
 * deck Sophia).
 */
async function applicationsHorsSophiaDuPod(
  supabase: Supabase,
  labelId: string | null,
): Promise<AppDuLabel[] | null> {
  if (!labelId) return null;
  const { data: liens, error } = await supabase
    .from("label_applications")
    .select("label_id, application_id")
    .eq("label_id", labelId);
  if (error) throw new Error(`label_applications : ${messageErreur(error)}`);
  const horsSophia = applicationsHorsSophia(applicationsDuLabel(labelId, liens ?? []), ID_SOPHIA);
  if (!horsSophia) return null;
  if (horsSophia.length === 1) {
    const { data: app, error: aErr } = await supabase.from("applications").select("id, slug").eq("id", horsSophia[0]).single();
    if (aErr || !app) throw new Error(`application ${horsSophia[0]} : ${messageErreur(aErr)}`);
    return [app as AppDuLabel];
  }
  const { data: apps, error: aErr } = await supabase.from("applications").select("id, slug").in("id", horsSophia);
  if (aErr) throw new Error(`applications : ${messageErreur(aErr)}`);
  const trouvees = (apps ?? []) as AppDuLabel[];
  const manquante = horsSophia.find((id) => !trouvees.some((a) => a.id === id));
  if (manquante) throw new Error(`application ${manquante} : introuvable`);
  return [...trouvees].sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Le label d'un pod d'originaux sert-il Sophia (aussi sans application
 * cochée, comme avant) ? Non (pod 12, micabo et UnSwipe) : l'original part
 * sans slide d'appli, et l'OS place celle de chaque compte à l'assignation,
 * depuis la base traduite, quel que soit le nombre d'applications du label.
 */
async function labelSertSophia(supabase: Supabase, labelId: string): Promise<boolean> {
  const { data: liens, error } = await supabase
    .from("label_applications")
    .select("label_id, application_id")
    .eq("label_id", labelId);
  if (error) throw new Error(`label_applications : ${messageErreur(error)}`);
  return applicationsHorsSophia(applicationsDuLabel(labelId, liens ?? []), ID_SOPHIA) === null;
}

/** Pod authentifié par son jeton, ou null. */
async function podDuJeton(request: Request, supabase: Supabase, slug: string) {
  const jeton = request.headers.get("x-pod-jeton") ?? "";
  const { data: pod } = await supabase
    .from("pods")
    .select("slug, label_id, actif, jeton_hash")
    .eq("slug", slug)
    .maybeSingle();
  if (!pod || !jeton || !pod.jeton_hash || (await sha256Hex(jeton)) !== pod.jeton_hash) return null;
  return pod as { slug: string; label_id: string | null; actif: boolean };
}

async function deposer(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const slug = String(body.pod ?? "");
  const jeton = request.headers.get("x-pod-jeton") ?? "";
  const { data: pod } = await supabase.from("pods").select("slug, label_id, actif, jeton_hash").eq("slug", slug).maybeSingle();
  // 1139 : l'agent des tribus dépose avec son propre jeton, dans l'atelier du podz d'origine.
  let parAgent = false;
  if (!pod || !jeton || !pod.jeton_hash || (await sha256Hex(jeton)) !== pod.jeton_hash) {
    parAgent = Boolean(pod) && (await estJetonAgentTribus(supabase, jeton));
    if (!pod || !parAgent) return json({ ok: false, error: "unauthorized" }, 401);
  }
  if (!pod.actif) return json({ ok: false, error: "pod en pause" }, 409);

  const sourceId = String(body.source_id ?? "");
  if (!sourceId) return json({ ok: false, error: "source_id requis" }, 400);
  const langueSource = String(body.langue_source ?? "fr");
  const decks = (body.decks ?? {}) as Record<string, DeckDepose>;
  // Variantes du deck par application (0276) : absentes, rien ne change.
  const decksApps = (body.decks_applications ?? {}) as DecksApplicationsDeposes;
  if (typeof decksApps !== "object" || Array.isArray(decksApps)) {
    return json({ ok: false, error: "decks_applications invalide" }, 400);
  }
  const avecApps = Object.keys(decksApps).length > 0;
  // Label hors Sophia (pod 6) : le deck déposé EST celui de l'application, sa
  // slide marquée `position_app` ; l'OS en tire la variante lui-même. Label hors
  // Sophia de plusieurs applications (24/11) : une slide par application,
  // marquée de son slug (`position_app: "atala"`) ; l'OS tire une variante par
  // application, chacune avec la seule slide de son application.
  const appsLabel = await applicationsHorsSophiaDuPod(supabase, pod.label_id);
  const appLabel = appsLabel?.length === 1 ? appsLabel[0] : null;
  const slugsLabel = appsLabel?.map((a) => a.slug) ?? [];
  if (appsLabel && avecApps) {
    return json({
      ok: false,
      error: appLabel
        ? `label hors Sophia : dépose un seul deck par langue, la slide ${appLabel.slug} marquée position_app (l'OS en tire la variante)`
        : `label hors Sophia (${slugsLabel.join(", ")}) : dépose un seul deck par langue, une slide par application marquée position_app: "<slug>" (l'OS en tire les variantes)`,
    }, 400);
  }
  const avecVariantes = avecApps || appsLabel !== null;

  // Trois cas selon ce qui existe déjà pour ce post :
  //  - rien : nouvelle livraison (la langue source est obligatoire) ;
  //  - à valider : on remplace les langues redéposées, on garde les autres ;
  //  - validée : les langues déposées forment une livraison « langues »,
  //    à valider elle aussi, qui les ajoutera au contenu déjà en ligne.
  // `*` : lit `decks_applications` quand 0276 est passée, sans dépendre d'elle.
  const { data: existante } = await supabase
    .from("pod_livraisons")
    .select("*")
    .eq("pod", slug)
    .eq("source_id", sourceId)
    .maybeSingle();
  if (existante && !["a_valider", "validee"].includes(existante.statut)) {
    return json({ ok: false, error: `livraison déjà ${existante.statut}` }, 409);
  }
  const complement = existante?.statut === "validee";
  if (parAgent) {
    // L'agent ne livre que les langues de ses commandes ouvertes, en complément d'un post validé.
    const refus = await refusDepotAgent(supabase, slug, existante, Object.keys(decks));
    if (refus) return json({ ok: false, code: "agent_tribus", error: refus }, 403);
  }
  // Complément d'un post en ligne : un dépôt peut n'apporter QUE des decks d'application.
  const appsSeules = complement && avecApps && Object.keys(decks).length === 0;
  const erreurs = appsSeules
    ? []
    : verifierDepot(decks, existante ? Object.keys(decks)[0] : langueSource, appsLabel ? slugsLabel : "sophia");
  if (erreurs.length) return json({ ok: false, error: erreurs.join(" · ") }, 400);

  // BLEO (0653, voie 2) : un remake peut déclarer `type_bleo` comme un original
  // (déclinaison d'une famille de la boîte, avec son parent, ou full test). Son
  // accroche est son titre, le texte étant dans l'image. Jugé au premier dépôt
  // du post (et quand une livraison en attente est redéposée), jamais sur un
  // ajout de langues. Sans déclaration : un remake, comme avant.
  const declaration = lireDeclarationBleo(body);
  if ("erreur" in declaration) return json({ ok: false, code: "declaration_invalide", error: declaration.erreur }, 400);
  // 0986 : un remake déclare le post prouvé du compte modèle qu'il refait (`remake_de`),
  // comme dans deposerOriginal : il passe avant les full tests (quota du jour, remakes à faire).
  const remakeDe = complement ? null : lireRemakeDe(body, declaration.typeBleo);
  if (remakeDe !== null && typeof remakeDe === "object") {
    return json({ ok: false, code: "declaration_invalide", error: remakeDe.erreur }, 400);
  }
  const remake = remakeDe ? await remakeDeclare(supabase, slug, remakeDe, existante?.id ?? null) : null;
  if (remake && "code" in remake) return json({ ok: false, code: remake.code, error: `${remake.code} : ${remake.message}` }, remake.statut);
  let bleo: Record<string, unknown> | null = null;
  if (declaration.typeBleo && !complement) {
    const jugement = await jugerDepotBleo(
      supabase,
      { slug, label_id: pod.label_id },
      declaration,
      accrocheDuTitre(body.titre ? String(body.titre) : null),
      existante?.id ?? null,
    );
    if (!jugement.ok && remake && (jugement.code === "remakes_a_faire" || jugement.code === "quota_full_tests")) {
      // Un remake passe avant les full tests : le quota du jour ne le retient pas.
      bleo = { type_bleo: "full_test", parent_contenu_id: null, famille_id: null, generation: 0, remake: true };
    } else if (!jugement.ok) {
      // Son accroche ou son thème est déjà dans le label : le post sort de la liste à refaire.
      if (remake && (jugement.code === "accroche_existante" || jugement.code === "theme_gagnant")) {
        await ecarterPostModele(supabase, slug, remake.tiktok_id, `${jugement.code} : ${jugement.message}`);
      }
      return json({ ok: false, code: jugement.code, error: `${jugement.code} : ${jugement.message}` }, 409);
    } else {
      bleo = jugement.bleo;
    }
  }

  // Livraison « langues » de ce post (complément), lue avant les contrôles :
  // ses decks en attente comptent comme decks Sophia.
  const sourceLangues = `${sourceId}~langues`;
  const { data: attente } = complement
    ? await supabase.from("pod_livraisons").select("*").eq("pod", slug).eq("source_id", sourceLangues).maybeSingle()
    : { data: null };

  // Decks Sophia connus, par langue puis position (le plus récent l'emporte) :
  // de quoi contrôler les decks d'application et résoudre `reprendre`.
  const sophia = new Map<string, Map<number, RefSlide>>();
  const poser = (langue: string, slides: RefSlideDeck[] | null | undefined) => {
    sophia.set(
      langue,
      new Map(
        (slides ?? []).map((s) => [
          Number(s.position),
          { media_id: s.media_id ?? null, url: s.url ?? null, position_sophia: Boolean(s.position_sophia) },
        ]),
      ),
    );
  };
  if (avecVariantes) {
    const sonde = await supabase.from("pod_livraisons").select("decks_applications").limit(1);
    if (sonde.error) {
      return json({ ok: false, error: "decks_applications indisponible (migration 0276 non appliquée)" }, 409);
    }
  }
  if (avecApps) {
    for (const [langue, d] of Object.entries((existante?.decks ?? {}) as Record<string, { slides: RefSlideDeck[] }>)) {
      poser(langue, d.slides);
    }
    if (complement && existante?.contenu_id) {
      const { data: cls, error } = await supabase
        .from("contenu_langues")
        .select("langue, slides")
        .eq("contenu_id", existante.contenu_id);
      if (error) throw new Error(`contenu_langues : ${messageErreur(error)}`);
      for (const cl of (cls ?? []) as { langue: string; slides: RefSlideDeck[] | null }[]) {
        if ((cl.slides ?? []).length) poser(cl.langue, cl.slides);
      }
    }
    if (attente?.statut === "a_valider") {
      for (const [langue, d] of Object.entries((attente.decks ?? {}) as Record<string, { slides: RefSlideDeck[] }>)) {
        poser(langue, d.slides);
      }
    }
    // Ce dépôt : images pas encore envoyées, seules les positions et la slide Sophia comptent ici.
    for (const [langue, d] of Object.entries(decks)) {
      poser(langue, d.slides.map((s) => ({ position: s.position, position_sophia: Boolean(s.position_sophia || s.position_app) })));
    }
    const positions = new Map([...sophia].map(([l, m]) => [l, [...m.keys()]]));
    const pubs = new Map([...sophia].map(([l, m]) => [l, [...m].filter(([, r]) => r.position_sophia).map(([p]) => p)]));
    const erreursApps = verifierDecksApplications(decksApps, new Set(sophia.keys()), positions, pubs);
    if (erreursApps.length) return json({ ok: false, error: erreursApps.join(" · ") }, 400);

    // Applications servies par le label du pod, jamais Sophia.
    const slugsApps = Object.keys(decksApps);
    const { data: apps, error: aErr } = await supabase
      .from("applications")
      .select("id, slug")
      .in("slug", slugsApps)
      .neq("id", ID_SOPHIA);
    if (aErr) throw new Error(`applications : ${messageErreur(aErr)}`);
    const idParSlug = new Map(((apps ?? []) as { id: string; slug: string }[]).map((a) => [a.slug, a.id]));
    const inconnue = slugsApps.find((s) => !idParSlug.has(s));
    if (inconnue) return json({ ok: false, error: `application inconnue : ${inconnue}` }, 400);
    if (!pod.label_id) return json({ ok: false, error: "le pod n'a pas de label" }, 409);
    const { data: liens, error: lErr } = await supabase
      .from("label_applications")
      .select("application_id")
      .eq("label_id", pod.label_id)
      .in("application_id", [...idParSlug.values()]);
    if (lErr) throw new Error(`label_applications : ${messageErreur(lErr)}`);
    const servies = new Set(((liens ?? []) as { application_id: string }[]).map((l) => l.application_id));
    const nonServie = slugsApps.find((s) => !servies.has(idParSlug.get(s)!));
    if (nonServie) return json({ ok: false, error: `le label du pod ne sert pas ${nonServie}` }, 400);
  }

  // Images : contrôle complet AVANT le premier envoi (pas de dépôt à moitié).
  const binaires = new Map<string, Uint8Array>();
  const controler = (cle: string, quoi: string, base64: string): string | null => {
    let octets: Uint8Array;
    try {
      octets = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    } catch {
      return `${quoi} : base64 invalide`;
    }
    const restes = metadonneesJpeg(octets);
    if (restes === null) return `${quoi} : pas un JPEG`;
    if (restes.length) return `${quoi} : métadonnées ${restes.join(", ")}`;
    binaires.set(cle, octets);
    return null;
  };
  for (const [langue, deck] of Object.entries(decks)) {
    for (const s of deck.slides) {
      const erreur = controler(`${langue}/${s.position}`, `${langue} #${s.position}`, s.jpeg_base64);
      if (erreur) return json({ ok: false, error: erreur }, 400);
    }
  }
  for (const [app, parLangue] of Object.entries(decksApps)) {
    for (const [langue, deck] of Object.entries(parLangue)) {
      for (const s of deck.slides) {
        if (s.reprendre) continue;
        const erreur = controler(`${app}/${langue}/${s.position}`, `${app} ${langue} #${s.position}`, String(s.jpeg_base64));
        if (erreur) return json({ ok: false, error: erreur }, 400);
      }
    }
  }

  const version = Date.now();
  /** Envoie une image finie au stockage et l'inscrit dans la médiathèque. */
  const envoyer = async (path: string, octets: Uint8Array, langue: string) => {
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, octets, { contentType: "image/jpeg", upsert: true });
    if (upErr) throw new Error(`stockage ${path} : ${messageErreur(upErr)}`);
    const url = `${supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl}?v=${version}`;
    // `pods/…` + texte_restant : jamais repris par les banques de photos
    // (avatars, images de repli), qui ne lisent que `propre/…` sans texte.
    const { data: media, error: mErr } = await supabase
      .from("media_library")
      .upsert(
        { storage_path: path, url, source: "genere_ia", langue, texte_restant: true },
        { onConflict: "storage_path" },
      )
      .select("id")
      .single();
    if (mErr || !media) throw new Error(`média ${path} : ${messageErreur(mErr)}`);
    return { media_id: media.id as string, url };
  };

  const sortie: Record<string, { hashtags: string; slides: unknown[] }> = {};
  const envoyees: Record<string, { hashtags: string; slides: SlideEnvoyee[] }> = {};
  for (const [langue, deck] of Object.entries(decks)) {
    const slides = [];
    const hashtags = String(deck.hashtags ?? "").trim();
    envoyees[langue] = { hashtags, slides: [] };
    for (const s of [...deck.slides].sort((a, b) => a.position - b.position)) {
      const path = `pods/${slug}/${sourceId}/${langue}/${s.position}.jpg`;
      const { media_id, url } = await envoyer(path, binaires.get(`${langue}/${s.position}`)!, langue);
      // Label hors Sophia : aucune slide Sophia dans le deck de base.
      slides.push({ position: s.position, media_id, url, position_sophia: appsLabel ? false : Boolean(s.position_sophia) });
      envoyees[langue].slides.push({ position: Number(s.position), media_id, url, app: estSlideApp(s), application: slugSlideApp(s) });
      sophia.get(langue)?.set(Number(s.position), { media_id, url, position_sophia: Boolean(s.position_sophia || s.position_app) });
    }
    sortie[langue] = { hashtags, slides };
  }

  // Decks d'application : la slide de l'app (et toute autre image fournie) au
  // stockage, le reste repris du deck Sophia de même langue et position. Label
  // hors Sophia : la variante de chacune de ses applications, tirée du deck déposé.
  const sortieApps: DecksApplicationsLivres = appsLabel ? decksApplicationsDepuisBase(slugsLabel, envoyees) : {};
  for (const [app, parLangue] of Object.entries(decksApps)) {
    sortieApps[app] = {};
    for (const [langue, deck] of Object.entries(parLangue)) {
      const slides: SlideAppLivree[] = [];
      for (const s of [...deck.slides].sort((a, b) => a.position - b.position)) {
        if (s.reprendre) {
          const ref = sophia.get(langue)?.get(Number(s.position));
          if (!ref?.media_id) throw new Error(`${app} ${langue} #${s.position} : image Sophia à reprendre introuvable`);
          slides.push({ position: Number(s.position), media_id: ref.media_id, url: ref.url, position_sophia: false });
          continue;
        }
        const path = `pods/${slug}/${sourceId}/${app}/${langue}/${s.position}.jpg`;
        const { media_id, url } = await envoyer(path, binaires.get(`${app}/${langue}/${s.position}`)!, langue);
        slides.push({ position: Number(s.position), media_id, url, position_sophia: estSlideApp(s) });
      }
      sortieApps[app][langue] = { hashtags: String(deck.hashtags ?? "").trim(), slides };
    }
  }
  // Images reprises du contenu en ligne : l'URL vient de la médiathèque.
  const sansUrl = Object.values(sortieApps)
    .flatMap((l) => Object.values(l).flatMap((d) => d.slides))
    .filter((s) => !s.url);
  if (sansUrl.length) {
    const { data: medias } = await supabase
      .from("media_library")
      .select("id, url")
      .in("id", [...new Set(sansUrl.map((s) => s.media_id))]);
    const urls = new Map(((medias ?? []) as { id: string; url: string }[]).map((m) => [m.id, m.url]));
    for (const s of sansUrl) s.url = urls.get(s.media_id) ?? null;
  }

  if (complement) {
    const ligneLangues: Record<string, unknown> = {
      pod: slug,
      type: "langues",
      source_id: sourceLangues,
      source_url: body.source_url ? String(body.source_url) : null,
      titre: body.titre ? String(body.titre).slice(0, 160) : null,
      langue_source: langueSource,
      contenu_id: existante!.contenu_id,
      decks: sortie,
      transcription: { textes: Array.isArray(body.textes) ? body.textes.map(String) : [] },
      statut: "a_valider",
      // 0323 : le délai de la validation automatique part du DERNIER dépôt.
      depose_le: new Date().toISOString(),
      auto_erreur: null,
    };
    // Une livraison « langues » encore en attente pour ce post : on y fusionne.
    const enAttente = attente?.statut === "a_valider";
    if (enAttente) ligneLangues.decks = { ...(attente.decks ?? {}), ...sortie };
    if (avecVariantes) {
      ligneLangues.decks_applications = enAttente ? fusionnerDecksApps(attente.decks_applications, sortieApps) : sortieApps;
    } else if (attente && !enAttente && attente.decks_applications) {
      // Livraison « langues » déjà validée, réutilisée : ses anciens decks
      // d'application ne repartent pas en validation avec les nouvelles langues.
      ligneLangues.decks_applications = null;
    }
    const { data: l, error } = await supabase
      .from("pod_livraisons")
      .upsert(ligneLangues, { onConflict: "pod,source_id" })
      .select("id")
      .single();
    if (error || !l) throw new Error(`livraison langues : ${messageErreur(error)}`);
    const appsFinales = "decks_applications" in ligneLangues
      ? ligneLangues.decks_applications
      : (enAttente ? attente.decks_applications : null);
    return json({
      ok: true,
      id: l.id,
      type: "langues",
      langues: Object.keys(ligneLangues.decks as Record<string, unknown>),
      applications: resumeDecksApps(appsFinales as DecksApplicationsLivres | null),
    });
  }

  const decksAppsFinal = avecVariantes ? fusionnerDecksApps(existante?.decks_applications, sortieApps) : null;
  const ligne = {
    pod: slug,
    type: "nouveau",
    source_id: sourceId,
    source_url: body.source_url ? String(body.source_url) : null,
    source_vues: Number.isFinite(Number(body.source_vues)) ? Number(body.source_vues) : null,
    titre: body.titre ? String(body.titre).slice(0, 160) : null,
    langue_source: langueSource,
    musique_url: body.musique_url ? String(body.musique_url) : null,
    musique_titre: body.musique_titre ? String(body.musique_titre) : null,
    // Redépôt d'une livraison en attente : les langues redéposées remplacent les
    // anciennes, les autres restent.
    decks: { ...((existante?.decks as Record<string, unknown>) ?? {}), ...sortie },
    // Colonne écrite seulement quand le dépôt en porte (0276 peut manquer).
    ...(decksAppsFinal ? { decks_applications: decksAppsFinal } : {}),
    transcription: {
      textes: Array.isArray(body.textes) ? body.textes.map(String) : [],
      ...(bleo ? { bleo } : {}),
      // 0986 : le post du compte modèle refait (compté au compteur de la page Podz).
      ...(remake ? { remake_de: remake } : {}),
    },
    statut: "a_valider",
    depose_le: new Date().toISOString(),
    auto_erreur: null,
    // 0653 : la déclaration BLEO (null : un remake). Un redépôt la remplace.
    type_bleo: declaration.typeBleo,
    parent_contenu_id: declaration.parentContenuId,
  };
  const { data: livraison, error } = await supabase
    .from("pod_livraisons")
    .upsert(ligne, { onConflict: "pod,source_id" })
    .select("id")
    .single();
  if (error || !livraison) throw new Error(`livraison : ${messageErreur(error)}`);
  return json({
    ok: true,
    id: livraison.id,
    type: "nouveau",
    langues: Object.keys(ligne.decks),
    applications: resumeDecksApps(decksAppsFinal ?? existante?.decks_applications ?? null),
    ...(bleo ? { bleo } : {}),
    ...(remake ? { remake_de: remake } : {}),
  });
}

/** Slide Sophia connue, pour contrôler et reprendre dans un deck d'application. */
type RefSlide = { media_id: string | null; url: string | null; position_sophia: boolean };
type RefSlideDeck = { position: number; media_id?: string | null; url?: string | null; position_sophia?: boolean };

const TIERS_FORCABLES = ["A", "B", "C"] as const;

async function valider(
  supabase: Supabase,
  id: string,
  userId: string | null,
  tierForce: (typeof TIERS_FORCABLES)[number] | null = null,
) {
  const { data: l } = await supabase.from("pod_livraisons").select("*").eq("id", id).maybeSingle();
  if (!l) return json({ ok: false, error: "livraison introuvable" }, 404);
  if (l.statut !== "a_valider") return json({ ok: false, error: `déjà ${l.statut}` }, 409);
  if (l.type === "langues") return await validerLangues(supabase, l, userId);
  if (l.type === "original") return await validerOriginal(supabase, l, userId);
  if (l.type === "video") return await validerVideo(supabase, l, userId);
  const { data: pod } = await supabase.from("pods").select("slug, label_id").eq("slug", l.pod).single();
  if (!pod?.label_id) return json({ ok: false, error: "le pod n'a pas de label" }, 409);
  // Label hors Sophia (pod 6) : la livraison ne sert que son application.
  const appsLabel = await applicationsHorsSophiaDuPod(supabase, pod.label_id);
  const appLabel = appsLabel?.length === 1 ? appsLabel[0] : null;
  if (appLabel && !Object.keys(l.decks_applications?.[appLabel.slug] ?? {}).length) {
    return json({ ok: false, error: `livraison sans deck ${appLabel.slug} : rien à servir pour ce label` }, 409);
  }
  // Label hors Sophia de plusieurs applications (24/11) : chacune avec SA
  // variante, SA pertinence et SON rang. Une application cochée sur le label
  // après le dépôt n'a pas de variante : ce post ne la sert pas.
  const appsMulti = appsLabel && appsLabel.length > 1
    ? appsLabel.filter((a) => Object.keys(l.decks_applications?.[a.slug] ?? {}).length)
    : null;
  const sansDeck = appsMulti ? appsLabel!.filter((a) => !appsMulti.includes(a)).map((a) => a.slug) : [];
  if (appsMulti && !appsMulti.length) {
    return json({ ok: false, error: `livraison sans deck ${sansDeck.join(" ni ")} : rien à servir pour ce label` }, 409);
  }

  // Note d'import CLASSIQUE, comme un slideshow importé. Label hors Sophia :
  // pertinence notée par le prompt de SON application, jamais celui de Sophia.
  // Plusieurs applications : une note par application, chacune par son prompt ;
  // la porte (`contenus.pertinence_score`) est la plus haute, comme à l'import.
  const textes: string[] = l.transcription?.textes ?? [];
  const texteNote = { caption: textes.join("\n"), hookText: textes[0] ?? l.titre ?? "" };
  let pertinence: { score: number; reason: string };
  let notesApps: { slug: string; pertinence: number; raison: string }[] | null = null;
  if (appsMulti) {
    const notees = await noterApplicationsLivraison(supabase, appsMulti, texteNote);
    if ("erreur" in notees) return json({ ok: false, error: notees.erreur }, 409);
    notesApps = notees.notes;
    const porte = notesApps.reduce((m, n) => (n.pertinence > m.pertinence ? n : m));
    pertinence = {
      score: porte.pertinence,
      reason: notesApps.map((n) => `${n.slug} (${n.pertinence}) : ${n.raison}`).join(" · "),
    };
  } else {
    const clePrompt = appLabel ? `pertinence_${appLabel.slug}` : "pertinence";
    const instructions = await chargerPrompt(supabase, clePrompt);
    if (appLabel && !instructions) return json({ ok: false, error: `prompt ${clePrompt} manquant` }, 409);
    pertinence = await scoreRelevance({ ...texteNote, instructions });
  }
  const scoring = await lireScoring(supabase);
  // PAS de `pisteSource` ici, volontairement : une livraison de pod n'a pas de
  // compte de référence dont on aurait la piste. Le terme reste donc inactif et
  // la note garde exactement la forme d'avant la migration 0264.
  //
  // Conséquence assumée : 0265 baisse `elo_seuil_import` de 55 à 54 pour
  // compenser le déplacement de distribution côté import classique. Les pods
  // avec source subissent la baisse sans la compensation, donc passent un
  // point plus facilement. Marginal et dans le sens permissif ; si ça devenait
  // gênant, la correction est de résoudre leur compte de référence, pas de
  // rétablir le seuil (ça casserait l'import classique).
  const eloDe = (score: number) =>
    eloParLangue({
      pertinence: score,
      vues: l.source_vues,
      langue: l.langue_source,
      langueSource: l.langue_source,
      prior: scoring.prior,
      k: scoring.k,
      poidsVues: scoring.poidsVues,
      vuesPlafond: scoring.vuesPlafond,
    });
  const elo = eloDe(pertinence.score);
  const note = Math.round(elo * 100) / 100;
  // Original en images finies (pas de post source, donc pas de vues) : rang
  // fixe, comme les originaux traduisibles. La note seule l'écarterait toujours.
  const original = !l.source_url;
  const tier = tierForce ?? (original ? TIER_ORIGINAL : tierImport(elo, scoring.eloSeuil));
  // Plusieurs applications : le rang de CHACUNE depuis SA note. La livraison
  // prend la meilleure (celle de la porte, ci-dessus) ; une application sous
  // le seuil ne sert pas ce contenu, et la livraison n'est écartée que si
  // aucune ne passe.
  const rangsApps = notesApps
    ? rangsApplicationsLivraison(notesApps.map((n) => ({ ...n, elo: eloDe(n.pertinence) })), {
      tierForce,
      original,
      seuil: scoring.eloSeuil,
    })
    : null;
  const maintenant = new Date().toISOString();
  if (!tier) {
    await supabase
      .from("pod_livraisons")
      .update({
        statut: "ecartee_note",
        note_import: note,
        motif: rangsApps
          ? rangsApps.rangs
            .map((r) => `${r.slug} : note ${r.note} < ${scoring.eloSeuil} (pertinence ${r.pertinence} : ${r.raison})`)
            .join(" · ")
          : `note ${note} < ${scoring.eloSeuil} (pertinence ${pertinence.score} : ${pertinence.reason})`,
        decide_par: userId,
        decide_le: maintenant,
      })
      .eq("id", id);
    return json({ ok: true, statut: "ecartee_note", note });
  }

  const decks = l.decks as Record<string, { hashtags: string; slides: { position: number; media_id: string; position_sophia: boolean }[] }>;
  const deckSource = decks[l.langue_source];
  // Une légende par langue, toutes en même temps : à la suite, 7 langues
  // dépassaient le temps d'une fonction (« Failed to send a request »).
  // Avant de créer le contenu : une fonction coupée ne laisse pas de contenu sans decks.
  const hashtags: Record<string, string> = Object.fromEntries(
    await Promise.all(
      Object.entries(decks).map(async ([langue, d]) => [langue, await legendeLocale(textes, l.titre, langue, d.hashtags ?? "")] as const),
    ),
  );
  // Une déclinaison arrive avec le lien TikTok de son remake parent. Ce lien est déjà
  // celui du parent, et deux contenus ne peuvent pas porter le même
  // (contenus_source_url_uidx) : la validation échouait (4 déclinaisons de tracey
  // bloquées du 2 au 6/12). La déclinaison laisse le lien à son parent, qui garde
  // la trace du post d'origine ; sa famille vient de `parent_contenu_id`.
  const lienDejaPris = l.type_bleo === "declinaison" && l.source_url
    ? Boolean((await supabase.from("contenus").select("id").eq("source_url", l.source_url).limit(1)).data?.length)
    : false;
  const { data: contenu, error: cErr } = await supabase
    .from("contenus")
    .insert({
      titre: (l.titre ?? textes[0] ?? "Pod").slice(0, 160),
      source_url: lienDejaPris ? null : l.source_url,
      langue_source: l.langue_source,
      musique_url: l.musique_url,
      musique_titre: l.musique_titre,
      musique_plateforme: l.musique_url ? "tiktok" : null,
      vues_source: l.source_vues,
      pertinence_score: Math.round(pertinence.score),
      pertinence_raison: pertinence.reason,
      statut: "valide",
      import_statut: "done",
      // Visuels figés : la résolution d'images de l'assignation n'y touche pas.
      structure_slides: deckSource.slides.map((s) => ({
        position: s.position,
        media_id: s.media_id,
        pinned: true,
        raw_url: null,
        reference_url: null,
      })),
      // Hors Sophia : aucun rang Sophia (D / 0, comme un import « hors
      // Sophia ») ; le rang calculé va à l'application du label (à chacune).
      tier: appsLabel ? "D" : tier,
      passages_prevus: appsLabel ? 0 : passagesPourTier(tier),
      tier_cycle: 0,
      tier_maj_at: maintenant,
      tier_rapport: {
        origine: original ? "pod_original" : "pod",
        pod: l.pod,
        elo: note,
        seuil: scoring.eloSeuil,
        tier,
        force: Boolean(tierForce),
        passages: passagesPourTier(tier),
        ...(appLabel ? { hors_sophia: true, application: appLabel.slug } : {}),
        ...(rangsApps ? { hors_sophia: true, ...rapportApplicationsLivraison(rangsApps.rangs, sansDeck) } : {}),
      },
      livre: true,
      pod: l.pod,
    })
    .select("id")
    .single();
  if (cErr || !contenu) throw new Error(`contenu : ${messageErreur(cErr)}`);

  try {
    const { error: lErr } = await supabase.from("contenu_labels").insert({ contenu_id: contenu.id, label_id: pod.label_id });
    if (lErr) throw lErr;
    const lignes = Object.entries(decks).map(([langue, d]) => ({
      contenu_id: contenu.id,
      langue,
      slides: d.slides.map((s) => ({
        position: s.position,
        media_id: s.media_id,
        texte_overlay: "",
        position_sophia: Boolean(s.position_sophia),
      })),
      hashtags: hashtags[langue] || null,
      nb_passages: 0,
      // Toutes les lignes portent `score` : dans un insert groupé, une clé
      // absente d'une ligne part en null (et non au défaut de la colonne).
      score: eloParLangue({
        pertinence: pertinence.score,
        vues: l.source_vues,
        langue,
        langueSource: l.langue_source,
        prior: scoring.prior,
        k: scoring.k,
        poidsVues: scoring.poidsVues,
        vuesPlafond: scoring.vuesPlafond,
      }),
      score_maj_at: maintenant,
    }));
    const { error: clErr } = await supabase.from("contenu_langues").insert(lignes);
    if (clErr) throw clErr;
    const medias = Object.values(decks).flatMap((d) => d.slides.map((s) => s.media_id));
    const { error: mErr } = await supabase.from("media_library").update({ contenu_id: contenu.id }).in("id", medias);
    if (mErr) throw mErr;
    // Variantes par application fournies par le pod (0276) : decks prêts,
    // réserve et rang de chaque application.
    if (rangsApps) {
      // Plusieurs applications : chacune SA variante, avec SA pertinence et
      // SON rang, comme l'application seule d'un label hors Sophia ; une
      // application sous le seuil est notée non éligible, sans deck ni rang.
      for (const r of rangsApps.rangs) {
        if (r.tier) {
          await ecrireDecksApplications(
            supabase,
            contenu.id,
            { id: l.id, decks_applications: { [r.slug]: l.decks_applications[r.slug] } },
            { tierForce, pertinenceScore: r.pertinence, pod: l.pod, tierApp: r.tier },
          );
        } else {
          const app = appsMulti!.find((a) => a.slug === r.slug)!;
          await ecarterApplicationLivraison(supabase, contenu.id, app.id, r, { pod: l.pod, seuil: scoring.eloSeuil });
        }
      }
    } else {
      await ecrireDecksApplications(supabase, contenu.id, l, {
        tierForce,
        pertinenceScore: pertinence.score,
        pod: l.pod,
        tierApp: appLabel ? tier : null,
      });
    }
  } catch (e) {
    // Pas de contenu à moitié créé : il sortirait au tirage sans ses decks.
    await supabase.from("contenus").delete().eq("id", contenu.id);
    throw e;
  }

  const { data: decidee } = await supabase
    .from("pod_livraisons")
    .update({ statut: "validee", contenu_id: contenu.id, note_import: note, tier, decide_par: userId, decide_le: maintenant, motif: null })
    .eq("id", id)
    .eq("statut", "a_valider")
    .select("id");
  if (!decidee?.length) return await defaireApresDecision(supabase, contenu.id);
  // BLEO (0653) : une déclinaison livrée rejoint la famille de son parent dès la
  // validation, comme un original déclaré (sinon le rattachement de la nuit).
  const rattachement = l.type_bleo === "declinaison" && l.parent_contenu_id
    ? await rattacherDeclinaison(supabase, contenu.id, l.parent_contenu_id)
    : null;
  return json({
    ok: true,
    statut: "validee",
    contenu_id: contenu.id,
    tier,
    note,
    ...(rangsApps ? rapportApplicationsLivraison(rangsApps.rangs, sansDeck) : {}),
    ...(rattachement ? { bleo_rattachement: rattachement } : {}),
  });
}

/**
 * Label multi-applications : la pertinence de la livraison pour CHAQUE
 * application, notée avec SON prompt (`pertinence_<slug>`), jamais celui de
 * Sophia ni celui d'une autre. Un prompt manquant bloque la validation, comme
 * pour l'application seule d'un label hors Sophia.
 */
async function noterApplicationsLivraison(
  supabase: Supabase,
  apps: AppDuLabel[],
  texte: { caption: string; hookText: string },
): Promise<{ erreur: string } | { notes: { slug: string; pertinence: number; raison: string }[] }> {
  const cles = apps.map((a) => `pertinence_${a.slug}`);
  const prompts = await Promise.all(cles.map((cle) => chargerPrompt(supabase, cle)));
  const manquant = cles.find((_, i) => !prompts[i]);
  if (manquant) return { erreur: `prompt ${manquant} manquant` };
  const notes = await Promise.all(apps.map((_, i) => scoreRelevance({ ...texte, instructions: prompts[i] })));
  return { notes: apps.map((a, i) => ({ slug: a.slug, pertinence: notes[i].score, raison: notes[i].reason })) };
}

async function rejeter(supabase: Supabase, id: string, userId: string | null, motif: string | null) {
  const { data, error } = await supabase
    .from("pod_livraisons")
    .update({ statut: "rejetee", motif, decide_par: userId, decide_le: new Date().toISOString() })
    .eq("id", id)
    .eq("statut", "a_valider")
    .select("id");
  if (error) throw error;
  if (!data?.length) return json({ ok: false, error: "livraison introuvable ou déjà décidée" }, 409);
  return json({ ok: true, statut: "rejetee" });
}

// deno-lint-ignore no-explicit-any
async function validerLangues(supabase: Supabase, l: any, userId: string | null) {
  if (!l.contenu_id) return json({ ok: false, error: "contenu d'origine introuvable" }, 409);
  // Label hors Sophia de plusieurs applications (24/11) : les nouvelles langues
  // ne vont qu'aux applications que le post sert déjà, avec LEUR pertinence.
  const multi = await applicationsServiesDuPost(supabase, l);
  const decks = l.decks as Record<string, { hashtags: string; slides: { position: number; media_id: string; position_sophia: boolean }[] }>;
  const textes: string[] = l.transcription?.textes ?? [];
  // Une légende par langue, toutes en même temps : à la suite, 7 langues
  // dépassaient le temps d'une fonction (« Failed to send a request »).
  const hashtags: Record<string, string> = Object.fromEntries(
    await Promise.all(
      Object.entries(decks).map(async ([langue, d]) => [langue, await legendeLocale(textes, l.titre, langue, d.hashtags ?? "")] as const),
    ),
  );
  const lignes = Object.entries(decks).map(([langue, d]) => ({
    contenu_id: l.contenu_id,
    langue,
    slides: d.slides.map((s) => ({
      position: s.position,
      media_id: s.media_id,
      texte_overlay: "",
      position_sophia: Boolean(s.position_sophia),
    })),
    hashtags: hashtags[langue] || null,
  }));
  // Une langue déjà présente est remplacée (nouvelle version), sans toucher à
  // son compteur de passages. (Vide : livraison qui n'apporte que des decks
  // d'application.)
  if (lignes.length) {
    const { error } = await supabase.from("contenu_langues").upsert(lignes, { onConflict: "contenu_id,langue" });
    if (error) throw new Error(`langues : ${messageErreur(error)}`);
    const medias = Object.values(decks).flatMap((d) => d.slides.map((s) => s.media_id));
    await supabase.from("media_library").update({ contenu_id: l.contenu_id }).in("id", medias);
  }
  const { data: contenu } = await supabase.from("contenus").select("pertinence_score").eq("id", l.contenu_id).maybeSingle();
  let applications: string[];
  if (multi) {
    applications = [];
    for (const { slug, score } of multi.servies) {
      applications.push(
        ...(await ecrireDecksApplications(
          supabase,
          l.contenu_id,
          { id: l.id, decks_applications: { [slug]: l.decks_applications[slug] } },
          { tierForce: null, pertinenceScore: score ?? contenu?.pertinence_score ?? null, pod: l.pod },
        )),
      );
    }
  } else {
    applications = await ecrireDecksApplications(supabase, l.contenu_id, l, {
      tierForce: null,
      pertinenceScore: contenu?.pertinence_score ?? null,
      pod: l.pod,
    });
  }
  const { data: decidee } = await supabase
    .from("pod_livraisons")
    .update({ statut: "validee", decide_par: userId, decide_le: new Date().toISOString(), motif: null })
    .eq("id", l.id)
    .eq("statut", "a_valider")
    .select("id");
  // Décidée pendant la validation : les langues sont déjà dans le contenu (rien
  // à défaire sans toucher au contenu en ligne), on le dit.
  if (!decidee?.length) return json({ ok: false, error: "livraison décidée pendant la validation (langues déjà ajoutées)" }, 409);
  return json({
    ok: true,
    statut: "validee",
    contenu_id: l.contenu_id,
    langues: Object.keys(decks),
    applications,
    ...(multi?.ignorees.length ? { applications_ignorees: multi.ignorees } : {}),
  });
}

/**
 * Livraison « langues » d'un label hors Sophia de plusieurs applications : les
 * applications que le post sert déjà (ligne `contenu_pertinences` éligible),
 * avec leur pertinence, et celles dont la variante n'est pas servie. `null` :
 * tout autre label (une seule variante livrée, ou label qui sert Sophia), le
 * chemin d'avant, à l'identique.
 */
// deno-lint-ignore no-explicit-any
async function applicationsServiesDuPost(supabase: Supabase, l: any): Promise<ReturnType<typeof applicationsDesLanguesLivrees> | null> {
  const decksApps = (l.decks_applications ?? {}) as DecksApplicationsLivres;
  const slugs = Object.keys(decksApps).filter((s) => Object.keys(decksApps[s] ?? {}).length > 0);
  if (slugs.length < 2) return null;
  const { data: pod } = await supabase.from("pods").select("label_id").eq("slug", l.pod).maybeSingle();
  const appsLabel = await applicationsHorsSophiaDuPod(supabase, pod?.label_id ?? null);
  if (!appsLabel || appsLabel.length < 2) return null;
  const { data: apps, error } = await supabase.from("applications").select("id, slug").in("slug", slugs);
  if (error) throw new Error(`applications : ${messageErreur(error)}`);
  const slugParId = new Map(((apps ?? []) as AppDuLabel[]).map((a) => [a.id, a.slug]));
  const { data: lignes, error: pErr } = slugParId.size
    ? await supabase
      .from("contenu_pertinences")
      .select("application_id, eligible, score")
      .eq("contenu_id", l.contenu_id)
      .in("application_id", [...slugParId.keys()])
    : { data: [], error: null };
  if (pErr) throw new Error(`contenu_pertinences : ${messageErreur(pErr)}`);
  const pertinences = new Map(
    ((lignes ?? []) as { application_id: string; eligible: boolean | null; score: number | null }[]).map((p) => [
      slugParId.get(p.application_id)!,
      { eligible: Boolean(p.eligible), score: p.score == null ? null : Number(p.score) },
    ]),
  );
  return applicationsDesLanguesLivrees(slugs, pertinences);
}

/**
 * État du pod pour son agent (jeton du pod, lecture seule) : la file, les
 * contenus en ligne avec leur rang et leurs vues, et les comptes qui portent
 * son label, par langue — de quoi décider quoi produire ensuite.
 */
async function etat(request: Request, supabase: Supabase, slug: string) {
  const jeton = request.headers.get("x-pod-jeton") ?? "";
  const { data: pod } = await supabase.from("pods").select("slug, label_id, actif, jeton_hash").eq("slug", slug).maybeSingle();
  if (!pod || !jeton || !pod.jeton_hash || (await sha256Hex(jeton)) !== pod.jeton_hash) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  const { data: livraisons } = await supabase
    .from("pod_livraisons")
    .select("id, type, source_id, titre, statut, motif, decks, tier, note_import, contenu_id, created_at, decide_le")
    .eq("pod", slug)
    .order("created_at", { ascending: false })
    .limit(200);
  const contenuIds = [...new Set((livraisons ?? []).map((l: { contenu_id: string | null }) => l.contenu_id).filter(Boolean))];
  const { data: perfs } = contenuIds.length
    ? await supabase
        .from("contenu_tier_etat")
        .select("contenu_id, tier, passages_prevus, publies, en_vol, restants, moyenne_vues, max_vues, mesures")
        .in("contenu_id", contenuIds)
    : { data: [] };
  const { data: comptes } = await supabase
    .from("compte_labels")
    .select("comptes(langue)")
    .eq("label_id", pod.label_id);
  const parLangue: Record<string, number> = {};
  for (const c of comptes ?? []) {
    // deno-lint-ignore no-explicit-any
    const langue = (c as any).comptes?.langue ?? "?";
    parLangue[langue] = (parLangue[langue] ?? 0) + 1;
  }
  // Ce que vaut chaque contenu chez nous, à audience égale (r par passage mûr) :
  // de quoi couper tôt un original qui flop et décliner celui qui marche.
  const chezNous = contenuIds.length ? await statsPassages(supabase, contenuIds as string[]) : new Map();
  return json({
    ok: true,
    pod: { slug: pod.slug, actif: pod.actif },
    comptes_du_label_par_langue: parLangue,
    // deno-lint-ignore no-explicit-any
    livraisons: (livraisons ?? []).map((l: any) => ({ ...l, decks: undefined, langues: Object.keys(l.decks ?? {}) })),
    // deno-lint-ignore no-explicit-any
    perfs: (perfs ?? []).map((p: any) => ({ ...p, chez_nous: chezNous.get(p.contenu_id) ?? null })),
  });
}

// ---------------------------------------------------------------------------
// Originaux traduisibles
// ---------------------------------------------------------------------------

/** Les images doivent être propres (sans texte), dans la banque du label. */
async function verifierImagesDuLabel(supabase: Supabase, labelId: string, ids: string[]): Promise<string[]> {
  const { data: medias } = await supabase
    .from("media_library")
    .select("id, storage_path, texte_restant")
    .in("id", ids);
  const { data: liens } = await supabase
    .from("media_labels")
    .select("media_id")
    .eq("label_id", labelId)
    .in("media_id", ids);
  const duLabel = new Set((liens ?? []).map((l: { media_id: string }) => l.media_id));
  const parId = new Map((medias ?? []).map((m: { id: string }) => [m.id, m]));
  const erreurs: string[] = [];
  for (const id of ids) {
    const m = parId.get(id) as { storage_path: string; texte_restant: boolean } | undefined;
    if (!m) erreurs.push(`${id} : image introuvable`);
    else if (!String(m.storage_path).startsWith("propre/") || m.texte_restant) erreurs.push(`${id} : image pas propre`);
    else if (!duLabel.has(id)) erreurs.push(`${id} : hors de la banque du label`);
  }
  return erreurs;
}

/** Les règles de répétition des podz (`reglages.bleo.podz.repetition`, 0671). */
async function reglesRepetition(supabase: Supabase): Promise<ReglesRepetition> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "bleo").maybeSingle();
  return lireReglesRepetition(data?.valeur?.podz?.repetition);
}

/** Images livrées par ce podz depuis `jours` jours (livraisons non rejetées), hors `sauf`. */
async function imagesRecentesDuPod(supabase: Supabase, slug: string, jours: number, sauf?: string): Promise<Set<string>> {
  if (jours <= 0) return new Set();
  const depuis = new Date(Date.now() - jours * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from("pod_livraisons")
    .select("source_id, decks")
    .eq("pod", slug)
    .neq("statut", "rejetee")
    .gte("depose_le", depuis)
    .limit(2000);
  if (error) throw new Error(`images récentes : ${messageErreur(error)}`);
  const ids = new Set<string>();
  for (const l of (data ?? []) as Array<{ source_id: string; decks: unknown }>) {
    if (sauf && l.source_id === sauf) continue;
    for (const id of imagesDesDecks(l.decks)) ids.add(id);
  }
  return ids;
}

/**
 * 0671 (12/11) : refuse un original qui reprend une image livrée par le podz
 * depuis `imagesJours` jours, ou un son déjà sur `musiqueMax` de ses
 * `musiqueFenetre` dernières livraisons. `null` : rien à redire.
 */
async function refusRepetition(
  supabase: Supabase,
  slug: string,
  sourceId: string,
  mediaIds: string[],
  musique: { url: unknown; titre: unknown },
): Promise<{ code: string; message: string } | null> {
  const regles = await reglesRepetition(supabase);
  const recentes = await imagesRecentesDuPod(supabase, slug, regles.imagesJours, sourceId);
  const reprises = [...new Set(mediaIds)].filter((id) => recentes.has(id));
  if (reprises.length) {
    return {
      code: "images_recentes",
      message: `${reprises.length} image(s) déjà livrée(s) depuis ${regles.imagesJours} jours (${reprises.map((id) => id.slice(0, 8)).join(", ")}) : prends-en d'autres dans la banque (npm run images)`,
    };
  }
  const cle = cleMusique(musique.url, musique.titre);
  if (cle) {
    const { data, error } = await supabase
      .from("pod_livraisons")
      .select("source_id, musique_url, musique_titre")
      .eq("pod", slug)
      .neq("statut", "rejetee")
      .order("depose_le", { ascending: false })
      .limit(regles.musiqueFenetre + 1);
    if (error) throw new Error(`sons récents : ${messageErreur(error)}`);
    const lignes = (data ?? []) as Array<{ source_id: string; musique_url: string | null; musique_titre: string | null }>;
    const fenetre = lignes.filter((l) => l.source_id !== sourceId).slice(0, regles.musiqueFenetre);
    const n = compterMemeMusique(cle, fenetre);
    if (n >= regles.musiqueMax) {
      return {
        code: "musique_repetee",
        message: `ce son est déjà sur ${n} de tes ${fenetre.length} dernières livraisons (au plus ${regles.musiqueMax - 1}) : prends un autre son qui marche en ce moment`,
      };
    }
  }
  return null;
}

async function deposerOriginal(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  if (!pod.actif) return json({ ok: false, error: "pod en pause" }, 409);
  if (!pod.label_id) return json({ ok: false, error: "le pod n'a pas de label" }, 409);
  // Label qui sert Sophia : une slide Sophia, servie telle quelle dans la
  // langue source. Sinon (pod 12) : aucune, l'OS place l'appli de chaque compte.
  const sophia = await labelSertSophia(supabase, pod.label_id);

  const sourceId = String(body.source_id ?? "");
  if (!/^[a-z0-9][a-z0-9_-]{2,60}$/i.test(sourceId)) return json({ ok: false, error: "source_id requis (a-z0-9_-)" }, 400);
  const slides = (Array.isArray(body.slides) ? body.slides : []) as SlideOriginale[];
  const erreurs = verifierOriginal(slides, { sophia });
  if (!erreurs.length) erreurs.push(...(await verifierImagesDuLabel(supabase, pod.label_id, slides.map((s) => s.media_id))));
  if (erreurs.length) return json({ ok: false, error: erreurs.join(" · ") }, 400);
  const repetition = await refusRepetition(
    supabase,
    pod.slug,
    sourceId,
    slides.map((s) => s.media_id),
    { url: body.musique_url, titre: body.musique_titre },
  );
  if (repetition) return json({ ok: false, code: repetition.code, error: `${repetition.code} : ${repetition.message}` }, 409);

  const { data: existante } = await supabase
    .from("pod_livraisons")
    .select("id, statut")
    .eq("pod", pod.slug)
    .eq("source_id", sourceId)
    .maybeSingle();
  if (existante && existante.statut !== "a_valider") {
    return json({ ok: false, error: `livraison déjà ${existante.statut}` }, 409);
  }

  // BLEO (L4) : un dépôt déclaré (`type_bleo`) est jugé sur la boîte, sans
  // preuve. Sans déclaration : le chemin d'avant, refusé en voie 1 une fois
  // `bleo.podz.type_obligatoire` vrai (bascule des podz).
  const declaration = lireDeclarationBleo(body);
  if ("erreur" in declaration) return json({ ok: false, code: "declaration_invalide", error: declaration.erreur }, 400);
  // 0986 : un remake déclare le post prouvé du compte modèle qu'il refait (`remake_de`).
  const remakeDe = lireRemakeDe(body, declaration.typeBleo);
  if (remakeDe !== null && typeof remakeDe === "object") {
    return json({ ok: false, code: "declaration_invalide", error: remakeDe.erreur }, 400);
  }
  const remake = remakeDe ? await remakeDeclare(supabase, pod.slug, remakeDe, existante?.id ?? null) : null;
  if (remake && "code" in remake) return json({ ok: false, code: remake.code, error: `${remake.code} : ${remake.message}` }, remake.statut);
  let bleo: Record<string, unknown> | null = null;
  let preuve: Record<string, unknown> | null = null;
  if (declaration.typeBleo) {
    const jugement = await jugerDepotBleo(supabase, pod, declaration, accrocheDuDeck(slides), existante?.id ?? null);
    if (!jugement.ok && remake && (jugement.code === "remakes_a_faire" || jugement.code === "quota_full_tests")) {
      // Un remake passe avant les full tests : le quota du jour ne le retient pas.
      bleo = { type_bleo: "full_test", parent_contenu_id: null, famille_id: null, generation: 0, remake: true };
    } else if (!jugement.ok) {
      // Son accroche ou son thème est déjà dans le label : le post sort de la liste à refaire.
      if (remake && (jugement.code === "accroche_existante" || jugement.code === "theme_gagnant")) {
        await ecarterPostModele(supabase, pod.slug, remake.tiktok_id, `${jugement.code} : ${jugement.message}`);
      }
      return json({ ok: false, code: jugement.code, error: `${jugement.code} : ${jugement.message}` }, 409);
    } else {
      bleo = jugement.bleo;
    }
  } else {
    if (await typeBleoObligatoire(supabase, pod.label_id)) {
      return json({
        ok: false,
        code: "type_bleo_requis",
        error: "type_bleo_requis : déclarer type_bleo (« full_test » ou « declinaison », avec parent_contenu_id) — voir npm run boite",
      }, 400);
    }
    if (PODS_AVEC_PREUVE.has(pod.slug)) {
      const p = await preuveVerifiee(supabase, pod.label_id, body.preuve);
      if ("erreur" in p) return json({ ok: false, error: p.erreur }, 400);
      preuve = p.preuve;
    }
  }

  const { data: medias } = await supabase.from("media_library").select("id, url").in("id", slides.map((s) => s.media_id));
  const urls = new Map((medias ?? []).map((m: { id: string; url: string }) => [m.id, m.url]));
  const langue = String(body.langue_source ?? "en");
  const titre = String(body.titre ?? "").trim();
  const deck = [...slides]
    .sort((a, b) => a.position - b.position)
    .map((s) => {
      const sophia = String(s.texte_sophia ?? "").trim();
      return {
        position: Number(s.position),
        media_id: s.media_id,
        url: urls.get(s.media_id) ?? null,
        texte_overlay: String(s.texte_overlay).trim(),
        texte_sophia: sophia || null,
        // Label hors Sophia : la slide de l'appli marquée par le podz (l'OS y écrit sa pub).
        slide_app: s.slide_app === true,
        position_sophia: Boolean(sophia) || s.slide_app === true,
        reference_url: String(s.reference_url),
      };
    });
  const ligne = {
    pod: pod.slug,
    type: "original",
    source_id: sourceId,
    source_url: null,
    source_vues: null,
    titre: titre.slice(0, 160) || deck[0].texte_overlay.slice(0, 160),
    langue_source: langue,
    musique_url: body.musique_url ? String(body.musique_url) : null,
    musique_titre: body.musique_titre ? String(body.musique_titre) : null,
    decks: { [langue]: { hashtags: titre, slides: deck } },
    transcription: {
      textes: deck.map((s) => s.texte_overlay),
      legende: titre,
      inspirations: Array.isArray(body.inspirations) ? body.inspirations.map(String).slice(0, 20) : [],
      ...(preuve ? { preuve } : {}),
      ...(bleo ? { bleo } : {}),
      // 0986 : le post du compte modèle refait (compté au compteur de la page Podz).
      ...(remake ? { remake_de: remake } : {}),
    },
    statut: "a_valider",
    depose_le: new Date().toISOString(),
    auto_erreur: null,
    type_bleo: declaration.typeBleo,
    parent_contenu_id: declaration.parentContenuId,
  };
  const { data: l, error } = await supabase
    .from("pod_livraisons")
    .upsert(ligne, { onConflict: "pod,source_id" })
    .select("id")
    .single();
  if (error || !l) throw new Error(`livraison : ${messageErreur(error)}`);
  return json({
    ok: true,
    id: l.id,
    type: "original",
    ...(preuve ? { preuve } : {}),
    ...(bleo ? { bleo } : {}),
    ...(remake ? { remake_de: remake } : {}),
  });
}

type RemakeDeclare = { tiktok_id: string; url: string; compte: string; vues: number; publie_le: string | null };

/**
 * 0986 : le post qu'un remake de la voie 1 déclare refaire : un post prouvé d'un compte modèle du
 * podz (au moins le palier de vues le plus bas, 3 k depuis 1016), ni déjà refait, ni déjà dans le
 * label, ni écarté (`podz_remake_valide`).
 */
async function remakeDeclare(
  supabase: Supabase,
  pod: string,
  tiktokId: string,
  remplacee: string | null,
): Promise<RemakeDeclare | { code: string; message: string; statut: number }> {
  const { data, error } = await supabase.rpc("podz_remake_valide", { p_pod: pod, p_ref: tiktokId, p_livraison: remplacee });
  if (error) throw new Error(`podz_remake_valide : ${messageErreur(error)}`);
  if (!data) {
    return {
      code: "remake_inconnu",
      message: "ce post n'est pas un post à refaire d'un compte modèle du podz (pas assez de vues, ou pas un de ses comptes modèles) : prends-le dans npm run boite, « Posts prouvés à refaire »",
      statut: 400,
    };
  }
  const deja = data.deja ? String(data.deja) : null;
  if (deja) {
    const pourquoi = deja === "refait"
      ? "le podz l'a déjà refait (une livraison à valider ou validée)"
      : deja === "dans_label"
      ? "il est déjà dans le label (importé) : il est déjà reposté"
      : `il a été écarté (${String(data.ecarte ?? "")})`;
    return { code: "remake_deja_fait", message: `${pourquoi} : prends le post suivant de npm run boite`, statut: 409 };
  }
  return {
    tiktok_id: String(data.tiktok_id),
    url: String(data.url),
    compte: String(data.compte),
    vues: Number(data.vues),
    publie_le: data.publie_le ? String(data.publie_le) : null,
  };
}

/** 0986 : un post du compte modèle qui ne sera pas refait (son remake est refusé par le guichet). */
async function ecarterPostModele(supabase: Supabase, pod: string, tiktokId: string, raison: string) {
  const { error } = await supabase
    .from("podz_posts_modeles")
    .update({ ecarte: raison.slice(0, 300) })
    .eq("pod", pod)
    .eq("tiktok_id", tiktokId);
  if (error) console.warn(`podz_posts_modeles ${pod}/${tiktokId} non écarté : ${messageErreur(error)}`);
}

/**
 * Vrai quand la voie 1 doit déclarer `type_bleo` (`reglages.bleo.podz.type_obligatoire`).
 * `voie` n'est plus une colonne tenue à la main : c'est la colonne calculée
 * `voie(labels)` (0650), tirée de la vue `labels_100_podz`.
 */
async function typeBleoObligatoire(supabase: Supabase, labelId: string): Promise<boolean> {
  const [{ data: reglage }, { data: label }] = await Promise.all([
    supabase.from("reglages").select("valeur").eq("cle", "bleo").maybeSingle(),
    supabase.from("labels").select("voie").eq("id", labelId).maybeSingle(),
  ]);
  return reglage?.valeur?.podz?.type_obligatoire === true && Number(label?.voie) === 1;
}

/**
 * Juge un dépôt BLEO : les règles de la boîte en base (`bleo_verifier_depot`,
 * 0615 : famille gagnante et ouverte, génération, quota du parent, accroche
 * identique en génération 1 et reformulée en génération 2, accroche déjà dans
 * le label), puis, pour un full test, les accroches des livraisons en attente
 * des podz du label (D15). `accroche` : la première slide d'un original, le
 * titre d'un livré (0653).
 */
async function jugerDepotBleo(
  supabase: Supabase,
  pod: { slug: string; label_id: string | null },
  declaration: { typeBleo: string | null; parentContenuId: string | null },
  accroche: string | null,
  remplacee: string | null,
): Promise<{ ok: true; bleo: Record<string, unknown> } | { ok: false; code: string; message: string }> {
  const { data: verdict, error } = await supabase.rpc("bleo_verifier_depot", {
    p_label_id: pod.label_id,
    p_type_bleo: declaration.typeBleo,
    p_parent_contenu_id: declaration.parentContenuId,
    p_accroche_norm: accroche,
    p_livraison: remplacee,
  });
  if (error) throw new Error(`bleo_verifier_depot : ${messageErreur(error)}`);
  if (!verdict?.ok) return { ok: false, code: String(verdict?.code ?? "refus"), message: String(verdict?.message ?? "refusé") };
  if (declaration.typeBleo === "full_test" && accroche) {
    const { data: podsDuLabel } = await supabase.from("pods").select("slug").eq("label_id", pod.label_id);
    const slugs = (podsDuLabel ?? []).map((p: { slug: string }) => p.slug);
    const { data: attente } = await supabase
      .from("pod_livraisons")
      .select("id, pod, langue_source, decks, titre")
      .in("type", ["original", "nouveau"])
      .eq("statut", "a_valider")
      .in("pod", slugs.length ? slugs : [pod.slug])
      .limit(500);
    const deja = accrochesEnAttente(attente ?? [], remplacee).get(accroche);
    if (deja) {
      return {
        ok: false,
        code: "accroche_existante",
        message: `cette accroche attend déjà la validation (livraison ${deja.slice(0, 8)}) : pas de second full test`,
      };
    }
  }
  return {
    ok: true,
    bleo: {
      type_bleo: declaration.typeBleo,
      parent_contenu_id: declaration.parentContenuId,
      famille_id: verdict.famille_id ?? null,
      generation: verdict.generation ?? 0,
      ...(verdict.accroche_attendue ? { accroche_attendue: verdict.accroche_attendue } : {}),
    },
  };
}

/**
 * Déclinaison validée : rattachée tout de suite à la famille de son parent
 * (même règle que A2 a, 0602), pour que le quota du parent et la boîte la
 * comptent avant la nuit. Jamais bloquant : A2 la rattache à 5 h 15 sinon.
 */
async function rattacherDeclinaison(supabase: Supabase, contenuId: string, parentId: string): Promise<string | null> {
  try {
    const { data: parent } = await supabase
      .from("contenus")
      .select("id, famille_id, generation")
      .eq("id", parentId)
      .maybeSingle();
    if (!parent?.famille_id) return "parent sans famille : rattachement à la nuit";
    const { data: famille } = await supabase.from("bleo_familles").select("verdict").eq("id", parent.famille_id).maybeSingle();
    const jugee = (famille?.verdict ?? "en_attente") !== "en_attente";
    const { error } = await supabase
      .from("contenus")
      .update({
        famille_id: parent.famille_id,
        generation: Math.min(Number(parent.generation ?? 0) + 1, 2),
        parent_bleo_id: parent.id,
        type_bleo: "declinaison",
        classe_defaut: "accroche_gagnante",
        etat_bleo: jugee ? "juge" : "a_juger",
        juge_le: jugee ? new Date().toISOString() : null,
        verdict: "en_attente",
      })
      .eq("id", contenuId)
      .is("famille_id", null);
    return error ? messageErreur(error) : null;
  } catch (e) {
    return messageErreur(e);
  }
}

/** 0986 : une ligne de `podz_remakes(pod)`. */
type LigneRemakes = {
  etat: "remakes" | "alerte" | "full_test" | "sans_modele";
  message: string;
  modeles: string[] | null;
  prouves: number;
  refaits: number;
  importes: number;
  ecartes: number;
  restants: number;
  restants_recents: number;
  restants_50k: number;
  jours_restants: number | null;
  besoin_par_jour: number | null;
  besoin_raison: string | null;
};

/**
 * Action `boite` (L4, P1) : la boîte du label du podz, dans l'ordre (le post
 * parent complet, D37), avec la jauge et le nombre de full tests du jour.
 * `par_jour` : celui de `pods/rythme.json` (sinon le rythme mesuré sur 7 jours).
 *
 * Voie 2 (0653, remakes) : une boîte vide ne fait pas une journée de full
 * tests, les remakes des posts neufs du compte modèle passent avant. Les full
 * tests du jour sont la part de la jauge, même boîte vide.
 *
 * Voie 2 (0655, lot 4) : `par_jour` est le rythme calculé sur les comptes du
 * label (`bleo_rythme_remakes`), pas celui de `pods/rythme.json` ; les
 * rattrapages du jour s'y ajoutent. Sans calcul (fonction absente), comme avant.
 *
 * 0986 (décision de Max du 6/12) : `remakes`, les posts prouvés du compte modèle
 * à refaire (les récents qui ont marché d'abord), qui passent avant les
 * déclinaisons et les full tests, avec l'alerte quand il en reste peu ; et
 * `besoin` : un podz d'originaux ne livre que sur un besoin (`par_jour` plafonné).
 */
async function boite(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  if (!pod.label_id) return json({ ok: false, error: "le pod n'a pas de label" }, 409);
  const declaration = await declarerLangues(supabase, pod.slug, body.langues);
  if (declaration) return json({ ok: false, code: "langues_invalides", error: declaration }, 400);
  const limite = Math.max(1, Math.min(Number(body.limite ?? 30) || 30, 100));
  const jour = aujourdhuiParis();
  const [
    { data: lignes, error },
    { data: jauge },
    { data: reglage },
    { data: deposes },
    { data: label },
    { data: langues },
    { data: rattrapage },
    { count: rattrapagesDeposes },
    { data: rythmes },
    { data: remakesLignes },
    { data: suivants },
  ] = await Promise.all([
    supabase.rpc("bleo_boite_posts", { p_label_id: pod.label_id, p_limite: limite }),
    supabase.from("bleo_jauge").select("familles_en_boite, par_jour, semaines, part_full_test, full_tests_quota, quota_raison").eq("pod", pod.slug).maybeSingle(),
    supabase.from("reglages").select("valeur").eq("cle", "bleo").maybeSingle(),
    supabase
      .from("pod_livraisons")
      .select("type_bleo, remake:transcription->remake_de")
      .eq("pod", pod.slug)
      .in("type", ["original", "nouveau"])
      .gte("depose_le", debutJourParis(jour))
      .limit(100),
    supabase.from("labels").select("voie").eq("id", pod.label_id).maybeSingle(),
    supabase.rpc("pod_langues", { p_pod: pod.slug }),
    supabase.rpc("bleo_rattrapage_du_pod", { p_pod: pod.slug }),
    // Rattrapages déposés aujourd'hui : les livraisons « nouvelles langues ».
    supabase
      .from("pod_livraisons")
      .select("id", { count: "exact", head: true })
      .eq("pod", pod.slug)
      .eq("type", "langues")
      .gte("depose_le", debutJourParis(jour)),
    // 0655 : le rythme d'un podz de remakes (aucune ligne pour la voie 1).
    supabase.rpc("bleo_rythme_remakes", { p_pod: pod.slug }),
    // 0986 : les posts prouvés du compte modèle à refaire (les récents d'abord), l'alerte, et le
    // besoin d'un podz d'originaux. Sans la fonction (base pas à jour) : comme avant.
    supabase.rpc("podz_remakes", { p_pod: pod.slug }),
    supabase.rpc("podz_posts_prouves_restants", { p_pod: pod.slug, p_limite: 15 }),
  ]);
  if (error) throw new Error(`bleo_boite_posts : ${messageErreur(error)}`);
  const voie = Number(label?.voie) === 2 ? 2 : 1;
  const parts = (reglage?.valeur?.jauge?.parts ?? [0.1, 0.2, 0.3, 0.4]) as number[];
  const enBoite = Number(jauge?.familles_en_boite ?? 0);
  const part = jauge?.part_full_test != null
    ? Number(jauge.part_full_test)
    : enBoite === 0 ? (voie === 2 ? parts[parts.length - 1] : 1) : parts[1];
  const rythme = voie === 2 && Array.isArray(rythmes) && rythmes.length
    ? (rythmes[0] as Record<string, unknown> & { par_jour: number; rattrapage_du_jour: number })
    : null;
  const parJourDemande = Number(body.par_jour);
  const parJourBase = rythme
    ? Number(rythme.par_jour)
    : Number.isFinite(parJourDemande) && parJourDemande > 0 ? parJourDemande : Number(jauge?.par_jour ?? 0);
  // 0986 : un podz d'originaux ne livre que sur un besoin (un manque : son rythme ; plus
  // d'imports : un filet ; sinon rien). `besoin.par_jour` null : son rythme.
  const rm = Array.isArray(remakesLignes) && remakesLignes.length ? (remakesLignes[0] as LigneRemakes) : null;
  const besoin = rm && rm.besoin_raison != null
    ? { par_jour: rm.besoin_par_jour == null ? null : Number(rm.besoin_par_jour), raison: String(rm.besoin_raison) }
    : null;
  const parJour = besoin?.par_jour != null ? Math.min(parJourBase, besoin.par_jour) : parJourBase;
  const recentsJours = Number(reglage?.valeur?.podz?.remakes_d_abord?.recents_jours ?? 60);
  const remakes = rm
    ? {
      etat: rm.etat,
      message: rm.message,
      modeles: rm.modeles ?? [],
      prouves: rm.prouves,
      refaits: rm.refaits,
      importes: rm.importes,
      ecartes: rm.ecartes,
      restants: rm.restants,
      restants_recents: rm.restants_recents,
      restants_50k: rm.restants_50k,
      jours_restants: rm.jours_restants,
      // Les remakes passent avant les déclinaisons et les full tests : autant que le jour en permet.
      du_jour: Math.min(Number(rm.restants ?? 0), Math.max(0, Math.round(parJour))),
      suivants: (Array.isArray(suivants) ? suivants : []).map((x: Record<string, unknown>) => ({
        url: String(x.url),
        compte: String(x.compte),
        vues: Number(x.vues),
        publie_le: x.publie_le ? String(x.publie_le) : null,
        recent: x.publie_le ? Date.now() - Date.parse(String(x.publie_le)) <= recentsJours * 86_400_000 : false,
        legende: x.legende ? String(x.legende).slice(0, 160) : null,
      })),
    }
    : null;
  // 0986 : `remake`, les remakes déclarés (voie 1 : un full test avec `remake_de`) ; en voie 2, un
  // remake est une livraison sans type_bleo (`sans_type`).
  const aujourdhui = { full_test: 0, declinaison: 0, sans_type: 0, rattrapage: rattrapagesDeposes ?? 0, remake: 0 };
  // 0654 : les commandes de rattrapage passent d'abord ; 0655 : autant que le
  // rythme calculé en demande, en plus du jour (sinon au plus la moitié du jour).
  const commandes = (Array.isArray(rattrapage) ? rattrapage : []) as Array<{ en_attente?: boolean }>;
  const aFaire = commandes.filter((c) => !c.en_attente).length;
  const rattrapagesDuJour = Math.min(
    aFaire + aujourdhui.rattrapage,
    rythme ? Number(rythme.rattrapage_du_jour) : Math.ceil(parJour / 2),
  );
  for (const d of deposes ?? []) {
    const t = (d as { type_bleo: string | null }).type_bleo;
    if (t === "full_test" || t === "declinaison") aujourdhui[t] += 1;
    else aujourdhui.sans_type += 1;
    if ((d as { remake?: unknown }).remake) aujourdhui.remake += 1;
  }
  return json({
    ok: true,
    pod: pod.slug,
    jour,
    // 1 : originaux (ROUTINE.md §4) ; 2 : remakes (ROUTINE.md §5).
    voie,
    // Bascule des podz (ROUTINE.md) : vrai, la voie 1 suit la boîte ; faux, la routine d'avant.
    podz_bleo: reglage?.valeur?.podz?.type_obligatoire === true,
    jauge: {
      familles_en_boite: enBoite,
      semaines: jauge?.semaines ?? null,
      part_full_test: part,
      par_jour: parJour,
      // 0976 (BLEO V2) : un podz d'un label mixte a un quota de full tests par jour ;
      // le guichet refuse le full test de trop (quota_full_tests), boîte vide comprise.
      full_tests_du_jour: jauge?.full_tests_quota != null
        ? Math.min(Math.max(0, Math.round(parJour)), Number(jauge.full_tests_quota))
        : fullTestsDuJour(parJour, part, jour, voie === 1 && enBoite === 0),
      full_tests_quota: jauge?.full_tests_quota ?? null,
      quota_raison: jauge?.quota_raison ?? null,
    },
    // 0654 (remakes) : langues déclarées, comptes du label par langue, langues
    // à livrer ; et les commandes de rattrapage, dans l'ordre où les faire.
    langues: langues ?? null,
    rattrapage: { du_jour: rattrapagesDuJour, en_plus: rythme !== null, commandes },
    // 0655 (remakes) : d'où vient `par_jour` (consommation des comptes, stock du
    // compte le plus juste, tests de la file à juger) ; null : rythme.json.
    rythme,
    // 0986 : les posts prouvés du compte modèle à refaire, avant les déclinaisons et les full
    // tests (état : remakes, alerte, full_test, sans_modele) ; le besoin d'un podz d'originaux.
    remakes,
    besoin,
    deposes_aujourdhui: aujourdhui,
    boite: lignes ?? [],
  });
}

/**
 * 0654, 0781 : enregistre ce que l'atelier du podz sait produire
 * (`pods.langues_pretes`). Il ne réécrit plus `pods.langues` (les langues
 * ouvertes) : avant 0781, la langue ouverte la nuit par la soupape disparaissait
 * au premier `npm run boite` du matin. Une langue nouvelle dans l'atelier
 * s'ouvre par `podz_langue` (le même geste que la page Podz), aucune n'est
 * jamais fermée ici. Rend un message d'erreur, ou `null`.
 */
async function declarerLangues(supabase: Supabase, slug: string, brut: unknown): Promise<string | null> {
  const langues = lireLanguesDeclarees(brut);
  if (langues === null) return null;
  if ("erreur" in langues) return langues.erreur;
  const { data: actuel, error: lecture } = await supabase
    .from("pods")
    .select("langues, langues_pretes")
    .eq("slug", slug)
    .maybeSingle();
  // Migration 0781 pas encore appliquée (colonne absente) : on ne touche à rien,
  // plutôt que de réécrire `pods.langues` comme avant.
  if (lecture) {
    console.warn(`langues de ${slug} non enregistrées : ${messageErreur(lecture)}`);
    return null;
  }
  const effet = effetDeclaration(
    (actuel?.langues ?? null) as string[] | null,
    (actuel?.langues_pretes ?? null) as string[] | null,
    langues,
  );
  if (effet.premiere) {
    const { error } = await supabase.from("pods").update({ langues, langues_pretes: langues }).eq("slug", slug);
    return error ? `langues : ${messageErreur(error)}` : null;
  }
  if (effet.pretes) {
    const { error } = await supabase.from("pods").update({ langues_pretes: effet.pretes }).eq("slug", slug);
    if (error) return `langues : ${messageErreur(error)}`;
  }
  for (const langue of effet.aOuvrir) {
    const { error } = await supabase.rpc("podz_langue", {
      p_pod: slug,
      p_langue: langue,
      p_action: "ouvrir",
      p_par: "podz",
      p_raison: { atelier: true },
    });
    // Une langue déjà tenue par un autre podz du label : l'atelier la sait faire, elle ne s'ouvre pas ici.
    if (error) console.warn(`langue ${langue} de ${slug} non ouverte : ${messageErreur(error)}`);
  }
  return null;
}

/**
 * Action `langues` (0654) : déclare les langues du podz (facultatif) et rend
 * ses langues : déclarées, comptes actifs du label par langue, à livrer.
 */
async function languesDuPod(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) {
    // 1139 : l'agent des tribus lit les langues d'un podz, sans rien déclarer.
    const slug = String(body.pod ?? "");
    const { data: duSlug } = await supabase.from("pods").select("slug").eq("slug", slug).maybeSingle();
    if (!duSlug || !(await estJetonAgentTribus(supabase, request.headers.get("x-pod-jeton") ?? ""))) {
      return json({ ok: false, error: "unauthorized" }, 401);
    }
    const { data, error } = await supabase.rpc("pod_langues", { p_pod: slug });
    if (error) throw new Error(`pod_langues : ${messageErreur(error)}`);
    return json({ ok: true, pod: slug, ...(data as Record<string, unknown>) });
  }
  const declaration = await declarerLangues(supabase, pod.slug, body.langues);
  if (declaration) return json({ ok: false, code: "langues_invalides", error: declaration }, 400);
  const { data, error } = await supabase.rpc("pod_langues", { p_pod: pod.slug });
  if (error) throw new Error(`pod_langues : ${messageErreur(error)}`);
  return json({ ok: true, pod: pod.slug, ...(data as Record<string, unknown>) });
}

/**
 * 1139 : la boîte de l'agent des tribus, les commandes à faire avant leur
 * échéance, par contenu (podz d'origine, langues de son atelier, échéance).
 * Jeton de l'agent, ou admin.
 */
async function boiteTribus(request: Request, supabase: Supabase) {
  if (!(await estJetonAgentTribus(supabase, request.headers.get("x-pod-jeton") ?? ""))) {
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
  }
  const { data, error } = await supabase.rpc("bleo_commandes_tribu_boite");
  if (error) throw new Error(`bleo_commandes_tribu_boite : ${messageErreur(error)}`);
  const commandes = (data ?? []) as unknown[];
  return json({ ok: true, commandes, total: commandes.length });
}

/**
 * Pod 4 : la preuve que le schéma d'accroche fait des vues AUJOURD'HUI. Un post
 * de la niche à 200 k vues ou plus publié dans les 30 derniers jours (vues
 * déclarées par l'agent, lien cliquable dans la file), ou un contenu du label
 * à r ≥ 2 sur au moins 3 passages, recalculé ici. Rend la preuve telle
 * qu'affichée dans la file, mesures de l'OS comprises.
 */
async function preuveVerifiee(
  supabase: Supabase,
  labelId: string,
  brute: unknown,
): Promise<{ erreur: string } | { preuve: Record<string, unknown> }> {
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const { erreurs, tiktokSuffit, contenusOs } = verifierPreuve(brute, aujourdhui);
  if (erreurs.length) return { erreur: erreurs.join(" · ") };
  const p = brute as PreuveOriginal;
  const mesures = new Map<string, { publies: number; r_median: number | null }>();
  if (contenusOs.length) {
    const { data: liens } = await supabase
      .from("contenu_labels")
      .select("contenu_id")
      .eq("label_id", labelId)
      .in("contenu_id", contenusOs)
      .limit(contenusOs.length);
    const duLabel = new Set((liens ?? []).map((l: { contenu_id: string }) => l.contenu_id));
    const horsLabel = contenusOs.filter((id) => !duLabel.has(id));
    if (horsLabel.length) return { erreur: `preuve : contenu(s) hors du label : ${horsLabel.join(", ")}` };
    for (const [id, s] of await statsPassages(supabase, contenusOs)) {
      mesures.set(id, { publies: s.publies, r_median: s.r_median });
    }
  }
  const osSuffit = [...mesures.values()].some((m) => (m.r_median ?? 0) >= PREUVE_R_MIN);
  if (!tiktokSuffit && !osSuffit) {
    return {
      erreur:
        `preuve insuffisante : il faut un post de la niche à ${PREUVE_VUES_MIN} vues ou plus publié dans les ` +
        `${PREUVE_JOURS_MAX} derniers jours, ou un contenu du label à r ≥ ${PREUVE_R_MIN} (3 passages au moins)` +
        (mesures.size
          ? ` ; mesuré : ${[...contenusOs].map((id) => `${id.slice(0, 8)} r ${mesures.get(id)?.r_median ?? "—"}`).join(", ")}`
          : ""),
    };
  }
  return {
    preuve: {
      schema: p.schema.trim(),
      verifiee_le: aujourdhui,
      references: p.references.map((r) =>
        r.type === "os"
          ? {
            type: "os",
            contenu_id: r.contenu_id.toLowerCase(),
            ...(mesures.get(r.contenu_id.toLowerCase()) ?? { publies: 0, r_median: null }),
          }
          : {
            type: "tiktok",
            url: r.url,
            vues: Number(r.vues),
            publie_le: r.publie_le,
            enregistrements: r.enregistrements == null ? null : Number(r.enregistrements),
          }
      ),
    },
  };
}

/**
 * Original validé → contenu CLASSIQUE : une seule langue (la source), sans app,
 * images épinglées. Les autres langues et le placement naissent à
 * l'assignation (assurerDeckPourLangue). Rang fixe : il n'y a pas de vues
 * source, la note d'import classique l'écarterait toujours.
 */
// deno-lint-ignore no-explicit-any
async function validerOriginal(supabase: Supabase, l: any, userId: string | null) {
  const { data: pod } = await supabase.from("pods").select("slug, label_id").eq("slug", l.pod).single();
  if (!pod?.label_id) return json({ ok: false, error: "le pod n'a pas de label" }, 409);
  const deck = (l.decks?.[l.langue_source]?.slides ?? []) as SlideOriginale[];
  const sophia = await labelSertSophia(supabase, pod.label_id);
  const erreurs = verifierOriginal(deck, { sophia });
  if (erreurs.length) return json({ ok: false, error: erreurs.join(" · ") }, 409);

  const tier = TIER_ORIGINAL;
  // Label hors Sophia (pod 12) : aucun rang Sophia (D / 0, comme le pod 6) ;
  // le rang de l'original va aux applications du label (plus bas).
  const tierSophia = sophia ? tier : "D";
  const maintenant = new Date().toISOString();
  const legende = String(l.transcription?.legende ?? l.titre ?? "").trim();
  const { data: contenu, error: cErr } = await supabase
    .from("contenus")
    .insert({
      titre: (legende || deck[0].texte_overlay).slice(0, 500),
      source_url: null,
      langue_source: l.langue_source,
      musique_url: l.musique_url,
      musique_titre: l.musique_titre,
      musique_plateforme: l.musique_url ? "tiktok" : null,
      statut: "valide",
      import_statut: "done",
      creation_mode: "manuel",
      structure_slides: deck.map((s) => ({
        position: s.position,
        media_id: s.media_id,
        pinned: true,
        critere: null,
        // Pas de raw_url : rien à re-nettoyer, l'image propre est épinglée.
        raw_url: null,
        // Slide TikTok d'inspiration : le modèle de mise en page du poster.
        reference_url: s.reference_url,
      })),
      tier: tierSophia,
      passages_prevus: sophia ? passagesPourTier(tier) : 0,
      tier_cycle: 0,
      tier_maj_at: maintenant,
      tier_rapport: {
        origine: "pod_original",
        pod: l.pod,
        tier: tierSophia,
        passages: sophia ? passagesPourTier(tier) : 0,
        ...(sophia ? {} : { tier_applications: tier }),
        inspirations: l.transcription?.inspirations ?? [],
      },
      livre: false,
      pod: l.pod,
    })
    .select("id")
    .single();
  if (cErr || !contenu) throw new Error(`contenu : ${messageErreur(cErr)}`);

  try {
    const { error: lErr } = await supabase.from("contenu_labels").insert({ contenu_id: contenu.id, label_id: pod.label_id });
    if (lErr) throw lErr;
    // Langue source : le deck Sophia écrit par le pod (servi tel quel), et la
    // base SANS appli, d'où l'OS traduit et place Sophia pour les autres langues.
    // Label hors Sophia : pas de slide Sophia, les deux sont la base ; l'OS en
    // tire le deck de l'application de chaque compte, langue source comprise.
    // Label hors Sophia : la slide d'appli marquée par le podz (`slide_app`)
    // porte le drapeau de pub dans la base, la position imposée où l'OS écrit
    // la pub de l'application de chaque compte (deck_application.ts).
    const slotApp = (s: SlideOriginale) => !sophia && s.slide_app === true;
    const base = deck.map((s) => ({ position: s.position, texte_overlay: s.texte_overlay, position_sophia: slotApp(s) }));
    const avecSophia = deck.map((s) => {
      const texteSophia = String(s.texte_sophia ?? "").trim();
      return { position: s.position, texte_overlay: texteSophia || s.texte_overlay, position_sophia: Boolean(texteSophia) || slotApp(s) };
    });
    const { error: clErr } = await supabase.from("contenu_langues").insert({
      contenu_id: contenu.id,
      langue: l.langue_source,
      slides: avecSophia,
      slides_base: base,
      hashtags: (await legendeLocale(base.map((b) => b.texte_overlay), legende, l.langue_source, legende.match(/#\S+/g)?.slice(0, 3).join(" ") ?? "")) || null,
      nb_passages: 0,
    });
    if (clErr) throw clErr;
  } catch (e) {
    await supabase.from("contenus").delete().eq("id", contenu.id);
    throw e;
  }

  const { data: decidee } = await supabase
    .from("pod_livraisons")
    .update({ statut: "validee", contenu_id: contenu.id, tier, decide_par: userId, decide_le: maintenant, motif: null })
    .eq("id", l.id)
    .eq("statut", "a_valider")
    .select("id");
  if (!decidee?.length) return await defaireApresDecision(supabase, contenu.id);

  // BLEO : une déclinaison rejoint la famille de son parent dès la validation.
  const rattachement = l.type_bleo === "declinaison" && l.parent_contenu_id
    ? await rattacherDeclinaison(supabase, contenu.id, l.parent_contenu_id)
    : null;

  // UnSwipe, Micabo… : l'original entre aussi dans la réserve des autres
  // applications de son label. Jamais bloquant : le contenu Sophia est validé.
  // Label hors Sophia : c'est sa seule réserve ; un échec reste dans la
  // réponse et se rattrape par `ouvrir_applications_originaux`.
  let applications: Awaited<ReturnType<typeof ouvrirApplicationsOriginal>> = [];
  let applicationsErreur: string | null = null;
  try {
    applications = await ouvrirApplicationsOriginal(
      supabase,
      contenu.id,
      pod.label_id,
      { accroche: deck[0]?.texte_overlay ?? "", legende: legende || deck[0]?.texte_overlay || "", pod: l.pod },
      scoreRelevance,
    );
  } catch (e) {
    applicationsErreur = messageErreur(e);
  }
  return json({
    ok: true,
    statut: "validee",
    contenu_id: contenu.id,
    tier,
    applications,
    ...(applicationsErreur ? { applications_erreur: applicationsErreur } : {}),
    ...(rattachement ? { bleo_rattachement: rattachement } : {}),
  });
}

/**
 * La livraison a été décidée (rejetée à la main, par exemple) pendant que la
 * validation créait son contenu : on défait le contenu, comme sur une erreur.
 */
async function defaireApresDecision(supabase: Supabase, contenuId: string) {
  await supabase.from("contenus").delete().eq("id", contenuId);
  return json({ ok: false, error: "livraison décidée pendant la validation : contenu défait" }, 409);
}

/** Budget d'un passage de la validation automatique (la fonction est coupée vers 150 s). */
const BUDGET_AUTO_MS = 90_000;

/**
 * Validation automatique des podz sûrs (cron horaire, 0323). Une livraison à
 * la fois, par le même chemin que « Tout valider en B ». Ce qui dépasse le
 * budget attend le passage suivant ; un échec est noté (`auto_erreur`) et
 * n'est plus retenté.
 */
async function autoValider(supabase: Supabase) {
  const debut = Date.now();
  const { data: pods, error } = await supabase
    .from("pods")
    .select("slug, actif, auto_validation, auto_validation_heures")
    .eq("auto_validation", true);
  if (error) throw new Error(`pods : ${messageErreur(error)}`);
  if (!pods?.length) return json({ ok: true, validees: [], erreurs: [], reportees: 0 });
  const { data: attente, error: aErr } = await supabase
    .from("pod_livraisons")
    .select("id, pod, type, statut, titre, depose_le, auto_erreur")
    .in("pod", pods.map((p: { slug: string }) => p.slug))
    .eq("statut", "a_valider")
    .is("auto_erreur", null)
    .order("depose_le")
    .limit(100);
  if (aErr) throw new Error(`livraisons : ${messageErreur(aErr)}`);

  const validees: { id: string; pod: string; titre: string | null }[] = [];
  const erreurs: { id: string; pod: string; erreur: string }[] = [];
  let reportees = 0;
  const enAttente = (attente ?? []) as (LivraisonEnAttente & { titre: string | null })[];
  for (const l of livraisonsAutoValidables(pods, enAttente, new Date())) {
    if (Date.now() - debut > BUDGET_AUTO_MS) {
      reportees++;
      continue;
    }
    let erreur: string | null = null;
    try {
      const reponse = await valider(supabase, l.id, null, "B");
      const corps = await reponse.json();
      if (corps?.ok && corps.statut === "validee") {
        await supabase.from("pod_livraisons").update({ decide_auto: true }).eq("id", l.id);
        validees.push({ id: l.id, pod: l.pod, titre: l.titre ?? null });
        continue;
      }
      erreur = String(corps?.error ?? `statut ${corps?.statut ?? reponse.status}`);
    } catch (e) {
      erreur = messageErreur(e);
    }
    // Décidée entre-temps par une personne : rien à noter.
    await supabase.from("pod_livraisons").update({ auto_erreur: erreur.slice(0, 500) }).eq("id", l.id).eq("statut", "a_valider");
    erreurs.push({ id: l.id, pod: l.pod, erreur });
  }
  return json({ ok: true, validees, erreurs, reportees });
}

/**
 * Rattrapage, rejouable : ouvre aux autres applications de leur label les
 * originaux validés avant que la validation le fasse. Un score déjà mesuré est
 * repris sans appel ; ce qui dépasse le budget attend l'appel suivant.
 */
async function ouvrirApplicationsOriginaux(supabase: Supabase) {
  const debut = Date.now();
  const { data: pods, error } = await supabase.from("pods").select("slug, label_id");
  if (error) throw new Error(`pods : ${messageErreur(error)}`);
  const labelDuPod = new Map(((pods ?? []) as { slug: string; label_id: string | null }[]).map((p) => [p.slug, p.label_id]));
  const { data: originaux, error: oErr } = await supabase
    .from("pod_livraisons")
    .select("id, pod, contenu_id, titre, langue_source, decks, transcription")
    .eq("type", "original")
    .eq("statut", "validee")
    .not("contenu_id", "is", null)
    .order("decide_le")
    .limit(500);
  if (oErr) throw new Error(`originaux : ${messageErreur(oErr)}`);

  const resultats: { contenu_id: string; pod: string; applications?: unknown; erreur?: string }[] = [];
  let restants = 0;
  for (const l of originaux ?? []) {
    const labelId = labelDuPod.get(l.pod);
    if (!labelId) continue;
    if (Date.now() - debut > BUDGET_AUTO_MS) {
      restants++;
      continue;
    }
    const deck = (l.decks?.[l.langue_source]?.slides ?? []) as SlideOriginale[];
    const accroche = [...deck].sort((a, b) => a.position - b.position)[0]?.texte_overlay ?? "";
    const legende = String(l.transcription?.legende ?? l.titre ?? "").trim() || accroche;
    try {
      const applications = await ouvrirApplicationsOriginal(supabase, l.contenu_id, labelId, { accroche, legende, pod: l.pod }, scoreRelevance);
      if (applications.length) resultats.push({ contenu_id: l.contenu_id, pod: l.pod, applications });
    } catch (e) {
      resultats.push({ contenu_id: l.contenu_id, pod: l.pod, erreur: messageErreur(e) });
    }
  }
  return json({ ok: true, ouverts: resultats.length, restants, resultats });
}

/** Handle TikTok d'une URL source (« @compte »), ou null. */
function compteSource(url: string | null): string | null {
  return url?.match(/tiktok\.com\/@([^/?#]+)/i)?.[1] ?? null;
}

/**
 * Contenus du label, pour que l'agent voie ce qui marche : texte source (sans
 * pub), rang, vues source et vues chez nous. Lecture seule.
 */
async function contenusDuLabel(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod?.label_id) return json({ ok: false, error: "unauthorized" }, 401);
  const limite = Math.min(Math.max(Number(body.limite) || 300, 1), 1000);

  const ids = (
    await lireTout<{ contenu_id: string }>(
      "contenu_labels du label",
      (curseur, taille) => {
        let q = supabase.from("contenu_labels").select("contenu_id").eq("label_id", pod.label_id);
        if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
        return q.order("contenu_id").limit(taille);
      },
      { ancre: (l) => l.contenu_id },
    )
  ).map((r) => r.contenu_id);

  const lignes = [];
  for (let i = 0; i < ids.length; i += 100) {
    const lot = ids.slice(i, i + 100);
    const [{ data: contenus }, { data: perfs }, { data: langues }] = await Promise.all([
      supabase
        .from("contenus")
        .select("id, titre, source_url, vues_source, langue_source, tier, statut, pod, structure_slides, musique_titre, musique_url")
        .in("id", lot)
        .eq("statut", "valide")
        .limit(100),
      supabase
        .from("contenu_tier_etat")
        .select("contenu_id, publies, restants, moyenne_vues, max_vues")
        .in("contenu_id", lot)
        .limit(100),
      // Une ligne par langue : jusqu'à ~25 par contenu, d'où des lots de 30.
      languesSource(supabase, lot),
    ]);
    const perf = new Map((perfs ?? []).map((p: { contenu_id: string }) => [p.contenu_id, p]));
    // deno-lint-ignore no-explicit-any
    for (const c of (contenus ?? []) as any[]) {
      // deno-lint-ignore no-explicit-any
      const ligne = (langues ?? []).find((x: any) => x.contenu_id === c.id && x.langue === c.langue_source);
      const base = (ligne?.slides_base?.length ? ligne.slides_base : ligne?.slides ?? []) as {
        position: number;
        texte_overlay?: string;
        position_sophia?: boolean;
      }[];
      lignes.push({
        id: c.id,
        compte_source: compteSource(c.source_url),
        source_url: c.source_url,
        vues_source: c.vues_source,
        tier: c.tier,
        pod: c.pod,
        musique: c.musique_titre ? { titre: c.musique_titre, url: c.musique_url } : null,
        perf: perf.get(c.id) ?? null,
        slides: base
          .filter((s) => !s.position_sophia)
          .map((s) => ({
            position: s.position,
            texte: s.texte_overlay ?? "",
            // deno-lint-ignore no-explicit-any
            media_id: (c.structure_slides ?? []).find((x: any) => x.position === s.position)?.media_id ?? null,
          })),
      });
    }
  }
  // Ce qui marche, à audience égale : r = vues / médiane des vues du compte
  // (un compte a sa propre audience). Un contenu est jugé sur la médiane de ses r.
  const stats = await statsPassages(supabase, lignes.map((l) => l.id));
  const lignesStats = lignes.map((l) => ({ ...l, chez_nous: stats.get(l.id) ?? null }));
  lignesStats.sort((a, b) => (b.chez_nous?.r_median ?? -1) - (a.chez_nous?.r_median ?? -1));
  return json({ ok: true, total: lignesStats.length, contenus: lignesStats.slice(0, limite) });
}

/** Banque d'images propres du label (sans texte), pour composer des originaux. */
async function imagesDuLabel(request: Request, supabase: Supabase, slug: string) {
  const pod = await podDuJeton(request, supabase, slug);
  if (!pod?.label_id) return json({ ok: false, error: "unauthorized" }, 401);
  const ids = (
    await lireTout<{ media_id: string }>(
      "media_labels du label",
      (curseur, taille) => {
        let q = supabase.from("media_labels").select("media_id").eq("label_id", pod.label_id);
        if (curseur) q = q.gt("media_id", curseur.media_id);
        return q.order("media_id").limit(taille);
      },
      { ancre: (l) => l.media_id },
    )
  ).map((r) => r.media_id);
  const medias = await lireParLots(ids, "media_library du label", (lot) =>
    supabase
      .from("media_library")
      .select("id, url, est_hook, used_count, contenu_id, storage_path, texte_restant, caption")
      .in("id", lot)
      .limit(lot.length)
  );
  // 0671 : les images que le podz a livrées depuis `images_jours` jours ne lui
  // sont plus proposées (elles reviendraient sur les mêmes comptes).
  const regles = await reglesRepetition(supabase);
  const recentes = await imagesRecentesDuPod(supabase, pod.slug, regles.imagesJours);
  const images = [];
  let exclues = 0;
  // deno-lint-ignore no-explicit-any
  for (const m of medias as any[]) {
    if (!String(m.storage_path).startsWith("propre/") || m.texte_restant) continue;
    if (recentes.has(m.id)) {
      exclues += 1;
      continue;
    }
    // `legende` : la description de l'image (en anglais, D38), pour `images --cherche`.
    images.push({
      id: m.id,
      url: m.url,
      est_hook: Boolean(m.est_hook),
      used_count: m.used_count ?? 0,
      contenu_id: m.contenu_id,
      legende: m.caption ?? null,
    });
  }
  return json({ ok: true, total: images.length, exclues_recentes: exclues, images });
}

/**
 * Ajoute une image du podz (Seedream du podz Plony, demande d'Adrien du 13/11)
 * à la banque propre de son label. L'image est un JPEG vertical, sans
 * métadonnées (le podz la réencode), avec sa légende en anglais
 * (`controlerImageBanque`).
 *
 * Elle est rangée sous `propre/podz/<pod>/` (source `genere_ia`, sans texte) et
 * rattachée au label du podz. Le dépôt d'un original l'accepte ensuite comme une
 * image d'import nettoyée (`verifierImagesDuLabel`). `photosDeLaBanque`
 * l'écarte : elle n'est pas proposée aux autres podz. Au plus
 * `BANQUE_PODZ.parJour` images par podz sur 24 h.
 *
 *   { action: "ajouter_image", pod, jpeg_base64, legende } → { id, url }
 */
async function ajouterImageBanque(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  if (!pod.label_id) return json({ ok: false, error: "le pod n'a pas de label" }, 409);
  let octets: Uint8Array;
  try {
    octets = Uint8Array.from(atob(String(body.jpeg_base64 ?? "")), (c) => c.charCodeAt(0));
  } catch {
    return json({ ok: false, error: "jpeg_base64 invalide" }, 400);
  }
  const legende = String(body.legende ?? "").trim();
  const erreurs = controlerImageBanque(octets, legende);
  if (erreurs.length) return json({ ok: false, error: erreurs.join(" · ") }, 400);

  const prefixe = `propre/podz/${pod.slug}/`;
  const { count, error: errCompte } = await supabase
    .from("media_library")
    .select("id", { count: "exact", head: true })
    .like("storage_path", `${prefixe}%`)
    .gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if (errCompte) throw new Error(`images du jour : ${messageErreur(errCompte)}`);
  if ((count ?? 0) >= BANQUE_PODZ.parJour) {
    return json({ ok: false, code: "quota_images", error: `quota_images : ${BANQUE_PODZ.parJour} images ajoutées en 24 h au plus` }, 429);
  }
  const { data: label } = await supabase.from("labels").select("application_id").eq("id", pod.label_id).maybeSingle();

  const chemin = `${prefixe}${crypto.randomUUID()}.jpg`;
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(chemin, octets, { contentType: "image/jpeg", upsert: false });
  if (upErr) throw new Error(`stockage ${chemin} : ${messageErreur(upErr)}`);
  const url = supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl as string;
  const { data: media, error: mErr } = await supabase
    .from("media_library")
    .insert({
      storage_path: chemin,
      url,
      source: "genere_ia",
      texte_restant: false,
      caption: legende,
      caption_statut: "ok",
      caption_modele: "podz",
      caption_le: new Date().toISOString(),
      ...(label?.application_id ? { application_id: label.application_id } : {}),
    })
    .select("id")
    .single();
  if (mErr || !media) {
    await supabase.storage.from(BUCKET).remove([chemin]);
    throw new Error(`média ${chemin} : ${messageErreur(mErr)}`);
  }
  const { error: lienErr } = await supabase.from("media_labels").insert({ media_id: media.id, label_id: pod.label_id });
  if (lienErr) {
    await supabase.from("media_library").delete().eq("id", media.id);
    await supabase.storage.from(BUCKET).remove([chemin]);
    throw new Error(`banque du label : ${messageErreur(lienErr)}`);
  }
  return json({ ok: true, id: media.id, url });
}

/**
 * Photos propres de toute la banque de l'OS dont la description contient
 * chaque mot cherché (les descriptions sont en anglais), les moins utilisées
 * d'abord. Jamais une personne entière (une main ou des pieds au plus), ni
 * texte, ni collage : c'est la description qui les écarte, les drapeaux de
 * visage n'étant remplis que pour l'UGC. Pour un pod dont le label n'a pas
 * encore de banque (pod 10) : fonds et photos de ses remakes. Lecture seule.
 * `personnes: true` (podz 20, ses photos de filles « that girl ») : la
 * personne entière est permise, jamais un visage mis en avant ni du texte
 * (`LEGENDE_A_ECARTER_PERSONNES`).
 */
async function photosDeLaBanque(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  const mots = motsCherches(String(body.cherche ?? ""));
  if (!mots.length) return json({ ok: false, error: "cherche : au moins un mot de 3 lettres (en anglais)" }, 400);
  const limite = Math.min(Math.max(Number(body.limite) || 48, 1), 120);
  // `label` (slug) : seulement la banque de ce label (podz 22 : les coureurs du label male_run).
  let labelId: string | null = null;
  if (body.label !== undefined && body.label !== null) {
    const slug = String(body.label);
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) return json({ ok: false, error: "label : un slug (ex. male-run)" }, 400);
    const { data: l, error: lErr } = await supabase.from("labels").select("id").eq("slug", slug).maybeSingle();
    if (lErr) return json({ ok: false, error: messageErreur(lErr) }, 500);
    if (!l) return json({ ok: false, error: `label inconnu : ${slug}` }, 400);
    labelId = (l as { id: string }).id;
  }
  let q = supabase
    .from("media_library")
    .select(labelId ? "id, url, caption, used_count, media_labels!inner(label_id)" : "id, url, caption, used_count")
    .like("storage_path", "propre/%")
    // Les images ajoutées par un podz (Seedream…) restent à la banque de son label.
    .neq("source", "genere_ia")
    .not("caption", "imatch", body.personnes === true ? LEGENDE_A_ECARTER_PERSONNES : LEGENDE_A_ECARTER)
    .not("visage_identifiable", "is", true)
    .not("visage_premier_plan", "is", true)
    .not("texte_restant", "is", true);
  if (labelId) q = q.eq("media_labels.label_id", labelId);
  for (const m of mots) q = q.filter("caption", "imatch", motifDebutDeMot(m));
  const { data, error } = await q.order("used_count", { ascending: true }).order("id").limit(limite);
  if (error) return json({ ok: false, error: messageErreur(error) }, 500);
  const photos = ((data ?? []) as Array<Record<string, unknown>>).map(({ media_labels: _lien, ...p }) => p);
  return json({ ok: true, photos });
}

const mediane = (xs: number[]) => {
  if (!xs.length) return 0;
  const t = [...xs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
};

/**
 * Passages publiés (depuis plus de 3 jours, vues mesurées) de ces contenus :
 * nombre, vues médiane / moyenne / max, et médiane des r (vues / médiane du compte).
 */
async function statsPassages(supabase: Supabase, contenuIds: string[]) {
  const limite = new Date(Date.now() - 3 * 86_400_000).toISOString();
  type Passage = { id: string; contenu_id: string; compte_id: string; vues: number };
  const passages: Passage[] = [];
  for (let i = 0; i < contenuIds.length; i += 100) {
    const lot = contenuIds.slice(i, i + 100);
    passages.push(
      ...(await lireTout<Passage>(
        "passages publiés des contenus",
        (curseur, taille) => {
          let q = supabase
            .from("passages")
            .select("id, contenu_id, compte_id, vues")
            .in("contenu_id", lot)
            .eq("statut", "publie")
            .not("vues", "is", null)
            .lt("date_publication_prevue", limite);
          if (curseur) q = q.gt("id", curseur.id);
          return q.order("id").limit(taille);
        },
        { ancre: (p) => p.id },
      )),
    );
  }
  const comptes = [...new Set(passages.map((p) => p.compte_id))];
  const vuesCompte = new Map<string, number[]>();
  for (let i = 0; i < comptes.length; i += 100) {
    const lot = comptes.slice(i, i + 100);
    const lignes = await lireTout<{ id: string; compte_id: string; vues: number }>(
      "passages publiés des comptes",
      (curseur, taille) => {
        let q = supabase
          .from("passages")
          .select("id, compte_id, vues")
          .in("compte_id", lot)
          .eq("statut", "publie")
          .not("vues", "is", null);
        if (curseur) q = q.gt("id", curseur.id);
        return q.order("id").limit(taille);
      },
      { ancre: (p) => p.id },
    );
    for (const p of lignes) vuesCompte.set(p.compte_id, [...(vuesCompte.get(p.compte_id) ?? []), Number(p.vues)]);
  }
  const medCompte = new Map([...vuesCompte].map(([c, v]) => [c, mediane(v)]));
  const parContenu = new Map<string, { vues: number[]; r: number[] }>();
  for (const p of passages) {
    const e = parContenu.get(p.contenu_id) ?? { vues: [], r: [] };
    e.vues.push(Number(p.vues));
    const m = medCompte.get(p.compte_id) ?? 0;
    if (m > 0) e.r.push(Number(p.vues) / m);
    parContenu.set(p.contenu_id, e);
  }
  const sortie = new Map<
    string,
    {
      publies: number;
      vues_mediane: number;
      vues_moyenne: number;
      vues_max: number;
      r_median: number | null;
      r_passages: number[];
      vues_passages: number[];
    }
  >();
  for (const [id, e] of parContenu) {
    sortie.set(id, {
      publies: e.vues.length,
      vues_mediane: Math.round(mediane(e.vues)),
      vues_moyenne: Math.round(e.vues.reduce((a, b) => a + b, 0) / e.vues.length),
      vues_max: Math.max(...e.vues),
      // Sous 3 passages, le r n'est pas significatif.
      r_median: e.r.length >= 3 ? Math.round(mediane(e.r) * 100) / 100 : null,
      // Chaque passage, pour juger un contenu dès ses premiers passages.
      r_passages: e.r.map((r) => Math.round(r * 100) / 100),
      vues_passages: e.vues,
    });
  }
  return sortie;
}

/** Lignes de langue de contenus (toutes langues), lues par petits lots bornés. */
async function languesSource(supabase: Supabase, ids: string[]) {
  // deno-lint-ignore no-explicit-any
  const data: any[] = [];
  for (let i = 0; i < ids.length; i += 30) {
    const lot = ids.slice(i, i + 30);
    const { data: lignes, error } = await supabase
      .from("contenu_langues")
      .select("contenu_id, langue, slides, slides_base")
      .in("contenu_id", lot)
      .limit(999);
    if (error) throw new Error(`contenu_langues : ${messageErreur(error)}`);
    data.push(...(lignes ?? []));
  }
  return { data };
}

/**
 * Nos posts PUBLIÉS les plus vus du label (tels que postés : traduits, avec la
 * slide Sophia), éventuellement limités aux contenus d'un compte source. Pour
 * chacun : vues, langue, texte des slides, images, et les slides TikTok
 * d'origine du contenu (`reference_url`) qui servent de modèle au poster.
 */
async function topPosts(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod?.label_id) return json({ ok: false, error: "unauthorized" }, 401);
  const compte = body.compte ? String(body.compte).replace(/^@/, "").toLowerCase() : null;
  const limite = Math.min(Math.max(Number(body.limite) || 20, 1), 100);

  const ids = (
    await lireTout<{ contenu_id: string }>(
      "contenu_labels du label",
      (curseur, taille) => {
        let q = supabase.from("contenu_labels").select("contenu_id").eq("label_id", pod.label_id);
        if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
        return q.order("contenu_id").limit(taille);
      },
      { ancre: (l) => l.contenu_id },
    )
  ).map((r) => r.contenu_id);
  type ContenuSource = { id: string; source_url: string | null; structure_slides: { position: number; media_id?: string; reference_url?: string; raw_url?: string }[] | null };
  const contenus = (await lireParLots(ids, "contenus du label", (lot) =>
    supabase.from("contenus").select("id, source_url, structure_slides").in("id", lot).limit(lot.length)
  )) as ContenuSource[];
  const retenus = new Map(
    contenus
      .filter((c) => !compte || (compteSource(c.source_url) ?? "").toLowerCase() === compte)
      .map((c) => [c.id, c]),
  );

  type Passage = { id: string; post_id: string; contenu_id: string; vues: number; compte_id: string };
  const passages: Passage[] = [];
  const cles = [...retenus.keys()];
  for (let i = 0; i < cles.length; i += 100) {
    const lot = cles.slice(i, i + 100);
    passages.push(
      ...(await lireTout<Passage>(
        "passages publiés",
        (curseur, taille) => {
          let q = supabase
            .from("passages")
            .select("id, post_id, contenu_id, vues, compte_id")
            .in("contenu_id", lot)
            .eq("statut", "publie")
            .not("vues", "is", null)
            .not("post_id", "is", null);
          if (curseur) q = q.gt("id", curseur.id);
          return q.order("id").limit(taille);
        },
        { ancre: (p) => p.id },
      )),
    );
  }
  passages.sort((a, b) => b.vues - a.vues);

  const sortie = [];
  for (const p of passages) {
    if (sortie.length >= limite) break;
    const { data: slides } = await supabase
      .from("post_slides")
      .select("position, texte_overlay, position_sophia, media_id")
      .eq("post_id", p.post_id)
      .order("position")
      .limit(20);
    // Seulement les posts AVEC la slide Sophia.
    if (!(slides ?? []).some((s: { position_sophia: boolean }) => s.position_sophia)) continue;
    const { data: compteRow } = await supabase.from("comptes").select("langue").eq("id", p.compte_id).maybeSingle();
    const c = retenus.get(p.contenu_id);
    sortie.push({
      vues: p.vues,
      langue: compteRow?.langue ?? null,
      contenu_id: p.contenu_id,
      compte_source: compteSource(c?.source_url ?? null),
      slides: slides ?? [],
      // deno-lint-ignore no-explicit-any
      references: (c?.structure_slides ?? []).map((s: any) => ({
        position: s.position,
        media_id: s.media_id ?? null,
        reference_url: s.reference_url ?? s.raw_url ?? null,
      })),
    });
  }
  return json({ ok: true, posts: sortie });
}

// ---------------------------------------------------------------------------
// Vidéos par compte (pod 3, réactions UGC)
// ---------------------------------------------------------------------------

const urlPublique = (supabase: Supabase, chemin: string) =>
  supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl as string;

/**
 * URL d'envoi signée vers medias/pods/<pod>/<chemin> : l'agent y PUT ses
 * fichiers (persona, réactions MP4 déjà sans métadonnées) sans jamais avoir
 * de clé de stockage.
 */
async function urlEnvoi(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  const relatif = String(body.chemin ?? "");
  if (!CHEMIN_POD.test(relatif)) return json({ ok: false, error: "chemin : personas/<compte>.jpg|png, reactions/<source>/<compte>.mp4, sources/<source>/reaction.mp4, sources/<source>/<compte>.jpg|png ou references/<post>/<n>.jpg" }, 400);
  const chemin = `pods/${pod.slug}/${relatif}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(chemin, { upsert: true });
  if (error || !data) throw new Error(`url d'envoi : ${messageErreur(error)}`);
  return json({ ok: true, chemin, upload_url: data.signedUrl, url: urlPublique(supabase, chemin) });
}

/** Comptes candidats (actifs) et persona du pod de chacun. Lecture seule. */
async function comptesDuPod(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  let q = supabase
    .from("comptes")
    .select("id, langue, persona_nom, handle_tiktok, handle_instagram, videos_uniquement, warmup_ends_at, is_active")
    .eq("is_active", true)
    .order("langue")
    .limit(500);
  if (body.langue) q = q.eq("langue", String(body.langue));
  const { data: comptes, error } = await q;
  if (error) throw new Error(`comptes : ${messageErreur(error)}`);
  const { data: personas } = await supabase
    .from("pod_personas")
    .select("compte_id, statut, image_url, description")
    .eq("pod", pod.slug)
    .limit(500);
  const parCompte = new Map((personas ?? []).map((p: { compte_id: string }) => [p.compte_id, p]));
  return json({
    ok: true,
    // deno-lint-ignore no-explicit-any
    comptes: (comptes ?? []).map((c: any) => ({ ...c, persona: parCompte.get(c.id) ?? null })),
  });
}

/** Le persona synthétique d'un compte (image déjà envoyée), en attente de validation. */
async function enregistrerPersona(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  const compteId = String(body.compte_id ?? "");
  const chemin = String(body.image_path ?? "");
  if (!new RegExp(`^pods/${pod.slug}/personas/${compteId}\\.(jpg|png)$`).test(chemin)) {
    return json({ ok: false, error: `image_path attendu pods/${pod.slug}/personas/<compte_id>.jpg` }, 400);
  }
  const { data: compte } = await supabase.from("comptes").select("id").eq("id", compteId).maybeSingle();
  if (!compte) return json({ ok: false, error: "compte introuvable" }, 404);
  const { data: existant } = await supabase
    .from("pod_personas")
    .select("statut")
    .eq("pod", pod.slug)
    .eq("compte_id", compteId)
    .maybeSingle();
  if (existant?.statut === "valide") {
    return json({ ok: false, error: "ce compte a déjà un persona validé : 1 compte = 1 persona" }, 409);
  }
  const { data, error } = await supabase
    .from("pod_personas")
    .upsert(
      {
        pod: pod.slug,
        compte_id: compteId,
        image_path: chemin,
        image_url: `${urlPublique(supabase, chemin)}?v=${Date.now()}`,
        description: String(body.description ?? "").slice(0, 1000),
        statut: "a_valider",
        motif: null,
        decide_le: null,
      },
      { onConflict: "pod,compte_id" },
    )
    .select("id")
    .single();
  if (error || !data) throw new Error(`persona : ${messageErreur(error)}`);
  return json({ ok: true, id: data.id });
}

async function deciderPersona(supabase: Supabase, id: string, valide: boolean, motif: string | null) {
  const { data, error } = await supabase
    .from("pod_personas")
    .update({ statut: valide ? "valide" : "rejete", motif, decide_le: new Date().toISOString() })
    .eq("id", id)
    .eq("statut", "a_valider")
    .select("id, compte_id");
  if (error) throw error;
  if (!data?.length) return json({ ok: false, error: "persona introuvable ou déjà décidé" }, 409);
  // Persona validé : le compte passe en vidéos uniquement (plus de slideshows).
  if (valide) {
    const { error: e } = await supabase.from("comptes").update({ videos_uniquement: true }).eq("id", data[0].compte_id);
    if (e) throw new Error(`compte : ${messageErreur(e)}`);
  }
  return json({ ok: true, statut: valide ? "valide" : "rejete" });
}

/**
 * Une réaction source déclinée sur N comptes : pour chacun, la réaction refaite
 * avec SON persona (MP4 déjà envoyé), le texte à l'écran et la légende dans sa
 * langue. Chaque compte doit avoir un persona validé.
 */
async function deposerVideo(request: Request, supabase: Supabase, body: Record<string, unknown>) {
  const pod = await podDuJeton(request, supabase, String(body.pod ?? ""));
  if (!pod) return json({ ok: false, error: "unauthorized" }, 401);
  if (!pod.actif) return json({ ok: false, error: "pod en pause" }, 409);
  const sourceId = String(body.source_id ?? "");
  if (!/^[a-z0-9_-]{3,60}$/i.test(sourceId)) return json({ ok: false, error: "source_id requis (a-z0-9_-)" }, 400);
  const items = (Array.isArray(body.items) ? body.items : []) as ItemVideo[];
  const erreurs = verifierVideo(pod.slug, items);
  if (erreurs.length) return json({ ok: false, error: erreurs.join(" · ") }, 400);

  const ids = items.map((i) => i.compte_id);
  const [{ data: comptes }, { data: personas }] = await Promise.all([
    supabase.from("comptes").select("id, langue, persona_nom, videos_uniquement, warmup_ends_at").in("id", ids).limit(ids.length),
    supabase.from("pod_personas").select("compte_id, statut").eq("pod", pod.slug).in("compte_id", ids).limit(ids.length),
  ]);
  const langues = new Map((comptes ?? []).map((c: { id: string; langue: string }) => [c.id, c.langue]));
  const valides = new Set(
    (personas ?? []).filter((p: { statut: string }) => p.statut === "valide").map((p: { compte_id: string }) => p.compte_id),
  );
  const manquants = ids.filter((id) => !langues.has(id));
  const sansPersona = ids.filter((id) => langues.has(id) && !valides.has(id));
  if (manquants.length) return json({ ok: false, error: `comptes introuvables : ${manquants.join(", ")}` }, 400);
  if (sansPersona.length) return json({ ok: false, error: `persona non validé : ${sansPersona.join(", ")}` }, 409);
  // Une vidéo ne part que vers un compte UGC vidéo dont le warmup est fini :
  // un compte slideshow ou encore en warmup ne reçoit jamais de vidéo du pod.
  const maintenant = Date.now();
  const nonPrets = (comptes ?? [])
    .filter((c: { videos_uniquement: boolean; warmup_ends_at: string | null }) =>
      !c.videos_uniquement || !c.warmup_ends_at || new Date(c.warmup_ends_at).getTime() > maintenant
    )
    .map((c: { id: string }) => c.id);
  if (nonPrets.length) {
    return json({ ok: false, error: `compte pas en vidéos uniquement ou warmup pas fini : ${nonPrets.join(", ")}` }, 409);
  }

  const { data: existante } = await supabase
    .from("pod_livraisons")
    .select("id, statut")
    .eq("pod", pod.slug)
    .eq("source_id", sourceId)
    .maybeSingle();
  if (existante && existante.statut !== "a_valider") return json({ ok: false, error: `livraison déjà ${existante.statut}` }, 409);

  const decks: Record<string, unknown> = {};
  for (const i of items) {
    decks[i.compte_id] = {
      langue: langues.get(i.compte_id),
      reaction_path: i.reaction_path,
      reaction_url: `${urlPublique(supabase, i.reaction_path)}?v=${Date.now()}`,
      texte_ecran: String(i.texte_ecran).trim(),
      legende: String(i.legende).trim(),
    };
  }
  const ligne = {
    pod: pod.slug,
    type: "video",
    source_id: sourceId,
    source_url: body.source_url ? String(body.source_url) : null,
    source_vues: Number.isFinite(Number(body.source_vues)) ? Number(body.source_vues) : null,
    titre: body.titre ? String(body.titre).slice(0, 160) : null,
    langue_source: String(body.langue_source ?? "en"),
    musique_url: body.musique_url ? String(body.musique_url) : null,
    musique_titre: body.musique_titre ? String(body.musique_titre) : null,
    decks,
    transcription: { texte_source: body.texte_source ? String(body.texte_source) : null },
    statut: "a_valider",
    depose_le: new Date().toISOString(),
    auto_erreur: null,
  };
  const { data: l, error } = await supabase
    .from("pod_livraisons")
    .upsert(ligne, { onConflict: "pod,source_id" })
    .select("id")
    .single();
  if (error || !l) throw new Error(`livraison : ${messageErreur(error)}`);
  return json({ ok: true, id: l.id, type: "video", comptes: ids.length });
}

/**
 * Validation d'une réaction déclinée : une vidéo par compte, posée sur le
 * premier jour libre du compte (à partir de demain), avec la démo Sophia de sa
 * langue. Toutes les langues doivent avoir leur démo, sinon rien n'est créé.
 */
// deno-lint-ignore no-explicit-any
async function validerVideo(supabase: Supabase, l: any, userId: string | null) {
  const decks = l.decks as Record<string, { langue: string; reaction_url: string; texte_ecran: string; legende: string }>;
  const langues = [...new Set(Object.values(decks).map((d) => d.langue))];
  const { data: demos } = await supabase
    .from("pod_demos")
    .select("langue, video_url")
    .eq("application", "sophia")
    .in("langue", langues)
    .limit(langues.length);
  const demo = new Map((demos ?? []).map((d: { langue: string; video_url: string }) => [d.langue, d.video_url]));
  const sansDemo = langues.filter((g) => !demo.has(g));
  if (sansDemo.length) {
    return json({ ok: false, error: `démo Sophia manquante pour : ${sansDemo.join(", ")} (Pilotage → Pods, pod Réactions UGC)` }, 409);
  }

  const comptes = Object.keys(decks);
  const { data: derniers } = await supabase
    .from("pod_videos")
    .select("compte_id, date_publication_prevue")
    .in("compte_id", comptes)
    .neq("statut", "annule")
    .order("date_publication_prevue", { ascending: false })
    .limit(500);
  const dernier = new Map<string, string>();
  for (const v of derniers ?? []) if (!dernier.has(v.compte_id)) dernier.set(v.compte_id, v.date_publication_prevue);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const lignes = Object.entries(decks).map(([compteId, d]) => ({
    livraison_id: l.id,
    pod: l.pod,
    compte_id: compteId,
    langue: d.langue,
    date_publication_prevue: prochainJour(dernier.get(compteId) ?? null, aujourdhui),
    reaction_url: d.reaction_url,
    demo_url: demo.get(d.langue),
    texte_ecran: d.texte_ecran,
    legende: d.legende,
    musique_titre: l.musique_titre,
    musique_url: l.musique_url,
    source_url: l.source_url,
  }));
  const { error } = await supabase.from("pod_videos").insert(lignes);
  if (error) throw new Error(`vidéos : ${messageErreur(error)}`);
  await supabase
    .from("pod_livraisons")
    .update({ statut: "validee", decide_par: userId, decide_le: new Date().toISOString(), motif: null })
    .eq("id", l.id);
  return json({ ok: true, statut: "validee", videos: lignes.length });
}
