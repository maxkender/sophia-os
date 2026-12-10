/**
 * 1078 (10/12, Max) : la banque de la slide de fin d'une application, déposée par l'atelier `pods/fins-calyra`
 * avec le jeton d'un podz de cette application (remakes_louaannee pour Calyra).
 *
 *  - `{ action: "fin_app_image", cle, photo, variante, langue, jpeg_base64 }` : l'image d'un modèle dans une langue
 *    (un média de la bibliothèque, hors de toute banque de label) ; `langue: "reference"` : son image de référence
 *    (l'exemple qui montre au créateur où poser le texte). Le modèle (`fins_app_modeles`) naît au premier dépôt ;
 *    un dépôt dans une langue déjà servie la remplace pour les prochains posts (l'ancienne image reste aux posts
 *    déjà faits).
 *  - `{ action: "fin_app_etat" }` : les modèles de l'application et leurs langues (lecture seule).
 *
 * L'application est celle du label du podz. Rien ici ne touche aux posts ni aux contenus.
 */
import { LANGUES_CIBLES } from "../_shared/langues_cibles.ts";
import { json, messageErreur } from "../_shared/supabase.ts";

// deno-lint-ignore no-explicit-any
type Supabase = any;

const BUCKET = "medias";
/** Une image de la banque : un JPEG 1080 × 1920, quelques centaines de Ko. */
const TAILLE_MAX = 4 * 1024 * 1024;
const CLE = /^[a-z0-9][a-z0-9-]{2,59}$/;
const VARIANTES = new Set(["telephone", "carte"]);

export interface DepotFinApp {
  cle: string;
  photo: string;
  variante: "telephone" | "carte";
  langue: string;
  octets: Uint8Array;
}

/** Le dépôt lu et contrôlé, ou l'erreur à rendre. Pur : testé sans base. */
export function lireDepotFinApp(body: Record<string, unknown>): DepotFinApp | { erreur: string } {
  const cle = String(body.cle ?? "").trim();
  if (!CLE.test(cle)) return { erreur: "cle : 3 à 60 caractères, minuscules, chiffres et tirets" };
  const photo = String(body.photo ?? "").trim();
  if (!photo || photo.length > 80) return { erreur: "photo : le nom de la photo du plat (80 caractères au plus)" };
  const variante = String(body.variante ?? "");
  if (!VARIANTES.has(variante)) return { erreur: "variante : telephone ou carte" };
  const langue = String(body.langue ?? "");
  if (langue !== "reference" && !(LANGUES_CIBLES as readonly string[]).includes(langue)) {
    return { erreur: `langue : une langue de l'OS (${LANGUES_CIBLES.join(", ")}) ou « reference »` };
  }
  let octets: Uint8Array;
  try {
    octets = Uint8Array.from(atob(String(body.jpeg_base64 ?? "")), (c) => c.charCodeAt(0));
  } catch {
    return { erreur: "jpeg_base64 invalide" };
  }
  if (octets.length < 1000 || octets[0] !== 0xff || octets[1] !== 0xd8) return { erreur: "jpeg_base64 : un JPEG attendu" };
  if (octets.length > TAILLE_MAX) return { erreur: "image trop lourde (4 Mo au plus)" };
  const propre = epurerJpeg(octets);
  if (!propre) return { erreur: "jpeg_base64 : JPEG illisible (en-têtes ou fin d'image introuvables)" };
  return { cle, photo, variante: variante as DepotFinApp["variante"], langue, octets: propre };
}

/** Un APP0 JFIF (le seul APP0 gardé : un APP0 JFXX porte une vignette). */
function estJfif(b: Uint8Array, i: number) {
  return b[i + 4] === 0x4a && b[i + 5] === 0x46 && b[i + 6] === 0x49 && b[i + 7] === 0x46 && b[i + 8] === 0;
}

/**
 * 10/12 (Max) : le JPEG sans rien d'autre que l'image. Retire les « Content Credentials » d'une photo d'IA (C2PA,
 * APP11), l'EXIF et le XMP (APP1), le profil couleur et le MPF (APP2), les autres APPn hormis APP0 JFIF et APP14
 * Adobe (qui dit comment décoder les couleurs), les commentaires, et tout ce qui suit la fin de l'image. Les pixels
 * ne changent pas : aucun réencodage. `null` quand le fichier ne se lit pas jusqu'à sa fin d'image.
 */
export function epurerJpeg(b: Uint8Array): Uint8Array | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const garde: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 1 < b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) {
      i += 1; // octet de remplissage
      continue;
    }
    if (m === 0xd9) {
      garde.push(b.subarray(i, i + 2));
      const sortie = new Uint8Array(garde.reduce((n, g) => n + g.length, 0));
      let k = 0;
      for (const g of garde) {
        sortie.set(g, k);
        k += g.length;
      }
      return sortie;
    }
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      garde.push(b.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 3 >= b.length) return null;
    const fin = i + 2 + ((b[i + 2] << 8) | b[i + 3]);
    if (fin > b.length) return null;
    const jeter = (m >= 0xe1 && m <= 0xed) || m === 0xef || m === 0xfe || (m === 0xe0 && !estJfif(b, i));
    if (!jeter) garde.push(b.subarray(i, fin));
    i = fin;
    if (m === 0xda) {
      // Les données de l'image, jusqu'au prochain marqueur (0xFF suivi d'autre chose que 0x00 ou d'un RST).
      let j = i;
      while (j + 1 < b.length && !(b[j] === 0xff && b[j + 1] !== 0x00 && !(b[j + 1] >= 0xd0 && b[j + 1] <= 0xd7))) j++;
      if (j + 1 >= b.length) return null;
      garde.push(b.subarray(i, j));
      i = j;
    }
  }
  return null;
}

async function applicationDuPod(supabase: Supabase, labelId: string | null) {
  if (!labelId) return null;
  const { data: label, error } = await supabase.from("labels").select("application_id").eq("id", labelId).maybeSingle();
  if (error) throw new Error(`label du podz : ${messageErreur(error)}`);
  if (!label?.application_id) return null;
  const { data: app, error: errA } = await supabase
    .from("applications")
    .select("id, slug, nom")
    .eq("id", label.application_id)
    .maybeSingle();
  if (errA) throw new Error(`application du podz : ${messageErreur(errA)}`);
  return (app ?? null) as { id: string; slug: string; nom: string } | null;
}

export async function deposerImageFinApp(
  supabase: Supabase,
  pod: { slug: string; label_id: string | null },
  body: Record<string, unknown>,
) {
  const depot = lireDepotFinApp(body);
  if ("erreur" in depot) return json({ ok: false, error: depot.erreur }, 400);
  const app = await applicationDuPod(supabase, pod.label_id);
  if (!app) return json({ ok: false, error: "le podz n'a pas d'application" }, 409);

  const { data: modele, error: errM } = await supabase
    .from("fins_app_modeles")
    .upsert(
      { application_id: app.id, cle: depot.cle, photo: depot.photo, variante: depot.variante },
      { onConflict: "application_id,cle" },
    )
    .select("id")
    .single();
  if (errM || !modele) throw new Error(`modèle ${depot.cle} : ${messageErreur(errM)}`);

  // Un nom neuf à chaque dépôt : une image remplacée ne sert jamais l'ancienne depuis un cache.
  const chemin = `fins_app/${app.slug}/${depot.cle}/${depot.langue}-${Date.now()}.jpg`;
  const { error: errUp } = await supabase.storage
    .from(BUCKET)
    .upload(chemin, depot.octets, { contentType: "image/jpeg", upsert: false });
  if (errUp) throw new Error(`stockage ${chemin} : ${messageErreur(errUp)}`);
  const url = supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl as string;

  if (depot.langue === "reference") {
    const { error } = await supabase.from("fins_app_modeles").update({ reference_url: url }).eq("id", modele.id);
    if (error) throw new Error(`référence ${depot.cle} : ${messageErreur(error)}`);
    return json({ ok: true, modele_id: modele.id, reference_url: url });
  }

  const { data: media, error: errMedia } = await supabase
    .from("media_library")
    .insert({
      storage_path: chemin,
      url,
      source: "genere_ia",
      texte_restant: false,
      caption: `Slide de fin ${app.nom} (${depot.cle}, ${depot.langue})`,
      caption_statut: "ok",
      caption_modele: "fins_app",
      caption_le: new Date().toISOString(),
      application_id: app.id,
    })
    .select("id")
    .single();
  if (errMedia || !media) {
    await supabase.storage.from(BUCKET).remove([chemin]);
    throw new Error(`média ${chemin} : ${messageErreur(errMedia)}`);
  }
  const { error: errImg } = await supabase
    .from("fins_app_images")
    .upsert({ modele_id: modele.id, langue: depot.langue, media_id: media.id }, { onConflict: "modele_id,langue" });
  if (errImg) {
    await supabase.from("media_library").delete().eq("id", media.id);
    await supabase.storage.from(BUCKET).remove([chemin]);
    throw new Error(`image ${depot.cle} ${depot.langue} : ${messageErreur(errImg)}`);
  }
  return json({ ok: true, modele_id: modele.id, media_id: media.id, url });
}

export async function etatFinApp(supabase: Supabase, pod: { slug: string; label_id: string | null }) {
  const app = await applicationDuPod(supabase, pod.label_id);
  if (!app) return json({ ok: false, error: "le podz n'a pas d'application" }, 409);
  const { data: modeles, error } = await supabase
    .from("fins_app_modeles")
    .select("id, cle, photo, variante, actif, reference_url, fins_app_images(langue)")
    .eq("application_id", app.id)
    .order("cle");
  if (error) throw new Error(`modèles : ${messageErreur(error)}`);
  return json({
    ok: true,
    application: app,
    // deno-lint-ignore no-explicit-any
    modeles: (modeles ?? []).map((m: any) => ({
      cle: m.cle,
      photo: m.photo,
      variante: m.variante,
      actif: m.actif,
      reference: Boolean(m.reference_url),
      langues: (m.fins_app_images ?? []).map((i: { langue: string }) => i.langue).sort(),
    })),
  });
}
