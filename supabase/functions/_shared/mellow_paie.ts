/**
 * Paie Mellow (03/12) : une tâche Mellow par ligne de mellow_taches (cle unique : jamais deux paiements), réglée
 * d'un coup (quick-pay). Si le posteur doit d'abord signer un document chez Mellow (contrat, NDA) ou finir son profil,
 * la tâche reste « creee » et ses blocages sont notés ; elle est réglée au passage suivant, une fois levés.
 * 04/12 : seules les lignes des posteurs prêts chez Mellow partent (trierLignes) ; les autres restent telles quelles
 * (aucune tâche créée, statut inchangé) et partent à un passage suivant. Le solde est contrôlé sur ces lignes-là,
 * dans la même devise (controleSolde).
 * Rien ne part sans executer:true, demandé par l'admin après l'OK de Max.
 */
import { appelMellow, type CoffreMellow, ErreurMellow } from "./mellow_api.ts";
import { calculerPret } from "./mellow_suivi.ts";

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
  /** 08/12 (1008) : quand le quick-pay a été demandé (jamais redemandé). */
  quick_pay_at?: string | null;
}

export const SOURCE_DEJA_PAYEE = "source déjà payée ailleurs";

/**
 * 08/12 : une tâche telle que Mellow la renvoie (GET /customer/tasks/{uuid}, ou un élément de GET /customer/tasks?page=).
 * Relevé le 08/12 : états 1, 2, 3 = ouverte (ni acceptée ni payée) ; payée = state 5 avec datePaid ; heures en UTC
 * au format « 2026-12-08 13:23:02 ».
 */
export interface TacheMellow {
  uuid?: string;
  state?: number | null;
  datePaid?: string | null;
  dateAccepted?: string | null;
  dateCreated?: string | null;
  priceInWorkerCurrency?: number | null;
}

/** payee : Mellow l'a payée ; ouverte : ni acceptée ni payée (états 1, 2, 3) ; a_verifier : tout le reste (rien ne part). */
export function lectureTache(t: TacheMellow | null | undefined): "payee" | "ouverte" | "a_verifier" {
  if (!t || typeof t !== "object") return "a_verifier";
  if (t.datePaid) return "payee";
  if (!t.dateAccepted && (t.state === 1 || t.state === 2 || t.state === 3)) return "ouverte";
  return "a_verifier";
}

/** « 2026-12-08 13:23:02 » (UTC chez Mellow) en ISO ; null si absent ou illisible. */
export function dateMellow(s: string | null | undefined): string | null {
  if (!s) return null;
  const d = new Date(/[zZ]$|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * 08/12 : un bonus que le passage automatique peut payer, sur une ligne lancée par Max : ni payé ni retiré.
 * Depuis le 07/12 (migration 0990), un bonus Mellow n'a plus de « Valider » ligne par ligne : il reste « a_valider »
 * et c'est le clic « Payer » de Max (mellow_paie_lancees) qui le valide. Exiger « a_payer » bloquait pour toujours
 * les bonus lancés par Max dont le posteur n'était pas encore prêt.
 */
export function bonusPayableAuto(b: { statut?: string | null; paye_at?: string | null }): boolean {
  return (b.statut === "a_valider" || b.statut === "a_payer") && !b.paye_at;
}

/**
 * 08/12 : ce que le passage automatique peut payer seul. Une ligne part seule seulement si Max en a lancé le paiement
 * (clic « Payer » : mellow_paie_lancees) et, pour une ligne de bonus, si tous ses bonus sont encore payables
 * (bonusPayableAuto : ni payés ni retirés depuis).
 */
export function filtrerAuto<T extends { cle: string; bonus_ids?: string[] | null }>(lignes: T[], lancees: Set<string>, bonusValides: Set<string>): T[] {
  return lignes.filter((l) => lancees.has(l.cle) && (l.bonus_ids ?? []).filter(Boolean).every((id) => bonusValides.has(id)));
}

interface LigneRapprochee { id: string; cle: string; statut: string; tache_uuid: string | null; montant?: number | null }

/**
 * 08/12 : rapprochement des tâches lues chez Mellow et de nos lignes (lecture seule, rien n'est écrit).
 * `bloquants` compte ce qui empêche un paiement automatique : une tâche chez Mellow inconnue chez nous (créée ou payée
 * à la main) ou une ligne payée chez nous que Mellow ne montre pas payée (notre état n'est plus sûr).
 */
export function rapprocher(taches: TacheMellow[], nos: LigneRapprochee[]) {
  const parUuid = new Map(nos.filter((l) => l.tache_uuid).map((l) => [l.tache_uuid as string, l]));
  const vus = new Set<string>();
  const r = {
    mellow: { total: taches.length, payees: 0, ouvertes: 0, a_verifier: 0, montant_paye: 0 },
    nous: { avec_tache: parUuid.size, payees: 0, montant_paye: 0 },
    payees_chez_mellow_pas_chez_nous: [] as { cle: string; statut: string; tache_uuid: string }[],
    payees_chez_nous_pas_chez_mellow: [] as { cle: string; tache_uuid: string; state: number | null }[],
    inconnues_chez_nous: [] as { tache_uuid: string | null; state: number | null; payee: boolean; montant: number | null; creee: string | null }[],
    absentes_chez_mellow: [] as { cle: string; statut: string; tache_uuid: string }[],
    a_verifier: [] as { cle: string; tache_uuid: string; state: number | null }[],
  };
  for (const t of taches) {
    const lu = lectureTache(t);
    if (lu === "payee") {
      r.mellow.payees++;
      r.mellow.montant_paye = arrondi(r.mellow.montant_paye + Number(t.priceInWorkerCurrency ?? 0));
    } else if (lu === "ouverte") r.mellow.ouvertes++;
    else r.mellow.a_verifier++;
    const l = t.uuid ? parUuid.get(t.uuid) : undefined;
    if (!l) {
      r.inconnues_chez_nous.push({
        tache_uuid: t.uuid ?? null, state: t.state ?? null, payee: lu === "payee",
        montant: t.priceInWorkerCurrency ?? null, creee: t.dateCreated ?? null,
      });
      continue;
    }
    vus.add(l.tache_uuid as string);
    if (lu === "payee" && l.statut !== "payee") r.payees_chez_mellow_pas_chez_nous.push({ cle: l.cle, statut: l.statut, tache_uuid: l.tache_uuid as string });
    if (lu !== "payee" && l.statut === "payee") r.payees_chez_nous_pas_chez_mellow.push({ cle: l.cle, tache_uuid: l.tache_uuid as string, state: t.state ?? null });
    if (lu === "a_verifier" && l.statut !== "payee") r.a_verifier.push({ cle: l.cle, tache_uuid: l.tache_uuid as string, state: t.state ?? null });
  }
  for (const l of parUuid.values()) {
    if (l.statut === "payee") {
      r.nous.payees++;
      r.nous.montant_paye = arrondi(r.nous.montant_paye + Number(l.montant ?? 0));
    }
    if (!vus.has(l.tache_uuid as string)) r.absentes_chez_mellow.push({ cle: l.cle, statut: l.statut, tache_uuid: l.tache_uuid as string });
  }
  return { ...r, bloquants: r.inconnues_chez_nous.length + r.payees_chez_nous_pas_chez_mellow.length };
}

/**
 * La devise du solde de l'entreprise telle que Mellow la renvoie : celle de /customer/balance, sinon celle de la société
 * (/customer/companies) ; null si aucune n'est donnée. Les noms de champ ne sont pas documentés : plusieurs sont essayés.
 */
export function deviseSoldeLue(solde: unknown, societe: unknown): string | null {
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
  return null;
}

/** Pour l'affichage (page admin) : la devise lue, EUR par défaut (le compte de l'entreprise chez Mellow est en EUR). */
export function deviseSolde(solde: unknown, societe: unknown): string {
  return deviseSoldeLue(solde, societe) ?? "EUR";
}

export type ControleSolde =
  | {
    ok: true;
    solde: number;
    devise_solde: string | null;
    source_devise: "api" | "reglage" | "inconnue";
    devise_lignes: string;
    taux: number;
    /** Le solde compté dans la devise des lignes (prudemment) : ce qui peut partir au plus. */
    budget: number;
    total: number;
    lignes: number;
    note?: string;
  }
  | { ok: false; error: string };

const arrondi = (x: number) => Math.round(x * 100) / 100;

/**
 * 04/12 : le contrôle du solde avant de payer, sur les seules lignes qui vont partir (posteurs prêts), dans la même
 * devise. Les lignes sont en USD (workerCurrency, reglages.mellow.devise) ; le solde de l'entreprise est en EUR
 * d'après Mellow, ou renvoyé sans devise. Règle :
 * - devise du solde (lue chez Mellow, sinon reglages.mellow.devise_solde) = devise des lignes → comparaison directe ;
 * - solde en EUR, lignes en USD → solde × taux, taux = reglages.mellow.taux_usd_par_eur (entre 0,5 et 2), sinon 1
 *   (prudent : 1 € vaut au moins 1 $, le solde est sous-estimé) ;
 * - devise non renvoyée et lignes en USD → au pair (prudent que le solde soit en EUR ou en USD) ;
 * - toute autre devise → refus avec le message (rien ne part).
 */
export function controleSolde(a: {
  solde: unknown;
  societe?: unknown;
  reglage?: Record<string, unknown> | null;
  lignes: { montant: number | string; devise?: string | null }[];
}): ControleSolde {
  const devises = [...new Set(a.lignes.map((l) => String(l.devise || "USD").toUpperCase()))];
  if (devises.length > 1) return { ok: false, error: `lignes en plusieurs devises (${devises.join(", ")}) : à payer en lots séparés` };
  const dl = devises[0] ?? "USD";
  const total = arrondi(a.lignes.reduce((s, l) => s + Number(l.montant), 0));
  const brut = (a.solde as { balanceAmount?: unknown } | null)?.balanceAmount;
  const solde = typeof brut === "string" ? Number(brut) : brut;
  if (typeof solde !== "number" || !Number.isFinite(solde)) {
    return { ok: false, error: "solde illisible (balanceAmount absent) : rien n'est parti" };
  }
  const lue = deviseSoldeLue(a.solde, a.societe);
  const r = a.reglage ?? {};
  const deReglage = typeof r.devise_solde === "string" && /^[A-Za-z]{3}$/.test(r.devise_solde) ? r.devise_solde.toUpperCase() : null;
  const ds = lue ?? deReglage;
  const source: "api" | "reglage" | "inconnue" = lue ? "api" : deReglage ? "reglage" : "inconnue";
  let taux: number;
  let note: string | undefined;
  if (ds === dl) taux = 1;
  else if (ds === "EUR" && dl === "USD") {
    const t = Number(r.taux_usd_par_eur);
    taux = Number.isFinite(t) && t >= 0.5 && t <= 2 ? t : 1;
    note = taux === 1
      ? "solde en EUR, lignes en USD : 1 € compté 1 $ (prudent)"
      : `solde en EUR, lignes en USD : 1 € compté ${taux} $ (reglages.mellow.taux_usd_par_eur)`;
  } else if (ds === null && dl === "USD") {
    taux = 1;
    note = "devise du solde non renvoyée par Mellow : solde comparé au pair (prudent qu'il soit en EUR ou en USD)";
  } else {
    return {
      ok: false,
      error: `solde en ${ds ?? "devise inconnue"}, lignes en ${dl} : pas de comparaison sûre, rien n'est parti (devise du solde à vérifier chez Mellow)`,
    };
  }
  const budget = arrondi(solde * taux);
  if (budget < total) {
    return {
      ok: false,
      error: `solde insuffisant : ${solde} ${ds ?? "(devise non renvoyée)"} (≈ ${budget} ${dl}) < ${total} ${dl} pour ${a.lignes.length} ligne(s) de posteurs prêts`,
    };
  }
  return { ok: true, solde, devise_solde: ds, source_devise: source, devise_lignes: dl, taux, budget, total, lignes: a.lignes.length, ...(note ? { note } : {}) };
}

/** Ce que la paie lit de mellow_posteurs. */
export interface PosteurMellow {
  poster_id: string;
  freelancer_id: number | null;
  freelancer_uuid: string | null;
  inscrit?: boolean | null;
  profil_complet?: boolean | null;
  moyen_paiement?: boolean | null;
  blocages?: unknown;
  pret?: boolean | null;
  pret_at?: string | null;
}
export const COLONNES_POSTEUR = "poster_id, freelancer_id, freelancer_uuid, inscrit, profil_complet, moyen_paiement, blocages, pret, pret_at";

export interface LignePrete {
  ligne: LigneTache;
  posteur: PosteurMellow & { freelancer_id: number; freelancer_uuid: string };
  /** Blocages connus (contrat, NDA…) : relus chez Mellow juste avant de payer ; la ligne reste en attente s'ils tiennent. */
  bloque: boolean;
}

/**
 * 04/12 : seules les lignes des posteurs prêts partent (avec un id Mellow, inscrit, profil complet, moyen de paiement).
 * Un posteur à qui il ne manque que des blocages connus est gardé (marqué bloque) : ses blocages sont relus chez Mellow
 * juste avant de payer et la tâche n'est réglée que si Mellow n'en voit plus (sinon un blocage levé depuis ne serait
 * jamais revu). Les autres lignes restent telles quelles (statut inchangé) et partent à un passage suivant.
 * Ordre : les posteurs prêts sans blocage d'abord (ils passent avant dans le solde).
 */
export function trierLignes(lignes: LigneTache[], posteurs: Map<string, PosteurMellow>) {
  const pretes: LignePrete[] = [];
  const attente: { ligne: LigneTache; manque: string[] }[] = [];
  for (const l of lignes) {
    const m = posteurs.get(l.poster_id);
    const manque: string[] = [];
    if (!m?.freelancer_id || !m?.freelancer_uuid) manque.push("pas_sur_mellow");
    else {
      if (m.inscrit !== true) manque.push("pas_inscrit");
      // 09/12 : le profil fiscal n'est plus exigé ici : Mellow le vérifie juste avant le paiement (check-task-requirements).
      if (m.moyen_paiement !== true) manque.push("moyen_paiement");
    }
    if (!m || manque.length) {
      attente.push({ ligne: l, manque });
      continue;
    }
    const bloque = !calculerPret(m);
    pretes.push({ ligne: l, posteur: m as LignePrete["posteur"], bloque });
  }
  pretes.sort((x, y) => Number(x.bloque) - Number(y.bloque));
  return { pretes, attente };
}

/**
 * 05/12 (Max : « on paie les 2 comptes sur un seul compte Mellow ») : le profil dont le compte Mellow paie chacun des
 * posteurs donnés, pour ceux qui sont regroupés (mellow_paie_regroupee, 0977). Les autres n'y sont pas.
 */
export async function lirePayeurs(supabase: Supabase, ids: string[]): Promise<Map<string, string>> {
  const res = new Map<string, string>();
  const uniques = [...new Set(ids)];
  for (let i = 0; i < uniques.length; i += 200) {
    const { data, error } = await supabase.from("mellow_paie_regroupee").select("poster_id, payeur_id").in("poster_id", uniques.slice(i, i + 200));
    if (error) throw new Error(`mellow_paie_regroupee : ${error.message}`);
    for (const g of (data ?? []) as { poster_id: string; payeur_id: string }[]) {
      if (g.payeur_id && g.payeur_id !== g.poster_id) res.set(g.poster_id, g.payeur_id);
    }
  }
  return res;
}

/**
 * Le compte Mellow de chacun des posteurs donnés (par lots de 200) : sa ligne mellow_posteurs, ou, pour un 2e profil
 * regroupé, celle du profil qui le paie (son poster_id est alors celui du payeur : c'est elle qu'on met à jour).
 */
export async function lirePosteurs(supabase: Supabase, ids: string[]): Promise<Map<string, PosteurMellow>> {
  const res = new Map<string, PosteurMellow>();
  const uniques = [...new Set(ids)];
  const payeurs = await lirePayeurs(supabase, uniques);
  const aLire = [...new Set(uniques.map((id) => payeurs.get(id) ?? id))];
  const comptes = new Map<string, PosteurMellow>();
  for (let i = 0; i < aLire.length; i += 200) {
    const { data, error } = await supabase.from("mellow_posteurs").select(COLONNES_POSTEUR).in("poster_id", aLire.slice(i, i + 200));
    if (error) throw new Error(`mellow_posteurs : ${error.message}`);
    for (const m of (data ?? []) as PosteurMellow[]) comptes.set(m.poster_id, m);
  }
  for (const id of uniques) {
    const m = comptes.get(payeurs.get(id) ?? id);
    if (m) res.set(id, m);
  }
  return res;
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
    // 08/12 : une ligne Ruul « bonus seul » (part semaine à 0, bonus > 0) ne paie pas la semaine (même règle que
    // mellow_lot_preparer, migration 1018). Un vieux bonus de 6,50 $ rangé sur la semaine du 30/11 annulait la paie.
    const rp = await lignes(supabase.from("ruul_paiements").select("id, statut, paye_at, montant").eq("poster_id", l.poster_id).eq("semaine", l.semaine));
    const bonusSeul = new Set(rp.filter((x) => !(Number(x.montant ?? 0) > 0)).map((x) => x.id));
    if (l.source === "semaine" && rp.some((x) => (x.statut === "paye" || x.paye_at) && !bonusSeul.has(x.id))) {
      return "semaine déjà payée via Ruul";
    }
    const m = await lignes(supabase.from("mellow_taches").select("id, source, statut, ruul_paiement_id")
      .eq("poster_id", l.poster_id).eq("semaine", l.semaine).eq("statut", "payee"));
    const semainePayee = (x: Record<string, unknown>) =>
      x.source === "semaine" || (x.source === "reste_ruul" && !bonusSeul.has(x.ruul_paiement_id as string));
    if (m.some((x) => x.id !== l.id && semainePayee(x))) return "semaine déjà payée via Mellow";
  }
  return null;
}

/**
 * 08/12 : Mellow refuse un texte de tâche avec un autre signe que lettres, chiffres, espaces et
 * « - , . : ; ( ) _ " № % # @ ^ « » » (HTTP 422 sur tout le 1er lot : le tiret long « — » du titre).
 * Tirets longs, barres et apostrophes deviennent « - » ; tout autre signe est retiré.
 * 08/12 (soir) : Mellow refuse aussi le MOT « bonus » (HTTP 422 « can't contain the following words: bonus » sur
 * toutes les lignes de parrainage, clé « bonus:<id> ») : il devient « reward », partout (titre, description, attributs).
 */
export function texteMellow(s: string): string {
  return s
    .replace(/bonus(es)?/gi, "reward")
    .replace(/[\u2010-\u2015\u2212/\\|'’‘`]/g, "-")
    .replace(/[^\p{L}\p{N}\s\-,.:;()_"№%#@^«»]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function corpsTache(l: LigneTache, workerId: number, serviceId: number, maintenant = new Date()) {
  const echeance = new Date(maintenant.getTime() + 7 * 86400_000).toISOString().slice(0, 19).replace("T", " ");
  const titre = texteMellow(l.libelle?.trim() || `Vik Studios - ${l.cle}`) || "Vik Studios";
  return {
    title: titre.slice(0, 120),
    description: texteMellow(`TikTok content posting for Vik Studios (${l.cle}).`),
    categoryId: serviceId,
    attributes: [
      { id: ATTRIBUTS.quantite, value: "1 week" },
      { id: ATTRIBUTS.periode, value: texteMellow(l.cle) },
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
  opts: {
    serviceId: number;
    executer: boolean;
    /** Les lignes mellow_posteurs déjà lues (sinon relues ici). */
    posteurs?: Map<string, PosteurMellow>;
    /** Ce qui peut partir au plus, dans la devise des lignes (controleSolde) : une ligne qui dépasse reste en attente. */
    budget?: number | null;
    /**
     * 08/12 : temps de travail d'un appel (le navigateur coupe à 150 s). Passé ce temps, les lignes pas encore vues
     * sont rendues dans `restantes` : la page rappelle « payer » jusqu'à ce qu'il n'en reste plus.
     */
    limiteMs?: number;
  },
) {
  const res = {
    payees: 0, en_attente: 0, erreurs: 0, total: 0, pas_prets: 0, montant_pas_prets: 0,
    /** 08/12 : tâches déjà payées chez Mellow (à la main, ou appel coupé) : écrites payées ici, jamais repayées. */
    deja_payees: 0,
    details: [] as Record<string, unknown>[],
    /** Les clés traitées par cet appel (payées, bloquées, en erreur…) : la page ne les renvoie pas au paquet suivant. */
    vues: [] as string[],
    /** Les lignes prêtes pas encore vues, faute de temps : à reprendre au paquet suivant. */
    restantes: 0,
  };
  const debut = Date.now();
  const posteurs = opts.posteurs ?? await lirePosteurs(supabase, lignes.map((l) => l.poster_id));
  const { pretes, attente } = trierLignes(lignes, posteurs);
  // Pas prêts : rien n'est créé chez Mellow ni écrit (statut inchangé) ; la ligne partira à un passage suivant.
  for (const { ligne: l, manque } of attente) {
    res.pas_prets++;
    res.montant_pas_prets = arrondi(res.montant_pas_prets + Number(l.montant));
    res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: manque.includes("pas_sur_mellow") ? "pas_sur_mellow" : "pas_pret", manque });
  }
  let engage = 0;
  for (const { ligne: l, posteur: m, bloque } of pretes) {
    if (opts.executer && opts.limiteMs != null && Date.now() - debut > opts.limiteMs) {
      res.restantes++;
      continue;
    }
    res.vues.push(l.cle);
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
      res.details.push({
        cle: l.cle, poster_id: l.poster_id, etat: "apercu", montant: l.montant, ...(bloque ? { blocages_a_relire: true } : {}),
        ...(m.poster_id !== l.poster_id ? { compte_mellow_de: m.poster_id } : {}),
      });
      if (!bloque) res.total = arrondi(res.total + Number(l.montant));
      continue;
    }
    // Le solde ne couvre plus cette ligne : elle reste en attente (rien de créé ni d'écrit), payée au passage suivant.
    if (opts.budget != null && engage + Number(l.montant) > opts.budget + 1e-9) {
      res.en_attente++;
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "solde_insuffisant", montant: l.montant });
      continue;
    }
    let quickPayDemande = false;
    try {
      let uuid = l.tache_uuid;
      if (!uuid) {
        const r = await appelMellow<{ uuid: string }>("POST", "/customer/tasks", corpsTache(l, m.freelancer_id, opts.serviceId), coffre);
        uuid = r.uuid;
        await supabase.from("mellow_taches").update({ tache_uuid: uuid, statut: "creee", erreur: null }).eq("id", l.id);
      } else {
        // 08/12 : tâche déjà créée (clic précédent, appel coupé, paiement fait à la main chez Mellow) : son statut est
        // relu chez Mellow avant tout. Payée : écrite payée ici, jamais repayée. Ni ouverte ni payée : rien ne part.
        // Lecture impossible : erreur levée, rien ne part.
        const t = await appelMellow<TacheMellow>("GET", `/customer/tasks/${uuid}`, undefined, coffre);
        const lu = lectureTache(t);
        if (lu === "payee") {
          await supabase.from("mellow_taches")
            .update({ statut: "payee", payee_at: dateMellow(t.datePaid) ?? new Date().toISOString(), erreur: null }).eq("id", l.id);
          res.deja_payees++;
          res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "deja_payee_chez_mellow", tache_uuid: uuid });
          continue;
        }
        if (lu === "a_verifier") {
          res.en_attente++;
          res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "a_verifier_chez_mellow", tache_uuid: uuid, state: t?.state ?? null });
          continue;
        }
      }
      const blocages = await appelMellow<unknown[] | null>(
        "GET", `/customer/freelancers/check-task-requirements?taskUuid=${uuid}&freelancerUuid=${m.freelancer_uuid}`, undefined, coffre);
      if (Array.isArray(blocages) && blocages.length) {
        await supabase.from("mellow_posteurs").update({ blocages, pret: false }).eq("poster_id", m.poster_id);
        m.blocages = blocages;
        res.en_attente++;
        res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "bloque", blocages });
        continue;
      }
      // Mellow ne voit plus de blocage : les anciens sont effacés tout de suite (quel que soit pret_at).
      if (bloque || (Array.isArray(m.blocages) && m.blocages.length)) {
        await supabase.from("mellow_posteurs").update({ blocages: null, pret: true }).eq("poster_id", m.poster_id);
        m.blocages = null;
      }
      // 08/12 : jamais deux quick-pay. Un quick-pay déjà demandé sans « payée » écrite (appel coupé entre les deux) n'est
      // jamais relancé : la ligne est signalée, à vérifier chez Mellow à la main.
      if (l.quick_pay_at) {
        res.en_attente++;
        res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "a_verifier_chez_mellow", tache_uuid: uuid });
        continue;
      }
      await supabase.from("mellow_taches").update({ quick_pay_at: new Date().toISOString() }).eq("id", l.id);
      engage += Number(l.montant);
      quickPayDemande = true;
      await appelMellow("POST", "/customer/tasks/quick-pay", { uuid }, coffre);
      const maintenant = new Date().toISOString();
      await supabase.from("mellow_taches").update({ statut: "payee", payee_at: maintenant, erreur: null }).eq("id", l.id);
      // Payé : plus aucun blocage, prêt ; pret_at garde la première fois.
      await supabase.from("mellow_posteurs").update({ blocages: null, pret: true }).eq("poster_id", m.poster_id);
      await supabase.from("mellow_posteurs").update({ pret_at: maintenant }).eq("poster_id", m.poster_id).is("pret_at", null);
      res.payees++;
      res.total = arrondi(res.total + Number(l.montant));
    } catch (e) {
      const m2 = e instanceof Error ? e.message : String(e);
      // Mellow a répondu au quick-pay par une erreur HTTP : rien n'est parti, la ligne pourra repartir. Sans réponse
      // (réseau, coupure), quick_pay_at reste : la ligne ne repart plus seule (à vérifier chez Mellow).
      const refuse = quickPayDemande && e instanceof ErreurMellow && e.statut != null && e.statut >= 400 && e.statut < 500;
      await supabase.from("mellow_taches").update({ erreur: m2.slice(0, 500), ...(refuse ? { quick_pay_at: null } : {}) })
        .eq("id", l.id);
      res.erreurs++;
      res.details.push({ cle: l.cle, poster_id: l.poster_id, etat: "erreur", erreur: m2.slice(0, 200) });
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return res;
}
