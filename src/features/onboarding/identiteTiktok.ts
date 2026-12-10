/**
 * 10/12 (Max) : ce que montre et fait le bloc « photo, nom, @, bio » (IdentiteACopier.tsx) : le compte a-t-il une
 * identité, copier un texte, télécharger la photo.
 */
import type { MonCompte } from "@/features/moteur/api";

export type Identite = Pick<MonCompte, "persona_nom" | "persona_bio" | "avatar_url" | "handle_tiktok">;

/** Le compte a-t-il quelque chose à montrer (photo, nom, bio ou @) ? */
export function aUneIdentite(c: Identite | null | undefined): c is Identite {
  return Boolean(c && (c.avatar_url || c.persona_nom?.trim() || c.persona_bio?.trim() || c.handle_tiktok?.trim()));
}

/** Copie un texte : le presse-papiers, sinon l'ancienne méthode (navigateurs intégrés, http). */
export async function copierTexte(texte: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texte);
      return;
    }
  } catch {
    // On tente l'ancienne méthode ci-dessous.
  }
  const zone = document.createElement("textarea");
  zone.value = texte;
  zone.setAttribute("readonly", "");
  zone.style.position = "fixed";
  zone.style.opacity = "0";
  document.body.appendChild(zone);
  zone.select();
  try {
    document.execCommand("copy");
  } finally {
    zone.remove();
  }
}

const EXTENSIONS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

/** Télécharge la photo sous « <@>.jpg » ; si le navigateur refuse (photo d'un autre site), l'ouvre dans un onglet. */
export async function telechargerPhoto(url: string, nom: string): Promise<void> {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    const blob = await r.blob();
    const lien = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = lien;
    a.download = `${nom}.${EXTENSIONS[blob.type] ?? "jpg"}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(lien), 10_000);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
