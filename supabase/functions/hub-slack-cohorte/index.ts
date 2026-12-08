import { jetonSlackFaq } from "../_shared/faq_moteur.ts";
import { ajouterAuSalon, inviterDansSalon } from "../_shared/slack_cohorte.ts";
import { idSalonUs, REGLAGE_SALON_US, SALON_PAIE_MELLOW_ID, SALON_POSTING_HELP_ID, SALON_UPWORK_ID } from "../_shared/salons_slack.ts";
import {
  assertAuthorised,
  json,
  messageErreur,
  serviceClient,
} from "../_shared/supabase.ts";

// Salon privé de la cohorte Ruul (#ruul-questions). Un renommage dans Slack
// garde l'id ; un autre salon se règle par le secret, sans redéploiement.
// 03/12 : renommé #mellow-posters au lancement (même id) : les nouvelles recrues du site sont payées par Mellow.
const SALON_DEFAUT = SALON_PAIE_MELLOW_ID;
// Au-delà, le poster a sans doute rejoint Slack avec une autre adresse que
// celle du formulaire : le point du matin le signale, on arrête de chercher.
const FENETRE_JOURS = 30;
// 0676 : au plus 40 invitations par passage, une toutes les 1,2 s (limite de Slack).
const MAX_INVITATIONS = 40;
const PAUSE_MS = 1200;
// 03/12 (option A) : #mellow-posters (ex-#ruul-posters, même id) pour les posteurs Mellow ; les posteurs US payés par
// Ruul ont #us-payments, dont l'id est dans le réglage us_payments_salon (0936), null tant qu'il n'est pas créé.
const SALON_MELLOW = SALON_PAIE_MELLOW_ID;
const SALON_UPWORK = SALON_UPWORK_ID;
// #mellow-posters, #upwork-posters, #posting-help (+ #us-payments quand son id est réglé).
const SALONS_A_COMPTER = [SALON_MELLOW, SALON_UPWORK, SALON_POSTING_HELP_ID];

/** L'id de #us-payments (réglage us_payments_salon) ; null tant que le salon n'est pas créé : rien ne l'utilise. */
// deno-lint-ignore no-explicit-any
async function salonUs(supabase: any): Promise<string | null> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", REGLAGE_SALON_US).maybeSingle();
  return idSalonUs(data?.valeur);
}
// Le bot n'est pas membre du salon ou n'a pas le droit : on essaie l'autre bot, sinon on saute le salon.
const ACCES_REFUSE =
  /channel_not_found|not_in_channel|missing_scope|not_authed|invalid_auth|restricted_action/;

/**
 * hub-slack-cohorte — appelée toutes les 15 minutes par le cron du même nom
 * (migration 0304, docs/hub-posteurs.md).
 *
 * Le lien d'invitation des emails fait entrer le poster dans le workspace
 * Slack, mais pas dans le salon privé de la cohorte. Pour chaque poster créé
 * depuis le site et pas encore placé, le bot (secret `SLACK_BOT_TOKEN2`) le
 * retrouve par son email perso et l'invite dans le salon, puis pose
 * `hub_posteurs.slack_ajoute_le`. Un poster pas encore dans Slack est
 * simplement repris au passage suivant.
 *
 *   0592 : aussi, chaque posteur Ruul au Slack relié rejoint #ruul-posters et
 *   #posting-help (ruul_slack_salons_a_faire / ruul_slack_salon_noter).
 *   0676 : et chaque posteur Upwork au Slack relié rejoint #upwork-posters
 *   (slack_salons_a_faire ; 40 invitations au plus par passage).
 *   0933 (03/12) : et chaque posteur Mellow au Slack relié rejoint #mellow-posters (ex-#ruul-posters, même id)
 *   et #posting-help (réglage mellow_slack_salons).
 *   0936 (03/12, option A) : un posteur US payé par Ruul rejoint #posting-help et #us-payments, seulement quand l'id
 *   de #us-payments est réglé (us_payments_salon) ; avant, il n'est ajouté à aucun salon de paie.
 *
 *   {}                → le passage
 *   { apercu: true }  → qui serait cherché, sans appeler Slack ni rien écrire
 *   { compter: true } → le nombre de membres des salons des posteurs (lecture seule)
 *   { croises: true } → posteurs dans le salon de l'autre plateforme (lecture seule)
 *   { croises: true, retirer: ["U…"] } → et retire ces IDs Slack du salon croisé
 *   { max: 60 }       → au plus 60 invitations dans ce passage
 *   { inviter: { salon: "C…", users: ["U…"] } } → invite ces IDs Slack dans ce salon (admin, ex. HM dans #managers-hq)
 */
Deno.serve(async (request) => {
  const denied = await assertAuthorised(request);
  if (denied) return denied;

  let apercu = false;
  let compter = false;
  let croises = false;
  let retirer: string[] = [];
  let max = MAX_INVITATIONS;
  let inviter: { salon: string; users: string[] } | null = null;
  try {
    const corps = await request.json();
    apercu = Boolean(corps?.apercu);
    compter = Boolean(corps?.compter);
    croises = Boolean(corps?.croises);
    const inv = corps?.inviter;
    if (inv && typeof inv.salon === "string" && /^[CG][A-Z0-9]+$/.test(inv.salon) && Array.isArray(inv.users)) {
      const users = inv.users.filter((x: unknown): x is string => typeof x === "string" && /^U[A-Z0-9]+$/.test(x)).slice(0, 30);
      if (users.length) inviter = { salon: inv.salon, users };
    }
    retirer = Array.isArray(corps?.retirer) ? corps.retirer.filter((x: unknown) => typeof x === "string" && /^U[A-Z0-9]+$/.test(x)) : [];
    if (Number.isFinite(Number(corps?.max)) && Number(corps.max) > 0) {
      max = Math.min(200, Number(corps.max));
    }
  } catch {
    // Corps vide : passage du cron.
  }

  const supabase = serviceClient();
  try {
    const depuis = new Date(Date.now() - FENETRE_JOURS * 86_400_000)
      .toISOString();
    const { data: posteurs, error } = await supabase
      .from("hub_posteurs")
      .select("hub_id, email_perso")
      .eq("statut", "cree")
      .is("slack_ajoute_le", null)
      .not("email_perso", "is", null)
      .gte("created_at", depuis)
      .limit(100);
    if (error) throw error;
    // 0592 / 0676 : chaque posteur actif au Slack relié dans le salon de sa plateforme
    // (Mellow : #mellow-posters et #posting-help ; Ruul US : #posting-help, + #us-payments quand son id est réglé ;
    // Upwork : #upwork-posters).
    const { data: salonsAFaire, error: errSalons } = await supabase.rpc(
      "slack_salons_a_faire",
    );
    if (errSalons) throw errSalons;
    const aFaire = (salonsAFaire ?? []) as {
      poster_id: string;
      slack_user_id: string;
      salon: string;
    }[];
    if (apercu) {
      const parSalon: Record<string, number> = {};
      for (const a of aFaire) parSalon[a.salon] = (parSalon[a.salon] ?? 0) + 1;
      return json({
        ok: true,
        a_chercher: (posteurs ?? []).map((p) => p.email_perso),
        salons: parSalon,
      });
    }

    const token = Deno.env.get("SLACK_BOT_TOKEN2");
    if (!token) {
      return json({ ok: false, error: "SLACK_BOT_TOKEN2 manquant" }, 500);
    }
    // 0676 : le bot « Sophia OS » (FAQ) d'abord, puis celui du site : le premier qui est membre du salon invite.
    const jetons = [jetonSlackFaq(), token].filter((j, i, l): j is string =>
      !!j && l.indexOf(j) === i
    );
    if (inviter) {
      // Le premier bot membre du salon invite ; un bot absent du salon passe la main à l'autre.
      const resultats: Record<string, string> = {};
      for (const u of inviter.users) {
        let issue = "";
        for (const j of jetons) {
          const r = await inviterDansSalon(j, inviter.salon, u);
          issue = r.cas === "erreur" ? r.erreur : r.cas;
          if (r.cas !== "erreur" || !/not_in_channel|channel_not_found|missing_scope/.test(r.erreur)) break;
        }
        resultats[u] = issue;
      }
      return json({ ok: true, salon: inviter.salon, resultats });
    }
    if (compter) {
      return json({ ok: true, salons: await compterSalons(supabase, jetons) });
    }
    if (croises) {
      return json({ ok: true, ...(await salonsCroises(supabase, jetons, retirer)) });
    }
    const salonsRuul = await ajouterSalonsRuul(
      supabase,
      jetons,
      aFaire.slice(0, max),
    );
    if (!posteurs?.length) {
      return json({
        ok: true,
        ajoutes: 0,
        deja: 0,
        absents: 0,
        erreurs: [],
        salons_ruul: salonsRuul,
      });
    }
    const salon = Deno.env.get("SLACK_RUUL_CHANNEL_ID") || SALON_DEFAUT;

    let ajoutes = 0, deja = 0, absents = 0;
    const erreurs: { hub_id: string; erreur: string }[] = [];
    for (const p of posteurs) {
      const issue = await ajouterAuSalon(token, salon, String(p.email_perso));
      if (issue.cas === "absent") {
        absents++;
        continue;
      }
      if (issue.cas === "erreur") {
        erreurs.push({ hub_id: p.hub_id, erreur: issue.erreur });
        continue;
      }
      if (issue.cas === "ajoute") ajoutes++;
      else deja++;
      const { error: majErreur } = await supabase
        .from("hub_posteurs")
        .update({
          slack_ajoute_le: new Date().toISOString(),
          slack_user_id: issue.userId,
        })
        .eq("hub_id", p.hub_id);
      if (majErreur) {
        erreurs.push({ hub_id: p.hub_id, erreur: `maj: ${majErreur.message}` });
      }
    }
    return json({
      ok: true,
      ajoutes,
      deja,
      absents,
      erreurs,
      salons_ruul: salonsRuul,
    });
  } catch (error) {
    return json({ ok: false, error: messageErreur(error) }, 500);
  }
});

/**
 * 0592 : un posteur Ruul dont le compte Slack est relié rejoint #ruul-posters
 * et #posting-help (jamais #upwork-posters ni les salons de zone). Chaque essai
 * est noté (ruul_slack_salons) ; 5 essais au plus par salon.
 */
// deno-lint-ignore no-explicit-any
async function ajouterSalonsRuul(
  supabase: any,
  jetons: string[],
  aFaire: { poster_id: string; slack_user_id: string; salon: string }[],
) {
  let ajoutes = 0;
  let traites = 0;
  const erreurs: string[] = [];
  // Le jeton qui marche pour chaque salon ; null : aucun bot n'y a accès (salon sauté, sans compter d'essai).
  const jetonDuSalon = new Map<string, string | null>();
  for (const [i, a] of aFaire.entries()) {
    if (jetonDuSalon.get(a.salon) === null) continue;
    // conversations.invite : environ 50 appels par minute (Slack, palier 3).
    if (i > 0) await new Promise((r) => setTimeout(r, PAUSE_MS));
    const candidats = jetonDuSalon.has(a.salon)
      ? [jetonDuSalon.get(a.salon)!]
      : jetons;
    let issue: Awaited<ReturnType<typeof inviterDansSalon>> = {
      cas: "erreur",
      erreur: "invite: aucun jeton",
    };
    for (const j of candidats) {
      issue = await inviterDansSalon(j, a.salon, a.slack_user_id);
      if (!(issue.cas === "erreur" && ACCES_REFUSE.test(issue.erreur))) {
        jetonDuSalon.set(a.salon, j);
        break;
      }
    }
    // Slack demande d'attendre : on s'arrête là, sans compter d'essai ; le passage suivant reprend.
    if (issue.cas === "erreur" && /ratelimited/.test(issue.erreur)) {
      erreurs.push(`arrêt : ${issue.erreur}`);
      break;
    }
    // Aucun bot n'a accès au salon (pas membre, droit manquant) : ce n'est pas la faute du posteur.
    if (issue.cas === "erreur" && ACCES_REFUSE.test(issue.erreur)) {
      jetonDuSalon.set(a.salon, null);
      erreurs.push(
        `${a.salon} : aucun bot n'y a accès (${issue.erreur}) ; ajoutez le bot Sophia OS au salon`,
      );
      continue;
    }
    traites++;
    const ok = issue.cas === "ajoute" || issue.cas === "deja_dedans";
    if (issue.cas === "ajoute") ajoutes++;
    if (issue.cas === "erreur") {
      erreurs.push(`${a.poster_id} ${a.salon} : ${issue.erreur}`);
    }
    const { error } = await supabase.rpc("ruul_slack_salon_noter", {
      p_poster: a.poster_id,
      p_salon: a.salon,
      p_ok: ok,
      p_erreur: issue.cas === "erreur" ? issue.erreur : null,
    });
    if (error) {
      erreurs.push(`${a.poster_id} ${a.salon} : noter : ${error.message}`);
    }
  }
  return { a_faire: aFaire.length, traites, ajoutes, erreurs };
}

/** 0676 : le nombre de membres de chaque salon des posteurs, et combien de posteurs actifs reliés y sont. */
// deno-lint-ignore no-explicit-any
async function compterSalons(supabase: any, jetons: string[]) {
  const { data: profils } = await supabase.from("profiles").select(
    "slack_user_id, canal_paie",
  ).eq("is_active", true).not("slack_user_id", "is", null);
  const parId = new Map<string, string>(
    (profils ?? []).map((
      p: { slack_user_id: string; canal_paie: string },
    ) => [p.slack_user_id, p.canal_paie]),
  );
  const res: Record<string, unknown> = {};
  const us = await salonUs(supabase);
  for (const salon of us ? [...SALONS_A_COMPTER, us] : SALONS_A_COMPTER) {
    const { membres, erreur } = await membresSalon(salon, jetons);
    const posteurs = membres.filter((m) => parId.has(m));
    res[salon] = erreur ? { erreur } : {
      membres: membres.length,
      posteurs_actifs: posteurs.length,
      upwork: posteurs.filter((m) => parId.get(m) === "upwork").length,
      ruul: posteurs.filter((m) => parId.get(m) === "ruul").length,
      mellow: posteurs.filter((m) => parId.get(m) === "mellow").length,
    };
  }
  return res;
}

/** Les membres d'un salon (le premier bot qui y a accès). */
async function membresSalon(salon: string, jetons: string[]): Promise<{ membres: string[]; erreur: string | null; jeton: string | null }> {
  let membres: string[] = [];
  let erreur: string | null = null;
  for (const token of jetons) {
    membres = [];
    erreur = null;
    let curseur = "";
    for (let page = 0; page < 20; page++) {
      const r = await fetch(
        `https://slack.com/api/conversations.members?channel=${salon}&limit=1000${curseur ? `&cursor=${encodeURIComponent(curseur)}` : ""}`,
        { headers: { authorization: `Bearer ${token}` } },
      );
      const j = await r.json().catch(() => ({ ok: false, error: `http_${r.status}` }));
      if (!j.ok) {
        erreur = String(j.error);
        break;
      }
      membres.push(...(j.members ?? []));
      curseur = j.response_metadata?.next_cursor ?? "";
      if (!curseur) break;
    }
    if (!erreur) return { membres, erreur: null, jeton: token };
  }
  return { membres, erreur, jeton: null };
}

/**
 * URGENT 12/11 : posteurs actifs reliés qui sont dans le salon de l'autre plateforme
 * (Upwork dans #mellow-posters ; Ruul ou Mellow dans #upwork-posters ; Upwork ou Mellow dans #us-payments quand son id
 * est réglé). Les posteurs Ruul encore dans #mellow-posters ne sont pas signalés (ils y étaient avant le lancement). Lecture seule, sauf les
 * IDs Slack passés dans `retirer` (retirés du salon croisé, par conversations.kick).
 */
// deno-lint-ignore no-explicit-any
export async function salonsCroises(supabase: any, jetons: string[], retirer: string[]) {
  const { data: profils } = await supabase.from("profiles")
    .select("id, prenom, nom, slack_user_id, canal_paie")
    .eq("is_active", true).not("slack_user_id", "is", null);
  const parId = new Map<string, { id: string; nom: string; canal: string }>(
    (profils ?? []).map((p: { id: string; prenom: string | null; nom: string | null; slack_user_id: string; canal_paie: string }) => [
      p.slack_user_id,
      { id: p.id, nom: [p.prenom, p.nom].filter(Boolean).join(" "), canal: p.canal_paie },
    ]),
  );
  const croises: { salon: string; slack_user_id: string; poster_id: string; nom: string; canal_paie: string; retire?: string }[] = [];
  const erreurs: string[] = [];
  // 03/12 : un posteur Mellow dans #upwork-posters est croisé lui aussi ; #us-payments seulement quand son id est réglé.
  const us = await salonUs(supabase);
  const paires: [string, readonly string[]][] = [[SALON_MELLOW, ["upwork"]], [SALON_UPWORK, ["ruul", "mellow"]]];
  if (us) paires.push([us, ["upwork", "mellow"]]);
  for (const [salon, interdits] of paires) {
    const { membres, erreur, jeton } = await membresSalon(salon, jetons);
    if (erreur || !jeton) {
      erreurs.push(`${salon} : ${erreur}`);
      continue;
    }
    for (const m of membres) {
      const p = parId.get(m);
      if (!p || !interdits.includes(p.canal)) continue;
      const ligne: (typeof croises)[number] = { salon, slack_user_id: m, poster_id: p.id, nom: p.nom, canal_paie: p.canal };
      if (retirer.includes(m)) {
        const r = await fetch("https://slack.com/api/conversations.kick", {
          method: "POST",
          headers: { authorization: `Bearer ${jeton}`, "content-type": "application/json; charset=utf-8" },
          body: JSON.stringify({ channel: salon, user: m }),
        });
        const j = await r.json().catch(() => ({ ok: false, error: `http_${r.status}` }));
        ligne.retire = j.ok ? "ok" : String(j.error);
      }
      croises.push(ligne);
    }
  }
  return { croises, erreurs };
}
