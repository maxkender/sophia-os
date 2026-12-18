import { maintenantParis } from "../_shared/ckd.ts";
import { listerPostsProfil } from "../_shared/apify.ts";
import { generateTextFast } from "../_shared/gemini.ts";
import { normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import { ecrireAuPosteur } from "../_shared/slack_posteur.ts";
import { assertRole, corsHeaders, json, messageErreur, secretCronConnu, serviceClient } from "../_shared/supabase.ts";
import {
  attendMax,
  besoinApify,
  classerCompte,
  lireRentabilite,
  classerReponse,
  type Decision,
  type EntreeVendredi,
  estExcuse,
  estSamedi18h,
  estZeroPost,
  historique,
  LIEN_PAGE,
  lireSeuils,
  partVentreMou,
  lundiDe,
  postsDansSemaine,
  type PreuveApify,
  preuveDepuisApify,
  TEXTE_POPUP_ZERO,
  texteResume,
} from "../_shared/vendredi.ts";

type Supabase = ReturnType<typeof serviceClient>;

/**
 * Le kill du vendredi, exécuté le samedi (Max, 04/12 ; 0947, 0948).
 *
 *   { action: "calculer", lundi?, force? }      cron vendredi 7 h → 11 h et samedi 14 h → 17 h (Paris) ; admin
 *       Classe chaque compte qui poste (_shared/vendredi.ts), relève sur TikTok (Apify) le profil des « zéro post »
 *       (dans un budget de temps ; le passage suivant reprend), écrit `vendredi_decisions` sans jamais toucher au
 *       choix de Max ni à une ligne exécutée. Le vendredi, réglage `vendredi_popup_zero` sur « on » : le pop-up
 *       « You haven't posted this week » aux zéro post (traduit). Classe les réponses reçues.
 *       Cron : seulement si le réglage `vendredi_calcul` est sur « on ».
 *   { action: "resume", lundi? }                 admin / cron
 *       Le résumé pour Max (texte + lien de la page). N'envoie rien.
 *   { action: "executer", lundi?, simuler?, confirmer? }   cron samedi 18 h et 18 h 30 (Paris) ; admin
 *       Exécute les décisions restantes (Kill & pay, Kill & don't pay, Recréer), une seule fois par ligne, comme
 *       Validate. Cron : réglage `samedi_auto` sur « on ». Jamais pendant la pause de l'automatisation.
 *       « simuler » : rend ce qui serait fait, sans rien faire. Admin : `confirmer: true` obligatoire.
 */

const BUDGET_APIFY_MS = 100_000;
const APIFY_EN_PARALLELE = 4;

const PAGE = 500; // strictement sous le plafond de 1000 (garde de _shared/supabase.ts)

async function reglageOn(supabase: Supabase, cle: string): Promise<boolean> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", cle).maybeSingle();
  const v = data?.valeur as { mode?: string } | boolean | null | undefined;
  return v === true || (typeof v === "object" && v?.mode === "on");
}

async function enPause(supabase: Supabase): Promise<boolean> {
  const { data } = await supabase.rpc("automation_en_pause");
  return data === true;
}

function avecTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`délai dépassé (${ms / 1000} s)`)), ms))]);
}

/** Relève le profil TikTok (10 derniers posts) ; jamais d'exception. */
async function releverProfil(handle: string | null, lundi: string): Promise<PreuveApify> {
  if (!handle) return preuveDepuisApify({ ok: false, erreur: "pas de @ TikTok" }, lundi, new Date());
  try {
    const posts = await avecTimeout(listerPostsProfil(handle.replace(/^@+/, ""), 10), 90_000);
    return preuveDepuisApify({ ok: true, createTimes: posts.map((p) => p.createTime) }, lundi, new Date());
  } catch (e) {
    return preuveDepuisApify({ ok: false, erreur: messageErreur(e).slice(0, 200) }, lundi, new Date());
  }
}

/** Faut-il (re)lever ce profil ? Pas de preuve, un échec, ou une preuve « rien » du vendredi quand on est samedi. */
function aRelever(p: PreuveApify | null, definitiveMaintenant: boolean): boolean {
  if (!p || p.statut === "echec") return true;
  if (p.statut === "poste") return false;
  return !p.definitive && definitiveMaintenant;
}

interface LigneExistante {
  id: string;
  cle: string;
  preuve: PreuveApify | null;
  decision_max: Decision | null;
  execution_statut: string | null;
}

/** Le cache de moins de 45 min (0963, rempli par pg_cron), sinon le calcul direct (qui peut dépasser les 8 s de l'API). */
const CACHE_MAX_MS = 45 * 60_000;
async function lireEntrees(supabase: Supabase, lundi: string):
  Promise<{ entrees: EntreeVendredi[]; source: string; error: null } | { entrees: null; source: string; error: string }> {
  const { data: c } = await supabase.from("vendredi_entrees_cache").select("data, calcule_at").eq("lundi", lundi).maybeSingle();
  if (c && Date.now() - Date.parse(c.calcule_at as string) < CACHE_MAX_MS) {
    return { entrees: (c.data ?? []) as EntreeVendredi[], source: `cache ${String(c.calcule_at).slice(11, 16)} UTC`, error: null };
  }
  const { data: brut, error } = await supabase.rpc("vendredi_entrees_tout", { p_lundi: lundi });
  if (error) return { entrees: null, source: "direct", error: error.message };
  return { entrees: (brut ?? []) as EntreeVendredi[], source: "direct", error: null };
}

async function calculer(supabase: Supabase, o: { lundi: string; popups: boolean; budgetApify: number }) {
  const p = maintenantParis();
  const debut = Date.now();
  const bilan = { ok: true, lundi: o.lundi, source_entrees: "", comptes: 0, ecrits: 0, apify: 0, apify_echecs: 0, apify_restants: 0, inactifs: 0, popups: 0, reponses_classees: 0, erreurs: [] as string[] };

  // 04/12 : un seul tableau jsonb (0952) : l'API coupait à 1000 lignes et la lecture par pages recalculait tout à chaque page.
  // 05/12 (0963) : d'abord le cache rempli par pg_cron (le calcul direct dépassait les 8 s de l'API une fois sur deux).
  const lu = await lireEntrees(supabase, o.lundi);
  if (lu.error !== null) return { ...bilan, ok: false, error: lu.error };
  bilan.source_entrees = lu.source;
  const entrees = lu.entrees;
  bilan.comptes = entrees.length;
  const { data: sReg } = await supabase.from("reglages").select("valeur").eq("cle", "vendredi_seuils").maybeSingle();
  const seuilsLus = lireSeuils(sReg?.valeur);
  // 11/12 (Max) : « pas sûr » = les 35 % les plus faibles des comptes qui postent (hors inactifs), recalculé ici.
  const seuils = { ...seuilsLus, ventre_mou_part: partVentreMou(entrees, seuilsLus) };
  // 08/12 (Max) : la règle de rentabilité (1010) ; sans réglage, elle ne s'applique pas.
  const { data: rReg } = await supabase.from("reglages").select("valeur").eq("cle", "vendredi_rentabilite").maybeSingle();
  const rentabilite = lireRentabilite(rReg?.valeur);

  const exist: LigneExistante[] = [];
  for (let de = 0; ; de += PAGE) {
    const { data, error: eEx } = await supabase.from("vendredi_decisions").select("id, cle, preuve, decision_max, execution_statut")
      .eq("lundi", o.lundi).order("id").range(de, de + PAGE - 1);
    if (eEx) return { ...bilan, ok: false, error: eEx.message };
    exist.push(...((data ?? []) as LigneExistante[]));
    if ((data ?? []).length < PAGE) break;
  }
  const existantes = new Map(exist.map((l) => [l.cle, l]));

  // Les inactifs (0797) : montrés sur la même liste ; ils restent arrêtés par les inactifs automatiques (19:07).
  const samedi = new Date(Date.parse(`${o.lundi}T12:00:00Z`) + 5 * 86_400_000).toISOString().slice(0, 10);
  const { data: inact, error: eInact } = await supabase.rpc("inactifs_detecter", { p_jour: samedi });
  if (eInact) bilan.erreurs.push(`inactifs : ${eInact.message}`);
  const inactifs = new Map(((inact ?? []) as { poster_id: string; categorie: string | null }[])
    .filter((x) => x.categorie === "A" || x.categorie === "B").map((x) => [x.poster_id, x.categorie!]));

  // Les relevés Apify des zéro post, dans le budget.
  const definitiveMaintenant = p.jour >= samedi;
  const preuves = new Map<string, PreuveApify | null>();
  for (const e of entrees) preuves.set(e.compte_id, existantes.get(e.compte_id)?.preuve ?? null);
  const file = entrees.filter((e) =>
    !inactifs.has(e.poster_id) && besoinApify(e, o.lundi) &&
    !existantes.get(e.compte_id)?.execution_statut && aRelever(preuves.get(e.compte_id) ?? null, definitiveMaintenant));
  let i = 0;
  const travailleur = async () => {
    while (i < file.length && Date.now() - debut < o.budgetApify) {
      const e = file[i++]!;
      const r = await releverProfil(e.handle, o.lundi);
      bilan.apify++;
      if (r.statut === "echec") bilan.apify_echecs++;
      // Un échec ne remplace pas une preuve déjà lue (le vendredi « rien » reste montré, provisoire).
      const avant = preuves.get(e.compte_id);
      if (r.statut !== "echec" || !avant || avant.statut === "echec") preuves.set(e.compte_id, r);
    }
  };
  await Promise.all(Array.from({ length: APIFY_EN_PARALLELE }, travailleur));
  bilan.apify_restants = Math.max(0, file.length - i);

  const maintenant = new Date().toISOString();
  const lignes: Record<string, unknown>[] = [];
  for (const e of entrees) {
    const ex = existantes.get(e.compte_id);
    if (ex?.execution_statut) continue;
    const preuve = preuves.get(e.compte_id) ?? null;
    const commun = {
      lundi: o.lundi, cle: e.compte_id, compte_id: e.compte_id, poster_id: e.poster_id, handle: e.handle, posteur_nom: e.nom,
      pays: e.pays, langue: e.langue, canal_paie: e.canal, hm_id: e.hm_id, preuve, historique: historique(e),
      donnees: {
        prevus: e.prevus_semaine, echus: e.echus_semaine, faits: e.faits_semaine, credites: e.credites_semaine,
        derniers: e.derniers, med28: e.med28, n28: e.n28, max28: e.max28, med_ref: e.med_ref, regle_ckd: e.regle_ckd,
        tarif: e.tarif ?? null, seuil_viral: e.seuil_viral ?? null, metriques: e.metriques ?? null,
      },
      calcule_at: maintenant,
    };
    const cat = inactifs.get(e.poster_id);
    if (cat) {
      bilan.inactifs++;
      lignes.push({
        ...commun, categorie: "inactif", decision_proposee: "kill_np", executable: false, drapeaux: [],
        raison: cat === "A" ? "Inactif : jamais connecté depuis 14 jours (arrêté par les inactifs automatiques samedi 19 h)"
          : "Inactif : n'a jamais posté (arrêté par les inactifs automatiques samedi 19 h)",
      });
      continue;
    }
    const c = classerCompte(e, preuve, { lundi: o.lundi, seuils, rentabilite });
    lignes.push({ ...commun, categorie: c.categorie, decision_proposee: c.decision, raison: c.raison, drapeaux: c.drapeaux, executable: true });
  }
  for (let k = 0; k < lignes.length; k += 200) {
    const { error: e } = await supabase.from("vendredi_decisions").upsert(lignes.slice(k, k + 200), { onConflict: "lundi,cle" });
    if (e) bilan.erreurs.push(`écriture : ${e.message}`);
    else bilan.ecrits += lignes.slice(k, k + 200).length;
  }

  // Le pop-up du vendredi aux zéro post (une fois par posteur et par semaine), traduit dans sa langue.
  if (o.popups && p.isoJour === 5 && await reglageOn(supabase, "vendredi_popup_zero") && !(await enPause(supabase))) {
    const cache = new Map<string, string>();
    const vus = new Set<string>();
    for (const e of entrees) {
      if (vus.has(e.poster_id) || inactifs.has(e.poster_id) || !estZeroPost(e, o.lundi) || estExcuse(e)) continue;
      vus.add(e.poster_id);
      try {
        const { data: lg } = await supabase.rpc("email_langue_poster", { p_poster: e.poster_id });
        const langue = normaliserLangue((lg as string | null) ?? e.langue ?? "en");
        let texte = cache.get(langue);
        if (!texte) {
          texte = (await traduireChamps(supabase, langue, { texte: TEXTE_POPUP_ZERO })).champs.texte;
          cache.set(langue, texte);
        }
        const { error: eA } = await supabase.from("posteur_annonces")
          .upsert({ poster_id: e.poster_id, cle: `vendredi_zero:${o.lundi}`, texte }, { onConflict: "poster_id,cle", ignoreDuplicates: true });
        if (eA) bilan.erreurs.push(`pop-up ${e.handle ?? "?"} : ${eA.message}`);
        else bilan.popups++;
      } catch (err) {
        bilan.erreurs.push(`pop-up ${e.handle ?? "?"} : ${messageErreur(err)}`);
      }
    }
  }

  // Les réponses au pop-up : classées (mots-clés, sinon le LLM).
  const { data: rep } = await supabase.from("vendredi_reponses").select("poster_id, texte").eq("lundi", o.lundi).is("classe", null);
  for (const r of (rep ?? []) as { poster_id: string; texte: string }[]) {
    const c = await classerReponse(r.texte, generateTextFast);
    await supabase.from("vendredi_reponses").update({ classe: c.classe, classe_par: c.par }).eq("poster_id", r.poster_id).eq("lundi", o.lundi);
    bilan.reponses_classees++;
  }
  return bilan;
}

interface LigneDecision {
  id: string;
  compte_id: string | null;
  poster_id: string | null;
  handle: string | null;
  categorie: string;
  decision_proposee: Decision;
  decision_max: Decision | null;
  executable: boolean;
  execution_statut: string | null;
  drapeaux: string[] | null;
  calcule_at: string;
}

async function lireLignes(supabase: Supabase, lundi: string): Promise<LigneDecision[]> {
  const lignes: LigneDecision[] = [];
  for (let de = 0; ; de += PAGE) {
    const { data, error } = await supabase.from("vendredi_decisions")
      .select("id, compte_id, poster_id, handle, categorie, decision_proposee, decision_max, executable, execution_statut, drapeaux, calcule_at")
      .eq("lundi", lundi).order("id").range(de, de + PAGE - 1);
    if (error) throw error;
    lignes.push(...((data ?? []) as LigneDecision[]));
    if ((data ?? []).length < PAGE) break;
  }
  return lignes;
}

async function resume(supabase: Supabase, lundi: string) {
  const lignes = await lireLignes(supabase, lundi);
  const texte = texteResume(lignes.map((l) => ({ ...l, decision_finale: l.decision_max ?? l.decision_proposee })), lundi);
  return { ok: true, lundi, texte, lien: LIEN_PAGE, lignes: lignes.length };
}

async function appelerFonction(nom: string, corps: Record<string, unknown>, ms = 120_000) {
  const url = Deno.env.get("SUPABASE_URL");
  const cron = secretCronConnu();
  if (!url || !cron) return { ok: false, error: "SUPABASE_URL ou CRON_SECRET manquant" };
  try {
    const r = await fetch(`${url}/functions/v1/${nom}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-cron-secret": cron },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(ms),
    });
    // deno-lint-ignore no-explicit-any
    const charge: any = await r.json().catch(() => null);
    return r.ok && charge?.ok !== false ? { ok: true, charge } : { ok: false, error: String(charge?.error ?? `HTTP ${r.status}`), incertain: Boolean(charge?.incertain) };
  } catch (e) {
    return { ok: false, error: messageErreur(e), incertain: true };
  }
}

async function noter(supabase: Supabase, id: string, statut: string, detail: string | null) {
  await supabase.from("vendredi_decisions").update({ execution_statut: statut, execution_detail: detail?.slice(0, 500) ?? null }).eq("id", id);
}

/**
 * 08/12 (Max) : le message au posteur après ses Kills de la liste (bandeau du dashboard + DM Slack). Le texte vient de
 * vendredi_kill_message_creer (1012) : fin de collaboration, ou un compte coupé quand un autre continue. Rien si
 * l'interrupteur est sur « off » ou si le message de la semaine existe déjà. Ne fait jamais échouer le Kill, qui est fait.
 */
async function prevenirKill(
  supabase: Supabase,
  posterId: string,
  lundi: string,
  k: { handles: string[]; sansPaie: boolean },
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("vendredi_kill_message_creer", {
      p_poster: posterId, p_lundi: lundi, p_handles: k.handles, p_sans_paie: k.sansPaie,
    });
    if (error) throw error;
    const message = ((data ?? []) as { id: string; texte: string }[])[0];
    if (!message) return null;
    const issue = await ecrireAuPosteur(supabase, posterId, message.texte, fetch, undefined, { malgreStop: "message_fin" });
    await supabase.from("posteur_messages").update({
      slack_statut: issue.statut,
      slack_at: new Date().toISOString(),
      slack_erreur: issue.statut === "erreur" ? issue.erreur : null,
    }).eq("id", message.id);
    return issue.statut === "erreur" ? `erreur Slack (${issue.erreur})` : issue.statut;
  } catch (e) {
    return `erreur (${messageErreur(e).slice(0, 120)})`;
  }
}

async function executer(supabase: Supabase, o: { lundi: string; simuler: boolean }) {
  const debut = Date.now();
  const lignes = (await lireLignes(supabase, o.lundi))
    .filter((l) => l.executable && !l.execution_statut && l.compte_id)
    .map((l) => ({ ...l, finale: l.decision_max ?? l.decision_proposee }))
    .filter((l) => l.finale !== "keep")
    // 05/12 (Max) : un compte américain n'est exécuté que sur sa décision à lui ; 08/12 : un « pas rentable » aussi.
    .filter((l) => !attendMax(l));
  // Les Kills d'abord (rapides), puis les recréations.
  lignes.sort((a, b) => Number(a.finale === "recreate") - Number(b.finale === "recreate"));
  if (o.simuler) {
    return { ok: true, simulation: true, lundi: o.lundi, a_faire: lignes.map((l) => ({ id: l.id, handle: l.handle, categorie: l.categorie, decision: l.finale })) };
  }
  const bilan = { ok: true, lundi: o.lundi, faits: 0, bloques: 0, sans_objet: 0, erreurs: 0, restants: 0, details: [] as string[] };
  const coupes = new Map<string, { handles: string[]; sansPaie: boolean }>();
  const reportes = new Set<string>(); // une ligne du posteur reste pour le passage suivant : son message attend
  for (const l of lignes) {
    // 13/12 : Supabase coupe la fonction à 150 s ; on s'arrête à 90 s pour garder le temps des messages de kill.
    if (Date.now() - debut > 90_000) {
      bilan.restants++;
      if (l.poster_id) reportes.add(l.poster_id);
      continue;
    }
    // Réserver la ligne : une seule exécution, même si deux passages se croisent.
    const { data: pris } = await supabase.from("vendredi_decisions")
      .update({ execution_statut: "en_cours", execute_at: new Date().toISOString() })
      .eq("id", l.id).is("execution_statut", null).select("id");
    if (!pris?.length) continue;
    let statut = "erreur";
    let detail: string | null = null;
    try {
      if (l.finale === "kill_pay" || l.finale === "kill_np") {
        const { data, error } = await supabase.rpc("vendredi_executer_kill", { p_id: l.id });
        if (error) throw error;
        const r = data as { statut: string; detail?: string };
        [statut, detail] = [r.statut, r.detail ?? null];
      } else if (l.finale === "recreate") {
        const { data: prep, error } = await supabase.rpc("vendredi_preparer_recreation", { p_id: l.id });
        if (error) throw error;
        if (prep === "pret") {
          const r = await appelerFonction("ckd", { action: "recreer_shadowban", compte_id: l.compte_id });
          [statut, detail] = r.ok ? ["fait", "nouveau compte créé"] : ["erreur", `${r.incertain ? "création incertaine : vérifier avant de recommencer · " : ""}${r.error}`];
        } else {
          [statut, detail] = [prep === "sans_objet" ? "sans_objet" : "bloque", `recréation : ${prep}`];
        }
      }
    } catch (e) {
      [statut, detail] = ["erreur", messageErreur(e)];
    }
    await noter(supabase, l.id, statut, detail);
    if (statut === "fait") bilan.faits++;
    else if (statut === "bloque") bilan.bloques++;
    else if (statut === "sans_objet") bilan.sans_objet++;
    else bilan.erreurs++;
    if (statut !== "fait") bilan.details.push(`@${l.handle ?? "?"} : ${statut}${detail ? ` (${detail})` : ""}`);
    else if ((l.finale === "kill_pay" || l.finale === "kill_np") && l.poster_id) {
      const k = coupes.get(l.poster_id) ?? { handles: [], sansPaie: false };
      k.handles.push(l.handle ?? "");
      k.sansPaie ||= l.finale === "kill_np";
      coupes.set(l.poster_id, k);
    }
  }
  // 08/12 (Max) : un message quand on coupe, un par posteur, une fois tous ses Kills faits (s'il garde un compte, le
  // texte le dit). Interrupteur vendredi_kill_message (0 message tant qu'il n'est pas sur « on »).
  for (const [posterId, k] of coupes) {
    if (reportes.has(posterId)) continue;
    const issue = await prevenirKill(supabase, posterId, o.lundi, k);
    if (issue && issue !== "envoye") bilan.details.push(`message de fin (${k.handles.map((h) => `@${h}`).join(", ")}) : ${issue}`);
  }
  // Comme Validate : les arrêts de contrat (lundi après la paie, si arret_auto est sur « on »).
  if (bilan.faits > 0) await appelerFonction("upwork", { action: "arrets" }, 60_000).catch(() => undefined);
  // Comme Validate (0540) : le samedi est marqué fait, une fois par semaine (le passage de 18 h 30 ne le refait pas).
  const traites = bilan.faits + bilan.bloques + bilan.sans_objet + bilan.erreurs;
  if (traites > 0) {
    const { data: deja } = await supabase.from("rituels_faits").select("id").eq("rituel", "samedi").eq("lundi", o.lundi).limit(1);
    if (!deja?.length) {
      const { error } = await supabase.from("rituels_faits").insert({
        rituel: "samedi", lundi: o.lundi, fait_par: null,
        resume: { decides: bilan.faits, kills: 0, erreurs: bilan.erreurs, auto: true, bloques: bilan.bloques },
      });
      if (error) bilan.details.push(`Samedi non enregistré (rituels_faits) : ${error.message}`);
    }
  }
  return bilan;
}

/**
 * 11/12 (Max) : « au moins 6 posts avec liens ; sinon tu vérifies sur le TikTok et tu ne paies pas ».
 * Le lundi matin, avant la paie : relève le TikTok des comptes sous le minimum de liens de la semaine
 * finie (lundi → dimanche) et l'écrit dans paie_verif_tiktok, que lit paie_calculer_v3.
 */
async function verifierPaie(supabase: Supabase, lundi: string, budgetMs: number) {
  const debut = Date.now();
  const finSemaine = new Date(Date.parse(`${lundi}T12:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  if (maintenantParis().jour < finSemaine) return { ok: false, error: `semaine du ${lundi} pas finie : relevé refusé` };
  const { data, error } = await supabase.rpc("paie_tiktok_a_verifier", { p_lundi: lundi });
  if (error) throw error;
  const file = (data ?? []) as { compte_id: string; handle: string | null; attendus: number; faits: number; seuil: number }[];
  const bilan = { lundi, a_verifier: file.length, releves: 0, echecs: 0, sous_minimum: 0, restants: 0, erreurs: [] as string[] };
  let i = 0;
  const travailleur = async () => {
    while (i < file.length && Date.now() - debut < budgetMs) {
      const c = file[i++]!;
      let r: PreuveApify;
      if (!c.handle) r = preuveDepuisApify({ ok: false, erreur: "pas de @ TikTok" }, lundi, new Date());
      else {
        try {
          const posts = await avecTimeout(listerPostsProfil(c.handle.replace(/^@+/, ""), 10), 90_000);
          const temps = posts.map((p) => p.createTime);
          r = preuveDepuisApify({ ok: true, createTimes: temps }, lundi, new Date());
          if (r.statut !== "echec") {
            const n = postsDansSemaine(temps, lundi, 7);
            r = { ...r, posts_semaine: n, statut: n > 0 ? "poste" : "rien" };
          }
        } catch (e) {
          r = preuveDepuisApify({ ok: false, erreur: messageErreur(e).slice(0, 200) }, lundi, new Date());
        }
      }
      bilan.releves++;
      if (r.statut === "echec") bilan.echecs++;
      else if (Math.max(c.faits, r.posts_semaine) < c.seuil) bilan.sous_minimum++;
      const { error: e2 } = await supabase.from("paie_verif_tiktok").upsert({
        lundi, compte_id: c.compte_id, handle: c.handle, statut: r.statut, posts_semaine: r.posts_semaine,
        posts_lus: r.posts_lus, dernier_post: r.dernier_post, erreur: r.erreur ?? null, verifie_at: r.verifie_at,
      }, { onConflict: "lundi,compte_id" });
      if (e2) bilan.erreurs.push(`${c.handle ?? c.compte_id} : ${e2.message}`);
    }
  };
  await Promise.all(Array.from({ length: APIFY_EN_PARALLELE }, travailleur));
  bilan.restants = Math.max(0, file.length - i);
  return { ok: true, ...bilan };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  try {
    // deno-lint-ignore no-explicit-any
    const body: any = await request.clone().json().catch(() => ({}));
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
    const supabase = serviceClient();
    const cron = acces.userId === "cron";
    const p = maintenantParis();
    const lundi = /^\d{4}-\d{2}-\d{2}$/.test(String(body.lundi ?? "")) ? String(body.lundi) : lundiDe(p.jour);

    switch (body.action) {
      case "calculer": {
        if (cron && !body.force) {
          if (!(await reglageOn(supabase, "vendredi_calcul"))) return json({ ok: true, ignore: "réglage vendredi_calcul éteint" });
          const fenetre = (p.isoJour === 5 && p.heure >= 7 && p.heure <= 11) || (p.isoJour === 6 && p.heure >= 14 && p.heure <= 17);
          if (!fenetre) return json({ ok: true, ignore: "hors des heures du vendredi / samedi (Paris)" });
        }
        return json(await calculer(supabase, { lundi, popups: body.popups !== false, budgetApify: BUDGET_APIFY_MS }));
      }
      case "resume":
        return json(await resume(supabase, lundi));
      case "verifier_paie": {
        // Par défaut : la semaine finie (le lundi d'avant).
        const semaine = /^\d{4}-\d{2}-\d{2}$/.test(String(body.lundi ?? ""))
          ? String(body.lundi)
          : lundiDe(new Date(Date.parse(`${p.jour}T12:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10));
        return json(await verifierPaie(supabase, semaine, BUDGET_APIFY_MS));
      }
      case "executer": {
        const simuler = Boolean(body.simuler);
        if (cron && !simuler) {
          if (!estSamedi18h(p)) return json({ ok: true, ignore: "pas samedi 18 h (Paris)" });
          if (!(await reglageOn(supabase, "samedi_auto"))) return json({ ok: true, ignore: "réglage samedi_auto éteint" });
        }
        if (!cron && !simuler && body.confirmer !== true) return json({ ok: false, error: "confirmer: true obligatoire" }, 400);
        if (!simuler && await enPause(supabase)) return json({ ok: true, ignore: "automatisation en pause : rien n'est exécuté" });
        // La liste doit avoir été recalculée le samedi (preuves Apify définitives) ; sinon, recalcul d'abord.
        if (!simuler) {
          const { data: dernier } = await supabase.from("vendredi_decisions").select("calcule_at").eq("lundi", lundi)
            .order("calcule_at", { ascending: false }).limit(1).maybeSingle();
          const jourCalcul = dernier?.calcule_at ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(dernier.calcule_at)) : null;
          const samedi = new Date(Date.parse(`${lundi}T12:00:00Z`) + 5 * 86_400_000).toISOString().slice(0, 10);
          if (!jourCalcul || jourCalcul < samedi) await calculer(supabase, { lundi, popups: false, budgetApify: 60_000 });
        }
        return json(await executer(supabase, { lundi, simuler }));
      }
      default:
        return json({ ok: false, error: `action inconnue : ${body.action}` }, 400);
    }
  } catch (e) {
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
