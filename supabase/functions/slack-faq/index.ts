import { signatureSlackValide } from "../_shared/comment_masters.ts";
import {
  ADMINS_SLACK,
  etatDepuisDecision,
  type EtatFaq,
  ETATS_EN_ATTENTE,
  type EvenementSlack,
  type LigneSuivie,
  MESSAGE_ATTENTE_SLACK,
  mentionneEquipe,
  propositionDe,
  reponseDansFil,
  type ReglagesFaq,
  type ReponseFaq,
  suiteDeFil,
  texteReponseSlack,
  type TriSlack,
  trierEvenementSlack,
} from "../_shared/faq.ts";
import {
  chargerBase,
  chargerManagersSlack,
  chargerReglagesFaq,
  demanderAuCerveau,
  jetonSlackFaq,
  lireFil,
  nomSlack,
  posterSlack,
  secretSignatureFaq,
} from "../_shared/faq_moteur.ts";
import { chargerModeSituations, colonnesSituation, situationSansRisque } from "../_shared/faq_situations_moteur.ts";
import { relierNouveau } from "../_shared/slack_relier.ts";
import { proposerLienSlack } from "../_shared/slack_connect.ts";
import { messageAGarder } from "../_shared/slack_messages.ts";
import { aDesImages } from "../_shared/slack_captures.ts";
import { texteSlackLu } from "../_shared/support_captures.ts";
import { json, messageErreur, secretCron, secretCronConnu, serviceClient } from "../_shared/supabase.ts";
import { bloquer, PAUSE } from "../_shared/pause.ts";
import { niveauQuestionPersonnelle, parleDeLAutrePlateforme, questionPersonnelle, texteRenvoiHelp } from "../_shared/support.ts";
import { idSalonUs, plateformeDuSalon as plateformeSalon, type PlateformePaie, REGLAGE_SALON_US, SALON_PAIE_MELLOW_ID } from "../_shared/salons_slack.ts";

const OS_URL = "https://sophia-marketing-orga.vercel.app";

/**
 * slack-faq — l'entrée Slack de la FAQ automatique (docs/faq-automatique.md).
 *
 * Appelée par Slack (appli « Sophia OS », Event Subscriptions, événement
 * `message.channels`) à chaque message des canaux publics où l'appli est. Pas de x-cron-secret ni de
 * JWT : c'est la signature Slack qui authentifie, comme `slack-interactions`.
 *
 * Slack veut son 200 en moins de 3 s, et la réponse du cerveau en prend
 * plusieurs : on accuse réception tout de suite et le travail continue en
 * arrière-plan (`EdgeRuntime.waitUntil`). Un événement renvoyé par Slack
 * (retry) ne donne pas deux réponses : un message = une ligne (index unique).
 *
 * Mode test (`reglages.faq_automatique.mode_slack`) : le cerveau tranche et
 * tout s'écrit dans `chatbot_questions`, mais rien ne part sur Slack.
 *
 * Événement `team_join` (à cocher dans l'appli, scope `users:read`) : le
 * nouveau membre est relié à son posteur s'il est sûr (0381, slack_relier.ts).
 * Événement `message.im` (scope `im:history`) : un posteur qui répond au bot
 * en DM a « répondu » à ses nudges (0384), et son message entre dans
 * `posteur_reponses` (partie E, 0406).
 * Un message dans un canal (hors DM) : `posteur_reaction_slack` (prompt 21,
 * A2, 0413), une réaction qui annule un Kill.
 */
Deno.serve(async (request) => {
  const signature = request.headers.get("x-slack-signature");
  if (!signature) return json({ error: "unauthorized" }, 401);

  const secret = secretSignatureFaq();
  if (!secret) return json({ error: "SLACK_HM_SIGNING_SECRET manquant" }, 500);

  const corps = await request.text();
  const valide = await signatureSlackValide(
    secret,
    request.headers.get("x-slack-request-timestamp"),
    corps,
    signature,
  );
  if (!valide) return json({ error: "signature Slack invalide" }, 401);

  let payload: {
    type?: string;
    challenge?: string;
    event?: EvenementSlack;
    authorizations?: Array<{ user_id?: string }>;
  };
  try {
    payload = JSON.parse(corps);
  } catch {
    return new Response("", { status: 200 });
  }

  // Vérification de l'URL, une fois, quand on la colle dans l'appli Slack.
  if (payload.type === "url_verification") {
    return new Response(payload.challenge ?? "", { status: 200, headers: { "content-type": "text/plain" } });
  }
  if (payload.type !== "event_callback" || !payload.event) return new Response("", { status: 200 });

  // Un posteur répond au bot en message direct : ses nudges sont « répondus » (0384).
  const ev = payload.event as unknown as {
    type?: string;
    channel_type?: string;
    user?: string;
    bot_id?: string;
    subtype?: string;
    ts?: string;
    text?: string;
  };
  if (ev.type === "message" && ev.channel_type === "im") {
    if (ev.user && !ev.bot_id && (!ev.subtype || ev.subtype === "file_share")) {
      // Partie E (0406) : le message est gardé, l'OS le classe et y répond (recrues-check).
      // 24/11 (Max) : une capture jointe est lue et décrite (« [Screenshot: …] ») avant d'être gardée.
      const db = serviceClient();
      const user = ev.user;
      const repondu = (async () => {
        // 05/12 : lue EN IMAGE par le modèle, avec le premier jeton Slack qui a files:read (_shared/support_captures.ts).
        const texte = aDesImages(payload.event) ? await texteSlackLu(payload.event as Parameters<typeof texteSlackLu>[0], { db }) : ev.text ?? "";
        await Promise.all([
          db.rpc("nudge_repondu_slack", { p_slack_user: user }),
          db.rpc("reponse_noter_slack", { p_slack_user: user, p_ts: ev.ts ?? null, p_texte: texte }),
        ]);
      })().catch((erreur) => console.error("[slack-faq] message.im", messageErreur(erreur)));
      const edgeIm = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
      if (edgeIm) edgeIm.waitUntil(repondu);
      else await repondu;
    }
    return new Response("", { status: 200 });
  }

  // Prompt 21, A2 : un message du posteur dans un canal (hors DM) compte comme
  // une réaction (plus de Kill) ; la suite (FAQ) continue comme avant.
  if (ev.type === "message" && ev.channel_type !== "im" && ev.user && !ev.bot_id && (!ev.subtype || ev.subtype === "file_share")) {
    const canal = (payload.event as unknown as { channel?: string }).channel ?? null;
    // Prompt 27 : le message est gardé (colonne Context de la masterlist), sans rien classer ni répondre.
    const garde = messageAGarder(canal, payload.event);
    if (garde) {
      const ecrit = Promise.resolve(serviceClient().from("slack_messages").upsert(garde, { onConflict: "canal,ts" }))
        .then(({ error }) => {
          if (error) console.error("[slack-faq] message gardé", error.message);
        })
        .catch((erreur) => console.error("[slack-faq] message gardé", messageErreur(erreur)));
      const edgeG = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
      if (edgeG) edgeG.waitUntil(ecrit);
      else await ecrit;
    }
    const reaction = Promise.resolve(serviceClient().rpc("posteur_reaction_slack", { p_slack_user: ev.user, p_canal: canal }))
      .then(({ error }) => {
        if (error) console.error("[slack-faq] réaction", error.message);
      })
      .catch((erreur) => console.error("[slack-faq] réaction", messageErreur(erreur)));
    const edgeR = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
    if (edgeR) edgeR.waitUntil(reaction);
    else await reaction;
  }

  // Un membre arrive dans le workspace : on le relie à son posteur (0381).
  if (payload.event.type === "team_join") {
    const user = (payload.event as unknown as { user?: { id?: string; is_bot?: boolean; deleted?: boolean } }).user;
    // Prompt 25 MAJ, 7a : relié à personne → un lien personnel par DM (interrupteur slack_lien_dm_auto).
    const lien = relierNouveau(serviceClient(), user).then(async (relie) => {
      const id = user?.id;
      if (relie || !id || user?.is_bot || user?.deleted) return;
      const db = serviceClient();
      if (await bloquer(db, { fonction: "slack", action: "lien_dm" })) return;
      const r = await proposerLienSlack(db, id, { osUrl: OS_URL, ecriture: Deno.env.get("SLACK_HM_BOT_TOKEN") ?? null });
      if (r.statut === "erreur") console.error("[slack-faq] lien DM", r.erreur);
    }).catch((erreur) => console.error("[slack-faq] team_join", messageErreur(erreur)));
    const edgeJoin = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
    if (edgeJoin) edgeJoin.waitUntil(lien);
    else await lien;
    return new Response("", { status: 200 });
  }

  const travail = traiter(payload.event, payload.authorizations?.[0]?.user_id ?? null).catch((erreur) =>
    console.error("[slack-faq]", messageErreur(erreur))
  );
  const edge = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (edge) edge.waitUntil(travail);
  else await travail;
  return new Response("", { status: 200 });
});

type Db = ReturnType<typeof serviceClient>;

async function traiter(ev0: EvenementSlack, botUserId: string | null): Promise<void> {
  const db = serviceClient();
  const reglages = await chargerReglagesFaq(db);

  const admins = new Set(Object.keys(ADMINS_SLACK));
  // 11/11 (0671) : #posting-help, #mellow-posters (ex-#ruul-posters, même id), #us-payments (0936, quand son id est
  // réglé et ajouté à support_salons) et #upwork-posters passent par le même bot
  // quand l'interrupteur support_slack_salons est sur on.
  const salons = await salonsSupport(db);
  const canaux = [...reglages.canaux_slack, ...salons];
  const token = jetonSlackFaq();
  // 24/11 (Max) : dans un canal suivi, les captures jointes sont lues et décrites (« [Screenshot: …] 📎 lien ») avant
  // le bot et le résumé ; une capture seule devient un message à part entière.
  const ev = ev0.channel && canaux.includes(ev0.channel) && !ev0.bot_id && aDesImages(ev0)
    ? { ...ev0, text: await texteSlackLu(ev0, { db }) }
    : ev0;
  const tri = trierEvenementSlack(ev, { canaux, admins, botUserId });
  if (tri.cas === "ignore") return;

  const managers = await chargerManagersSlack(db);
  // 13/11 (refonte, un seul cerveau) : un posteur (ni admin ni HM) passe par le cerveau du support
  // (page Contrôle) ; l'ancien bot FAQ ne garde que les HM.
  if (!admins.has(tri.auteur) && !managers.has(tri.auteur)) {
    // 03/12 : dans le salon de paie (Mellow et Ruul US), la plateforme suit le canal de paie du posteur.
    const plateforme = await plateformeDuMessage(db, tri.canal, tri.auteur);
    // 05/12 (Max) : un message qui tague l'équipe (« @Adrien … ») est pour elle : le support le garde, le bot se tait.
    const equipe_taguee = mentionneEquipe(tri.texte, new Set([...admins, ...managers.keys()]));
    try {
      if (tri.cas === "suite") {
        // 21/11 (Max) : le bot répond aussi dans le fil ; l'auteur et le ts servent quand le fil n'est pas une demande suivie.
        const nom = token ? await nomSlack(token, tri.auteur) : null;
        await appelSupport({ action: "slack_suite", canal: tri.canal, parent_ts: tri.parentTs, ts: tri.ts, auteur: tri.auteur, nom, texte: tri.texte, plateforme, equipe_taguee });
      } else {
        const nom = token ? await nomSlack(token, tri.auteur) : null;
        await appelSupport({ action: "slack_message", canal: tri.canal, ts: tri.ts, auteur: tri.auteur, texte: tri.texte, nom, plateforme, equipe_taguee });
      }
    } catch (e) {
      console.error("[slack-faq] support", messageErreur(e));
    }
    return;
  }
  if (reglages.mode_slack === "eteint") return;
  if (tri.cas === "suite") {
    await suivreFil(db, tri, new Set([...admins, ...managers.keys()]), token);
    return;
  }
  const support = salons.includes(tri.canal) && !managers.has(tri.auteur) && !admins.has(tri.auteur);
  if (support && questionPersonnelle(tri.texte)) {
    // Une question personnelle (son compte, sa paie) : réponse courte, vers Help.
    if (reglages.mode_slack === "actif" && token && !(await bloquer(db, { fonction: "faq", action: "reponse_slack", cible: tri.ts }))) {
      const envoi = await posterSlack(token, tri.canal, texteRenvoiHelp(OS_URL), tri.ts);
      if (!envoi.ok) console.error("[slack-faq] renvoi Help", envoi.error);
    }
    // 12/11 : la question ne se perd plus — elle est notée dans Support (paie → Max, le reste → Adrien).
    if (reglages.mode_slack === "actif") {
      const n = niveauQuestionPersonnelle(tri.texte);
      const posterId = await profilDuPoster(db, tri.auteur);
      const nom = token ? await nomSlack(token, tri.auteur) : null;
      const { data: aj, error: e } = await db.rpc("support_ajouter", {
        p: {
          poster_id: posterId, type: n.categorie === "paiement" ? "probleme" : "question", categorie: n.categorie, texte: tri.texte,
          source: "slack_salon", escalader: true, plateforme: await plateformeDuMessage(db, tri.canal, tri.auteur), bot_reponse: texteRenvoiHelp(OS_URL),
          bot_decision: "renvoi_help", slack_canal: tri.canal, slack_ts: tri.ts, slack_user: nom ?? tri.auteur,
        },
      });
      if (e) console.error("[slack-faq] support (question perso)", e.message);
      const idSupport = (aj as { id?: string } | null)?.id;
      if (idSupport) {
        await db.from("support_demandes").update({ niveau: n.niveau, raison: `Salon Slack : question perso (${n.categorie}).` })
          .eq("id", idSupport).is("niveau", null);
      }
    }
    return;
  }
  await repondre(db, tri, reglages, managers, token, support ? plateformeDuSalon(tri.canal) : undefined);
}

/** 13/11 : la fonction support, avec le secret des crons. */
async function appelSupport(corps: Record<string, unknown>): Promise<void> {
  await secretCron();
  const secret = secretCronConnu();
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/support`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(secret ? { "x-cron-secret": secret } : {}) },
    body: JSON.stringify(corps),
  });
  const data = await r.json().catch(() => ({})) as { ok?: boolean; error?: string };
  if (!r.ok || data.ok === false) throw new Error(data.error ?? `support : HTTP ${r.status}`);
}

/** 0671 : les salons du support, seulement si l'interrupteur est sur on. */
async function salonsSupport(db: Db): Promise<string[]> {
  const { data } = await db.from("reglages").select("cle, valeur").in("cle", ["support_slack_salons", "support_salons"]);
  const v = Object.fromEntries((data ?? []).map((r) => [r.cle as string, r.valeur]));
  if (v.support_slack_salons !== true && v.support_slack_salons !== "on") return [];
  return Array.isArray(v.support_salons) ? v.support_salons.map(String) : [];
}

/**
 * L'ancien bot (managers seulement) : #upwork-posters → Upwork ; #posting-help → tous (null). #mellow-posters
 * (ex-#ruul-posters, même id, _shared/salons_slack.ts) : sa base ne connaît que Ruul et Upwork, elle y reste Ruul.
 */
function plateformeDuSalon(canal: string): "ruul" | "upwork" | null {
  const p = plateformeSalon(canal);
  return p === "mellow" ? "ruul" : p;
}

/**
 * 03/12 : la plateforme d'un message d'un posteur. #us-payments (id du réglage us_payments_salon, null tant qu'il
 * n'est pas créé) → Ruul ; #mellow-posters → Mellow, sauf un posteur encore payé par Ruul ; sinon le salon seul.
 */
async function plateformeDuMessage(db: Db, canal: string, slackUserId: string): Promise<PlateformePaie | null> {
  let salonUs: string | null = null;
  try {
    const { data } = await db.from("reglages").select("valeur").eq("cle", REGLAGE_SALON_US).maybeSingle();
    salonUs = idSalonUs((data as { valeur?: unknown } | null)?.valeur);
  } catch { /* pas de réglage : pas de salon US */ }
  if (canal !== SALON_PAIE_MELLOW_ID) return plateformeSalon(canal, null, salonUs);
  try {
    const { data } = await db.from("profiles").select("canal_paie").eq("slack_user_id", slackUserId).limit(1).maybeSingle();
    return plateformeSalon(canal, (data as { canal_paie?: string | null } | null)?.canal_paie ?? null, salonUs);
  } catch {
    return plateformeSalon(canal, null, salonUs);
  }
}

async function repondre(
  db: Db,
  q: Extract<TriSlack, { cas: "question" }>,
  reglages: ReglagesFaq,
  managers: Map<string, string>,
  token: string | null,
  /** 0671 : une question d'un salon du support (undefined : #questions, comme avant). */
  support?: "ruul" | "upwork" | null,
): Promise<void> {
  const role = managers.has(q.auteur) ? "hiring_manager" : "poster";
  const userId = managers.get(q.auteur) ?? await profilDuPoster(db, q.auteur);
  const test = reglages.mode_slack !== "actif";

  const { data: ligne, error } = await db
    .from("chatbot_questions")
    .insert({
      source: "slack",
      role,
      user_id: userId,
      question: q.texte,
      slack_canal: q.canal,
      slack_ts: q.ts,
      slack_user_id: q.auteur,
      test,
    })
    .select("id")
    .single();
  if (error) {
    // Même message déjà reçu (retry de Slack) : déjà traité ou en cours.
    if ((error as { code?: string }).code === "23505") return;
    throw new Error(`chatbot_questions : ${messageErreur(error)}`);
  }

  const erreurs: string[] = [];
  const [nom, charge] = await Promise.all([
    token ? nomSlack(token, q.auteur) : Promise.resolve(null),
    chargerBase(db, role, support ?? null),
  ]);
  if (!charge.pages) erreurs.push("guide Notion pas encore copié (guides-notion)");

  // Prompt 21, Q : la situation de la personne (inconnue : Candidat). En
  // « on », la réponse de sa situation passe avant le cerveau ; en « test »,
  // elle est seulement notée sur la question.
  // En « test », elle tourne en même temps que le cerveau : rien n'attend.
  const modeSituations = await chargerModeSituations(db);
  const situation = modeSituations === "off"
    ? Promise.resolve(null)
    : situationSansRisque(db, { question: q.texte, posterId: userId, role });
  let sit = modeSituations === "on" ? await situation : null;

  let r: ReponseFaq | null = null;
  if (modeSituations === "on" && sit?.reponse) {
    r = { decision: "repondu", reponse: sit.reponse.texte, proposition: "", section: null };
  } else {
    try {
      r = await demanderAuCerveau({ canal: "slack", role, question: q.texte, base: charge.base });
    } catch (erreur) {
      erreurs.push(`cerveau : ${messageErreur(erreur)}`);
    }
  }
  if (modeSituations === "test") sit = await situation;
  // 0671 : dans le salon de paie Mellow / US, jamais Upwork ; dans #upwork-posters, jamais Ruul (la question va à l'équipe).
  if (support && r?.decision === "repondu" && parleDeLAutrePlateforme(r.reponse, support)) {
    r = { ...r, decision: "inconnu", reponse: "" };
  }

  const patch: Record<string, unknown> = {
    etat: r ? etatDepuisDecision(r.decision) : "a_traiter",
    slack_nom: nom,
    reponse_faq: r ? propositionDe(r) : null,
    section_guide: r?.section ?? null,
    ...colonnesSituation(sit),
  };

  // Rien ne part sans guide : sans lui, le cerveau dirait « je ne sais pas » à
  // tout le monde et chaque question recevrait le message d'attente. Une réponse
  // dont il n'est pas sûr attend la validation d'un admin : seul le message
  // d'attente part.
  if (!test && charge.pages) {
    const texte = r?.decision === "repondu"
      ? texteReponseSlack(r)
      : (!r || r.decision === "inconnu" || r.decision === "incertain") && reglages.message_attente
      ? MESSAGE_ATTENTE_SLACK
      : null;
    if (texte && !token) erreurs.push("jeton Slack absent (SLACK_HM_BOT_TOKEN)");
    // Le temps que le cerveau tranche, quelqu'un a pu répondre (l'équipe ou un
    // autre poster) : dans ce cas on se tait. Une réponse de l'équipe règle
    // aussi la question ; celle d'un poster la laisse à vérifier dans « À traiter ».
    const fil = texte && token ? await lireFil(token, q.canal, q.ts) : null;
    const equipe = new Set([...Object.keys(ADMINS_SLACK), ...managers.keys()]);
    const deja = fil ? reponseDansFil(fil, q.ts, q.auteur, equipe) : null;
    if (deja) {
      patch.reponse_humaine = deja.texte;
      patch.reponse_humaine_par = ADMINS_SLACK[deja.user] ?? (await nomSlack(token!, deja.user)) ?? deja.user;
      if (deja.equipe && ETATS_EN_ATTENTE.includes(patch.etat as EtatFaq)) {
        patch.etat = "traite_slack";
        patch.traite_at = new Date().toISOString();
      }
    } else if (texte && token && (await bloquer(db, { fonction: "faq", action: "reponse_slack", cible: q.ts }))) {
      // Prompt 22 : en pause, le bot ne répond pas (la question reste à traiter).
      erreurs.push(`Slack : ${PAUSE}`);
    } else if (texte && token) {
      const envoi = await posterSlack(token, q.canal, texte, q.ts);
      if (envoi.ok) {
        patch.reponse = texte;
        patch.envoye_at = new Date().toISOString();
        patch.slack_reponse_ts = envoi.ts ?? null;
      } else {
        erreurs.push(`Slack : ${envoi.error}`);
      }
    }
  }
  // 0671 : un salon du support où le bot ne sait pas (ou personne de l'équipe n'a répondu) → Support › Questions.
  if (support !== undefined && !test && (!r || ["inconnu", "incertain", "bug"].includes(r.decision)) && patch.etat !== "traite_slack") {
    const { data: aj, error: e } = await db.rpc("support_ajouter", {
      p: {
        poster_id: userId, type: "question", categorie: null, texte: q.texte, source: "slack_salon", escalader: true,
        plateforme: support, brouillon: r ? (r.proposition || r.reponse || null) : null, bot_decision: r?.decision ?? "erreur",
        slack_canal: q.canal, slack_ts: q.ts, slack_user: nom ?? q.auteur,
      },
    });
    if (e) erreurs.push(`support : ${e.message}`);
    // 12/11 (Support propre) : une question de salon que le bot ne sait pas régler va à Adrien.
    const idSupport = (aj as { id?: string } | null)?.id;
    if (idSupport) {
      await db.from("support_demandes").update({ niveau: "adrien", raison: `Salon Slack : le bot ne sait pas (${r?.decision ?? "erreur"}).` })
        .eq("id", idSupport).is("niveau", null);
    }
  }
  if (erreurs.length) patch.erreur = erreurs.join(" · ");

  const { error: majErreur } = await db.from("chatbot_questions").update(patch).eq("id", ligne.id);
  if (majErreur) throw new Error(`chatbot_questions (décision) : ${messageErreur(majErreur)}`);
}

async function suivreFil(
  db: Db,
  s: Extract<TriSlack, { cas: "suite" }>,
  equipe: Set<string>,
  token: string | null,
): Promise<void> {
  const { data: ligne, error } = await db
    .from("chatbot_questions")
    .select("id, etat, slack_user_id, envoye_at, reponse_humaine, it_statut")
    .eq("slack_canal", s.canal)
    .eq("slack_ts", s.parentTs)
    .maybeSingle();
  if (error) throw new Error(`chatbot_questions (fil) : ${messageErreur(error)}`);
  if (!ligne) return;

  const suite = suiteDeFil(ligne as LigneSuivie, s.auteur, s.texte, equipe);
  if (!suite) return;
  const patch: Record<string, unknown> = { ...suite };
  if (patch.reponse_humaine_par) {
    patch.reponse_humaine_par = ADMINS_SLACK[s.auteur] ?? (token ? await nomSlack(token, s.auteur) : null) ?? s.auteur;
  }
  if (patch.etat === "traite_slack") patch.traite_at = new Date().toISOString();
  if (patch.it_statut) patch.it_maj_at = new Date().toISOString();

  const { error: majErreur } = await db.from("chatbot_questions").update(patch).eq("id", ligne.id);
  if (majErreur) throw new Error(`chatbot_questions (fil) : ${messageErreur(majErreur)}`);
}

/** Les posters arrivés par le site sont les seuls dont l'OS connaît l'ID Slack. */
async function profilDuPoster(db: Db, slackUserId: string): Promise<string | null> {
  // L'ID Slack du posteur (0381), puis la cohorte Ruul.
  const { data: profil } = await db
    .from("profiles")
    .select("id")
    .eq("slack_user_id", slackUserId)
    .limit(1)
    .maybeSingle();
  if (profil?.id) return profil.id as string;
  const { data } = await db
    .from("hub_posteurs")
    .select("profile_id")
    .eq("slack_user_id", slackUserId)
    .not("profile_id", "is", null)
    .limit(1)
    .maybeSingle();
  return (data?.profile_id as string | undefined) ?? null;
}
