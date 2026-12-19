/**
 * L'agent des tribus au guichet des podz (1139, décision d'Adrien du 18/12).
 *
 * Après la réservation de 14 h, un livré A placé chez un autre label de sa
 * tribu sans deck dans la langue du compte devient une commande
 * (`bleo_commandes_tribu`). L'agent des tribus la fabrique dans l'atelier du
 * podz d'origine, avec ses règles, et la livre en complément, comme le podz
 * lui-même : `POD_JETON=<jeton de l'agent> npm run livrer -- <id> --langues … --complement`.
 *
 * Son jeton n'est pas celui d'un podz : son empreinte (SHA-256) est dans
 * `reglages.agent_tribus.jeton_hash`, posée à l'allumage. Il ne peut que :
 *   - lire les langues d'un podz (`langues`), sans rien déclarer ;
 *   - lire sa boîte (`boite_tribus`) ;
 *   - livrer un complément de langues d'un post déjà validé (`deposer`), dans
 *     les seules langues d'une commande ouverte de ce podz pour ce contenu.
 * Tout le reste lui répond 401. Le jeton ne s'écrit jamais dans un fichier, un
 * commit ou un message (pods/TRANSFERT.md).
 */
import { sha256Hex } from "../_shared/pods.ts";
import type { serviceClient } from "../_shared/supabase.ts";

type Supabase = ReturnType<typeof serviceClient>;

/** Le jeton présenté (`x-pod-jeton`) est-il celui de l'agent des tribus ? Faux sans empreinte posée. */
export async function estJetonAgentTribus(supabase: Supabase, jeton: string): Promise<boolean> {
  if (!jeton) return false;
  const { data, error } = await supabase.from("reglages").select("valeur").eq("cle", "agent_tribus").maybeSingle();
  if (error) return false;
  const empreinte = (data?.valeur as { jeton_hash?: string } | null)?.jeton_hash;
  if (!empreinte) return false;
  return (await sha256Hex(jeton)) === empreinte;
}

/** Les langues déposées qu'aucune commande ouverte ne demande (casse ignorée), dans l'ordre du dépôt. */
export function languesHorsCommandes(deposees: ReadonlyArray<string>, commandees: ReadonlyArray<string>): string[] {
  const ouvertes = new Set(commandees.map((l) => l.trim().toLowerCase()));
  return deposees.filter((l) => !ouvertes.has(l.trim().toLowerCase()));
}

/**
 * Ce que l'agent peut déposer pour ce post : rien s'il ne s'agit pas d'un
 * complément d'un post validé, ni d'une langue hors de ses commandes ouvertes.
 * Rend le motif du refus, ou null.
 */
export async function refusDepotAgent(
  supabase: Supabase,
  pod: string,
  existante: { statut?: string; contenu_id?: string | null } | null,
  langues: ReadonlyArray<string>,
): Promise<string | null> {
  if (!existante || existante.statut !== "validee" || !existante.contenu_id) {
    return "l'agent des tribus ne livre que des langues en complément d'un post déjà validé";
  }
  if (langues.length === 0) return "aucune langue déposée";
  const { data, error } = await supabase
    .from("bleo_commandes_tribu")
    .select("langue")
    .eq("pod", pod)
    .eq("contenu_id", existante.contenu_id)
    .eq("statut", "a_faire")
    .gt("echeance", new Date().toISOString());
  if (error) return `commandes illisibles : ${error.message}`;
  const hors = languesHorsCommandes(langues, (data ?? []).map((l: { langue: string }) => l.langue));
  if (hors.length) return `langue(s) sans commande ouverte de l'agent des tribus : ${hors.join(", ")}`;
  return null;
}
