/**
 * 17/12 : le passage des parrainages via Upwork (upwork { action: "parrainage_upwork" }, cron toutes les 30 min).
 * Toute la base et tout Upwork passent par un « port » : upwork/parrainage_upwork.ts le branche sur Supabase et
 * l'API, les tests (parrainage_upwork_passage_test.ts) sur une base et un Upwork en mémoire.
 *
 * Étapes d'un parrainage (table parrainage_upwork) :
 *   a_verifier ─ profil relu, doublons ─→ a_inviter ─ invitation (20/jour) ─→ invite ─ 5 j ─→ relance ─ 5 j ─→ expire
 *        │                                                                       │              │
 *        └─ Brésil en pause ─→ attente_pays                                       └── « yes » ───┴─→ oui ─ offre ─→ offre_envoyee ─→ accepte
 *                                                                                                       │
 *                                                                          Brésil, 15 offres cette semaine ─→ attente_plafond
 * Un refus (pays fermé, profil introuvable, doublon, « no ») : refuse. En simulation, rien n'est écrit : le
 * passage rend ce qu'il AURAIT fait (une étape par parrainage).
 */
import {
  annonceFermee,
  entreeOffre,
  invitationsPossibles,
  lundiDe,
  offrePossibleBresil,
  offreStandard,
  type ReglageParrainageUpwork,
  reponseAmi,
  suiteOffre,
  suiteSansReponse,
  texteInvitation,
  texteRelance,
} from "./parrainage_upwork.ts";

export type Etape =
  | "a_verifier" | "attente_pays" | "a_inviter" | "invite" | "relance" | "oui" | "attente_plafond"
  | "offre_a_faire" | "offre_envoyee" | "accepte" | "expire" | "refuse";

export const ETAPES_FINALES: readonly Etape[] = ["expire", "refuse"];

export interface LigneParrainage {
  referral_id: string;
  parrain_id: string;
  parrain_prenom: string | null;
  prenom: string;
  pays: string;
  profil_cle: string;
  etape: Etape;
  freelancer_id: string | null;
  job_id: string | null;
  invitation_id: string | null;
  room_id: string | null;
  offre_id: string | null;
  invite_at: string | null;
  relance_at: string | null;
  /** 1131 : quand l'offre a été demandée (offre à faire à la main) ou envoyée. */
  offre_at?: string | null;
  recrue_id?: string | null;
  /** L'email de l'ami s'il a été donné avec le lien (Upwork + email). */
  email?: string | null;
  email_at?: string | null;
}

export interface Patch {
  etape?: Etape;
  raison?: string | null;
  erreur?: string | null;
  freelancer_id?: string;
  freelancer_nom?: string | null;
  freelancer_pays?: string | null;
  job_id?: string;
  invitation_id?: string;
  room_id?: string | null;
  offre_id?: string;
  tarif?: number;
  cohorte_lundi?: string;
  invite_at?: string;
  relance_at?: string;
  oui_at?: string;
  offre_at?: string;
  accepte_at?: string;
  fin_at?: string;
  email_at?: string;
  email_statut?: string;
}

export interface ProfilUpwork {
  id: string;
  /** L'autre identifiant Upwork de la personne (nid), pour les doublons. */
  nid?: string | null;
  nom: string | null;
  prenom: string | null;
  pays: string | null;
}

export interface MessageAmi {
  texte: string;
  at: string | null;
  /** Écrit par l'ami (et non par nous). */
  de_ami: boolean;
}

export type Ecriture<T> = { ok: true; valeur: T } | { ok: false; erreur: string; budget?: boolean };

export interface PortParrainage {
  paysEtat(pays: string): Promise<{ envoi_auto: boolean; recrutement_ouvert: boolean } | null>;
  invitesDepuis(debut: string): Promise<number>;
  /** Offres envoyées dans ce pays depuis le lundi donné (AAAA-MM-JJ, heure de Paris). */
  offresPaysDepuis(pays: string, lundi: string): Promise<number>;
  /** Conversations Upwork encore libres aujourd'hui (upwork_budget_jour, hors réserve) ; null : inconnu. */
  budgetUpwork(): Promise<number | null>;
  annonce(pays: string): Promise<{ job_id: string; titre: string | null } | null>;
  statutAnnonce(job: string): Promise<string | null>;
  tarif(pays: string): Promise<number | null>;
  /** Le profil de la clé ; null : introuvable ; { erreur } : Upwork n'a pas répondu (on réessaie au passage suivant). */
  profil(cle: string): Promise<ProfilUpwork | null | { erreur: string }>;
  /** Pourquoi c'est un doublon (contrat, posteur, autre parrainage), sinon null. */
  doublon(freelancer: ProfilUpwork, ligne: LigneParrainage): Promise<string | null>;
  invitationExistante(job: string, freelancer: string): Promise<boolean>;
  inviter(o: { job: string; freelancer: string; texte: string; ligne: LigneParrainage }): Promise<Ecriture<string>>;
  lireInvitation(ligne: LigneParrainage): Promise<{ statut: string | null; room_id: string | null; messages: MessageAmi[] }>;
  relancer(ligne: LigneParrainage, texte: string): Promise<Ecriture<string | null>>;
  envoyerOffre(ligne: LigneParrainage, entree: Record<string, unknown>): Promise<Ecriture<string>>;
  /** L'email « côté Upwork c'est bon » ; valeur : « envoye » ou « simule » (email_actif off : rien ne part). */
  emailUpwork(ligne: LigneParrainage): Promise<Ecriture<"envoye" | "simule">>;
  etatOffre(offre: string): Promise<string | null>;
  /** L'ami est devenu posteur (contrat relié à un profil) : le parrainage est relié (parrainage_relier). */
  rattacher(ligne: LigneParrainage): Promise<boolean>;
  /** 1131 : un contrat Vik existe pour ce freelancer (l'offre faite à la main a été acceptée). */
  contratAmi(ligne: LigneParrainage): Promise<boolean>;
  maj(ligne: LigneParrainage, patch: Patch): Promise<void>;
}

export interface ConfigPassage {
  reglage: ReglageParrainageUpwork;
  simulation: boolean;
  maintenant: Date;
  equipe: string;
  client: string;
  nomPays: (code: string) => string;
}

export interface ActionPassage {
  referral_id: string;
  prenom: string;
  pays: string;
  de: Etape;
  vers: Etape;
  action: string;
  detail?: string | null;
  simule: boolean;
}

export interface BilanPassage {
  ok: boolean;
  simulation: boolean;
  actions: ActionPassage[];
  invitations: number;
  offres: number;
  relances: number;
  emails: number;
  erreurs: number;
}

/** Minuit (heure de Paris) du jour de `d`, en ISO : on compte les invitations depuis. */
export function debutJourParis(d: Date): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(d).map((p) => [p.type, p.value]),
  );
  const mur = Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`);
  const decalage = mur - Math.floor(d.getTime() / 1000) * 1000;
  return new Date(Date.parse(`${parts.year}-${parts.month}-${parts.day}T00:00:00Z`) - decalage).toISOString();
}

export async function passageParrainage(port: PortParrainage, lignes: LigneParrainage[], c: ConfigPassage): Promise<BilanPassage> {
  const r = c.reglage;
  const iso = c.maintenant.toISOString();
  const bilan: BilanPassage = { ok: true, simulation: c.simulation, actions: [], invitations: 0, offres: 0, relances: 0, emails: 0, erreurs: 0 };
  let resteInvitations = invitationsPossibles({
    dejaAujourdhui: await port.invitesDepuis(debutJourParis(c.maintenant)),
    max: r.max_invitations_jour,
    budgetUpwork: await port.budgetUpwork(),
  });
  const lundi = lundiDe(c.maintenant);
  const offresSemaine = new Map<string, number>();
  const offresDuPays = async (pays: string) => {
    if (!offresSemaine.has(pays)) offresSemaine.set(pays, await port.offresPaysDepuis(pays, lundi));
    return offresSemaine.get(pays)!;
  };

  const noter = async (l: LigneParrainage, patch: Patch, action: string, detail?: string | null) => {
    const de = l.etape;
    const vers = patch.etape ?? l.etape;
    bilan.actions.push({ referral_id: l.referral_id, prenom: l.prenom, pays: l.pays, de, vers, action, detail: detail ?? null, simule: c.simulation });
    if (patch.erreur) bilan.erreurs++;
    if (!c.simulation) await port.maj(l, patch);
    Object.assign(l, patch);
  };
  const refuser = (l: LigneParrainage, raison: string, detail?: string) =>
    noter(l, { etape: "refuse", raison, fin_at: iso, erreur: null }, "refuse", detail ?? raison);

  /** Pays : ouvert, en pause (Brésil seulement : on attend), ou fermé. */
  const etatPays = async (pays: string): Promise<"ouvert" | "attente" | "ferme"> => {
    const p = await port.paysEtat(pays);
    if (!p || !p.recrutement_ouvert) return "ferme";
    if (p.envoi_auto) return "ouvert";
    return pays === "BR" ? "attente" : "ferme";
  };

  for (const l of lignes) {
    try {
      // Une ligne avance d'au plus 3 étapes par passage (vérifier → inviter, « yes » → offre).
      for (let pas = 0; pas < 3; pas++) {
        const avant = l.etape;
        await etape(l);
        if (l.etape === avant || c.simulation) break;
      }
    } catch (e) {
      bilan.erreurs++;
      bilan.actions.push({ referral_id: l.referral_id, prenom: l.prenom, pays: l.pays, de: l.etape, vers: l.etape, action: "erreur", detail: (e as Error).message, simule: c.simulation });
    }
  }
  bilan.ok = bilan.erreurs === 0;
  return bilan;

  async function etape(l: LigneParrainage): Promise<void> {
    switch (l.etape) {
      case "attente_pays": {
        if ((await etatPays(l.pays)) === "ouvert") await noter(l, { etape: "a_verifier", raison: null }, "pays_rouvert");
        return;
      }
      case "a_verifier": {
        const pays = await etatPays(l.pays);
        if (pays === "ferme") return void await refuser(l, "pays_ferme");
        if (pays === "attente") return void await noter(l, { etape: "attente_pays", raison: "pays_en_pause" }, "attente", "Brésil en pause (envoi_auto off)");
        const p = await port.profil(l.profil_cle);
        if (p && "erreur" in p) return void await noter(l, { erreur: p.erreur }, "profil_illisible", p.erreur);
        if (!p) return void await refuser(l, "profil_introuvable");
        if (p.pays && p.pays.toUpperCase() !== l.pays.toUpperCase()) {
          return void await refuser(l, "pays_different", `profil : ${p.pays}, déclaré : ${l.pays}`);
        }
        const doublon = await port.doublon(p, l);
        if (doublon) return void await refuser(l, "doublon", doublon);
        await noter(l, { etape: "a_inviter", freelancer_id: p.id, freelancer_nom: p.nom, freelancer_pays: p.pays, erreur: null }, "profil_ok", p.nom);
        return;
      }
      case "a_inviter": {
        const pays = await etatPays(l.pays);
        if (pays === "ferme") return void await refuser(l, "pays_ferme");
        if (pays === "attente") return void await noter(l, { etape: "attente_pays", raison: "pays_en_pause" }, "attente");
        if (resteInvitations <= 0) return void bilan.actions.push({ referral_id: l.referral_id, prenom: l.prenom, pays: l.pays, de: l.etape, vers: l.etape, action: "plafond_jour", detail: `${r.max_invitations_jour} invitations par jour (ou budget Upwork du jour)`, simule: c.simulation });
        const annonce = await port.annonce(l.pays);
        if (!annonce) return void await noter(l, { erreur: `pas d'annonce Upwork pour ${l.pays}` }, "sans_annonce");
        const statut = await port.statutAnnonce(annonce.job_id);
        if (annonceFermee(statut)) return void await noter(l, { erreur: `annonce ${annonce.job_id} fermée (${statut})` }, "annonce_fermee");
        if (await port.invitationExistante(annonce.job_id, l.freelancer_id!)) return void await refuser(l, "deja_invite");
        resteInvitations--;
        if (c.simulation) {
          await noter(l, { etape: "invite", job_id: annonce.job_id }, "inviter", texteInvitation(l.prenom, l.parrain_prenom ?? ""));
          if (l.email && !l.email_at) await noter(l, {}, "email_upwork", l.email);
          return;
        }
        const inv = await port.inviter({ job: annonce.job_id, freelancer: l.freelancer_id!, texte: texteInvitation(l.prenom, l.parrain_prenom ?? ""), ligne: l });
        if (!inv.ok) {
          if (inv.budget) resteInvitations = 0;
          return void await noter(l, { erreur: inv.erreur }, "invitation_echec", inv.erreur);
        }
        bilan.invitations++;
        await noter(l, { etape: "invite", job_id: annonce.job_id, invitation_id: inv.valeur, invite_at: iso, erreur: null }, "inviter");
        // Upwork + email : un seul email à l'ami, juste après l'invitation (jamais avant : il doit la trouver).
        if (l.email && !l.email_at) {
          const e = await port.emailUpwork(l);
          if (e.ok) bilan.emails += e.valeur === "envoye" ? 1 : 0;
          await noter(l, e.ok ? { email_at: iso, email_statut: e.valeur } : { email_statut: `echec : ${e.erreur}`.slice(0, 300) },
            e.ok ? `email_${e.valeur}` : "email_echec", e.ok ? null : e.erreur);
        }
        return;
      }
      case "invite":
      case "relance": {
        const lu = await port.lireInvitation(l);
        const rep = reponseAmi(lu.statut, lu.messages.filter((m) => m.de_ami));
        if (rep === "oui") return void await noter(l, { etape: "oui", oui_at: iso, room_id: lu.room_id ?? l.room_id, erreur: null }, "oui");
        if (rep === "non") return void await noter(l, { etape: "expire", raison: "refus_ami", fin_at: iso }, "non");
        const suite = suiteSansReponse({ invite_at: l.invite_at ?? iso, relance_at: l.relance_at }, c.maintenant, r);
        if (suite === "expirer") return void await noter(l, { etape: "expire", raison: "sans_reponse", fin_at: iso }, "expire");
        if (suite === "relancer") {
          if (c.simulation) return void await noter(l, { etape: "relance" }, "relancer", texteRelance(l.prenom, l.parrain_prenom ?? ""));
          const rel = await port.relancer(l, texteRelance(l.prenom, l.parrain_prenom ?? ""));
          // Budget Upwork du jour épuisé : la relance attend le passage suivant (rien n'est perdu).
          if (!rel.ok) return void await noter(l, { erreur: rel.erreur }, "relance_echec", rel.erreur);
          bilan.relances++;
          await noter(l, { etape: "relance", relance_at: iso, room_id: rel.valeur ?? l.room_id, erreur: null }, "relancer");
        }
        return;
      }
      case "oui":
      case "attente_plafond": {
        const pays = await etatPays(l.pays);
        if (pays === "ferme") return void await refuser(l, "pays_ferme");
        if (pays === "attente") {
          if (l.etape !== "attente_plafond") await noter(l, { etape: "attente_plafond", raison: "pays_en_pause" }, "attente");
          return;
        }
        if (!offrePossibleBresil(l.pays, await offresDuPays(l.pays), r.plafond_br_semaine)) {
          if (l.etape !== "attente_plafond") await noter(l, { etape: "attente_plafond", raison: "plafond_bresil" }, "plafond_bresil", `${r.plafond_br_semaine} par semaine`);
          return;
        }
        const tarif = await port.tarif(l.pays);
        if (!tarif) return void await noter(l, { erreur: `tarif de la zone inconnu pour ${l.pays}` }, "sans_tarif");
        if (!r.offre_auto) {
          // 1131 : offre à faire à la main par le HM (offre directe sur upwork.com, aucune annonce nécessaire).
          const offre = offreStandard({ pays: l.pays, nomPays: c.nomPays(l.pays), tarif, maintenant: c.maintenant, titreAnnonce: null });
          offresSemaine.set(l.pays, (offresSemaine.get(l.pays) ?? 0) + 1);
          bilan.offres++;
          return void await noter(l, { etape: "offre_a_faire", tarif, cohorte_lundi: offre.debut, offre_at: iso, erreur: null }, "offre_a_faire",
            `${offre.titre} : ${offre.jalons.map((j) => `${j.description} ${j.montant} $`).join(", ")}, début ${offre.debut}`);
        }
        // L'offre part sur l'annonce de l'invitation (sinon celle du pays), avec son titre.
        const annonce = await port.annonce(l.pays);
        const job = l.job_id ?? annonce?.job_id ?? null;
        if (!job) return void await noter(l, { erreur: `pas d'annonce Upwork pour ${l.pays}` }, "sans_annonce");
        const offre = offreStandard({ pays: l.pays, nomPays: c.nomPays(l.pays), tarif, maintenant: c.maintenant, titreAnnonce: annonce?.titre ?? null });
        const entree = entreeOffre({ offre, equipe: c.equipe, client: c.client, freelancer: l.freelancer_id!, job, room: l.room_id });
        offresSemaine.set(l.pays, (offresSemaine.get(l.pays) ?? 0) + 1);
        if (c.simulation) return void await noter(l, { etape: "offre_envoyee", tarif, cohorte_lundi: offre.debut }, "offre", `${offre.jalons.map((j) => `${j.description} ${j.montant} $`).join(", ")}, début ${offre.debut}`);
        const env = await port.envoyerOffre(l, entree);
        if (!env.ok) {
          offresSemaine.set(l.pays, (offresSemaine.get(l.pays) ?? 1) - 1);
          return void await noter(l, { erreur: env.erreur }, "offre_echec", env.erreur);
        }
        bilan.offres++;
        await noter(l, { etape: "offre_envoyee", offre_id: env.valeur, tarif, cohorte_lundi: offre.debut, offre_at: iso, erreur: null }, "offre",
          `${offre.jalons.map((j) => `${j.description} ${j.montant} $`).join(", ")}, début ${offre.debut}`);
        return;
      }
      case "offre_a_faire": {
        if (c.simulation) return;
        if (await port.contratAmi(l)) return void await noter(l, { etape: "accepte", accepte_at: iso, erreur: null }, "offre_acceptee");
        const depuis = l.offre_at ? (c.maintenant.getTime() - Date.parse(l.offre_at)) / 86_400_000 : 0;
        if (depuis >= r.relance_jours + r.expire_jours) return void await noter(l, { etape: "expire", raison: "sans_reponse", fin_at: iso }, "expire");
        return;
      }
      case "offre_envoyee": {
        if (!l.offre_id) return;
        const suite = suiteOffre(await port.etatOffre(l.offre_id));
        if (suite === "accepte") return void await noter(l, { etape: "accepte", accepte_at: iso, erreur: null }, "offre_acceptee");
        if (suite === "refuse") return void await noter(l, { etape: "expire", raison: "offre_refusee", fin_at: iso }, "offre_refusee");
        return;
      }
      case "accepte": {
        if (l.recrue_id) return;
        if (c.simulation) return;
        if (await port.rattacher(l)) {
          l.recrue_id = "relie";
          bilan.actions.push({ referral_id: l.referral_id, prenom: l.prenom, pays: l.pays, de: "accepte", vers: "accepte", action: "relie", simule: false });
        }
        return;
      }
      default:
        return;
    }
  }
}
