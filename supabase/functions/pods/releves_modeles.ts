/**
 * 1020 (8/12, Max) : `{ action: "releves_modeles" }` (admin ou cron) — les relevés des comptes modèles ajoutés.
 *
 * `podz_modele` met dans `podz_releves_modeles` tout compte ajouté à un podz qui n'a encore aucun post de ce
 * compte. Un passage :
 *   1. lance un run Apify par relevé `a_lancer` (tout le compte, 1 000 posts au plus, sans image) ; le relevé
 *      est pris (`en_cours`) AVANT l'appel à Apify, pour que deux passages ne lancent pas deux runs ;
 *   2. regarde les runs `en_cours` : fini, il écrit les posts du compte dans `podz_posts_modeles` (si le compte
 *      est toujours un modèle du podz) ; raté, il relance (3 essais) ; trop long (90 min), il abandonne.
 * La page appelle l'action dès l'ajout d'un compte ; le cron `podz-releves-modeles` repasse chaque minute tant
 * qu'un relevé attend. Ne lève pas pour un relevé : son erreur est écrite sur sa ligne.
 */
import {
  ACTEUR_RELEVE,
  corpsRun,
  DUREE_MAX_MIN,
  ESSAIS_MAX,
  LANCEMENT_PERDU_MIN,
  lignesDuReleve,
  postsProuves,
  suiteDuRun,
} from "../_shared/releve_modeles.ts";
import { json, messageErreur, type serviceClient } from "../_shared/supabase.ts";

type Supabase = ReturnType<typeof serviceClient>;

const APIFY = "https://api.apify.com/v2";
/** Relevés traités par passage : le cron repasse chaque minute. */
const PAR_PASSAGE = 10;

interface Releve {
  id: number;
  pod: string;
  compte: string;
  statut: "a_lancer" | "en_cours";
  lance_le: string | null;
  essais: number;
  run_id: string | null;
  dataset_id: string | null;
}

function jeton(): string {
  const t = Deno.env.get("APIFY_TOKEN");
  if (!t) throw new Error("APIFY_TOKEN manquant");
  return t;
}

async function apify<T>(chemin: string, corps?: unknown): Promise<T> {
  const sep = chemin.includes("?") ? "&" : "?";
  const r = await fetch(`${APIFY}${chemin}${sep}token=${jeton()}`, corps === undefined ? {} : {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corps),
  });
  if (!r.ok) throw new Error(`Apify ${r.status} : ${(await r.text()).slice(0, 200)}`);
  return (await r.json()) as T;
}

async function maj(supabase: Supabase, id: number, champs: Record<string, unknown>, statutAvant?: string) {
  let q = supabase.from("podz_releves_modeles").update(champs).eq("id", id);
  if (statutAvant) q = q.eq("statut", statutAvant);
  const { error } = await q;
  if (error) console.warn(`podz_releves_modeles ${id} : ${messageErreur(error)}`);
}

/** Lance le run Apify d'un relevé ; le relevé est pris d'abord (un seul passage le lance). */
async function lancer(supabase: Supabase, r: Releve): Promise<string> {
  const { data: pris } = await supabase
    .from("podz_releves_modeles")
    .update({ statut: "en_cours", lance_le: new Date().toISOString(), essais: r.essais + 1, run_id: null, dataset_id: null, erreur: null })
    .eq("id", r.id)
    .eq("statut", "a_lancer")
    .select("id");
  if (!pris?.length) return "déjà pris";
  try {
    const run = await apify<{ data: { id: string; defaultDatasetId: string } }>(`/acts/${ACTEUR_RELEVE}/runs`, corpsRun(r.compte));
    await maj(supabase, r.id, { run_id: run.data.id, dataset_id: run.data.defaultDatasetId });
    return "lancé";
  } catch (e) {
    const erreur = messageErreur(e).slice(0, 300);
    const fin = r.essais + 1 >= ESSAIS_MAX;
    await maj(supabase, r.id, fin ? { statut: "echec", fini_le: new Date().toISOString(), erreur } : { statut: "a_lancer", erreur });
    return fin ? `échec : ${erreur}` : `à relancer : ${erreur}`;
  }
}

/** Le podz refait-il aussi des vidéos ? La base s'en souvient (une vidéo d'un modèle retenue ou non), sinon non. */
async function refaitDesVideos(supabase: Supabase, pod: string): Promise<boolean> {
  const { data } = await supabase
    .from("podz_posts_modeles")
    .select("retenu")
    .eq("pod", pod)
    .eq("diaporama", false)
    .order("retenu", { ascending: false })
    .limit(1);
  return Boolean(data?.[0]?.retenu);
}

/** Les posts d'un run fini, écrits dans `podz_posts_modeles` ; le relevé passe à `fini` (ou `echec` sans post). */
async function ramasser(supabase: Supabase, r: Releve, cout: number | null): Promise<string> {
  const { data: pod } = await supabase.from("pods").select("modeles").eq("slug", r.pod).maybeSingle();
  if (!((pod?.modeles ?? []) as string[]).includes(r.compte)) {
    await maj(supabase, r.id, { statut: "annule", fini_le: new Date().toISOString(), erreur: "compte retiré du podz", cout_usd: cout }, "en_cours");
    return "annulé (compte retiré)";
  }
  const items: Record<string, unknown>[] = [];
  for (let decalage = 0; ; decalage += 1000) {
    const lot = await apify<Record<string, unknown>[]>(`/datasets/${r.dataset_id}/items?clean=true&offset=${decalage}&limit=1000`);
    items.push(...lot);
    if (lot.length < 1000) break;
  }
  const lignes = lignesDuReleve(r.pod, r.compte, items, await refaitDesVideos(supabase, r.pod), new Date().toISOString());
  if (!lignes.length) {
    await maj(supabase, r.id, {
      statut: "echec", fini_le: new Date().toISOString(), posts: 0, posts_10k: 0, cout_usd: cout,
      erreur: "aucun post lu : compte privé, renommé ou supprimé ?",
    }, "en_cours");
    return "aucun post lu";
  }
  for (let i = 0; i < lignes.length; i += 500) {
    const { error } = await supabase.from("podz_posts_modeles").upsert(lignes.slice(i, i + 500), { onConflict: "pod,tiktok_id" });
    if (error) throw new Error(`podz_posts_modeles : ${messageErreur(error)}`);
  }
  const prouves = postsProuves(lignes);
  await maj(supabase, r.id, { statut: "fini", fini_le: new Date().toISOString(), posts: lignes.length, posts_10k: prouves, cout_usd: cout, erreur: null }, "en_cours");
  return `${lignes.length} posts, ${prouves} à 10 k+`;
}

/** Un relevé `en_cours` : son run est-il fini ? */
async function suivre(supabase: Supabase, r: Releve): Promise<string> {
  if (!r.run_id) {
    // Pris sans run : le passage qui le lançait est tombé entre les deux. Au-delà de 5 min, on le reprend.
    const depuis = r.lance_le ? (Date.now() - Date.parse(r.lance_le)) / 60_000 : Infinity;
    if (depuis < LANCEMENT_PERDU_MIN) return "lancement en cours";
    await maj(supabase, r.id, { statut: "a_lancer", erreur: "lancement perdu, repris" }, "en_cours");
    return "repris";
  }
  const run = (await apify<{ data: { status: string; defaultDatasetId: string; usageTotalUsd?: number } }>(`/actor-runs/${r.run_id}`)).data;
  const suite = suiteDuRun({ statut: run.status, lanceLe: r.lance_le, essais: r.essais, maintenant: Date.now() });
  const cout = typeof run.usageTotalUsd === "number" ? run.usageTotalUsd : null;
  switch (suite.faire) {
    case "attendre":
      return run.status;
    case "ramasser":
      return await ramasser(supabase, { ...r, dataset_id: r.dataset_id ?? run.defaultDatasetId }, cout);
    case "relancer":
      await maj(supabase, r.id, { statut: "a_lancer", erreur: suite.erreur, cout_usd: cout }, "en_cours");
      return `à relancer : ${suite.erreur}`;
    case "abandonner":
      await maj(supabase, r.id, { statut: "echec", fini_le: new Date().toISOString(), erreur: suite.erreur, cout_usd: cout }, "en_cours");
      return `échec : ${suite.erreur}`;
  }
}

export async function relevesModeles(supabase: Supabase): Promise<Response> {
  const { data, error } = await supabase
    .from("podz_releves_modeles")
    .select("id, pod, compte, statut, lance_le, essais, run_id, dataset_id")
    .in("statut", ["a_lancer", "en_cours"])
    .order("demande_le")
    .limit(PAR_PASSAGE);
  if (error) return json({ ok: false, error: messageErreur(error) }, 500);
  const faits: { pod: string; compte: string; resultat: string }[] = [];
  for (const r of (data ?? []) as Releve[]) {
    let resultat: string;
    try {
      resultat = r.statut === "a_lancer" ? await lancer(supabase, r) : await suivre(supabase, r);
    } catch (e) {
      // Une erreur passagère (Apify, base) : le relevé reste où il est, le passage suivant réessaie ; au-delà
      // de 90 min depuis son lancement, il est abandonné (le cron ne repasse pas sans fin).
      const erreur = messageErreur(e).slice(0, 200);
      const depuis = r.lance_le ? (Date.now() - Date.parse(r.lance_le)) / 60_000 : 0;
      if (r.statut === "en_cours" && depuis > DUREE_MAX_MIN) {
        await maj(supabase, r.id, { statut: "echec", fini_le: new Date().toISOString(), erreur }, "en_cours");
      }
      resultat = `erreur : ${erreur}`;
      console.warn(`relevé ${r.pod}/${r.compte} : ${resultat}`);
    }
    faits.push({ pod: r.pod, compte: r.compte, resultat });
  }
  return json({ ok: true, releves: faits });
}
