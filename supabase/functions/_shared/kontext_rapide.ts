/**
 * 14/12 (demande : « passe kontext rapide en prod avec le seuil 25 ») : retrait du texte par Kontext rapide,
 * `prunaai/flux-kontext-fast` sur Replicate, ≈ 0,01 $ l'image contre 0,04 $ pour text-removal.
 *
 * Essai du 14/12 sur 100 slides d'imports : il rend toutes les images et laisse moins de texte que text-removal
 * (2 slides sur 91 contre 4). Mais il redessine toute l'image et la change parfois (recadrage, fond repeint, photo
 * inventée, image posée sur un fond agrandie jusqu'aux bords) : `cleanImage` compare donc son résultat à l'original
 * (ecart_images.ts) et repasse à text-removal au-delà de 25 sur 255.
 *
 * Réglages de l'essai, gardés tels quels : la consigne ci-dessous, image de 1 344 px, mode « Juiced », JPEG de
 * qualité 95, graine fixe. Le nom du champ image est lu dans le schéma du modèle (une fois par instance), comme
 * pendant l'essai ; une option absente du schéma n'est pas envoyée.
 *
 * Secret : `REPLICATE_API_TOKEN` (le même que text-removal).
 */
import type { ReplicateProgress } from "./replicate_text_removal.ts";

const MODELE = "prunaai/flux-kontext-fast";
const API = `https://api.replicate.com/v1/models/${MODELE}`;

export const CONSIGNE_KONTEXT =
  "Remove all the text that was added on top of this picture: titles, captions, paragraphs, numbers, " +
  "arrows with text, stickers, usernames and watermarks. Fill those areas so they blend with the surrounding " +
  "background. Keep everything else exactly as it is: same photo, same people, same objects, same colors, same framing.";

/**
 * Les réglages de l'essai du 14/12 (le seuil de 25 a été réglé avec eux). La sortie JPEG est le défaut du modèle ;
 * elle est fixée ici parce que le contrôle d'écart ne lit que des JPEG (sinon chaque image serait refusée).
 */
export const OPTIONS_KONTEXT: Readonly<Record<string, string | number>> = {
  image_size: 1344,
  speed_mode: "Juiced 🔥 (default)",
  output_format: "jpg",
  output_quality: 95,
  seed: 1412,
};

/**
 * Temps laissé à Kontext rapide (≈ 6 s d'habitude, 9 sur 10 sous 7,2 s). Au-delà, on l'abandonne pour que
 * text-removal ait encore le temps de passer avant le mur Edge (~150 s).
 */
const BUDGET_MS = 40_000;

type Json = Record<string, unknown>;

function enBase64(octets: Uint8Array): string {
  let binaire = "";
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

/**
 * L'entrée de la prédiction : la consigne, l'image dans le champ `format: uri` du schéma, puis les réglages de
 * l'essai que le schéma connaît. Lève une erreur si le schéma n'a pas de champ image.
 */
export function entreeKontext(proprietes: Json, imageUrl: string): Json {
  const cleImage = Object.entries(proprietes).find(([, p]) => (p as Json | null)?.format === "uri")?.[0];
  if (!cleImage) throw new Error(`Kontext rapide : pas de champ image dans le schéma (${Object.keys(proprietes).join(", ")})`);
  const entree: Json = { prompt: CONSIGNE_KONTEXT, [cleImage]: imageUrl };
  for (const [cle, valeur] of Object.entries(OPTIONS_KONTEXT)) {
    if (cle in proprietes && cle !== cleImage) entree[cle] = valeur;
  }
  return entree;
}

let schemaCache: Json | null = null;

async function proprietesModele(jeton: string): Promise<Json> {
  if (schemaCache) return schemaCache;
  const r = await fetch(API, { headers: { Authorization: `Bearer ${jeton}` } });
  if (!r.ok) throw new Error(`Kontext rapide : schéma ${r.status} ${(await r.text()).slice(0, 200)}`);
  const modele = await r.json();
  const schemas = (modele?.latest_version?.openapi_schema?.components?.schemas ?? {}) as Json;
  const proprietes = ((schemas.Input as Json | undefined)?.properties ?? {}) as Json;
  if (!Object.keys(proprietes).length) throw new Error("Kontext rapide : schéma du modèle vide");
  schemaCache = proprietes;
  return proprietes;
}

/** L'adresse de l'image rendue par une prédiction réussie. */
function urlSortie(sortie: unknown): string | null {
  const s = Array.isArray(sortie) ? sortie[0] : sortie;
  return typeof s === "string" && /^https:\/\//.test(s) ? s : null;
}

/**
 * Nettoie `imageUrl` avec Kontext rapide. Renvoie l'image (JPEG) en base64, ou `null` si le jeton Replicate manque.
 * Lève une erreur si Replicate refuse, échoue ou dépasse le temps laissé.
 */
export async function nettoyerViaKontextRapide(
  imageUrl: string,
  onProgress?: ReplicateProgress,
): Promise<string | null> {
  const jeton = Deno.env.get("REPLICATE_API_TOKEN") ?? null;
  if (!jeton) return null;
  const debut = Date.now();
  const entree = entreeKontext(await proprietesModele(jeton), imageUrl);

  await onProgress?.({ phase: "submit", detail: `modèle=${MODELE}` });
  const soumission = await fetch(`${API}/predictions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json", Prefer: "wait=30" },
    body: JSON.stringify({ input: entree }),
  });
  if (!soumission.ok) {
    throw new Error(`Kontext rapide submit ${soumission.status}: ${(await soumission.text()).slice(0, 300)}`);
  }
  let prediction = await soumission.json() as Json;
  const id = typeof prediction.id === "string" ? prediction.id : undefined;
  const urls = (prediction.urls ?? {}) as Json;
  const urlSuivi = typeof urls.get === "string" ? urls.get : null;
  const urlAnnuler = typeof urls.cancel === "string" ? urls.cancel : null;
  let polls = 0;
  while (["starting", "processing"].includes(String(prediction.status))) {
    if (Date.now() - debut > BUDGET_MS || !urlSuivi) {
      if (urlAnnuler) {
        await fetch(urlAnnuler, { method: "POST", headers: { Authorization: `Bearer ${jeton}` } })
          .then((r) => r.body?.cancel())
          .catch(() => {});
      }
      throw new Error(`Kontext rapide : pas de résultat après ${Math.round((Date.now() - debut) / 1000)} s (${polls} polls)`);
    }
    polls += 1;
    await onProgress?.({ phase: "poll", predictionId: id, polls, statut: String(prediction.status) });
    await new Promise((r) => setTimeout(r, 1500));
    const suivi = await fetch(urlSuivi, { headers: { Authorization: `Bearer ${jeton}` } });
    if (!suivi.ok) throw new Error(`Kontext rapide status ${suivi.status}: ${(await suivi.text()).slice(0, 250)}`);
    prediction = await suivi.json() as Json;
  }
  if (prediction.status !== "succeeded") {
    throw new Error(`Kontext rapide ${prediction.status}: ${JSON.stringify(prediction.error ?? "").slice(0, 250)} (${polls} polls)`);
  }
  await onProgress?.({ phase: "result", predictionId: id, polls, statut: "succeeded" });

  const url = urlSortie(prediction.output);
  if (!url) throw new Error(`Kontext rapide : aucune image — ${JSON.stringify(prediction.output).slice(0, 200)}`);
  await onProgress?.({ phase: "download", predictionId: id, polls, detail: "téléchargement résultat" });
  const image = await fetch(url);
  if (!image.ok) {
    await image.body?.cancel();
    throw new Error(`Kontext rapide : téléchargement résultat ${image.status}`);
  }
  return enBase64(new Uint8Array(await image.arrayBuffer()));
}
