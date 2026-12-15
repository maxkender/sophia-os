import { decoderPourCouleurs, imagePng, signatureCouleurs } from "../_shared/couleurs.ts";
import { assertAuthorised, json, messageErreur, serviceClient } from "../_shared/supabase.ts";

/**
 * Couleurs des photos de la banque (1101, cron toutes les 15 secondes : `couleurs_medias_lancer`, un appel tant
 * qu'il reste des photos sans couleurs).
 *
 * Calcule `media_library.couleurs` (`_shared/couleurs.ts`) des photos propres sans texte, les plus récentes d'abord.
 * L'image entière est téléchargée (la miniature du stockage, « transformations d'image », est payée à l'image, la
 * banque en a 70 000), mais un JPEG n'est lu qu'à moitié (`jpeg_dc.ts` : la couleur moyenne de chaque bloc 8 × 8,
 * ~50 ms pour 4 Mpx au lieu de ~350 ms). Une Edge Function n'a que 2 s de calcul, partagées entre les appels qu'un
 * même worker sert en même temps (1101 : 12 appels en parallèle ont tous été coupés) : un appel à la fois, et chacun
 * s'arrête après ~0,6 s de calcul. Un PNG (décodé en entier) n'est pris qu'en début d'appel.
 *
 * Les photos sont réservées par paquets (`couleurs_medias_reserver`, 15 minutes) ; celles qu'un appel n'a pas faites
 * sont rendues. Une image illisible (absente, format inconnu) est notée `{}` et n'est plus retentée ; une panne du
 * stockage (429, 5xx, réseau) rend la photo au passage suivant.
 */
const CALCUL_MAX_MS = 600;
/** Un PNG n'est décodé que si l'appel a calculé moins que ça (sinon il attend le paquet d'un appel neuf). */
const CALCUL_PNG_MS = 200;
const DUREE_MAX_MS = 40_000;
const PAQUET = 4;
/** Au-delà, l'image n'est pas lue (mémoire) : notée illisible. */
const OCTETS_MAX = 12_000_000;

type Supabase = ReturnType<typeof serviceClient>;
type Lecture = { octets: Uint8Array | null; reessayer: boolean };

async function lireImage(url: string): Promise<Lecture> {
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
  try {
    const octets = new Uint8Array(await r.arrayBuffer());
    return { octets: octets.length > OCTETS_MAX ? null : octets, reessayer: false };
  } catch {
    return { octets: null, reessayer: true };
  }
}

async function noter(supabase: Supabase, id: string, maj: Record<string, unknown>) {
  const { error } = await supabase.from("media_library").update(maj).eq("id", id);
  if (error) throw new Error(`media_library : ${messageErreur(error)}`);
}

async function rendre(supabase: Supabase, ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await supabase.from("media_library").update({ couleurs_reserve_le: null }).in("id", ids);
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
    let fini = false;
    while (!fini && calcul < CALCUL_MAX_MS && Date.now() - debut < DUREE_MAX_MS) {
      const { data, error } = await supabase.rpc("couleurs_medias_reserver", { p_limite: PAQUET });
      if (error) throw new Error(`couleurs_medias_reserver : ${messageErreur(error)}`);
      const medias = (data as Array<{ id: string; url: string }> | null) ?? [];
      if (medias.length === 0) return json({ ok: true, ...rapport, restantes: 0, calcul_ms: Math.round(calcul) });

      const lectures = await Promise.all(medias.map((m) => lireImage(m.url)));
      const png = lectures.map((l) => (l.octets ? imagePng(l.octets) : false));
      // Les PNG (décodés en entier, chers) d'abord, tant que l'appel a du calcul.
      const ordre = medias.map((_, i) => i).sort((a, b) => Number(png[b]) - Number(png[a]));
      const aRendre: string[] = [];
      for (const i of ordre) {
        const media = medias[i];
        const { octets, reessayer } = lectures[i];
        // Plus de calcul pour cet appel (ou un PNG quand l'appel a déjà calculé) : la photo est rendue.
        if (reessayer || fini || calcul >= CALCUL_MAX_MS || (png[i] && calcul >= CALCUL_PNG_MS)) {
          aRendre.push(media.id);
          if (!reessayer) fini = true;
          continue;
        }
        let couleurs: number[] | null = null;
        if (octets) {
          const t0 = performance.now();
          try {
            const img = await decoderPourCouleurs(octets);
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
      await rendre(supabase, aRendre);
      rapport.rendues += aRendre.length;
      if (lectures.some((l) => l.reessayer)) fini = true;
    }
    return json({ ok: true, ...rapport, calcul_ms: Math.round(calcul) });
  } catch (e) {
    return json({ ok: false, ...rapport, error: messageErreur(e) }, 500);
  }
});
