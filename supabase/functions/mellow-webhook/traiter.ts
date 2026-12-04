/**
 * mellow-webhook, la logique sans réseau ni base (testable) : signature, lecture de l'événement, effet sur la ligne
 * mellow_posteurs.
 *
 * Format Mellow (doc Postman « WebHooks ») : POST JSON { timestamp, name, payload }, en-tête `X-Sign` =
 * sha256(corps brut . secret) en hexadécimal, le secret étant celui que rend GET /customer/web-hook. Mellow envoie
 * TOUS les événements à l'URL ; ceux documentés : freelancerRegistered, freelancerVerified, cardAdded/Removed,
 * bankAccountAdded/Removed, walletAdded/Removed, taxationStatusChanged, autoTaxPaymentSwitched. Aucun événement de
 * tâche ou de retrait n'est documenté : un nom inconnu est gardé tel quel (mellow_evenements) sans rien modifier.
 * Mellow réessaie 6 fois (13 s, 26 s… ~14 min) tant qu'on ne répond pas 200 en moins de 3 s.
 */
import { champsPret, type EtatSuivi } from "../_shared/mellow_suivi.ts";

export async function sha256Hex(texte: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte)));
  return Array.from(h, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function egalConstant(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signatureMellowValide(brut: string, entete: string | null, secret: string | null): Promise<boolean> {
  if (!entete || !secret) return false;
  return egalConstant(await sha256Hex(brut + secret), entete.trim().toLowerCase());
}

export type Action =
  | "inscrit"
  | "verifie"
  | "carte_ajoutee"
  | "carte_retiree"
  | "moyen_ajoute"
  | "moyen_retire"
  | "fiscal"
  | "tache"
  | "autre";

export interface Evenement {
  nom: string;
  action: Action;
  horodatage: string | null;
  freelancer_uuid: string | null;
  freelancer_id: number | null;
  tache_uuid: string | null;
  payload: Record<string, unknown>;
}

const ACTIONS: Record<string, Action> = {
  freelancerRegistered: "inscrit",
  freelancerVerified: "verifie",
  cardAdded: "carte_ajoutee",
  cardRemoved: "carte_retiree",
  bankAccountAdded: "moyen_ajoute",
  walletAdded: "moyen_ajoute",
  bankAccountRemoved: "moyen_retire",
  walletRemoved: "moyen_retire",
  taxationStatusChanged: "fiscal",
  autoTaxPaymentSwitched: "fiscal",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function lireEvenement(evt: Record<string, unknown>): Evenement | null {
  const nom = typeof evt.name === "string" ? evt.name.trim() : "";
  if (!nom) return null;
  const payload = (evt.payload && typeof evt.payload === "object" ? evt.payload : {}) as Record<string, unknown>;
  const action: Action = ACTIONS[nom] ?? (/task/i.test(nom) ? "tache" : "autre");
  const ts = Number(evt.timestamp);
  const uuid = typeof payload.uuid === "string" && UUID.test(payload.uuid) ? payload.uuid.toLowerCase() : null;
  const owner = Number(payload.ownerId);
  // Pour une carte / un compte / un wallet, `uuid` est celui du moyen de paiement ; le freelance est ownerId.
  const parMoyen = action === "carte_ajoutee" || action === "carte_retiree" || action === "moyen_ajoute" || action === "moyen_retire";
  return {
    nom,
    action,
    horodatage: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000).toISOString() : null,
    freelancer_uuid: parMoyen || action === "tache" || action === "autre" ? null : uuid,
    freelancer_id: parMoyen && Number.isInteger(owner) && owner > 0 ? owner : null,
    tache_uuid: action === "tache" ? uuid ?? (typeof payload.taskUuid === "string" ? payload.taskUuid : null) : null,
    payload,
  };
}

export interface LigneSuivie extends EtatSuivi {
  verifie?: boolean | null;
  carte?: boolean | null;
}

/**
 * Le changement à écrire sur la ligne mellow_posteurs du freelance (null : rien). Un ajout de compte bancaire ou de
 * wallet n'est pas cru tel quel (il peut ne pas être vérifié) : la prochaine sync relit les moyens de paiement.
 * Un retrait remet moyen_paiement à faux (sauf carte vérifiée restante) : la sync relit et corrige s'il en reste un.
 */
export function changement(e: Evenement, ligne: LigneSuivie, maintenant = new Date()): Record<string, unknown> | null {
  let patch: Record<string, unknown>;
  switch (e.action) {
    case "inscrit":
      patch = { inscrit: true };
      break;
    case "verifie":
      patch = { verifie: true };
      break;
    case "carte_ajoutee":
      patch = { carte: true, moyen_paiement: true };
      break;
    case "carte_retiree":
      patch = { carte: false, moyen_paiement: false };
      break;
    case "moyen_retire":
      patch = { moyen_paiement: ligne.carte === true };
      break;
    default:
      return null;
  }
  const fusion = { ...ligne, ...patch } as EtatSuivi;
  return { ...patch, ...champsPret(fusion, maintenant), lu_at: maintenant.toISOString() };
}

export interface Dependances {
  /** Note l'événement brut (une fois par empreinte du corps) ; deja_traite si Mellow le renvoie après un 200. */
  enregistrer(empreinte: string, corps: Record<string, unknown>, e: Evenement): Promise<{ id: string; deja_traite: boolean }>;
  /** Applique l'événement et le marque traité ; une erreur ici répond 500 pour que Mellow réessaie. */
  appliquer(id: string, e: Evenement): Promise<unknown>;
}

export async function traiter(
  brut: string,
  entetes: Headers,
  url: URL,
  secrets: { signature: string | null; jeton: string | null },
  deps: Dependances,
): Promise<{ status: number; corps: Record<string, unknown> }> {
  // Jeton d'URL facultatif (MELLOW_WEBHOOK_TOKEN), en plus de la signature : jamais renvoyé ni journalisé.
  if (secrets.jeton && !egalConstant(url.searchParams.get("token") ?? "", secrets.jeton)) {
    return { status: 401, corps: { error: "invalid token" } };
  }
  if (!secrets.signature) return { status: 503, corps: { error: "webhook secret not configured" } };
  if (!(await signatureMellowValide(brut, entetes.get("X-Sign"), secrets.signature))) {
    return { status: 401, corps: { error: "invalid signature" } };
  }
  let evt: Record<string, unknown>;
  try {
    const v = JSON.parse(brut);
    if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error();
    evt = v;
  } catch {
    return { status: 400, corps: { error: "invalid json" } };
  }
  const e = lireEvenement(evt);
  if (!e) return { status: 400, corps: { error: "missing name" } };
  const { id, deja_traite } = await deps.enregistrer(await sha256Hex(brut), evt, e);
  if (deja_traite) return { status: 200, corps: { ok: true, doublon: true } };
  const resultat = await deps.appliquer(id, e);
  return { status: 200, corps: { ok: true, resultat } };
}
