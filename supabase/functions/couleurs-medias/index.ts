import { signatureCouleurs } from "../_shared/couleurs.ts";
import { decoderImage } from "../_shared/doublons.ts";
import { assertAuthorised, json, messageErreur, serviceClient } from "../_shared/supabase.ts";

/**
 * Couleurs des photos de la banque (1100, cron chaque minute : `couleurs_medias_lancer`, quelques appels en même
 * temps tant qu'il reste des photos sans couleurs).
 *
 * Calcule `media_library.couleurs` (`_shared/couleurs.ts`) des photos propres sans texte, les plus récentes d'abord.
 * L'image ENTIÈRE est téléchargée et décodée ici : la miniature du stockage (« transformations d'image ») est payée
 * à l'image, la banque en a 70 000. Le décodage d'une photo de 4 Mpx prend ~0,4 s de calcul, et une Edge Function en
 * a 2 s par appel : chaque appel prend une photo à la fois (`couleurs_medias_reserver`, réservée 15 minutes) et
 * s'arrête après ~0,7 s de calcul. Une image illisible (absente, format inconnu) est notée `{}` et n'est plus
 * retentée ; une panne du stockage (429, 5xx, réseau) rend la photo au passage suivant.
 */
const CALCUL_MAX_MS = 700;
const DUREE_MAX_MS = 60_000;
/** Au-delà, l'image n'est pas décodée (mémoire et calcul) : notée illisible. */
const OCTETS_MAX = 12_000_000;

type Supabase = ReturnType<typeof serviceClient>;

async function lireImage(url: string): Promise<{ octets: Uint8Array | null; reessayer: boolean }> {
  let r: Response;
  try {
    r = await fetch(url);
  } catch {
    return { octets: null, reessayer: true };
  }
  if (r.status === 429 || r.status >= 500) {
    await r.body?.cancel();
    return { octets: null, reessayer: true };
  }
  if (!r.ok || Number(r.headers.get("content-length") ?? 0) > OCTETS_MAX) {
    await r.body?.cancel();
    return { octets: null, reessayer: false };
  }
  const octets = new Uint8Array(await r.arrayBuffer());
  return { octets: octets.length > OCTETS_MAX ? null : octets, reessayer: false };
}

async function noter(supabase: Supabase, id: string, maj: Record<string, unknown>) {
  const { error } = await supabase.from("media_library").update(maj).eq("id", id);
  if (error) throw new Error(`media_library : ${messageErreur(error)}`);
}

Deno.serve(async (request) => {
  const denied = await assertAuthorised(request);
  if (denied) return denied;
  const supabase = serviceClient();
  const debut = Date.now();
  let calcul = 0;
  const rapport = { faites: 0, illisibles: 0, rendues: 0 };
  try {
    while (calcul < CALCUL_MAX_MS && Date.now() - debut < DUREE_MAX_MS) {
      const { data, error } = await supabase.rpc("couleurs_medias_reserver", { p_limite: 1 });
      if (error) throw new Error(`couleurs_medias_reserver : ${messageErreur(error)}`);
      const media = (data as Array<{ id: string; url: string }> | null)?.[0];
      if (!media) return json({ ok: true, ...rapport, restantes: 0 });

      const { octets, reessayer } = await lireImage(media.url);
      if (reessayer) {
        await noter(supabase, media.id, { couleurs_reserve_le: null });
        rapport.rendues += 1;
        break;
      }
      let couleurs: number[] | null = null;
      if (octets) {
        const t0 = performance.now();
        try {
          const img = await decoderImage(octets);
          couleurs = img ? signatureCouleurs(img) : null;
        } catch {
          couleurs = null;
        }
        calcul += performance.now() - t0;
      }
      await noter(supabase, media.id, { couleurs: couleurs ?? [], couleurs_reserve_le: null });
      if (couleurs) rapport.faites += 1;
      else rapport.illisibles += 1;
    }
    return json({ ok: true, ...rapport, calcul_ms: Math.round(calcul) });
  } catch (e) {
    return json({ ok: false, ...rapport, error: messageErreur(e) }, 500);
  }
});
