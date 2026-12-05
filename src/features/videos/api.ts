// Vidéos « fond + texte » (migration 0951) : tout passe par la fonction
// `contenus-video`, sauf le dépôt d'un MP4 fourni, que la page pose elle-même
// dans `medias/fonds-video/bruts/` (l'admin y écrit, politique 0102) avant que
// la fonction ne le nettoie.

import { creerLabel, invoke } from "@/features/moteur/api";
import type { Label } from "@/features/moteur/types";
import { supabase } from "@/lib/supabase/client";

import { cheminDepotFourni, type ContenuVideo, type FondVideo, type ImageBanque } from "./logique";

const FONCTION = "contenus-video";

export const CLE_VIDEOS = ["contenus-video"] as const;

export interface EtatVideos {
  labels: Array<{ id: string; nom: string }>;
  contenus: ContenuVideo[];
  fondsLibres: FondVideo[];
}

export async function lireEtatVideos(): Promise<EtatVideos> {
  const r = await invoke<EtatVideos & { ok: boolean }>(FONCTION, { action: "etat" });
  return { labels: r.labels ?? [], contenus: r.contenus ?? [], fondsLibres: r.fondsLibres ?? [] };
}

export async function importerVideo(input: { url: string; labelId: string; langue: string }): Promise<{ contenuId: string; reused: boolean }> {
  return invoke(FONCTION, { action: "importer", ...input });
}

export async function enregistrerTexteVideo(contenuId: string, texte: string): Promise<void> {
  await invoke(FONCTION, { action: "texte", contenuId, texte });
}

export async function chercherImagesBanque(labelId: string, requete: string, limite = 60): Promise<ImageBanque[]> {
  const r = await invoke<{ images: ImageBanque[] }>(FONCTION, { action: "chercher", labelId, requete, limite });
  return r.images ?? [];
}

export async function lancerMontage(input: {
  labelId: string;
  contenuId: string | null;
  mediaIds: string[];
  dureePlanMs: number;
  requete: string;
}): Promise<{ fondId: string }> {
  return invoke(FONCTION, { action: "monter", ...input });
}

export async function suivreFond(fondId: string): Promise<FondVideo> {
  const r = await invoke<{ fond: FondVideo }>(FONCTION, { action: "suivre", fondId });
  return r.fond;
}

/** Dépose le MP4 tel quel, puis la fonction le nettoie et le range comme un fond. */
export async function fournirMp4(input: { fichier: File; labelId: string; contenuId: string | null }): Promise<FondVideo> {
  const chemin = cheminDepotFourni(crypto.randomUUID());
  const { error } = await supabase.storage.from("medias").upload(chemin, input.fichier, {
    contentType: "video/mp4",
    upsert: false,
  });
  if (error) throw error;
  const r = await invoke<{ fond: FondVideo }>(FONCTION, {
    action: "fournir",
    chemin,
    labelId: input.labelId,
    contenuId: input.contenuId,
  });
  return r.fond;
}

export async function choisirFond(contenuId: string, fondId: string): Promise<void> {
  await invoke(FONCTION, { action: "choisir", contenuId, fondId });
}

export async function validerVideo(contenuId: string): Promise<void> {
  await invoke(FONCTION, { action: "valider", contenuId });
}

export async function rejeterVideo(contenuId: string): Promise<void> {
  await invoke(FONCTION, { action: "rejeter", contenuId });
}

export async function creerLabelVideo(nom: string, genre: "homme" | "femme"): Promise<Label> {
  return creerLabel(nom, null, { genre, format: "video" });
}
