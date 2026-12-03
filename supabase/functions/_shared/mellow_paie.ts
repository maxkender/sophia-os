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
