/**
 * guide-premier-post — 1/12 (Max) : le « mode guidé premier post », EN TEST (réglage guide_premier_post.actif).
 *
 *   POST { action: "textes", langue }                       → les textes du guide dans la langue (cache traductions_emails)
 *   POST { action: "valider_lien", compte_id, url, test, langue }
 *        Étape 7 : le lien doit être https://www.tiktok.com/@<handle du compte>/photo/<id>. Un lien court de l'appli
 *        est suivi puis validé. Noté au suivi (liens proposés / refusés). N'écrit JAMAIS le lien sur le passage : le
 *        guide est en test.
 */
import { json, messageErreur, serviceClient, assertRole } from "../_shared/supabase.ts";
import { estLienCourt, type RefusLien, TEXTES_GUIDE, validerLienTiktok } from "../_shared/guide_premier_post.ts";
import { traduireChamps } from "../_shared/traduction_email.ts";

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

async function suivre(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { redirect: "follow", headers: { "user-agent": UA } });
    return r.url || null;
  } catch {
    return null;
  }
}

Deno.serve(async (request) => {
  const acces = await assertRole(request, ["admin", "head_of_ops", "poster"]);
  if (acces instanceof Response) return acces;
  if (request.method !== "POST") return json({ ok: false, error: "POST attendu" }, 405);
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "corps JSON requis" }, 400);
  }
  const db = serviceClient();
  try {
    if (body?.action === "textes") {
      const { champs, traduit } = await traduireChamps(db, String(body.langue ?? "en"), { ...TEXTES_GUIDE }, ["{handle}"]);
      return json({ ok: true, traduit, textes: champs });
    }
    if (body?.action === "valider_lien") {
      const test = body.test === true;
      const admin = acces.role === "admin" || acces.role === "head_of_ops";
      if (test && !admin) return json({ ok: false, error: "test réservé à l'admin" }, 403);
      const compteId = String(body.compte_id ?? "");
      const { data: compte } = await db.from("comptes").select("id, poster_id, handle_tiktok").eq("id", compteId).maybeSingle();
      if (!compte) return json({ ok: false, error: "compte introuvable" }, 404);
      if (!admin && compte.poster_id !== acces.userId) return json({ ok: false, error: "forbidden" }, 403);
      let url = String(body.url ?? "").trim();
      let v = validerLienTiktok(url, compte.handle_tiktok);
      if (!v.ok && v.raison === "court" && estLienCourt(url)) {
        const suivi = await suivre(url);
        v = suivi ? validerLienTiktok(suivi, compte.handle_tiktok) : { ok: false, raison: "pas_un_lien" };
        if (v.ok === false && v.raison === "court") v = { ok: false, raison: "format" };
        url = suivi ?? url;
      }
      // Le suivi : celui qui teste (admin) en test, sinon le posteur du compte.
      const suiviDe = test ? acces.userId : compte.poster_id;
      const { data: s } = await db.from("guide_pp_suivi").select("liens_proposes, liens_refuses, refus").eq("poster_id", suiviDe).eq("test", test).maybeSingle();
      const refus = (s?.refus ?? {}) as Record<string, number>;
      if (!v.ok) refus[v.raison] = (refus[v.raison] ?? 0) + 1;
      await db.from("guide_pp_suivi").upsert({
        poster_id: suiviDe, test, vu_at: new Date().toISOString(),
        liens_proposes: (s?.liens_proposes ?? 0) + 1, liens_refuses: (s?.liens_refuses ?? 0) + (v.ok ? 0 : 1), refus,
        ...(v.ok ? { lien_accepte: v.url } : { dernier_refus: String(body.url ?? "").slice(0, 300) }),
      }, { onConflict: "poster_id,test" });
      if (v.ok) return json({ ok: true, url: v.url, handle: compte.handle_tiktok });
      const raison: RefusLien = v.raison;
      const { champs } = await traduireChamps(db, String(body.langue ?? "en"), { message: TEXTES_GUIDE[`refus_${raison}` as keyof typeof TEXTES_GUIDE] ?? TEXTES_GUIDE.refus_format }, ["{handle}"]);
      return json({ ok: false, raison, handle: compte.handle_tiktok, message: String(champs.message ?? "").replaceAll("{handle}", compte.handle_tiktok ?? "") });
    }
    return json({ ok: false, error: "action inconnue" }, 400);
  } catch (e) {
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
