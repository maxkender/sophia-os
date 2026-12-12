/**
 * 1080 (10/12, Max) : la suggestion de fin d'un post à cocher, par un modèle de vision.
 *
 * Un post importé pour un label dont la slide de fin d'application est allumée (1078) attend d'être coché :
 * remplacer la dernière slide (une pub d'appli concurrente le plus souvent), ajouter une slide de l'application à
 * la fin, rien, ou ne pas l'importer. Max : « le à cocher, j'ai juste à survoler puis valider tout ». Le modèle
 * regarde les slides et propose ; l'écran À cocher pré-sélectionne la proposition, Max valide tout d'un coup.
 * Rien n'est coché ici.
 *
 * 11/12 : la vision propose aussi « remplacer la slide pub » (1084) quand la pub est au milieu du diaporama, et
 * « ne pas importer » quand deux slides font une pub.
 *
 * Le cron `fin-app-suggestions` (chaque minute, tant qu'il en reste) appelle import-contenu
 * `{ finAppSuggerer: true }` → traiterSuggestionsFin : prendre 3 posts (bail de 10 min, 3 essais au plus),
 * les regarder en parallèle, noter chaque suggestion (contenu_fin_suggerer) ou l'échec.
 *
 * La consigne se règle dans Prompts (clé `fin_app_suggestion`) ; le format de la réponse, lui, reste ici : une
 * édition ne casse jamais la lecture. L'application est décrite par le premier paragraphe de son prompt de
 * pertinence (`pertinence_<slug>`).
 */
import { clePromptPertinence } from "./applications.ts";
import { callWithFallback, fetchImageAsInline, type Part, TEXT_MODELS, textOf } from "./gemini.ts";
import { chargerPrompt, messageErreur } from "./supabase.ts";

type Supabase = ReturnType<typeof import("./supabase.ts").serviceClient>;

export type ChoixFin = "remplacer" | "remplacer_pub" | "ajouter" | "rien" | "ecarter";
export const CHOIX_FIN: readonly ChoixFin[] = ["remplacer", "remplacer_pub", "ajouter", "rien", "ecarter"];

export interface PostASuggerer {
  id: string;
  titre: string | null;
  langue_source?: string | null;
  labels: string[];
  application: { id: string; nom: string; slug?: string | null } | null;
  slides: { position: number; url: string | null }[];
}

export interface SuggestionFin {
  choix: ChoixFin;
  raison: string;
}

/** Posts pris par passage du cron : regardés en parallèle, ~10 s chacun. */
export const POSTS_PAR_PASSAGE = 3;
/** Au-delà, on montre les 2 premières slides (le sujet) et les 6 dernières (la fin). */
const SLIDES_MAX = 8;

export const PROMPT_SUGGESTION_FIN = `Tu regardes les slides d'un diaporama TikTok importé pour le label « {label} ». Il servira l'application {application}, dont une slide sera posée à la fin du diaporama.
{description}

Choisis UN traitement pour ce diaporama :
- "remplacer" : la DERNIÈRE slide fait la pub d'une application, d'un produit, d'une marque ou d'un compte (capture d'écran d'une appli, notification, conversation ou avis qui recommande une appli, code promo, « link in bio », « search … on the App Store », logo d'appli, « my fav app to… ») ou n'est qu'un appel à s'abonner ou à commenter, sans contenu. On la retire et la slide de {application} prend sa place.
- "remplacer_pub" : c'est une slide AVANT la dernière (jamais la slide 1) qui fait la pub d'une application, de la même façon (le compte glisse sa promo au milieu du diaporama, parfois juste un écran de téléphone avec un numéro). La slide de {application} prend sa place, au même endroit, et la dernière slide reste.
- "ajouter" : la dernière slide est du vrai contenu du diaporama (un plat, une recette, une liste, une astuce, une photo du thème), même si une marque de produit y apparaît comme ingrédient. On garde tout et on ajoute la slide de {application} à la fin.
- "ecarter" : DEUX slides ou plus font la pub d'applications (une liste d'applis, ou une promo au milieu ET une à la fin), ou le SUJET du diaporama ne colle ni au label ni à l'application (pour une appli de nutrition : maquillage, cheveux, ongles, parfum, mode, animaux, voyages, loisirs, célébrités, décoration, routines sans rapport avec ce qu'on mange, recettes de cafés glacés ou de boissons sucrées). On ne l'importe pas. Dans le doute sur le sujet, n'écarte pas.
- "rien" : rare. Le diaporama finit déjà sur une slide qu'on ne doit pas toucher et après laquelle une slide de plus n'aurait pas sa place.

Regarde surtout la dernière slide : une pub y est souvent discrète (petite capture d'appli au milieu d'une photo, texte « link in bio » en bas). Regarde aussi celles du milieu : une capture d'appli ou un écran de téléphone y est une pub.`;

const FORMAT_REPONSE = `Réponds UNIQUEMENT par un objet JSON, sans texte autour :
{"choix": "remplacer" | "remplacer_pub" | "ajouter" | "rien" | "ecarter", "raison": "une phrase courte en français : ce que montre la slide de pub (son numéro) ou la dernière slide, ou pourquoi le sujet ne colle pas"}`;

/** La consigne complète : la consigne (réglable) remplie, la légende du post, puis le format (fixe). */
export function promptSuggestionFin(
  consigne: string,
  ctx: { application: string; label: string; description?: string | null; legende?: string | null },
): string {
  const rempli = consigne
    .replaceAll("{application}", ctx.application)
    .replaceAll("{label}", ctx.label)
    .replaceAll("{description}", (ctx.description ?? "").trim());
  const legende = (ctx.legende ?? "").trim().slice(0, 500);
  return [rempli.trim(), legende ? `Légende du TikTok : « ${legende} »` : "", FORMAT_REPONSE]
    .filter(Boolean)
    .join("\n\n");
}

/** Le premier paragraphe d'un prompt de pertinence : ce que fait l'application (600 caractères au plus). */
export function descriptionApplication(promptPertinence: string | null | undefined): string {
  const premier = (promptPertinence ?? "").trim().split(/\n\s*\n/)[0] ?? "";
  return premier.length > 600 ? `${premier.slice(0, 597)}…` : premier;
}

function sansAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** La réponse du modèle → la suggestion, ou null si elle est illisible (le post sera repris). */
export function lireSuggestionFin(reponse: string): SuggestionFin | null {
  const debut = reponse.indexOf("{");
  const fin = reponse.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  let objet: unknown;
  try {
    objet = JSON.parse(reponse.slice(debut, fin + 1));
  } catch {
    return null;
  }
  if (!objet || typeof objet !== "object") return null;
  const brut = (objet as Record<string, unknown>).choix;
  if (typeof brut !== "string") return null;
  const choix = sansAccents(brut).trim().toLowerCase().replace(/[\s-]+/g, "_") as ChoixFin;
  if (!CHOIX_FIN.includes(choix)) return null;
  const raison = String((objet as Record<string, unknown>).raison ?? "").replace(/\s+/g, " ").trim().slice(0, 280);
  return { choix, raison };
}

/** Les slides montrées au modèle, dans l'ordre : toutes jusqu'à 8, sinon les 2 premières et les 6 dernières. */
export function slidesMontrees(slides: PostASuggerer["slides"]): PostASuggerer["slides"] {
  const triees = [...slides].filter((s) => s.url).sort((a, b) => a.position - b.position);
  if (triees.length <= SLIDES_MAX) return triees;
  return [...triees.slice(0, 2), ...triees.slice(-(SLIDES_MAX - 2))];
}

export interface DepsSuggestion {
  image: (url: string) => Promise<Part>;
  modele: (parts: Part[]) => Promise<Part[]>;
}

export const DEPS_SUGGESTION: DepsSuggestion = {
  image: fetchImageAsInline,
  modele: (parts) => callWithFallback(TEXT_MODELS, parts),
};

/**
 * Regarde un post et rend la suggestion. Une slide du milieu qui ne se télécharge pas est signalée au modèle ;
 * la dernière, sans laquelle on ne peut rien dire, fait échouer (le post sera repris).
 */
export async function suggererFin(post: PostASuggerer, consigne: string, deps: DepsSuggestion): Promise<SuggestionFin> {
  const montrees = slidesMontrees(post.slides);
  if (montrees.length === 0) throw new Error("aucune slide");
  const total = [...post.slides].filter((s) => s.url).length;
  const derniere = montrees[montrees.length - 1].position;
  const images = await Promise.all(
    montrees.map((s) => deps.image(String(s.url)).catch((e) => new Error(messageErreur(e)))),
  );
  const parts: Part[] = [{ text: consigne }];
  montrees.forEach((s, i) => {
    const rang = post.slides.filter((x) => x.url && x.position <= s.position).length;
    const nom = `Slide ${rang} sur ${total}${s.position === derniere ? " (DERNIÈRE)" : ""}`;
    const image = images[i];
    if (image instanceof Error) {
      if (s.position === derniere) throw new Error(`dernière slide illisible : ${image.message}`);
      parts.push({ text: `${nom} : image indisponible` });
      return;
    }
    parts.push({ text: nom }, image);
  });
  const reponse = textOf(await deps.modele(parts));
  const suggestion = lireSuggestionFin(reponse);
  if (!suggestion) throw new Error(`réponse illisible : ${reponse.slice(0, 120)}`);
  return suggestion;
}

export interface BilanSuggestions {
  pris: number;
  faits: number;
  echecs: number;
  details: { id: string; choix?: ChoixFin; erreur?: string }[];
}

/** Un passage du cron : prendre des posts, les regarder en parallèle, noter chaque suggestion ou l'échec. */
export async function traiterSuggestionsFin(
  supabase: Supabase,
  deps: DepsSuggestion = DEPS_SUGGESTION,
  n = POSTS_PAR_PASSAGE,
): Promise<BilanSuggestions> {
  const { data, error } = await supabase.rpc("fin_app_suggestions_prendre", { p_n: n });
  if (error) throw new Error(`Posts à suggérer : ${messageErreur(error)}`);
  const posts = (Array.isArray(data) ? data : []) as PostASuggerer[];
  const bilan: BilanSuggestions = { pris: posts.length, faits: 0, echecs: 0, details: [] };
  if (posts.length === 0) return bilan;

  const consigne = (await chargerPrompt(supabase, "fin_app_suggestion")) ?? PROMPT_SUGGESTION_FIN;
  const descriptions = new Map<string, Promise<string>>();
  const description = (slug: string | null | undefined) => {
    const cle = clePromptPertinence(slug);
    if (!descriptions.has(cle)) descriptions.set(cle, chargerPrompt(supabase, cle).then(descriptionApplication));
    return descriptions.get(cle)!;
  };

  await Promise.all(posts.map(async (post) => {
    try {
      const application = post.application?.nom ?? "l'application";
      const prompt = promptSuggestionFin(consigne, {
        application,
        label: post.labels.join(", ") || "sans label",
        description: post.application ? await description(post.application.slug) : "",
        legende: post.titre,
      });
      const s = await suggererFin(post, prompt, deps);
      const { data: r, error: e } = await supabase.rpc("contenu_fin_suggerer", {
        p_contenu: post.id,
        p_choix: s.choix,
        p_raison: s.raison,
      });
      if (e) throw new Error(messageErreur(e));
      if (r && (r as { ok?: boolean }).ok === false) throw new Error(String((r as { raison?: string }).raison ?? "refusé"));
      bilan.faits += 1;
      bilan.details.push({ id: post.id, choix: ((r as { choix?: ChoixFin })?.choix) ?? s.choix });
    } catch (erreur) {
      const message = messageErreur(erreur);
      bilan.echecs += 1;
      bilan.details.push({ id: post.id, erreur: message });
      await supabase
        .from("contenus")
        .update({ fin_app_suggestion_raison: `échec : ${message}`.slice(0, 300) })
        .eq("id", post.id)
        .is("fin_app_suggestion", null);
    }
  }));
  return bilan;
}
