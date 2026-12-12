/**
 * 10/12 (Max) : la slide de fin d'une application (1078). Un label dont la slide de fin est allumée
 * (`label_applications.fin_app`, page Labels & applications) fait naître chaque post importé « à cocher » : le
 * pipeline l'attend. Pour chaque post, on choisit :
 *   - remplacer sa dernière slide (souvent la pub d'une appli concurrente) par la slide de fin de l'application ;
 *   - ajouter la slide de fin après la dernière ;
 *   - ne rien changer ;
 *   - ne pas l'importer.
 *
 * 1079 : on décide par COMPTE. Max : « sur un même compte, la publicité elle est au même endroit dans les slides ».
 * L'écran À cocher montre 3 posts de chaque compte ; si les 3 choix sont les mêmes, il vaut pour tous les posts à
 * cocher du compte et devient sa règle (ses prochains posts se cochent seuls, cron fin-app-regles). Sinon, on
 * choisit post par post et on valide tout d'un coup. « Remplacer » sur un post de moins de 3 slides ajoute à la
 * place (la base ne retire pas la dernière d'un post si court).
 *
 * 1080 : la vision propose la fin de chaque post (cron fin-app-suggestions) ; sa proposition est pré-sélectionnée,
 * un clic la change. Max valide un compte entier d'un clic.
 *
 * 1084 : « Remplacer la slide pub » : la slide qui fait la pub d'une appli, où qu'elle soit dans le post (repérée à
 * l'import par son texte, sinon par la vision), devient celle de l'application ; l'image de toute autre slide qui
 * montre une appli est remplacée par une photo du label, du type choisi pour le compte (repas, salle…). Une règle de
 * compte suffit, même sur un label sans slide de fin allumée : elle se pose aussi depuis la tuile de la source.
 */
import { supabase } from "@/lib/supabase/client";

export type ChoixFin = "remplacer" | "remplacer_pub" | "ajouter" | "rien" | "ecarter";

export const CHOIX_FIN: { cle: ChoixFin; libelle: string; court: string; aide: string }[] = [
  { cle: "remplacer", libelle: "Remplacer la dernière", court: "Remplacer", aide: "La dernière slide est retirée, la slide de fin prend sa place." },
  {
    cle: "remplacer_pub",
    libelle: "Remplacer la slide pub",
    court: "Slide pub",
    aide: "La slide qui fait la pub d'une appli, où qu'elle soit, devient celle de l'application. Les autres images qui montrent une appli sont remplacées par une photo.",
  },
  { cle: "ajouter", libelle: "Ajouter à la fin", court: "Ajouter", aide: "Toutes les slides restent, la slide de fin s'ajoute après la dernière." },
  { cle: "rien", libelle: "Rien", court: "Rien", aide: "Le post s'importe tel quel, sans slide de fin." },
  { cle: "ecarter", libelle: "Ne pas importer", court: "Ne pas importer", aide: "Le post est écarté : il ne sera pas importé." },
];

export function libelleChoix(choix: ChoixFin): string {
  return CHOIX_FIN.find((c) => c.cle === choix)?.libelle ?? choix;
}

/** 1084 : le type de photo du label qui remplace l'image d'une slide montrant une appli. */
export type TypePhoto = "label" | "bouffe" | "salle" | "nature";

export const TYPES_PHOTO: { cle: TypePhoto; libelle: string }[] = [
  { cle: "label", libelle: "Toute photo du label" },
  { cle: "bouffe", libelle: "Repas" },
  { cle: "salle", libelle: "Salle de sport" },
  { cle: "nature", libelle: "Nature" },
];

export function libellePhoto(type: TypePhoto | null | undefined): string {
  return TYPES_PHOTO.find((t) => t.cle === (type ?? "label"))?.libelle ?? String(type);
}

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
  compte_id: string | null;
  handle: string | null;
  /** La règle du compte, posée mais pas encore appliquée à ce post (le cron passe chaque minute). */
  regle_compte: ChoixFin | null;
  /** 1084 : le type de photo de la règle du compte (vide : toute photo du label). */
  regle_photo?: TypePhoto | null;
  /** 1080 : la fin proposée par la vision (pré-sélectionnée), et pourquoi ; null tant qu'elle n'est pas passée. */
  suggestion?: ChoixFin | null;
  suggestion_raison?: string | null;
  labels: string[];
  application: { id: string; nom: string } | null;
  slides: SlideACocher[];
}

export interface ListeACocher {
  total: number;
  contenus: PostACocher[];
}

export const CLE_A_COCHER = ["bible", "a-cocher"] as const;
export const CLE_REGLES_FIN = ["bible", "regles-fin"] as const;

/** Les posts qui attendent leur choix de fin, les plus anciens d'abord (300 au plus). */
export async function lireACocher(limite = 40): Promise<ListeACocher> {
  const { data, error } = await supabase.rpc("fins_app_a_cocher", { p_limite: limite });
  if (error) throw error;
  const r = (data ?? {}) as Partial<ListeACocher>;
  return { total: Number(r.total ?? 0), contenus: Array.isArray(r.contenus) ? r.contenus : [] };
}

export interface BilanCochage {
  faits: number;
  echecs: number;
  /** Posts où « remplacer » est devenu « ajouter » (moins de 3 slides). */
  replis: number;
}

function bilan(data: unknown): BilanCochage {
  const r = (data ?? {}) as Partial<BilanCochage>;
  return { faits: Number(r.faits ?? 0), echecs: Number(r.echecs ?? 0), replis: Number(r.replis ?? 0) };
}

/** La règle d'un compte (et son type de photo ; absent : celui d'avant) : posée, puis appliquée à ses posts à cocher. */
export async function cocherCompte(compteId: string, choix: ChoixFin, photo?: TypePhoto): Promise<BilanCochage> {
  const { data, error } = await supabase.rpc("compte_fin_cocher", {
    p_compte: compteId,
    p_choix: choix,
    ...(photo ? { p_photo: photo } : {}),
  });
  if (error) throw error;
  return bilan(data);
}

/** Des choix post par post, envoyés d'un coup. */
export async function cocherLot(choix: { id: string; choix: ChoixFin }[]): Promise<BilanCochage> {
  const { data, error } = await supabase.rpc("contenus_fin_cocher_lot", { p_choix: choix });
  if (error) throw error;
  return bilan(data);
}

export interface RegleFin {
  id: string;
  handle_tiktok: string | null;
  fin_app_choix: ChoixFin;
  fin_app_choisi_le: string | null;
  fin_app_photo?: TypePhoto | null;
}

/** Les comptes qui ont leur règle. */
export async function lireReglesFin(): Promise<RegleFin[]> {
  const { data, error } = await supabase
    .from("comptes_reference")
    .select("id, handle_tiktok, fin_app_choix, fin_app_choisi_le, fin_app_photo")
    .not("fin_app_choix", "is", null)
    .order("handle_tiktok");
  if (error) throw error;
  return (data ?? []) as RegleFin[];
}

/** Retire la règle d'un compte : ses prochains posts redeviennent à cocher (les posts déjà cochés ne bougent pas). */
export async function oublierRegleFin(compteId: string): Promise<void> {
  const { error } = await supabase.rpc("compte_fin_oublier", { p_compte: compteId });
  if (error) throw error;
}

export const CLE_SOURCES_FIN = ["bible", "sources-fin"] as const;

/**
 * 1084 : les sources dont un label sert une application qui a une banque de fin (leur tuile montre la règle de
 * pub), avec le nom de cette application.
 */
export async function lireSourcesFinPossibles(): Promise<Map<string, string>> {
  const { data, error } = await supabase.rpc("fin_app_sources_possibles");
  if (error) throw error;
  const lignes = (Array.isArray(data) ? data : []) as { compte_id: string; application: string }[];
  return new Map(lignes.map((l) => [l.compte_id, l.application]));
}

/** « Remplacer » refuse un post qui garderait moins de deux slides avant la slide de fin (comme la base). */
export function remplacementPossible(nombre: number): boolean {
  return nombre - 1 >= 2;
}

/** Le choix vraiment appliqué à un post : « remplacer » sur un post trop court devient « ajouter » (comme la règle). */
export function choixPourPost(post: Pick<PostACocher, "slides">, choix: ChoixFin): ChoixFin {
  return choix === "remplacer" && !remplacementPossible(post.slides.length) ? "ajouter" : choix;
}

export interface CompteACocher {
  /** L'id du compte source, ou `sans-compte` (posts importés d'un lien isolé). */
  cle: string;
  compte_id: string | null;
  handle: string | null;
  regle: ChoixFin | null;
  /** 1084 : le type de photo de la règle du compte. */
  photo: TypePhoto | null;
  posts: PostACocher[];
}

/** Les posts rangés par compte, le compte qui en a le plus d'abord ; les posts sans compte à la fin. */
export function grouperParCompte(posts: PostACocher[]): CompteACocher[] {
  const comptes = new Map<string, CompteACocher>();
  for (const p of posts) {
    const cle = p.compte_id ?? "sans-compte";
    let c = comptes.get(cle);
    if (!c) {
      c = {
        cle,
        compte_id: p.compte_id,
        handle: p.compte_id ? p.handle : null,
        regle: p.regle_compte ?? null,
        photo: p.regle_photo ?? null,
        posts: [],
      };
      comptes.set(cle, c);
    }
    c.posts.push(p);
  }
  const sansCompte = (c: CompteACocher) => (c.compte_id ? 0 : 1);
  return [...comptes.values()].sort((a, b) =>
    sansCompte(a) - sansCompte(b) || b.posts.length - a.posts.length || (a.handle ?? "").localeCompare(b.handle ?? ""));
}

/** Un mélange stable (le même à chaque lecture) : les exemples ne changent pas quand la liste se relit. */
function empreinte(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i += 1) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Les 3 posts d'exemple d'un compte : pris au hasard (stable), montrés du plus ancien au plus récent. */
export function exemplesDuCompte(posts: PostACocher[], n = 3): PostACocher[] {
  const choisis = new Set(
    [...posts].sort((a, b) => empreinte(a.id) - empreinte(b.id)).slice(0, n).map((p) => p.id),
  );
  return posts.filter((p) => choisis.has(p.id));
}

export type VerdictExemples =
  | { etat: "incomplet"; restants: number }
  | { etat: "unanime"; choix: ChoixFin }
  | { etat: "partage" };

/** Les 3 exemples sont-ils choisis, et pareil ? */
export function verdictExemples(exemples: PostACocher[], choix: Readonly<Record<string, ChoixFin>>): VerdictExemples {
  const faits = exemples.map((p) => choix[p.id]).filter((c): c is ChoixFin => Boolean(c));
  if (exemples.length === 0 || faits.length < exemples.length) {
    return { etat: "incomplet", restants: exemples.length - faits.length };
  }
  return faits.every((c) => c === faits[0]) ? { etat: "unanime", choix: faits[0]! } : { etat: "partage" };
}

/** Le choix d'un post : celui de Max s'il a cliqué, sinon celui de la vision. */
export function choixEffectif(post: PostACocher, choix: Readonly<Record<string, ChoixFin>>): ChoixFin | null {
  return choix[post.id] ?? post.suggestion ?? null;
}

/** Les choix de tous les posts (Max d'abord, la vision sinon), pour les exemples comme pour le lot. */
export function choixEffectifs(posts: PostACocher[], choix: Readonly<Record<string, ChoixFin>>): Record<string, ChoixFin> {
  const r: Record<string, ChoixFin> = {};
  for (const p of posts) {
    const c = choixEffectif(p, choix);
    if (c) r[p.id] = c;
  }
  return r;
}

/** Ce que propose la vision sur un compte : « 19 Ajouter · 9 Ne pas importer », les plus nombreux d'abord. */
export function resumeVision(posts: PostACocher[]): { choix: ChoixFin; nombre: number }[] {
  const n = new Map<ChoixFin, number>();
  for (const p of posts) if (p.suggestion) n.set(p.suggestion, (n.get(p.suggestion) ?? 0) + 1);
  return [...n.entries()].map(([choix, nombre]) => ({ choix, nombre })).sort((a, b) => b.nombre - a.nombre);
}
