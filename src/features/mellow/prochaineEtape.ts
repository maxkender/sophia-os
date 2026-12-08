/**
 * 08/12 (Max) : la première semaine d'un posteur payé par MELLOW, une étape à la fois. Les étapes, dans l'ordre :
 * nom légal → compte TikTok au @ exact → warm-up (5 comptes suivis) → compte Mellow → jour des premiers posts.
 * Les quatre premières reprennent la checklist Mellow (etapesChecklistMellow) ; Slack n'est plus une étape (une ligne
 * facultative sous la carte). La 5e est faite quand le warm-up est fini (les posts arrivent).
 */
import type { MonOnboardingRuul } from "@/features/ruul/api";

import { etapesChecklistMellow, type MonMellow } from "./setup";

export type EtapeParcoursMellow = "identite" | "tiktok" | "warmup" | "mellow" | "post";
export const ETAPES_PARCOURS_MELLOW: EtapeParcoursMellow[] = ["identite", "tiktok", "warmup", "mellow", "post"];

export function etapesParcoursMellow(
  o: MonOnboardingRuul,
  m: MonMellow | null | undefined,
  warmupFini: boolean,
): Record<EtapeParcoursMellow, boolean> {
  const f = etapesChecklistMellow(o, m);
  return { identite: f.identite, tiktok: f.tiktok, warmup: f.warmup, mellow: f.mellow, post: warmupFini };
}

/** L'étape à montrer : la première pas faite ; null quand tout est fait (la carte disparaît). */
export function etapeCouranteMellow(f: Record<EtapeParcoursMellow, boolean>): EtapeParcoursMellow | null {
  return ETAPES_PARCOURS_MELLOW.find((e) => !f[e]) ?? null;
}

/**
 * Ce que l'accueil d'un posteur montre autour de la carte :
 * - « autre » : pas Mellow, la page d'avant, telle quelle ;
 * - « chargement » : Mellow, ses étapes pas encore lues (rien de l'ancien empilement, pour ne pas clignoter) ;
 * - « debut » : Mellow avant ses premiers posts : la carte seule, à la place des blocs d'onboarding ;
 * - « posts » : Mellow qui poste déjà mais une étape manque (son nom légal, Mellow) : la carte à la place du bloc
 *   « Get paid » et de la checklist, le reste comme avant ;
 * - « fini » : tout est fait, la page d'après l'onboarding, telle quelle.
 */
export type ModeAccueilMellow = "autre" | "chargement" | "debut" | "posts" | "fini";

export function modeAccueilMellow(
  estMellow: boolean,
  o: MonOnboardingRuul | null | undefined,
  m: MonMellow | null | undefined,
  warmupFini: boolean,
  lectureEchouee = false,
): ModeAccueilMellow {
  if (!estMellow) return "autre";
  // Lecture en échec : la page d'avant (la checklist Mellow s'en charge, comme aujourd'hui).
  if (lectureEchouee) return "fini";
  if (!o) return "chargement";
  const f = etapesParcoursMellow(o, m, warmupFini);
  if (!etapeCouranteMellow(f)) return "fini";
  return f.post ? "posts" : "debut";
}

/** L'URL https d'une courte vidéo pour une étape (réglage `mellow_etapes_videos`), null sans vidéo. */
export function videoEtape(valeur: unknown, etape: EtapeParcoursMellow): string | null {
  if (!valeur || typeof valeur !== "object") return null;
  const brut = (valeur as Record<string, unknown>)[etape];
  const url = typeof brut === "string" ? brut : brut && typeof brut === "object" ? (brut as { video?: unknown }).video : null;
  return typeof url === "string" && /^https:\/\/\S+$/i.test(url.trim()) ? url.trim() : null;
}
