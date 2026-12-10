/**
 * 10/12 (Max) : la slide de fin d'une application (1078). Un label dont la slide de fin est allumée
 * (`label_applications.fin_app`, page Labels & applications) fait naître chaque post importé « à cocher » : le
 * pipeline l'attend. Dans la Bible, « À cocher » montre ces posts un par un, et on choisit pour chacun :
 *   - remplacer sa dernière slide (souvent la pub d'une appli concurrente) par la slide de fin de l'application ;
 *   - ajouter la slide de fin après la dernière ;
 *   - ne rien changer ;
 *   - ne pas l'importer.
 * Le choix vaut pour tous les comptes et toutes les langues ; la slide posée vient de la banque de l'application,
 * dans la langue du compte, avec un texte à placer. Un choix se défait tant que le pipeline n'a pas commencé.
 */
import { supabase } from "@/lib/supabase/client";

export type ChoixFin = "remplacer" | "ajouter" | "rien" | "ecarter";

export const CHOIX_FIN: { cle: ChoixFin; libelle: string; touche: string; aide: string }[] = [
  { cle: "remplacer", libelle: "Remplacer la dernière", touche: "R", aide: "La dernière slide est retirée, la slide de fin prend sa place." },
  { cle: "ajouter", libelle: "Ajouter à la fin", touche: "A", aide: "Toutes les slides restent, la slide de fin s'ajoute après la dernière." },
  { cle: "rien", libelle: "Rien", touche: "N", aide: "Le post s'importe tel quel, sans slide de fin." },
  { cle: "ecarter", libelle: "Ne pas importer", touche: "X", aide: "Le post est écarté : il ne sera pas importé." },
];

export interface SlideACocher {
  position: number;
  url: string | null;
}

export interface PostACocher {
  id: string;
  titre: string | null;
  source_url: string | null;
  created_at: string;
  vues_source: number | null;
  langue_source: string | null;
  handle: string | null;
  labels: string[];
  application: { id: string; nom: string } | null;
  slides: SlideACocher[];
}

export interface ListeACocher {
  total: number;
  contenus: PostACocher[];
}

export const CLE_A_COCHER = ["bible", "a-cocher"] as const;

/** Les posts qui attendent leur choix de fin, les plus anciens d'abord. */
export async function lireACocher(limite = 40): Promise<ListeACocher> {
  const { data, error } = await supabase.rpc("fins_app_a_cocher", { p_limite: limite });
  if (error) throw error;
  const r = (data ?? {}) as Partial<ListeACocher>;
  return { total: Number(r.total ?? 0), contenus: Array.isArray(r.contenus) ? r.contenus : [] };
}

export type ResultatCochage = { ok: true } | { ok: false; raison: string };

function resultat(data: unknown): ResultatCochage {
  const r = (data ?? {}) as { ok?: boolean; raison?: string };
  return r.ok ? { ok: true } : { ok: false, raison: r.raison ?? "refusé" };
}

export async function cocherFin(contenuId: string, choix: ChoixFin): Promise<ResultatCochage> {
  const { data, error } = await supabase.rpc("contenu_fin_cocher", { p_contenu: contenuId, p_choix: choix });
  if (error) throw error;
  return resultat(data);
}

/** Défait un choix (une touche de travers) : le post revient « à cocher », sa slide retirée revient. */
export async function decocherFin(contenuId: string): Promise<ResultatCochage> {
  const { data, error } = await supabase.rpc("contenu_fin_decocher", { p_contenu: contenuId });
  if (error) throw error;
  return resultat(data);
}

/** Le choix d'une touche du clavier (R, A, N, X), ou null. */
export function choixDeTouche(touche: string): ChoixFin | null {
  const t = touche.toUpperCase();
  return CHOIX_FIN.find((c) => c.touche === t)?.cle ?? null;
}

/** Combien de slides gardera le post (sans compter celles ajoutées par le placement). */
export function slidesApres(nombre: number, choix: ChoixFin): number | null {
  switch (choix) {
    case "remplacer": return nombre;
    case "ajouter": return nombre + 1;
    case "rien": return nombre;
    case "ecarter": return null;
  }
}

/** « Remplacer » refuse un post qui garderait moins de deux slides avant la slide de fin (comme la base). */
export function remplacementPossible(nombre: number): boolean {
  return nombre - 1 >= 2;
}

/** Les posts qui restent à montrer : ceux de la liste, moins ceux qu'on vient de cocher (la liste se relit après). */
export function postsRestants(liste: PostACocher[], faits: ReadonlySet<string>): PostACocher[] {
  return liste.filter((p) => !faits.has(p.id));
}
