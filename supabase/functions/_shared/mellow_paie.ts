/**
 * Paie Mellow (03/12) : une tâche Mellow par ligne de mellow_taches (cle unique : jamais deux paiements), réglée
 * d'un coup (quick-pay). Si le posteur doit d'abord signer un document chez Mellow (contrat, NDA) ou finir son profil,
 * la tâche reste « creee » et ses blocages sont notés ; elle est réglée au passage suivant, une fois levés.
 * Rien ne part sans executer:true, demandé par l'admin après l'OK de Max.
 */
import { appelMellow, type CoffreMellow } from "./mellow_api.ts";

type Supabase = { from: (t: string) => any }; // client service (même usage que les autres modules)

export const ATTRIBUTS = { quantite: 9164, periode: 9165, nom: 9168 } as const;

export interface LigneTache {
  id: string;
  poster_id: string;
  cle: string;
  montant: number;
  devise: string;
  tache_uuid: string | null;
  statut: string;
  libelle?: string | null;
  // La source de la ligne (0928) : relue juste avant de créer / payer (jamais deux paiements).
  semaine?: string | null;
  source?: string | null;
  bonus_ids?: string[] | null;
  ruul_paiement_id?: string | null;
}

export const SOURCE_DEJA_PAYEE = "source déjà payée ailleurs";

/**
 * La devise du solde de l'entreprise chez Mellow (en EUR) : celle que donne /customer/balance, sinon celle de la
 * société (/customer/companies), sinon EUR. Les noms de champ ne sont pas documentés : plusieurs sont essayés.
 */
export function deviseSolde(solde: unknown, societe: unknown): string {
  const champs = ["currency", "currencyCode", "balanceCurrency", "baseCurrency", "currencyIso", "isoCode"];
  const code = (v: unknown) => (typeof v === "string" && /^[A-Za-z]{3}$/.test(v) ? v.toUpperCase() : null);
  for (const o of [solde, societe]) {
    if (!o || typeof o !== "object") continue;
    for (const c of champs) {
      const v = (o as Record<string, unknown>)[c];
      const direct = code(v);
      if (direct) return direct;
      if (v && typeof v === "object") {
        const imbrique = code((v as Record<string, unknown>).code) ?? code((v as Record<string, unknown>).isoCode);
        if (imbrique) return imbrique;
      }
    }
  }
  return "EUR";
}

type Ligne = Record<string, unknown>;
async function lignes(q: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<Ligne[]> {
  const { data, error } = await q;
  if (error) throw new Error(`relecture de la source : ${error.message}`);
  return (data ?? []) as Ligne[];
}

/**
 * La source de la ligne a-t-elle déjà été payée ailleurs ? Bonus payé, ligne Ruul payée, semaine payée sur Upwork
 * (paie_semaines.paye_at) ou via Ruul, ou une autre ligne Mellow « payee » pour la même semaine et le même posteur.
 * Renvoie la raison, ou null. Une erreur de lecture est levée : dans le doute, la ligne ne part pas.
 */
export async function sourceDejaPayee(supabase: Supabase, l: LigneTache): Promise<string | null> {
  const bonus = (l.bonus_ids ?? []).filter(Boolean);
  if (bonus.length) {
    const b = await lignes(supabase.from("bonus").select("id, statut, paye_at").in("id", bonus));
    if (b.some((x) => x.statut === "paye" || x.paye_at)) return "bonus déjà payé";
  }
  if (l.ruul_paiement_id) {
    const r = await lignes(supabase.from("ruul_paiements").select("id, statut, paye_at").eq("id", l.ruul_paiement_id));
    if (r.some((x) => x.statut === "paye" || x.paye_at)) return "déjà payé via Ruul";
  }
  if (l.semaine && (l.source === "semaine" || l.source === "reste_ruul")) {
    const ps = await lignes(supabase.from("paie_semaines").select("paye_at").eq("poster_id", l.poster_id).eq("semaine", l.semaine));
    if (ps.some((x) => x.paye_at)) return "semaine déjà payée sur Upwork";
    if (l.source === "semaine") {
      const rp = await lignes(supabase.from("ruul_paiements").select("statut, paye_at").eq("poster_id", l.poster_id).eq("semaine", l.semaine));
      if (rp.some((x) => x.statut === "paye" || x.paye_at)) return "semaine déjà payée via Ruul";
    }
    const m = await lignes(supabase.from("mellow_taches").select("id, source, statut")
      .eq("poster_id", l.poster_id).eq("semaine", l.semaine).eq("statut", "payee"));
    if (m.some((x) => x.id !== l.id && (x.source === "semaine" || x.source === "reste_ruul"))) return "semaine déjà payée via Mellow";
  }
  return null;
}

export function corpsTache(l: LigneTache, workerId: number, serviceId: number, maintenant = new Date()) {
  const echeance = new Date(maintenant.getTime() + 7 * 86400_000).toISOString().slice(0, 19).replace("T", " ");
  const titre = l.libelle?.trim() || `Vik Studios — ${l.cle}`;
  return {
    title: titre.slice(0, 120),
    description: `TikTok content posting for Vik Studios (${l.cle}).`,
    categoryId: serviceId,
    attributes: [
      { id: ATTRIBUTS.quantite, value: "1 week" },
      { id: ATTRIBUTS.periode, value: l.cle },
      { id: ATTRIBUTS.nom, value: "TikTok content posting" },
    ],
    workerId,
    price: Number(l.montant),
    workerCurrency: l.devise || "USD",
    deadline: echeance,
  };
}

export async function payerLignes(
  supabase: Supabase,
  coffre: CoffreMellow,
  lignes: LigneTache[],
  opts: { serviceId: number; executer: boolean },
) {
  const res = { payees: 0, en_attente: 0, erreurs: 0, total: 0, details: [] as Record<string, unknown>[] };
  for (const l of lignes) {
    const { data: m } = await supabase.from("mellow_posteurs").select("freelancer_id, freelancer_uuid")
      .eq("poster_id", l.poster_id).maybeSingle();
    if (!m?.freelancer_id || !m?.freelancer_uuid) {
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "pas_sur_mellow" });
      continue;
    }
    // Jamais deux paiements : la source est relue juste avant (aperçu : signalée seulement, rien n'est écrit).
    let dejaPayee: string | null;
    try {
      dejaPayee = await sourceDejaPayee(supabase, l);
    } catch (e) {
      res.erreurs++;
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "erreur", erreur: (e instanceof Error ? e.message : String(e)).slice(0, 200) });
      continue;
    }
    if (dejaPayee) {
      if (opts.executer) {
        await supabase.from("mellow_taches").update({ statut: "annulee", erreur: SOURCE_DEJA_PAYEE }).eq("id", l.id);
      }
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "source_deja_payee", raison: dejaPayee });
      continue;
    }
    if (!opts.executer) {
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "apercu", montant: l.montant });
      res.total += Number(l.montant);
      continue;
    }
    try {
      let uuid = l.tache_uuid;
      if (!uuid) {
        const r = await appelMellow<{ uuid: string }>("POST", "/customer/tasks", corpsTache(l, m.freelancer_id, opts.serviceId), coffre);
        uuid = r.uuid;
        await supabase.from("mellow_taches").update({ tache_uuid: uuid, statut: "creee", erreur: null }).eq("id", l.id);
      }
      const blocages = await appelMellow<unknown[] | null>(
        "GET", `/customer/freelancers/check-task-requirements?taskUuid=${uuid}&freelancerUuid=${m.freelancer_uuid}`, undefined, coffre);
      if (Array.isArray(blocages) && blocages.length) {
        await supabase.from("mellow_posteurs").update({ blocages, pret: false }).eq("poster_id", l.poster_id);
        res.en_attente++;
        res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "bloque", blocages });
        continue;
      }
      await appelMellow("POST", "/customer/tasks/quick-pay", { uuid }, coffre);
      await supabase.from("mellow_taches").update({ statut: "payee", payee_at: new Date().toISOString(), erreur: null }).eq("id", l.id);
      await supabase.from("mellow_posteurs").update({ blocages: null, pret: true, pret_at: new Date().toISOString() })
        .eq("poster_id", l.poster_id).is("pret_at", null);
      res.payees++;
      res.total += Number(l.montant);
    } catch (e) {
      const m2 = e instanceof Error ? e.message : String(e);
      await supabase.from("mellow_taches").update({ erreur: m2.slice(0, 500) }).eq("id", l.id);
      res.erreurs++;
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "erreur", erreur: m2.slice(0, 200) });
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return res;
}
