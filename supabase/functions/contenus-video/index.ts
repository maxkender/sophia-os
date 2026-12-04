/**
 * Vidéos « fond + texte » (0947), page /admin/videos et import ciblé de la
 * page Sources. Admin seulement (JWT revérifié par `assertAuthorised`).
 *
 *   { action: "etat" }                                          → labels vidéo, contenus, fonds
 *   { action: "importer", url, labelId, langue }                → { contenuId, reused }
 *   { action: "texte", contenuId, texte }                       → texte de la langue d'origine
 *   { action: "chercher", labelId, requete, limite? }           → images de la banque
 *   { action: "monter", labelId, mediaIds, dureePlanMs?, contenuId?, requete? } → { fondId }
 *   { action: "suivre", fondId }                                → le fond (en_cours | pret | echec)
 *   { action: "fournir", chemin, labelId, contenuId? }          → le fond (MP4 déposé dans fonds-video/bruts/)
 *   { action: "choisir", contenuId, fondId }
 *   { action: "valider", contenuId }
 *   { action: "rejeter", contenuId }
 */

import { assertAuthorised, corsHeaders, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import {
  chercherImagesBanque,
  choisirFond,
  enregistrerFondFourni,
  enregistrerTexte,
  etatPage,
  importerVideo,
  lancerMontage,
  rejeterVideo,
  suivreFond,
  validerVideo,
} from "../_shared/videos_fond_texte.ts";

function texte(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function requis(body: Record<string, unknown>, ...cles: string[]): string | null {
  for (const c of cles) if (!texte(body[c]).trim()) return `${c} requis`;
  return null;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  const denied = await assertAuthorised(request);
  if (denied) return denied;

  const supabase = serviceClient();
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "corps JSON attendu" }, 400);
  }
  const action = texte(body.action);

  try {
    if (action === "etat") {
      return json({ ok: true, ...(await etatPage(supabase)) });
    }

    if (action === "importer") {
      const manque = requis(body, "url", "labelId", "langue");
      if (manque) return json({ ok: false, error: manque }, 400);
      const r = await importerVideo(supabase, {
        url: texte(body.url),
        labelId: texte(body.labelId),
        langue: texte(body.langue),
      });
      return json({ ok: true, ...r });
    }

    if (action === "texte") {
      const manque = requis(body, "contenuId");
      if (manque) return json({ ok: false, error: manque }, 400);
      await enregistrerTexte(supabase, texte(body.contenuId), texte(body.texte));
      return json({ ok: true });
    }

    if (action === "chercher") {
      const manque = requis(body, "labelId", "requete");
      if (manque) return json({ ok: false, error: manque }, 400);
      const images = await chercherImagesBanque(supabase, {
        labelId: texte(body.labelId),
        requete: texte(body.requete),
        limite: Number(body.limite ?? 60),
      });
      return json({ ok: true, images });
    }

    if (action === "monter") {
      const manque = requis(body, "labelId");
      if (manque) return json({ ok: false, error: manque }, 400);
      const mediaIds = Array.isArray(body.mediaIds) ? body.mediaIds.map(String).filter(Boolean) : [];
      const r = await lancerMontage(supabase, {
        labelId: texte(body.labelId),
        contenuId: texte(body.contenuId) || null,
        mediaIds,
        dureePlanMs: body.dureePlanMs == null ? null : Number(body.dureePlanMs),
        requete: texte(body.requete) || null,
      });
      return json({ ok: true, ...r });
    }

    if (action === "suivre") {
      const manque = requis(body, "fondId");
      if (manque) return json({ ok: false, error: manque }, 400);
      return json({ ok: true, fond: await suivreFond(supabase, texte(body.fondId)) });
    }

    if (action === "fournir") {
      const manque = requis(body, "chemin", "labelId");
      if (manque) return json({ ok: false, error: manque }, 400);
      const fond = await enregistrerFondFourni(supabase, {
        chemin: texte(body.chemin),
        labelId: texte(body.labelId),
        contenuId: texte(body.contenuId) || null,
      });
      return json({ ok: true, fond });
    }

    if (action === "choisir") {
      const manque = requis(body, "contenuId", "fondId");
      if (manque) return json({ ok: false, error: manque }, 400);
      await choisirFond(supabase, texte(body.contenuId), texte(body.fondId));
      return json({ ok: true });
    }

    if (action === "valider" || action === "rejeter") {
      const manque = requis(body, "contenuId");
      if (manque) return json({ ok: false, error: manque }, 400);
      if (action === "valider") await validerVideo(supabase, texte(body.contenuId));
      else await rejeterVideo(supabase, texte(body.contenuId));
      return json({ ok: true });
    }

    return json({ ok: false, error: `action inconnue: ${action || "(vide)"}` }, 400);
  } catch (e) {
    const msg = messageErreur(e);
    console.error(`[contenus-video] ${action}: ${msg}`);
    return json({ ok: false, error: msg }, 500);
  }
});
