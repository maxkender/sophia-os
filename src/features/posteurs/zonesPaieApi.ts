import { toutesLesLignes } from "@/features/moteur/api";
import { supabase } from "@/lib/supabase/client";

import type { ZonesPaieLues } from "./zonesPaie";

/** Les zones de paie (0361) : tarif par zone et zone de chaque pays éligible (pays retirés exclus, 0508). */
export async function lireZonesPaiePosteurs(): Promise<ZonesPaieLues> {
  const [z, p] = await Promise.all([
    supabase.from("zones_paie").select("zone, tarif"),
    supabase.from("zones_paie_pays").select("pays, zone").is("retire_at", null),
  ]);
  if (z.error) throw z.error;
  if (p.error) throw p.error;
  return {
    tarifs: new Map((z.data ?? []).map((x) => [String(x.zone), Number(x.tarif)])),
    zoneDuPays: new Map((p.data ?? []).map((x) => [String(x.pays).toUpperCase(), String(x.zone)])),
  };
}

/**
 * Les tags des profils (`profiles.tags`, text[], ex. « équipe maximilien kender »). La colonne peut ne pas encore
 * exister : toute erreur rend une carte vide, et la page n'affiche alors pas le filtre.
 */
export async function lireTagsPosteurs(): Promise<Map<string, string[]>> {
  try {
    const lignes = await toutesLesLignes((de, a) =>
      supabase.from("profiles").select("id, tags").not("tags", "is", null).order("id").range(de, a),
    );
    const m = new Map<string, string[]>();
    for (const l of lignes as { id: string; tags: unknown }[]) {
      const tags = Array.isArray(l.tags) ? l.tags.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
      if (tags.length > 0) m.set(l.id, tags);
    }
    return m;
  } catch {
    return new Map();
  }
}
