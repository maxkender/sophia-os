// Vidéos « fond + texte » (migration 0951, fonction `contenus-video`) : les
// règles pures de la page /admin/videos et de l'import de la page Sources.

export type StatutFond = "en_cours" | "pret" | "echec";

export interface FondVideo {
  id: string;
  origine: "montage" | "fourni";
  statut: StatutFond;
  url: string | null;
  storage_path: string | null;
  duree_ms: number | null;
  images: unknown;
  requete: string | null;
  erreur: string | null;
  label_id: string | null;
  contenu_id: string | null;
  created_at: string;
}

export interface ExtractionVideo {
  textes: Array<{ texte: string; debut_s: number | null; fin_s: number | null }>;
  nb_plans: number | null;
  duree_plan_s: number | null;
  ambiance: string;
  mots_cles: string[];
}

export interface VideoSource {
  url: string | null;
  post_id: string;
  duree_ms: number | null;
  largeur: number | null;
  hauteur: number | null;
  vues: number;
  extraction: ExtractionVideo | null;
  erreur_lecture: string | null;
  requete: string;
  nb_plans: number;
  duree_plan_ms: number;
}

export interface ContenuVideo {
  id: string;
  titre: string;
  statut: "brouillon" | "valide" | "rejete" | string;
  created_at: string;
  source_url: string | null;
  langue_source: string;
  vues_source: number | null;
  video_source: VideoSource | null;
  fond_video_id: string | null;
  texte: string;
  label_ids: string[];
  fonds: FondVideo[];
}

export interface ImageBanque {
  media_id: string;
  url: string;
  caption: string | null;
  score: number;
  /** 0953 : l'image est dans la banque du label ; sinon elle vient du reste de la banque. */
  du_label?: boolean;
}

/** Où en est un contenu : ce qu'il lui manque pour être validé. */
export type EtapeVideo = "texte" | "fond" | "pret" | "valide" | "rejete";

export function etapeContenu(c: Pick<ContenuVideo, "statut" | "texte" | "fond_video_id" | "fonds">): EtapeVideo {
  if (c.statut === "valide") return "valide";
  if (c.statut === "rejete") return "rejete";
  if (!c.texte.trim()) return "texte";
  const fond = c.fonds.find((f) => f.id === c.fond_video_id);
  if (!fond || fond.statut !== "pret") return "fond";
  return "pret";
}

/** Les brouillons d'abord (les plus récents en tête), puis le reste. */
export function trierContenus(liste: ContenuVideo[]): ContenuVideo[] {
  const rang = (c: ContenuVideo) => (c.statut === "brouillon" ? 0 : 1);
  return [...liste].sort((a, b) => rang(a) - rang(b) || b.created_at.localeCompare(a.created_at));
}

/** Les fonds encore chez Fal : la page les suit tant qu'il y en a. */
export function fondsEnCours(contenus: ContenuVideo[], libres: FondVideo[] = []): FondVideo[] {
  return [...contenus.flatMap((c) => c.fonds), ...libres].filter((f) => f.statut === "en_cours" && f.origine === "montage");
}

/** Les N premières images proposées, cochées d'office pour le montage. */
export function selectionInitiale(images: ImageBanque[], n: number): string[] {
  return images.slice(0, Math.max(0, n)).map((i) => i.media_id);
}

/** Coche ou décoche une image, en gardant l'ordre de la sélection (= ordre du montage). */
export function basculerImage(selection: string[], mediaId: string): string[] {
  return selection.includes(mediaId) ? selection.filter((id) => id !== mediaId) : [...selection, mediaId];
}

/** Le dépôt d'un MP4 fourni, avant que la fonction ne le nettoie (même dossier que `cheminFourniValide`). */
export function cheminDepotFourni(id: string): string {
  return `fonds-video/bruts/${id}.mp4`;
}

export function estMp4(fichier: Pick<File, "name" | "type">): boolean {
  return fichier.type === "video/mp4" || /\.mp4$/i.test(fichier.name);
}

/** 11 875 → « 11,9 s ». */
export function dureeLisible(ms: number | null | undefined, langue = "fr"): string {
  if (!ms || ms <= 0) return "";
  return `${(ms / 1000).toLocaleString(langue, { maximumFractionDigits: 1 })} s`;
}
