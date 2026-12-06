/**
 * Bot support v2 (05/12) : les actions que le v2 peut choisir, branchées sur le module des actions du support
 * (support_actions.ts, 0972) et sur le lien « choisir mon mot de passe » (fonction support).
 *
 * Le v2 n'exécute que derrière support_bot_v2_actions = on (sinon : passation à l'équipe) ; le module garde ses propres
 * garde-fous (réglage support_actions, pause, jamais un montant / paiement / suppression de compte). Le statut de paie
 * (lecture) n'est pas proposé : la fiche du posteur le donne déjà.
 */
import { type ActionSupport, CATALOGUE_ACTIONS, executerActionSupport, PARAMETRES_PERMIS } from "./support_actions.ts";
import { portSupabase } from "./support_actions_port.ts";
import type { ActionDispo, IssueAction } from "./support_v2_cerveau.ts";
import type { ExecuteurV2 } from "./support_v2.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

export const ACTION_MOT_DE_PASSE: ActionDispo = {
  type: "lien_mot_de_passe",
  description: "Envoyer par email son identifiant et un lien personnel pour choisir son mot de passe (il ne peut pas se connecter au dashboard, mot de passe oublié ou refusé).",
};

/** Les actions proposées au v2 (catalogue du module, sans la lecture du statut de paie, et le lien de mot de passe). */
export const ACTIONS_V2: ActionDispo[] = [
  ...(Object.keys(CATALOGUE_ACTIONS) as ActionSupport[])
    .filter((a) => a !== "paie_statut")
    .map((a) => ({ type: a, description: CATALOGUE_ACTIONS[a], params: PARAMETRES_PERMIS[a].length ? `{ ${PARAMETRES_PERMIS[a].join(", ")} }` : undefined })),
  ACTION_MOT_DE_PASSE,
];

/** Le résultat du lien de mot de passe (texte de la fonction support) en issue d'action. */
export function issueMotDePasse(r: string): IssueAction {
  return r === "envoyé"
    ? { statut: "fait", texte_posteur: null, escalade: false, raison: "lien de mot de passe envoyé par email" }
    : { statut: "erreur", texte_posteur: null, escalade: true, raison: `lien de mot de passe : ${r}` };
}

/** L'exécuteur du v2 : simulation (rien n'est fait) ou exécution réelle par le module, journalisée par lui. */
export function executeurV2(db: Db, o: { motDePasse?: (poster: string) => Promise<string> } = {}): ExecuteurV2 {
  return async (a, ctx) => {
    if (a.type === ACTION_MOT_DE_PASSE.type) {
      if (ctx.simulation) return { statut: "simule", texte_posteur: null, escalade: false, raison: "simulation : lien non envoyé" };
      if (!o.motDePasse) return { statut: "erreur", texte_posteur: null, escalade: true, raison: "lien de mot de passe indisponible ici" };
      return issueMotDePasse(await o.motDePasse(ctx.poster));
    }
    const r = await executerActionSupport(portSupabase(db), {
      action: a.type, poster_id: ctx.poster, demande_id: ctx.demande, parametres: a.params, simulation: ctx.simulation, par: "bot",
    });
    return { statut: r.statut, texte_posteur: r.texte_posteur, escalade: r.escalade, raison: r.raison };
  };
}

/** Évaluation : aucune action n'est lancée (même en simulation) ; on suppose qu'elle réussit. */
export const executeurEvaluation: ExecuteurV2 = (a) => Promise.resolve({ statut: "simule", texte_posteur: null, escalade: false, raison: `évaluation : ${a.type} supposée faite` });
