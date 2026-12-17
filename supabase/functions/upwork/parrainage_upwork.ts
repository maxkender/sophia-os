/**
 * 17/12 : les parrainages via Upwork, branchés sur la base et l'API Upwork (compte de Max, organisation VIk
 * Studios). Les lectures passent par `lire` (retry), les écritures par `ecrire` (grand interrupteur, journal
 * upwork_appels, jamais de nouvel essai sauf un 429). Le passage lui-même : _shared/parrainage_upwork_passage.ts.
 *
 * Budget du jour : la relance (une conversation à deux, nouvelle) est un « message » noté comme les autres
 * (upwork_appels.action = 'message') : elle compte dans les 45 conversations du jour et ne part que s'il en
 * reste hors réserve (bienvenues, Kill). L'invitation, elle, n'ouvre pas de conversation tant que l'ami ne
 * répond pas : elle a son propre plafond (20 par jour) et ne part pas non plus quand le budget du jour est épuisé.
 */
import {
  emailUpwork,
  lireReglage,
  MUTATION_INVITER,
  MUTATION_OFFRE,
  MUTATION_SALON_AMI,
  REQUETE_ANNONCE,
  REQUETE_INVITATION,
  REQUETE_INVITATIONS,
  REQUETE_MESSAGES,
  REQUETE_OFFRE,
  REQUETE_PROFIL,
  REQUETE_SALON_AMI,
  type ReglageParrainageUpwork,
} from "../_shared/parrainage_upwork.ts";
import {
  type BilanPassage,
  debutJourParis,
  type Etape,
  type LigneParrainage,
  type MessageAmi,
  passageParrainage,
  type PortParrainage,
} from "../_shared/parrainage_upwork_passage.ts";
import { MUTATION_MESSAGE, ORG_VIK } from "../_shared/upwork.ts";
import { choisirCompte, type CompteDuJour, UPWORK_USER_MAX } from "../_shared/upwork_comptes.ts";
import { serviceClient } from "../_shared/supabase.ts";
import { envoyerSuivi } from "../_shared/emails.ts";

/**
 * Le lien « stop » obligatoire de l'email (List-Unsubscribe). Les parrainages via Upwork n'ont pas de jeton
 * de désinscription : à brancher avant d'allumer email_actif (voir le rapport de la PR).
 */
const STOP_EMAIL = "https://mbikecieskoobeizixig.supabase.co/functions/v1/parrainage?desinscrire=00000000-0000-0000-0000-000000000000";

type Supabase = ReturnType<typeof serviceClient>;

type Lire = (
  supabase: Supabase,
  o: { par: string | null; action: string; query: string; variables?: Record<string, unknown>; tenant?: string | null; compte?: string },
  // deno-lint-ignore no-explicit-any
) => Promise<{ data: any; erreur: string | null; statut: number | null }>;

type Ecrire = (
  supabase: Supabase,
  o: { par: string | null; action: string; query: string; variables: Record<string, unknown>; tenant: string | null; contrat: string; compte?: string },
  // deno-lint-ignore no-explicit-any
) => Promise<{ data: any; erreur: string | null }>;

/** La clé « contrat » d'un parrainage dans le journal (upwork_appels.contrat) et le budget du jour. */
export const contratParrainage = (referral: string) => `parrainage:${referral}`;

const LIMITE_ROOMS = /maximum number of rooms|rate limit|too many/i;
const INTROUVABLE = /not ?found|does not exist|no such|invalid profile|unknown profile|cannot find/i;

export function portUpwork(supabase: Supabase, par: string | null, lire: Lire, ecrire: Ecrire, reglage: ReglageParrainageUpwork): PortParrainage {
  const lireVik = (action: string, query: string, variables: Record<string, unknown>) =>
    lire(supabase, { par, action, query, variables, tenant: ORG_VIK });

  const budgetLibre = async (contrat: string | null): Promise<{ restant: number | null; refus: string | null }> => {
    const { data, error } = await supabase.rpc("upwork_budget_jour", { p_contrat: contrat });
    if (error) return { restant: null, refus: `budget Upwork illisible : ${error.message}` };
    const b = data as { max: number; reserve: number; restant: number; comptes?: CompteDuJour[] };
    const choix = choisirCompte(b.comptes ?? [], { max: b.max, reserve: b.reserve, prioritaire: false });
    return { restant: Number(b.restant ?? 0), refus: choix.compte === null ? choix.raison : null };
  };

  return {
    async paysEtat(pays) {
      const { data } = await supabase.from("parrainage_pays").select("envoi_auto, recrutement_ouvert").eq("pays", pays).maybeSingle();
      return data ? { envoi_auto: data.envoi_auto === true, recrutement_ouvert: data.recrutement_ouvert === true } : null;
    },
    async invitesDepuis(debut) {
      const { count } = await supabase.from("parrainage_upwork").select("referral_id", { count: "exact", head: true }).gte("invite_at", debut);
      return count ?? 0;
    },
    async offresPaysDepuis(pays, lundi) {
      const debut = debutJourParis(new Date(`${lundi}T12:00:00Z`));
      const { count } = await supabase.from("parrainage_upwork").select("referral_id", { count: "exact", head: true })
        .eq("pays", pays).gte("offre_at", debut);
      return count ?? 0;
    },
    async budgetUpwork() {
      // Plus rien hors réserve aujourd'hui (ou compte de Max déconnecté, limite d'Upwork) : aucune invitation.
      const b = await budgetLibre(null);
      return b.refus ? 0 : b.restant;
    },
    async annonce(pays) {
      const { data } = await supabase.rpc("parrainage_upwork_annonce", { p_pays: pays });
      const a = ((data ?? []) as { job_id: string; titre: string | null }[])[0];
      return a?.job_id ? { job_id: String(a.job_id), titre: a.titre ?? null } : null;
    },
    async statutAnnonce(job) {
      const r = await lireVik("parrainage_annonce", REQUETE_ANNONCE, { id: job });
      return r.data?.jobPosting?.info?.status ?? null;
    },
    async tarif(pays) {
      const { data } = await supabase.rpc("parrainage_upwork_tarif", { p_pays: pays });
      const n = Number(data);
      return Number.isFinite(n) && n > 0 ? n : null;
    },
    async profil(cle) {
      const r = await lireVik("parrainage_profil", REQUETE_PROFIL, { cle });
      const p = r.data?.freelancerProfileByProfileKey;
      if (!p) {
        if (r.erreur && !INTROUVABLE.test(r.erreur)) return { erreur: r.erreur };
        return null;
      }
      const id = p.userDetails?.id ? String(p.userDetails.id) : null;
      if (!id) return { erreur: "profil lu sans id Upwork" };
      return {
        id,
        nid: p.userDetails?.nid ? String(p.userDetails.nid) : null,
        nom: p.fullName ?? p.userDetails?.name ?? null,
        prenom: p.firstName ?? null,
        pays: p.countryDetails?.twoLetterAbbreviation ?? null,
      };
    },
    async doublon(f, l) {
      const { data, error } = await supabase.rpc("parrainage_upwork_doublon", { p_referral: l.referral_id, p_freelancer: f.id, p_nid: f.nid ?? null });
      if (error) throw new Error(`doublon illisible : ${error.message}`);
      return (data as string | null) ?? null;
    },
    async invitationExistante(job, freelancer) {
      const r = await lireVik("parrainage_invitations", REQUETE_INVITATIONS, { job, freelancers: [freelancer] });
      // deno-lint-ignore no-explicit-any
      const edges: any[] = r.data?.clientInvitationsActive?.edges ?? [];
      return edges.some((e) => !["Withdrawn", "Declined", "Rejected", "Invalid"].includes(String(e?.node?.statusDetails?.status ?? "")));
    },
    async inviter({ job, freelancer, texte, ligne }) {
      const b = await budgetLibre(null);
      if (b.refus) return { ok: false, erreur: b.refus, budget: true };
      const r = await ecrire(supabase, {
        par, action: "parrainage_invitation", query: MUTATION_INVITER, tenant: ORG_VIK, contrat: contratParrainage(ligne.referral_id),
        variables: { input: { jobPostingId: job, freelancerId: freelancer, invitationLetter: texte } },
      });
      const id = r.data?.createClientJobInvitation;
      if (r.erreur || !id) return { ok: false, erreur: r.erreur ?? "invitation sans id", budget: LIMITE_ROOMS.test(r.erreur ?? "") };
      return { ok: true, valeur: String(id) };
    },
    async lireInvitation(l) {
      let statut: string | null = null;
      let room: string | null = l.room_id;
      if (l.job_id && l.invitation_id) {
        const r = await lireVik("parrainage_invitation_lire", REQUETE_INVITATION, { org: ORG_VIK, job: l.job_id, id: l.invitation_id });
        const inv = r.data?.clientInvitation;
        statut = inv?.statusDetails?.status ?? null;
        room = inv?.acceptanceDetails?.room?.id ? String(inv.acceptanceDetails.room.id) : room;
      }
      if (!room && l.freelancer_id) {
        const r = await lireVik("parrainage_salon", REQUETE_SALON_AMI, { user: l.freelancer_id, org: ORG_VIK });
        room = r.data?.oneOnOneRoom?.id ? String(r.data.oneOnOneRoom.id) : null;
      }
      const messages: MessageAmi[] = [];
      if (room) {
        const r = await lireVik("parrainage_messages", REQUETE_MESSAGES, { room });
        // deno-lint-ignore no-explicit-any
        for (const e of (r.data?.roomStories?.edges ?? []) as any[]) {
          const n = e?.node;
          if (!n?.message) continue;
          // Seuls les messages écrits après l'invitation comptent (une ancienne conversation ne dit pas « yes »).
          const at = n.createdDateTime ? new Date(isNaN(Number(n.createdDateTime)) ? n.createdDateTime : Number(n.createdDateTime)).toISOString() : null;
          if (l.invite_at && at && at < l.invite_at) continue;
          messages.push({ texte: String(n.message), at, de_ami: Boolean(l.freelancer_id) && String(n.user?.id ?? "") === l.freelancer_id });
        }
      }
      return { statut, room_id: room, messages };
    },
    async relancer(l, texte) {
      const contrat = contratParrainage(l.referral_id);
      const b = await budgetLibre(contrat);
      if (b.refus) return { ok: false, erreur: b.refus, budget: true };
      let room = l.room_id;
      if (!room) {
        const s = await ecrire(supabase, {
          par, action: "parrainage_salon", query: MUTATION_SALON_AMI, tenant: ORG_VIK, contrat,
          variables: { user: l.freelancer_id, org: ORG_VIK },
        });
        room = s.data?.roomCreate1on1IfNotExists?.id ? String(s.data.roomCreate1on1IfNotExists.id) : null;
        if (!room) return { ok: false, erreur: s.erreur ?? "conversation non ouverte", budget: LIMITE_ROOMS.test(s.erreur ?? "") };
      }
      // action « message » : compté dans le budget du jour (upwork_budget_jour), comme toutes les conversations.
      const m = await ecrire(supabase, {
        par, action: "message", query: MUTATION_MESSAGE, tenant: ORG_VIK, contrat,
        variables: { input: { roomId: room, message: texte } },
      });
      if (m.erreur || !m.data?.createRoomStoryV2?.id) return { ok: false, erreur: m.erreur ?? "message sans id", budget: LIMITE_ROOMS.test(m.erreur ?? "") };
      return { ok: true, valeur: room };
    },
    async envoyerOffre(l, entree) {
      const r = await ecrire(supabase, {
        par, action: "parrainage_offre", query: MUTATION_OFFRE, tenant: ORG_VIK, contrat: contratParrainage(l.referral_id),
        variables: { input: entree },
      });
      const id = r.data?.createContractProposal?.id;
      if (r.erreur || !id) return { ok: false, erreur: r.erreur ?? "offre sans id" };
      return { ok: true, valeur: String(id) };
    },
    async emailUpwork(l) {
      if (!l.email) return { ok: false, erreur: "pas d'email" };
      // Éteint (par défaut) : rien ne part, le passage note « simule ».
      if (!reglage.email_actif) return { ok: true, valeur: "simule" };
      const e = emailUpwork(l.prenom, l.parrain_prenom ?? "");
      const r = await envoyerSuivi({ to: l.email, objet: e.objet, html: e.html, texte: e.texte, stop: STOP_EMAIL, tags: ["parrainage", "parrainage-upwork"] });
      return r.ok ? { ok: true, valeur: "envoye" } : { ok: false, erreur: r.erreur ?? "échec" };
    },
    async etatOffre(offre) {
      const r = await lireVik("parrainage_offre_lire", REQUETE_OFFRE, { id: offre });
      return r.data?.contractProposal?.state ?? null;
    },
    async rattacher(l) {
      const { data } = await supabase.rpc("parrainage_upwork_rattacher", { p_referral: l.referral_id });
      return Boolean(data);
    },
    async contratAmi(l) {
      const { data, error } = await supabase.rpc("parrainage_upwork_contrat_ami", { p_referral: l.referral_id });
      if (error) throw new Error(`parrainage_upwork_contrat_ami : ${error.message}`);
      return Boolean(data);
    },
    async maj(l, patch) {
      const { error } = await supabase.rpc("parrainage_upwork_maj", { p_referral: l.referral_id, p_patch: patch });
      if (error) throw new Error(`parrainage_upwork_maj : ${error.message}`);
    },
  };
}

const nomPays = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

/**
 * { action: "parrainage_upwork", simulation? }  cron `parrainage-upwork` (toutes les 30 min, seulement allumé) ; admin.
 * Éteint (réglage parrainage_upwork.actif = false) : ne fait rien, sauf un appel admin explicite avec
 * « simulation: true » (lectures seulement, aucune écriture ni sur Upwork ni dans la base).
 */
export async function passageParrainageUpwork(
  supabase: Supabase,
  par: string | null,
  o: { simulation: boolean; lire: Lire; ecrire: Ecrire; maintenant?: Date },
): Promise<BilanPassage | { ok: true; ignore: string }> {
  const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "parrainage_upwork").maybeSingle();
  const reglage: ReglageParrainageUpwork = lireReglage(r?.valeur);
  if (!reglage.actif && !o.simulation) return { ok: true, ignore: "parrainage_upwork éteint (réglage actif = false)" };
  const simulation = o.simulation || reglage.simulation || !reglage.actif;
  const { data, error } = await supabase.rpc("parrainage_upwork_a_traiter", { p_limite: 200 });
  if (error) throw new Error(`parrainage_upwork_a_traiter : ${error.message}`);
  const lignes: LigneParrainage[] = ((data ?? []) as Record<string, unknown>[]).map((x) => ({
    referral_id: String(x.referral_id),
    parrain_id: String(x.parrain_id),
    parrain_prenom: (x.parrain_prenom as string | null) ?? null,
    prenom: String(x.prenom ?? ""),
    pays: String(x.pays ?? ""),
    profil_cle: String(x.profil_cle ?? ""),
    etape: String(x.etape) as Etape,
    freelancer_id: (x.freelancer_id as string | null) ?? null,
    job_id: (x.job_id as string | null) ?? null,
    invitation_id: (x.invitation_id as string | null) ?? null,
    room_id: (x.room_id as string | null) ?? null,
    offre_id: (x.offre_id as string | null) ?? null,
    invite_at: (x.invite_at as string | null) ?? null,
    relance_at: (x.relance_at as string | null) ?? null,
    recrue_id: (x.recrue_id as string | null) ?? null,
    email: (x.email as string | null) ?? null,
    email_at: (x.email_at as string | null) ?? null,
    offre_at: (x.offre_at as string | null) ?? null,
  }));
  return await passageParrainage(portUpwork(supabase, par, o.lire, o.ecrire, reglage), lignes, {
    reglage,
    simulation,
    maintenant: o.maintenant ?? new Date(),
    equipe: ORG_VIK,
    client: UPWORK_USER_MAX,
    nomPays,
  });
}
