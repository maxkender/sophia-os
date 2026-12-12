import { serviceClient } from "./supabase.ts";

export type Supabase = ReturnType<typeof serviceClient>;

/** Copie les labels du contenu mère sur un media (upsert). */
export async function attacherLabelsAuMedia(
  supabase: Supabase,
  mediaId: string,
  contenuId: string | null | undefined,
): Promise<string[]> {
  if (!contenuId) return [];
  const { data: labs } = await supabase
    .from("contenu_labels")
    .select("label_id")
    .eq("contenu_id", contenuId);
  const labelIds = (labs ?? []).map((l) => l.label_id as string);
  if (labelIds.length === 0) return [];
  await supabase.from("media_labels").upsert(
    labelIds.map((label_id) => ({ media_id: mediaId, label_id })),
    { onConflict: "media_id,label_id" },
  );
  return labelIds;
}

/**
 * 11/12 : une image « propre » dont la description (caption) parle de texte n'est pas une photo : page de livre,
 * poème, citation, carré de couleur avec du texte, capture d'un post… Le nettoyage n'efface pas toujours le petit
 * texte et son contrôle peut le rater : ces images ne remplacent jamais une slide. Même liste en SQL dans
 * `fin_app_photo_choisir` (1086).
 */
const CAPTION_TEXTE = new RegExp(
  [
    "\\b(text|texts|textual|words?|wording|lettering|written|handwritten|typed|typography|fonts?|poems?|poetry|",
    "quotes?|quotations?|paragraphs?|slides?|captions?|messages?|tweets?|documents?|reads|says|graphics?|posters?|",
    "screenshots?|infographics?)\\b",
    "|\\bpages? (from|of)\\b",
    "|\\b(instagram|tiktok|twitter|facebook|social media)\\b",
    "|\\b(black|white|blue|red|pink|green|brown|beige|grey|gray) (square|background) with\\b",
  ].join(""),
  "i",
);

/** La description d'une image dit qu'elle montre du texte (sans description : rien à dire). */
export function captionAvecTexte(caption: string | null | undefined): boolean {
  return Boolean(caption) && CAPTION_TEXTE.test(caption as string);
}

/** Les médias candidats, sans ceux dont la description montre du texte. */
function sansTexte<T extends { caption?: unknown }>(medias: T[] | null | undefined): T[] {
  return (medias ?? []).filter((m) => !captionAvecTexte(m.caption as string | null));
}

/**
 * Choisit un visuel propre (sans texte) partageant au moins un label du contenu,
 * hors médias déjà utilisés dans la structure. Prefers least-used.
 */
export async function mediaPropreMemeLabel(
  supabase: Supabase,
  opts: {
    contenuId: string;
    excludeMediaIds: string[];
    compteReferenceId?: string | null;
  },
): Promise<{ id: string; url: string } | null> {
  const exclus = new Set(opts.excludeMediaIds.filter(Boolean));

  const { data: labs } = await supabase
    .from("contenu_labels")
    .select("label_id")
    .eq("contenu_id", opts.contenuId);
  const labelIds = (labs ?? []).map((l) => l.label_id as string);

  // 1) Via media_labels (source de vérité pour la biblio).
  if (labelIds.length > 0) {
    const { data: liens } = await supabase
      .from("media_labels")
      .select("media_id")
      .in("label_id", labelIds)
      .limit(200);
    const candidats = [
      ...new Set((liens ?? []).map((l) => l.media_id as string)),
    ].filter((id) => !exclus.has(id));

    if (candidats.length > 0) {
      const { data: medias } = await supabase
        .from("media_library")
        .select("id, url, used_count, caption")
        .in("id", candidats)
        .eq("texte_restant", false)
        .like("storage_path", "propre/%")
        .order("used_count", { ascending: true })
        .limit(60);
      const pick = sansTexte(medias)[0];
      if (pick) {
        await supabase
          .from("media_library")
          .update({ used_count: (pick.used_count as number) + 1 })
          .eq("id", pick.id);
        return { id: pick.id as string, url: pick.url as string };
      }
    }
  }

  // 2) Repli : autres contenus même label (si media_labels encore vide).
  if (labelIds.length > 0) {
    const { data: freres } = await supabase
      .from("contenu_labels")
      .select("contenu_id")
      .in("label_id", labelIds)
      .neq("contenu_id", opts.contenuId)
      .limit(60);
    const contenuIds = [...new Set((freres ?? []).map((f) => f.contenu_id as string))];
    if (contenuIds.length > 0) {
      const { data: medias } = await supabase
        .from("media_library")
        .select("id, url, used_count, caption")
        .in("contenu_id", contenuIds)
        .eq("texte_restant", false)
        .like("storage_path", "propre/%")
        .order("used_count", { ascending: true })
        .limit(60);
      const pick = sansTexte(medias).find((m) => !exclus.has(m.id as string));
      if (pick) {
        await supabase
          .from("media_library")
          .update({ used_count: (pick.used_count as number) + 1 })
          .eq("id", pick.id);
        return { id: pick.id as string, url: pick.url as string };
      }
    }
  }

  // 3) Repli faible : même source TikTok.
  if (opts.compteReferenceId) {
    const { data: medias } = await supabase
      .from("media_library")
      .select("id, url, used_count, caption")
      .eq("compte_reference_id", opts.compteReferenceId)
      .neq("contenu_id", opts.contenuId)
      .eq("texte_restant", false)
      .like("storage_path", "propre/%")
      .order("used_count", { ascending: true })
      .limit(60);
    const pick = sansTexte(medias).find((m) => !exclus.has(m.id as string));
    if (pick) {
      await supabase
        .from("media_library")
        .update({ used_count: (pick.used_count as number) + 1 })
        .eq("id", pick.id);
      return { id: pick.id as string, url: pick.url as string };
    }
  }

  return null;
}

/**
 * 11/12 (Max : « les images de remplacement ne sont pas vraiment dans le même thème ») : une photo propre d'un AUTRE
 * post du même compte source (même style), sans écran ni texte (`photo_meme_compte_choisir`, 1087), hors `exclure`.
 * Son compteur d'usage monte. null : aucune (l'appelant prend une photo du label).
 */
export async function photoMemeCompte(
  supabase: Supabase,
  contenuId: string,
  exclure: readonly string[],
): Promise<{ id: string; url: string } | null> {
  const { data, error } = await supabase.rpc("photo_meme_compte_choisir", {
    p_contenu: contenuId,
    p_exclure: [...new Set(exclure.filter(Boolean))],
  });
  if (error) throw new Error(`photo_meme_compte_choisir : ${error.message}`);
  const r = data as { id?: unknown; url?: unknown } | null;
  return r && typeof r.id === "string" ? { id: r.id, url: String(r.url ?? "") } : null;
}
