/**
 * 05/12 (Max) : un message WhatsApp d'un numéro sans posteur (candidat Join pas encore posteur, ou personne inconnue).
 * Avant : le bot demandait l'email, la personne le donnait, rien ne le retrouvait, et le message suivant redemandait
 * l'email (« What exactly is happening? » sur un « ok ») : une boucle, une demande « max » par message, sans réponse.
 * Partie sans réseau ni base (testée) : l'email cité, la fiche d'un candidat, et la suite à donner (bot, rattacher à la
 * demande déjà remontée, « on vérifie » une seule fois, ou rien).
 */
import { accuseReception } from "./bot_support.ts";
import { detecterCas } from "./support_regles.ts";

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/gi;

/** Les adresses email citées dans le message (en minuscules, sans doublon, 3 au plus). */
export function extraireEmails(texte: string): string[] {
  const vues = new Set<string>();
  for (const m of texte.matchAll(EMAIL)) {
    const e = m[0].toLowerCase();
    if (e.length <= 254) vues.add(e);
  }
  return [...vues].slice(0, 3);
}

/** Un email pour un filtre ilike : « _ » et « % » pris à la lettre (pas comme jokers). */
export function motifExact(email: string): string {
  return email.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Une candidature Join (lecture seule). */
export interface CandidatJoin {
  id: string;
  prenom: string | null;
  pays: string | null;
  langue: string | null;
  decision: string | null;
  cree_at: string;
  profile_id: string | null;
  whatsapp_e164: string | null;
}

function libelleDecision(decision: string | null): string {
  if (decision === "auto") return "acceptée";
  if (decision === "a_traiter") return "en cours d'examen par l'équipe";
  if (decision === "refusee") return "refusée";
  return "pas encore décidée (candidature pas terminée)";
}

/** La fiche donnée au bot pour un candidat : seulement ce que dit sa candidature, rien d'inventé. */
export function candidatTexte(c: CandidatJoin): string {
  return [
    "Fiche : CANDIDAT (a rempli la page de candidature, n'est PAS encore posteur : aucun compte posteur, aucun contrat ni paie dans l'OS).",
    `Prénom : ${c.prenom ?? "?"}. Pays : ${c.pays ?? "?"}. Candidature du ${String(c.cree_at).slice(0, 10)}. Candidature : ${libelleDecision(c.decision)}.`,
  ].join("\n");
}

/** Une demande récente de ce numéro (via whatsapp_recus.demande_id), la plus récente d'abord. */
export interface DemandeNumero {
  id: string;
  niveau: string | null;
  statut: string | null;
  cree_at: string;
}

export type SuiteSansPosteur =
  /** Le bot répond (premier message, ou vraie question d'un candidat). `escaladee` : une demande déjà remontée et
   *  ouverte ; si le bot remonte encore, le message y est rattaché au lieu d'en ouvrir une autre. */
  | { suite: "bot"; escaladee: string | null }
  /** Rien n'est envoyé : le message entre dans le fil de la demande `demande` (`rouvrir` : il repasse « à répondre »). */
  | { suite: "rattacher"; demande: string; rouvrir: boolean; raison: string }
  /** Une seule fois : « We're checking », la demande va à Max (ne pas redemander l'email). */
  | { suite: "on_verifie"; raison: string }
  /** Un simple « ok » sans conversation : rien à répondre. */
  | { suite: "rien"; raison: string };

const NIVEAUX_REMONTES = new Set(["max", "adrien"]);

/**
 * La suite pour un numéro sans posteur. `recentes` : ses demandes des dernières 24 h, la plus récente d'abord.
 * Une personne inconnue : le bot demande l'email une fois ; ensuite (email donné mais introuvable, ou autre message)
 * « on vérifie » une fois et Max ; puis plus rien d'automatique, les messages entrent dans la demande remontée.
 * Un candidat : le bot répond à ses vraies questions ; « ok », « merci », « ? » ne reçoivent plus de réponse.
 */
export function suiteSansPosteur(o: { texte: string; candidat: boolean; emailsCites: number; recentes: DemandeNumero[] }): SuiteSansPosteur {
  const accuse = accuseReception(o.texte);
  if (!o.recentes.length) {
    if (accuse) return { suite: "rien", raison: "accusé de réception, aucune conversation en cours" };
    if (!o.candidat && o.emailsCites > 0) return { suite: "on_verifie", raison: "numéro inconnu : l'email cité n'est ni dans les profils ni dans les candidatures" };
    return { suite: "bot", escaladee: null };
  }
  const court = accuse || detecterCas(o.texte, { plateforme: null, attenteLienUpwork: false }).cas === "flou";
  const escaladee = o.recentes.find((d) => d.statut === "ouvert" && NIVEAUX_REMONTES.has(d.niveau ?? ""));
  if (escaladee) {
    if (court) return { suite: "rattacher", demande: escaladee.id, rouvrir: false, raison: "message court : déjà remonté, rien à répondre" };
    if (!o.candidat) return { suite: "rattacher", demande: escaladee.id, rouvrir: true, raison: "numéro inconnu déjà remonté à l'équipe : pas de nouvelle réponse automatique" };
    return { suite: "bot", escaladee: escaladee.id };
  }
  if (court) return { suite: "rattacher", demande: o.recentes[0].id, rouvrir: false, raison: "message court : rien à répondre" };
  if (!o.candidat) {
    return {
      suite: "on_verifie",
      raison: o.emailsCites > 0
        ? "numéro inconnu : l'email cité n'est ni dans les profils ni dans les candidatures"
        : "numéro inconnu : l'email a déjà été demandé, ne pas le redemander",
    };
  }
  return { suite: "bot", escaladee: null };
}
