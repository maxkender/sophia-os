/**
 * 1084 (11/12, Max) : « remplacer la slide pub ». Pour un post coché `remplacer_pub` (une règle de compte, le plus
 * souvent), on repère au nettoyage, une fois :
 *
 *  - la slide qui fait la pub d'une appli : par son texte d'abord (la première slide hors couverture qui cite un
 *    concurrent de l'application, comme le deck), sinon par la vision (un écran verrouillé avec juste « 5. », une
 *    capture d'appli sans nom). Le deck de l'application la remplace SUR PLACE par sa slide de la banque
 *    (`contenus.fin_app_position`, lu par `fin_app_slide`) ;
 *  - les autres slides dont l'IMAGE montre une appli (écran, icône, notification) : leur texte reste, leur image est
 *    remplacée par une photo du label du type choisi pour le compte (`comptes_reference.fin_app_photo`,
 *    `fin_app_photo_choisir`). L'image de la slide pub aussi : elle ne sert plus à l'application, mais un autre
 *    deck du même post (une application sans banque) la reprendrait.
 *
 * Le repérage est noté dans `contenus.fin_app_vision`. La vision a 3 essais ; au-delà, le texte seul décide.
 * La consigne se règle dans Prompts (clé `fin_app_slide_pub`) ; le format de la réponse reste ici.
 *
 * 11/12 (Max) : la slide promo lue à l'import (sticker pub, `positionSlidePromo`) compte comme la slide pub quand
 * aucun texte ne cite de concurrent. Le repérage se fait aussi pour « remplacer » et « ajouter » : l'image des slides
 * qui montrent une appli part pareil. Un post « ajouter » dont une slide fait la pub d'une autre appli (son texte,
 * ou son sticker) passe en « remplacer la slide pub » : la slide de la banque prend sa place, au lieu d'un post à
 * deux pubs. La vision seule ne fait pas passer : elle remplace l'image, le choix reste.
 */
import { motifConcurrentApplication, positionConcurrent } from "./concurrents.ts";
import { positionSlidePromo } from "./nettoyage_stickers.ts";
import { callWithFallback, fetchImageAsInline, type Part, TEXT_MODELS, textOf } from "./gemini.ts";
import { chargerPrompt, messageErreur } from "./supabase.ts";

type Supabase = ReturnType<typeof import("./supabase.ts").serviceClient>;

/** Essais de vision avant de décider sur le texte seul. */
export const ESSAIS_VISION_PUB = 3;
/** Au-delà, les slides du milieu ne sont pas montrées (rare : un diaporama TikTok en a 35 au plus). */
const SLIDES_MAX = 20;

/** Les choix de fin dont la slide vient de la banque : le repérage se fait au nettoyage. */
export const CHOIX_REPERAGE: ReadonlySet<string> = new Set(["remplacer_pub", "remplacer", "ajouter"]);

export type TypePhoto = "label" | "bouffe" | "salle" | "nature";
export const TYPES_PHOTO: readonly TypePhoto[] = ["label", "bouffe", "salle", "nature"];

export interface SlideARegarder {
  position: number;
  url: string | null;
  texte?: string | null;
}

export interface VisionSlidePub {
  /** La slide qui fait la pub d'une appli (jamais la couverture), ou null. */
  pub: number | null;
  /** Les autres slides dont l'image montre une appli. */
  montrent: number[];
  raison: string;
}

export interface ReperageSlidePub {
  fait: true;
  /** La slide pub retenue, ou null (pas de pub : placement normal). */
  pub: number | null;
  /** D'où vient `pub` : le texte (un concurrent cité), la slide promo de l'import (sticker), ou la vision. */
  source: "texte" | "sticker" | "vision" | null;
  /** Les slides dont l'image est remplacée (la slide pub comprise). */
  montrent: number[];
  raison: string;
  /** Essais de vision faits ; `vision` absent : le texte seul a décidé. */
  essais: number;
  vision?: VisionSlidePub;
  erreur?: string;
  remplacees?: { position: number; media_id: string | null; type: TypePhoto }[];
  /**
   * 11/12 : les slides dont l'appli est EFFACÉE au nettoyage au lieu d'une photo à la place (sticker collé, ou appli
   * vue par la vision sur une slide du post) : la photo du post reste, la série aussi.
   */
  a_effacer?: number[];
  /** Le choix « ajouter » passé en « remplacer la slide pub » (la slide de la banque prend la place de `pub`). */
  converti?: "ajouter";
}

export interface ReperageEnCours {
  fait: false;
  essais: number;
  erreur: string;
}

export const PROMPT_SLIDE_PUB = `Tu regardes les slides d'un diaporama TikTok, dans l'ordre. Le compte qui l'a posté fait souvent la promo d'une application sur une de ses slides. Ce diaporama va servir l'application {application} : la slide qui fait cette promo sera remplacée par une slide de {application}, et l'image de toute autre slide qui montre une application sera remplacée par une photo.

Trouve :
- "pub" : LA slide qui fait la pub d'une application, d'un produit, d'une marque ou d'un compte : capture d'écran d'une appli, écran de téléphone (verrouillé, d'accueil, appli ouverte), notification, carte App Store, icône ou logo d'appli mis en avant, texte qui recommande une appli (« I use … », « link in bio », « search … on the App Store »). Jamais la slide 1 (la couverture). S'il n'y en a pas : null.
- "montrent" : les AUTRES slides dont l'IMAGE montre une application : un écran de téléphone allumé, une capture d'écran, une notification, une icône ou un logo d'appli. Une photo ordinaire (un plat, une salle de sport, une personne, un paysage) n'en fait pas partie, même avec du texte écrit dessus.`;

const FORMAT_REPONSE = `Réponds UNIQUEMENT par un objet JSON, sans texte autour :
{"pub": <numéro de la slide ou null>, "montrent": [<numéros des slides>], "raison": "une phrase courte en français : ce que montre la slide pub, ou pourquoi il n'y en a pas"}`;

/** La consigne complète : la consigne (réglable) remplie, la légende du post, puis le format (fixe). */
export function promptSlidePub(consigne: string, ctx: { application: string; legende?: string | null }): string {
  const rempli = consigne.replaceAll("{application}", ctx.application);
  const legende = (ctx.legende ?? "").trim().slice(0, 500);
  return [rempli.trim(), legende ? `Légende du TikTok : « ${legende} »` : "", FORMAT_REPONSE]
    .filter(Boolean)
    .join("\n\n");
}

const entier = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v.trim()) : v;
  return typeof n === "number" && Number.isInteger(n) ? n : null;
};

/**
 * La réponse du modèle → le repérage, ou null si elle est illisible. Les numéros hors du diaporama tombent ; la
 * couverture n'est jamais la slide pub (elle passe dans `montrent`).
 */
export function lireVisionSlidePub(reponse: string, positions: readonly number[]): VisionSlidePub | null {
  const debut = reponse.indexOf("{");
  const fin = reponse.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  let objet: unknown;
  try {
    objet = JSON.parse(reponse.slice(debut, fin + 1));
  } catch {
    return null;
  }
  if (!objet || typeof objet !== "object" || !("pub" in objet)) return null;
  const o = objet as Record<string, unknown>;
  const valides = new Set(positions);
  const premiere = positions.length > 0 ? Math.min(...positions) : 1;
  let pub = o.pub === null ? null : entier(o.pub);
  if (pub !== null && !valides.has(pub)) pub = null;
  const montrent = new Set(
    (Array.isArray(o.montrent) ? o.montrent : []).map(entier).filter((n): n is number => n !== null && valides.has(n)),
  );
  if (pub !== null && pub === premiere) {
    montrent.add(pub);
    pub = null;
  }
  if (pub !== null) montrent.delete(pub);
  const raison = String(o.raison ?? "").replace(/\s+/g, " ").trim().slice(0, 280);
  return { pub, montrent: [...montrent].sort((a, b) => a - b), raison };
}

/**
 * La décision : la slide pub par le texte d'abord (c'est elle que le deck retrouve), sinon la slide promo de
 * l'import (sticker), sinon la vision ; les slides dont l'image part, la slide pub comprise. Une slide que la vision
 * prend pour la pub alors que le texte en désigne une autre garde son texte, mais son image part.
 */
export function decisionSlidePub(
  texte: number | undefined,
  vision: VisionSlidePub | null,
  promo?: number,
): { pub: number | null; source: "texte" | "sticker" | "vision" | null; montrent: number[] } {
  const pub = texte ?? promo ?? vision?.pub ?? null;
  const source = texte !== undefined ? "texte" : promo !== undefined ? "sticker" : pub !== null ? "vision" : null;
  const montrent = new Set(vision?.montrent ?? []);
  if (vision?.pub != null) montrent.add(vision.pub);
  if (promo !== undefined) montrent.add(promo);
  if (pub !== null) montrent.add(pub);
  return { pub, source, montrent: [...montrent].sort((a, b) => a - b) };
}

/**
 * Où va la slide de la banque après le repérage. « remplacer la slide pub » : à la place de la slide pub (aucune :
 * pas de slide de fin). « ajouter » avec une slide pub sûre (texte ou sticker) : elle passe en « remplacer la slide
 * pub ». Sinon le choix reste (« remplacer » a déjà retiré la dernière slide, « ajouter » ajoute à la fin).
 */
export function finApresReperage(
  choix: string | null | undefined,
  decision: { pub: number | null; source: "texte" | "sticker" | "vision" | null },
): { position: number | null; converti?: "ajouter" } {
  if (choix === "remplacer_pub") return { position: decision.pub };
  if (choix === "ajouter" && decision.pub !== null && (decision.source === "texte" || decision.source === "sticker")) {
    return { position: decision.pub, converti: "ajouter" };
  }
  return { position: null };
}

/** Les slides montrées au modèle : toutes jusqu'à 20, sinon les 3 premières et les 17 dernières. */
export function slidesMontreesPub(slides: readonly SlideARegarder[]): SlideARegarder[] {
  const triees = [...slides].filter((s) => s.url).sort((a, b) => a.position - b.position);
  if (triees.length <= SLIDES_MAX) return triees;
  return [...triees.slice(0, 3), ...triees.slice(-(SLIDES_MAX - 3))];
}

export interface DepsVisionPub {
  image: (url: string) => Promise<Part>;
  modele: (parts: Part[]) => Promise<Part[]>;
}

export const DEPS_VISION_PUB: DepsVisionPub = {
  image: fetchImageAsInline,
  modele: (parts) => callWithFallback(TEXT_MODELS, parts),
};

/** Regarde les slides d'un post. Une slide qui ne se télécharge pas est signalée au modèle ; aucune : échec. */
export async function regarderSlidesPub(
  slides: readonly SlideARegarder[],
  consigne: string,
  deps: DepsVisionPub,
): Promise<VisionSlidePub> {
  const montrees = slidesMontreesPub(slides);
  if (montrees.length === 0) throw new Error("aucune slide");
  const images = await Promise.all(
    montrees.map((s) => deps.image(String(s.url)).catch((e) => new Error(messageErreur(e)))),
  );
  if (images.every((i) => i instanceof Error)) throw new Error(`slides illisibles : ${(images[0] as Error).message}`);
  const parts: Part[] = [{ text: consigne }];
  montrees.forEach((s, i) => {
    const texte = (s.texte ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    const nom = `Slide ${s.position}${texte ? ` (texte lu : « ${texte} »)` : ""}`;
    const image = images[i];
    if (image instanceof Error) {
      parts.push({ text: `${nom} : image indisponible` });
      return;
    }
    parts.push({ text: nom }, image);
  });
  const reponse = textOf(await deps.modele(parts));
  const vision = lireVisionSlidePub(reponse, slides.map((s) => s.position));
  if (!vision) throw new Error(`réponse illisible : ${reponse.slice(0, 120)}`);
  return vision;
}

/** Le repérage d'un contenu est-il fait (`contenus.fin_app_vision`) ? */
export function reperageFait(v: unknown): v is ReperageSlidePub {
  return Boolean(v) && typeof v === "object" && (v as { fait?: unknown }).fait === true;
}

/** L'application de la slide de fin d'un contenu (`fin_app_application`), avec son slug. */
async function applicationFin(
  supabase: Supabase,
  contenuId: string,
): Promise<{ id: string; nom: string; slug: string | null } | null> {
  const { data: id, error } = await supabase.rpc("fin_app_application", { p_contenu: contenuId });
  if (error) throw new Error(`fin_app_application : ${messageErreur(error)}`);
  if (typeof id !== "string") return null;
  const { data, error: e } = await supabase.from("applications").select("id, nom, slug").eq("id", id).maybeSingle();
  if (e) throw new Error(`applications : ${messageErreur(e)}`);
  return data ? { id: data.id as string, nom: String(data.nom ?? ""), slug: (data.slug as string | null) ?? null } : null;
}

/** Le type de photo de remplacement du compte d'un contenu (vide : n'importe quelle photo du label). */
export async function typePhotoCompte(supabase: Supabase, compteId: string | null | undefined): Promise<TypePhoto> {
  if (!compteId) return "label";
  const { data } = await supabase.from("comptes_reference").select("fin_app_photo").eq("id", compteId).maybeSingle();
  const t = (data?.fin_app_photo ?? "label") as TypePhoto;
  return TYPES_PHOTO.includes(t) ? t : "label";
}

/**
 * Une photo du label du contenu, du type demandé (repli sur n'importe quelle photo du label, sans écran), hors
 * `exclure`. Son compteur d'usage monte. null : aucune.
 */
export async function photoDuType(
  supabase: Supabase,
  contenuId: string,
  type: TypePhoto,
  exclure: readonly string[],
): Promise<{ id: string; url: string; type: TypePhoto } | null> {
  const types: TypePhoto[] = type === "label" ? ["label"] : [type, "label"];
  for (const t of types) {
    const { data, error } = await supabase.rpc("fin_app_photo_choisir", {
      p_contenu: contenuId,
      p_type: t,
      p_exclure: [...new Set(exclure.filter(Boolean))],
    });
    if (error) throw new Error(`fin_app_photo_choisir : ${messageErreur(error)}`);
    const r = data as { id?: unknown; url?: unknown } | null;
    if (r && typeof r.id === "string") return { id: r.id, url: String(r.url ?? ""), type: t };
  }
  return null;
}

export interface SlideImport {
  position: number;
  raw_url: string;
  reference_url?: string | null;
  media_id: string | null;
  texte_original?: string | null;
  tentatives?: number;
  /** Slide promo lue à l'import (sticker pub). */
  sticker_pub?: boolean;
  /** La forme de sa pub (11/12) : seul un sticker collé s'efface. */
  forme_pub?: "slide" | "sticker" | "ecran";
}

/**
 * 11/12 (Max : « pas possible de juste enlever le sticker ? ») : l'appli de cette slide est-elle effacée, plutôt que
 * son image remplacée par une photo ? Oui pour un sticker collé (`forme_pub` « sticker ») et pour une slide du post où
 * la vision a vu une appli (pas une slide promo de l'import). Non pour une slide promo dont l'écran prend toute
 * l'image (« ecran »), une slide de pub entière gardée pour la banque (« slide »), ou une slide promo lue avant le
 * 11/12 (sans forme) : une autre photo prend sa place, comme avant.
 */
export function imageAEffacer(slide: { sticker_pub?: boolean; forme_pub?: string | null }): boolean {
  return slide.sticker_pub ? slide.forme_pub === "sticker" : true;
}

export interface DepsReperage {
  vision: DepsVisionPub;
  /** Pose le média d'une slide (RPC atomique `patch_contenu_slide_media`). */
  poserMedia: (position: number, mediaId: string) => Promise<void>;
}

/**
 * Un pas du repérage. `fait` : le repérage est noté (et les images remplacées) ; sinon la vision a échoué, l'essai
 * est noté et le pas suivant la relancera. `imagesOrigine` (label où l'image est le sujet) : aucune image n'est
 * remplacée, seule la slide pub est notée. `contenus.fin_app_position` reçoit la place de la slide de la banque
 * (`finApresReperage`), et `fin_app_choix` passe à « remplacer_pub » quand « ajouter » est converti.
 */
export async function reperagerSlidePub(
  supabase: Supabase,
  // deno-lint-ignore no-explicit-any
  contenu: any,
  slides: SlideImport[],
  /**
   * `effacer` (import, 11/12) : les slides dont l'appli s'efface (`imageAEffacer`) ne prennent pas de photo ici ;
   * elles sont notées dans `a_effacer`, le nettoyage efface leur appli. Sauf la slide que la banque remplace (1101).
   */
  opts: { imagesOrigine: boolean; effacer?: boolean },
  deps: DepsReperage,
): Promise<ReperageSlidePub | ReperageEnCours> {
  const precedent = contenu.fin_app_vision as ReperageEnCours | null;
  const essaisAvant = precedent && precedent.fait === false ? Number(precedent.essais ?? 0) : 0;
  const app = await applicationFin(supabase, contenu.id);
  const motif = motifConcurrentApplication(app?.slug);
  const texte = positionConcurrent(
    slides.map((s) => ({ position: s.position, texte_overlay: s.texte_original ?? "" })),
    motif,
  );

  let vision: VisionSlidePub | null = null;
  let erreur: string | undefined;
  let essais = essaisAvant;
  if (essaisAvant < ESSAIS_VISION_PUB) {
    essais += 1;
    try {
      const consigne = (await chargerPrompt(supabase, "fin_app_slide_pub")) ?? PROMPT_SLIDE_PUB;
      vision = await regarderSlidesPub(
        slides.map((s) => ({ position: s.position, url: s.raw_url || s.reference_url || null, texte: s.texte_original })),
        promptSlidePub(consigne, { application: app?.nom || "l'application", legende: contenu.titre }),
        deps.vision,
      );
    } catch (e) {
      erreur = messageErreur(e);
      if (essais < ESSAIS_VISION_PUB) {
        const enCours: ReperageEnCours = { fait: false, essais, erreur: erreur.slice(0, 300) };
        await noter(supabase, contenu.id, { fin_app_vision: enCours });
        return enCours;
      }
    }
  }

  const promo = positionSlidePromo(slides);
  const decision = decisionSlidePub(texte, vision, promo);
  const fin = finApresReperage(contenu.fin_app_choix, decision);
  const reperage: ReperageSlidePub = {
    fait: true,
    pub: decision.pub,
    source: decision.source,
    montrent: decision.montrent,
    raison: vision?.raison ??
      (texte !== undefined
        ? "slide qui cite un concurrent (texte)"
        : promo !== undefined
        ? "slide promo lue à l'import (sticker pub)"
        : "aucune slide pub lue"),
    essais,
    ...(vision ? { vision } : {}),
    ...(erreur ? { erreur: erreur.slice(0, 300) } : {}),
    ...(fin.converti ? { converti: fin.converti } : {}),
  };

  if (opts.effacer) {
    // 14/12 (1101) : la slide que la banque remplace n'est jamais effacée (effacement payé pour une image qui ne sert
    // qu'aux decks sans banque) : elle prend une photo, ci-dessous.
    const aEffacer = decision.montrent.filter((p) => {
      const slide = slides.find((s) => s.position === p);
      return p !== fin.position && Boolean(slide) && !slide!.media_id && imageAEffacer(slide!);
    });
    if (aEffacer.length > 0) reperage.a_effacer = aEffacer;
  }
  const aRemplacer = decision.montrent.filter((p) => !reperage.a_effacer?.includes(p));
  if (!opts.imagesOrigine && aRemplacer.length > 0) {
    const type = await typePhotoCompte(supabase, contenu.compte_reference_id);
    const exclus = slides.map((s) => s.media_id).filter((id): id is string => Boolean(id));
    reperage.remplacees = [];
    for (const position of aRemplacer) {
      const slide = slides.find((s) => s.position === position);
      if (!slide) continue;
      const photo = await photoDuType(supabase, contenu.id, type, exclus);
      reperage.remplacees.push({ position, media_id: photo?.id ?? null, type: photo?.type ?? type });
      if (!photo) continue;
      exclus.push(photo.id);
      await deps.poserMedia(position, photo.id);
      slide.media_id = photo.id;
      slide.tentatives = undefined;
    }
  }

  await noter(supabase, contenu.id, {
    fin_app_vision: reperage,
    fin_app_position: fin.position,
    ...(fin.converti ? { fin_app_choix: "remplacer_pub" } : {}),
  });
  return reperage;
}

async function noter(supabase: Supabase, contenuId: string, maj: Record<string, unknown>): Promise<void> {
  const { error } = await supabase.from("contenus").update(maj).eq("id", contenuId);
  if (error) throw new Error(`repérage de la slide pub : ${messageErreur(error)}`);
}
