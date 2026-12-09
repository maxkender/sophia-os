/**
 * 05/12 : les actions du support (support_actions.ts) branchées sur la base et les autres fonctions Edge. Les appels
 * Mellow restent dans la fonction mellow (le jeton de renouvellement y tourne), le remplacement dans revoquer-post, le
 * relevé TikTok dans ckd : tous par fetch avec le secret des crons (rôle admin).
 */
import { modeAllume } from "./bot_support.ts";
import { automationEnPause } from "./pause.ts";
import { secretCron, secretCronConnu } from "./supabase.ts";
import type { CompteWarmup, DonneesPaieStatut, LigneJournal, LigneMellow, PortActions, PostLu } from "./support_actions.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

const COLONNES_MELLOW = "poster_id, email, invite_at, inscrit, profil_complet, verifie, contrat_signe, pret, erreur, freelancer_uuid, moyen_paiement, blocages";

export function portSupabase(db: Db, o: { fetchFn?: typeof fetch } = {}): PortActions {
  const fetchFn = o.fetchFn ?? fetch;

  async function appel(fn: string, corps: Record<string, unknown>): Promise<Record<string, unknown>> {
    const url = Deno.env.get("SUPABASE_URL");
    await secretCron();
    const secret = secretCronConnu();
    if (!url || !secret) return { ok: false, error: "SUPABASE_URL ou secret des crons manquant" };
    const r = await fetchFn(`${url}/functions/v1/${fn}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-cron-secret": secret },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(130_000),
    }).catch((e) => ({ ok: false, status: 0, json: () => Promise.resolve({ error: `réseau : ${e instanceof Error ? e.message : e}` }) }) as unknown as Response);
    const x = (await r.json().catch(() => null)) as Record<string, unknown> | null;
    if (!r.ok) return { ok: false, statut_http: r.status, ...(x ?? {}), error: String(x?.error ?? `HTTP ${r.status}`) };
    return x ?? { ok: false, error: "réponse illisible" };
  }

  async function lireMellow(posterId: string): Promise<LigneMellow | null> {
    const [{ data: m }, { data: h }] = await Promise.all([
      db.from("mellow_posteurs").select(COLONNES_MELLOW).eq("poster_id", posterId).maybeSingle(),
      db.from("hub_posteurs").select("pays_code").eq("profile_id", posterId).maybeSingle(),
    ]);
    return m ? { ...m, pays: (h?.pays_code as string | null) ?? null } as LigneMellow : null;
  }

  /** Le post et son passage (le lien qui compte pour la paie est sur le passage ; les deux sont tenus égaux). */
  async function postsDe(filtre: (q: Db) => Db): Promise<PostLu[]> {
    const { data, error } = await filtre(
      db.from("passages").select("post_id, compte_id, date_publication_prevue, publie_url, credite_raison, statut, est_rappel, comptes!passages_compte_id_fkey!inner(poster_id, handle_tiktok, type_compte), posts!passages_post_id_fkey!inner(id, type, est_test, publie_at, publie_url)"),
    );
    if (error) throw new Error(`passages : ${error.message}`);
    return ((data ?? []) as Record<string, any>[]).map((p) => ({
      id: p.posts.id as string,
      poster_id: (p.comptes?.poster_id as string | null) ?? null,
      compte_id: p.compte_id as string,
      handle: (p.comptes?.handle_tiktok as string | null) ?? null,
      date: String(p.date_publication_prevue),
      type: String(p.posts.type),
      est_test: p.posts.est_test === true || p.est_rappel === true,
      publie_at: (p.posts.publie_at as string | null) ?? null,
      publie_url: (p.publie_url as string | null) ?? (p.posts.publie_url as string | null) ?? null,
      credite: !!p.credite_raison,
    }));
  }

  return {
    async reglageActions() {
      const { data } = await db.from("reglages").select("valeur").eq("cle", "support_actions").maybeSingle();
      return modeAllume(data?.valeur);
    },
    enPause: () => automationEnPause(db),
    async journaliser(l: LigneJournal) {
      const { data, error } = await db.from("support_actions_journal").insert(l).select("id").single();
      if (error) throw new Error(error.message);
      return (data?.id as string) ?? null;
    },
    mellow: (action, corps) => appel("mellow", { ...corps, action }),
    lireMellow,
    async lirePost(postId) {
      const l = await postsDe((q) => q.eq("post_id", postId).limit(1));
      if (l[0]) return l[0];
      // Un post sans passage (rare) : lu seul.
      const { data: p } = await db.from("posts").select("id, compte_id, date_publication_prevue, type, est_test, publie_at, publie_url, comptes!inner(poster_id, handle_tiktok)").eq("id", postId).maybeSingle();
      if (!p) return null;
      return {
        id: p.id, poster_id: p.comptes?.poster_id ?? null, compte_id: p.compte_id, handle: p.comptes?.handle_tiktok ?? null,
        date: String(p.date_publication_prevue), type: String(p.type), est_test: p.est_test === true, publie_at: p.publie_at ?? null, publie_url: p.publie_url ?? null,
      };
    },
    async postsSansLien(posterId, depuis, jusqua) {
      const l = await postsDe((q) =>
        q.eq("comptes.poster_id", posterId).eq("comptes.type_compte", "perso").gte("date_publication_prevue", depuis).lte("date_publication_prevue", jusqua)
          .neq("statut", "brouillon").is("publie_url", null).is("credite_raison", null).order("date_publication_prevue").limit(30)
      );
      return l.filter((p) => !p.est_test && !p.publie_url);
    },
    remplacerPost: (postId) => appel("revoquer-post", { postId, sans_rejet: true }),
    async comptesWarmup(posterId, compteId) {
      let q = db.from("comptes").select("id, handle_tiktok, warmup_started_at").eq("poster_id", posterId).eq("is_active", true)
        .eq("type_compte", "perso").not("warmup_started_at", "is", null);
      if (compteId) q = q.eq("id", compteId);
      const { data, error } = await q.order("created_at").limit(5);
      if (error) throw new Error(`comptes : ${error.message}`);
      const res: CompteWarmup[] = [];
      for (const c of (data ?? []) as { id: string; handle_tiktok: string | null; warmup_started_at: string | null }[]) {
        const [{ data: r }, { data: pret }] = await Promise.all([
          db.from("ckd_warmup_releves").select("abonnements, existe, releve_at").eq("compte_id", c.id).order("releve_at", { ascending: false }).limit(1).maybeSingle(),
          db.rpc("compte_pret", { p_compte: c.id }),
        ]);
        res.push({ id: c.id, handle: c.handle_tiktok, warmup_started_at: c.warmup_started_at, pret: pret === true, dernier_releve: r ?? null });
      }
      // Les comptes pas encore prêts d'abord.
      return res.sort((a, b) => Number(a.pret) - Number(b.pret));
    },
    releverCompte: (compteId) => appel("ckd", { action: "releve_compte", compte_id: compteId }),
    async comptePret(compteId) {
      const { data } = await db.rpc("compte_pret", { p_compte: compteId });
      return data === true;
    },
    async lienDejaUtilise(videoId, saufPostId) {
      if (!/^\d{8,25}$/.test(videoId)) return null;
      const { data } = await db.from("posts").select("id").like("publie_url", `%/${videoId}%`).neq("id", saufPostId).limit(1).maybeSingle();
      return (data?.id as string | undefined) ?? null;
    },
    async semainePaie(posterId, lundi) {
      const { data } = await db.from("paie_semaines").select("paye_at").eq("poster_id", posterId).eq("semaine", lundi).maybeSingle();
      return { calculee: !!data, payee: !!data?.paye_at };
    },
    async ecrireLien(postId, url) {
      const { error: e1 } = await db.from("posts").update({ publie_url: url }).eq("id", postId);
      if (e1) throw new Error(`posts : ${e1.message}`);
      const { error: e2 } = await db.from("passages").update({ publie_url: url }).eq("post_id", postId);
      if (e2) throw new Error(`passages : ${e2.message}`);
    },
    async resoudreLienCourt(url) {
      const entetes = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15" };
      try {
        const r = await fetchFn(url, { redirect: "manual", headers: entetes, signal: AbortSignal.timeout(10_000) });
        const lieu = r.headers.get("location");
        if (lieu && /tiktok\.com\/@/.test(lieu)) return lieu;
        const suivi = await fetchFn(lieu ?? url, { redirect: "follow", headers: entetes, signal: AbortSignal.timeout(10_000) });
        await suivi.body?.cancel().catch(() => {});
        return /tiktok\.com\/@/.test(suivi.url) ? suivi.url : null;
      } catch {
        return null;
      }
    },
    async lirePaie(posterId, lundi): Promise<DonneesPaieStatut> {
      const precedent = new Date(`${lundi}T12:00:00Z`);
      precedent.setUTCDate(precedent.getUTCDate() - 7);
      const lundiAvant = precedent.toISOString().slice(0, 10);
      const [{ data: p }, { data: semaines }, calcul, mellow, { data: tache }, { data: ruul }, { data: upwork }] = await Promise.all([
        db.from("profiles").select("canal_paie").eq("id", posterId).maybeSingle(),
        db.from("paie_semaines").select("semaine, montant, montant_corrige, paye_at, statut, faits, prevus").eq("poster_id", posterId).in("semaine", [lundi, lundiAvant]),
        db.rpc("paie_calculer_v3", { p_lundi: lundi }).eq("poster_id", posterId).maybeSingle(),
        lireMellow(posterId),
        db.from("mellow_taches").select("semaine, statut, montant, payee_at").eq("poster_id", posterId).order("semaine", { ascending: false, nullsFirst: false }).limit(1).maybeSingle(),
        db.from("ruul_paiements").select("semaine, statut, ruul_statut, paye_at").eq("poster_id", posterId).order("semaine", { ascending: false }).limit(1).maybeSingle(),
        db.from("paie_paiements_api").select("semaine, statut").eq("poster_id", posterId).order("semaine", { ascending: false }).limit(1).maybeSingle(),
      ]);
      const s = ((semaines ?? []) as Record<string, any>[]);
      const cette = s.find((x) => x.semaine === lundi) ?? null;
      const avant = s.find((x) => x.semaine === lundiAvant) ?? null;
      const c = calcul?.data as Record<string, any> | null;
      const n = (x: unknown) => (x === null || x === undefined ? null : Number(x));
      return {
        canal_paie: (p?.canal_paie as string | null) ?? null,
        calcul: c ? { prevus: Number(c.prevus ?? 0), faits: Number(c.faits ?? 0), manques: Number(c.manques ?? 0), montant: Number(c.montant ?? 0), statut: c.statut ?? null, raison: c.raison ?? null, action: c.action ?? null } : null,
        semaine: cette ? { montant: n(cette.montant), montant_corrige: n(cette.montant_corrige), paye_at: cette.paye_at ?? null, statut: cette.statut ?? null, faits: n(cette.faits), prevus: n(cette.prevus) } : null,
        precedente: avant ? { semaine: lundiAvant, montant: n(avant.montant), montant_corrige: n(avant.montant_corrige), paye_at: avant.paye_at ?? null } : null,
        mellow,
        mellow_tache: tache ? { semaine: tache.semaine ?? null, statut: tache.statut ?? null, montant: n(tache.montant), payee_at: tache.payee_at ?? null } : null,
        ruul: ruul ? { semaine: ruul.semaine, statut: ruul.statut ?? null, ruul_statut: ruul.ruul_statut ?? null, paye_at: ruul.paye_at ?? null } : null,
        upwork: upwork ? { semaine: upwork.semaine, statut: upwork.statut ?? null } : null,
      };
    },
    maintenant: () => new Date(),
  };
}
