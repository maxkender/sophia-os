/**
 * Prompt 14, point 3 : payer depuis la liste de paie. Ce qui ne dépend ni du
 * réseau ni de la base : lire les milestones d'un contrat, décider ce qu'on
 * approuve et ce qu'on finance pour une ligne, et refuser au moindre doute.
 *
 * Règles (prompt 14) :
 * - approuver la 1re milestone financée et non payée (F1, 28 oct.), avec le
 *   montant de la liste (moins, avec la raison, si retenue) ;
 * - financer la semaine suivante : la milestone « Week NN » si elle existe
 *   (les HMs en créent 4 à l'embauche), sinon la créer ; jamais de doublon ;
 *   Double : « Week NN (2 acc) » au tarif × 2 ;
 * - Kill : approuver, ne rien financer, fermer le contrat à la main ;
 *   Annuler : rien, rembourser à la main ; Rien à payer : rien ;
 * - refuser : montant au-dessus du plafond, milestone au montant inattendu,
 *   deux milestones possibles, déjà payée à la main.
 */
import { ajouterJours, semaineIso } from "./ckd.ts";
import { ETATS_FINANCES } from "./upwork.ts";

export interface JalonUpwork {
  id: string;
  nom: string;
  etat: string;
  sequence: number;
  /** En dollars. */
  depot: number | null;
  paye: number | null;
  /** dueDateTime (ISO), si Upwork le donne. */
  echeance?: string | null;
  /**
   * 0515 : la semaine (numéro ISO) pour laquelle ce milestone compte, quand
   * elle diffère de son nom (payé ou financé à la main sous le nom d'une autre
   * semaine). Absent : la semaine de son nom.
   */
  semaine?: number | null;
}

/** Un montant Upwork : displayValue en dollars, sinon rawValue en centimes (vérifié le 28/10). */
// deno-lint-ignore no-explicit-any
export function dollarsUpwork(m: any): number | null {
  if (m?.displayValue !== undefined && m?.displayValue !== null) {
    const n = Number(String(m.displayValue).replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  if (m?.rawValue !== undefined && m?.rawValue !== null) {
    const n = Number(m.rawValue) / 100;
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Les milestones d'un contrat (contractDetails → terms.fixedPriceTerms.milestones), par ordre. */
// deno-lint-ignore no-explicit-any
export function lireJalonsContrat(contractDetails: any): JalonUpwork[] {
  // deno-lint-ignore no-explicit-any
  // Une liste (vu le 28/10) ; un objet seul est lu aussi, au lieu de planter.
  const termes = contractDetails?.terms?.fixedPriceTerms;
  // deno-lint-ignore no-explicit-any
  const brut: any[] = (Array.isArray(termes) ? termes : termes ? [termes] : []).flatMap((t: any) => t?.milestones ?? []);
  return brut
    .filter((m) => m?.id)
    .map((m) => ({
      id: String(m.id),
      nom: String(m.description ?? "").trim(),
      etat: String(m.state ?? ""),
      sequence: Number(m.sequenceId ?? 0),
      depot: dollarsUpwork(m.depositAmount),
      paye: dollarsUpwork(m.paid),
      echeance: m.dueDateTime ? String(m.dueDateTime) : null,
    }))
    .sort((a, b) => a.sequence - b.sequence);
}

/** En cents, comme l'API les attend (« 1000 » = 10 $). */
export function centimes(dollars: number): string {
  return String(Math.round(dollars * 100));
}

const arrondi = (n: number) => Math.round(n * 100) / 100;

/**
 * 21/11 (Max) : le nom standard d'un milestone : « Week 48 · 23/11–29/11 · 2 accounts ». Une semaine de paie = lundi →
 * dimanche ; le nombre de comptes payés cette semaine-là.
 */
export function nomJalonSemaine(lundi: string, comptes: number): string {
  const jj = (d: Date) => `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  const l = new Date(`${lundi}T12:00:00Z`);
  const dim = new Date(l.getTime() + 6 * 86_400_000);
  const n = Math.max(1, Math.round(comptes));
  return `Week ${semaineIso(lundi)} · ${jj(l)}–${jj(dim)} · ${n} account${n > 1 ? "s" : ""}`;
}

/**
 * 09/12 (Max, Calyra sur MK) : les jours entre la fin du forfait mensuel et le 1er lundi payé
 * par l'OS : « Days 06–13/12 » (« Days 28/11–06/12 » sur deux mois), payé avec la 1re semaine.
 */
export function nomJalonJours(debut: string, fin: string): string {
  const [, m1, j1] = debut.split("-");
  const [, m2, j2] = fin.split("-");
  return m1 === m2 ? `Days ${j1}–${j2}/${m2}` : `Days ${j1}/${m1}–${j2}/${m2}`;
}

/**
 * 09/12 (soir) : la période d'un milestone « Days DD–DD/MM » (ou « Days DD/MM–DD/MM ») lue dans son nom, en dates
 * AAAA-MM-JJ ; l'année est celle qui place la fin à moins de six mois de `ref` (AAAA-MM-JJ). Illisible : null.
 */
export function periodeJalonJours(nom: string | null | undefined, ref: string): { debut: string; fin: string } | null {
  const m = String(nom ?? "").trim().match(/^days\s+(\d{1,2})(?:\/(\d{1,2}))?\s*[–-]\s*(\d{1,2})\/(\d{1,2})\b/i);
  if (!m) return null;
  const [j1, m1, j2, m2] = [Number(m[1]), Number(m[2] ?? m[4]), Number(m[3]), Number(m[4])];
  if (![j1, m1, j2, m2].every((x) => Number.isInteger(x) && x > 0) || m1 > 12 || m2 > 12 || j1 > 31 || j2 > 31) return null;
  const r = new Date(`${ref}T12:00:00Z`);
  if (Number.isNaN(r.getTime())) return null;
  const date = (a: number, mo: number, j: number) => {
    const d = new Date(Date.UTC(a, mo - 1, j, 12));
    return d.getUTCMonth() === mo - 1 && d.getUTCDate() === j ? d : null;
  };
  let an = r.getUTCFullYear();
  let fin = date(an, m2, j2);
  if (!fin) return null;
  const six = 183 * 86_400_000;
  if (fin.getTime() - r.getTime() > six) fin = date(--an, m2, j2);
  else if (r.getTime() - fin.getTime() > six) fin = date(++an, m2, j2);
  if (!fin) return null;
  const debut = date(m1 > m2 ? an - 1 : an, m1, j1);
  if (!debut || debut.getTime() > fin.getTime()) return null;
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { debut: iso(debut), fin: iso(fin) };
}

/** Un milestone « Days … » (jours au prorata) : jamais pris pour celui d'une semaine. */
export function estJalonJours(nom: string | null | undefined): boolean {
  return /^days\s+\d/i.test(String(nom ?? "").trim());
}

/** Le milestone « complément 2e compte » d'une semaine déjà financée au tarif d'un compte. */
export function nomJalonComplement(lundi: string): string {
  return `${nomJalonSemaine(lundi, 2).replace(/ · 2 accounts$/, "")} · 2nd account top-up`;
}

/** « Week 45 », « Week 45 (2 acc) », « week45 » : le numéro de semaine du nom, ou null. */
export function semaineDuNom(nom: string): number | null {
  const m = nom.match(/week\s*(\d{1,2})\b/i);
  return m ? Number(m[1]) : null;
}

/** 0515 : la semaine d'un milestone : celle fixée à la main (paie_jalons_semaine), sinon celle de son nom. */
export function semaineDe(j: Pick<JalonUpwork, "nom" | "semaine">): number | null {
  return j.semaine !== undefined && j.semaine !== null ? j.semaine : semaineDuNom(j.nom);
}

/** 0515 : applique les semaines fixées à la main (jalon_id → lundi de la semaine comptée). */
export function avecSemainesFixees(jalons: JalonUpwork[], fixees: ReadonlyMap<string, string>): JalonUpwork[] {
  if (fixees.size === 0) return jalons;
  return jalons.map((j) => (fixees.has(j.id) ? { ...j, semaine: semaineIso(fixees.get(j.id)!) } : j));
}

export interface ReglagesPaieApi {
  mode: "off" | "test" | "on";
  contrats_test: string[];
  /** AAAA-MM-JJ : pas de paiement « test » avant ce jour, ni « on » avant tous_des. */
  test_des: string;
  tous_des: string;
  plafond_ligne: number;
  plafond_jour: number;
}

// deno-lint-ignore no-explicit-any
export function lireReglagesPaieApi(v: Record<string, any>): ReglagesPaieApi {
  const api = v.paie_api && typeof v.paie_api === "object" ? v.paie_api : {};
  const mode = api.mode === "test" || api.mode === "on" ? api.mode : "off";
  const nombre = (x: unknown, d: number) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : d);
  return {
    mode,
    contrats_test: Array.isArray(api.contrats_test) ? api.contrats_test.map((c: unknown) => String(c).trim()).filter(Boolean) : [],
    test_des: typeof api.test_des === "string" ? api.test_des : "2026-11-02",
    tous_des: typeof api.tous_des === "string" ? api.tous_des : "2026-11-09",
    plafond_ligne: nombre(v.paie_plafond_ligne, 30),
    plafond_jour: nombre(v.paie_plafond_jour, 5000),
  };
}

/** Le paiement par l'API est-il ouvert pour ce contrat aujourd'hui ? null : oui ; sinon la raison. */
export function refusMode(r: ReglagesPaieApi, contratId: string, aujourdhui: string): string | null {
  if (r.mode === "off") return "paiement par l'API désactivé (Payroll → Réglages)";
  if (r.mode === "test") {
    if (aujourdhui < r.test_des) return `mode test : pas avant le ${r.test_des}`;
    if (!r.contrats_test.includes(contratId)) return "mode test : ce contrat n'est pas dans la liste de test";
    return null;
  }
  if (aujourdhui < r.tous_des) return `pas avant le ${r.tous_des}`;
  return null;
}

/** Une ligne de la liste de paie, telle que paie_liste_v2 la rend, plus son contrat. */
export interface LignePaieApi {
  id: string | null;
  poster_id: string;
  poster_nom: string | null;
  action: string;
  faits: number;
  tarif: number | null;
  montant: number;
  montant_calcule: number;
  retenue: number;
  raison_correction: string | null;
  exclu: boolean;
  paye_at: string | null;
  semaine_suivante_faite_at: string | null;
  suivante_action: string | null;
  suivante_comptes: number | null;
  suivante_montant: number | null;
  contrat_id: string | null;
  /** Comptes payés cette semaine (Double : 2). */
  nb_comptes?: number;
  /** Profil hors Upwork (pas de contrat, comptes en France) : jamais payé par l'API. */
  hors_upwork?: boolean;
  /**
   * 19/11 (Max) : cohorte décalée (paie_decalages). Ses milestones portent le nom de la semaine prévue :
   * la financée de la semaine d'avant (`ecart` semaines plus tôt), sinon la première active, compte pour
   * la semaine due. On ne bloque plus un paiement à cause du nom de la semaine.
   */
  decalage?: { ecart: number } | null;
  /** 09/12 (Calyra sur MK) : les jours au prorata à payer avec cette semaine (milestone « Days … »). */
  jours?: { nom: string; montant: number } | null;
}

/**
 * L'écart entre les comptes actifs du posteur et ceux couverts par la milestone
 * financée de la semaine (« Week 44 » à 14 $ pour 2 comptes à 14 $) : affiché
 * dans la simulation, rien n'est changé. null : pas d'écart, ou rien à comparer.
 */
export function ecartComptes(
  tarif: number | null,
  comptesActifs: number,
  jalons: JalonUpwork[],
  semaine: string,
): { comptes_actifs: number; comptes_finances: number; milestone: string; depot: number } | null {
  const w = semaineIso(semaine);
  const a = jalons.find((j) => ETATS_FINANCES.includes(j.etat) && semaineDe(j) === w);
  if (!a || a.depot === null || comptesActifs < 2) return null;
  const duNom = Number(a.nom.match(/(\d+)\s*acc/i)?.[1] ?? 0);
  const finances = duNom >= 1 ? duNom : tarif && tarif > 0 ? Math.max(1, Math.round(a.depot / tarif)) : 1;
  return finances < comptesActifs ? { comptes_actifs: comptesActifs, comptes_finances: finances, milestone: a.nom, depot: a.depot } : null;
}

export const RAISON_HORS_UPWORK = "hors Upwork : pas de contrat Upwork, jamais payé par l'API";

/** Hors Upwork : aucun contrat Upwork et tous ses comptes en France (les profils français de l'équipe). */
export function estHorsUpwork(contratId: string | null, paysComptes: (string | null)[]): boolean {
  return !contratId && paysComptes.length > 0 && paysComptes.every((p) => (p ?? "").toUpperCase() === "FR");
}

export interface PlanPaiement {
  /**
   * pret : approuver (et financer) ; rien : rien à faire ; lien : à faire à la
   * main sur Upwork (fermer, rembourser) ; deja_payee : payée à la main ;
   * refuse : à vérifier, rien ne part ; renommer (prompt 26) : 0 post et gardé,
   * la milestone financée de la semaine passe à la semaine suivante.
   */
  statut: "pret" | "rien" | "lien" | "deja_payee" | "refuse" | "renommer";
  raison: string | null;
  approuver: { jalon_id: string; nom: string; montant: number; depot: number; sous_paiement: string | null } | null;
  financer: { mode: "existant" | "creer"; jalon_id: string | null; nom: string; montant: number; editer: boolean } | null;
  lien: "fermer" | "rembourser" | null;
  /**
   * Prompt 21, B9 : 1re semaine du 2e compte d'un Double. La milestone de la
   * semaine a été financée pour un compte ; le reste est payé par une
   * milestone de complément, créée, financée puis approuvée.
   */
  complement?: { nom: string; montant: number } | null;
  /**
   * 09/12 (Calyra sur MK) : les jours au prorata entre la fin du mensuel et la 1re semaine,
   * payés avec elle : milestone « Days … » créé, financé à la main, puis approuvé (comme B9).
   */
  jours?: { nom: string; montant: number } | null;
  /** Le montant engagé (approbation + financement), compté dans le plafond du jour. */
  total: number;
  /** Déjà payée à la main : le montant trouvé sur Upwork. */
  montant_trouve: number | null;
  /** Prompt 26 : 0 post, gardé le samedi : « Week 44 » devient « Week 45 » (rien n'est payé ni financé). */
  renommer?: { jalon_id: string; de: string; vers: string } | null;
}

const FINANCER_ACTIONS = ["financer", "financer_normal", "financer_double"];

const vide = (statut: PlanPaiement["statut"], raison: string | null, extra: Partial<PlanPaiement> = {}): PlanPaiement => ({
  statut, raison, approuver: null, financer: null, lien: null, total: 0, montant_trouve: null, ...extra,
});

/** Payée : par nous, par Upwork (libérée seule après 14 jours) ou par le système (prompt 21, B7). */
export const PAYEES = ["Paid", "PaidByUpwork", "PaidBySystem"];

/** 23/11 : « Week s » est-elle après la semaine w (passage d'année compris) ? null (sans numéro) : non. */
export function semaineAVenir(s: number | null, w: number): boolean {
  if (s === null) return false;
  const d = ((s - w) % 53 + 53) % 53;
  return d > 0 && d < 27;
}

/**
 * Le plan d'une ligne. `semaine` : le lundi de la semaine payée. Au moindre
 * doute, « refuse » avec la raison : rien ne part pour cette ligne.
 */
export function planPaiement(l: LignePaieApi, jalons: JalonUpwork[], semaine: string, r: ReglagesPaieApi): PlanPaiement {
  const w = semaineIso(semaine);
  const n = semaineIso(ajouterJours(semaine, 7));
  if (l.exclu) return vide("rien", "retirée de la liste");
  if (l.paye_at) return vide("rien", "déjà cochée « Payé »");
  if (l.hors_upwork) return vide("rien", RAISON_HORS_UPWORK);
  if (l.faits > 0 && l.tarif === null) return vide("refuse", "tarif manquant : à vérifier");
  if (l.action === "rien") return l.suivante_action === "renommer" ? planRenommer(jalons, w, n) : vide("rien", "rien à payer");
  // Prompt 26 : « Kill & don't pay » : rien n'est approuvé, le contrat est fermé lundi (arrêt complet).
  if (l.action === "kill_sans_paie") {
    return vide("rien", "Kill & don't pay : rien n'est approuvé ; le contrat est fermé lundi (Upwork demande le remboursement de la milestone financée)");
  }
  if (l.action === "annuler") return vide("lien", "à rembourser sur Upwork", { lien: "rembourser" });
  // Prompt 21, S (0415) : tarif du contrat impossible à déduire, ou contrat Legacy (payé à la fin de sa période).
  if (l.action === "a_verifier") return vide("refuse", "tarif du contrat à vérifier (Payroll → Contract rate)");
  if (l.action === "legacy") return vide("rien", "contrat Legacy : payé à la fin de sa période");
  if (!["payer", "payer_moins", "modifier", "kill"].includes(l.action)) return vide("refuse", `action « ${l.action} » inconnue`);
  if (!l.contrat_id) return vide("refuse", "contrat Upwork non relié");
  if (l.montant <= 0) return vide("rien", "montant nul");

  // 09/12 : un milestone « Days … » (Calyra sur MK) n'est jamais celui d'une semaine : il part à part (avecJours).
  const finances = jalons.filter((j) => ETATS_FINANCES.includes(j.etat) && !estJalonJours(j.nom));
  if (finances.length === 0) {
    const payee = [...jalons].reverse().find((j) => PAYEES.includes(j.etat) && semaineDe(j) === w);
    if (payee) {
      return vide("deja_payee", `${payee.nom} déjà payée sur Upwork`, { montant_trouve: payee.paye ?? payee.depot });
    }
    return vide("refuse", "aucune milestone financée sur Upwork");
  }
  // Prompt 26 : la milestone de LA semaine payée (« Week 44 »), ou la seule financée sans numéro.
  // Financée pour une autre semaine, ou deux possibles : Needs you, rien ne part.
  const deLaSemaine = finances.filter((x) => semaineDe(x) === w);
  const sansNumero = finances.filter((x) => semaineDe(x) === null);
  if (deLaSemaine.length > 1) return vide("refuse", `${deLaSemaine.length} milestones « Week ${w} » financées : laquelle approuver ? à vérifier`);
  let a: JalonUpwork | null = deLaSemaine[0] ?? (sansNumero.length === 1 ? sansNumero[0] : null);
  // La milestone de la semaine est déjà payée (à la main) : jamais repayée.
  const payeeDeLaSemaine = jalons.find((j) => PAYEES.includes(j.etat) && semaineDe(j) === w);
  if (!a && payeeDeLaSemaine) {
    return vide("deja_payee", `${payeeDeLaSemaine.nom} déjà payée sur Upwork`, { montant_trouve: payeeDeLaSemaine.paye ?? payeeDeLaSemaine.depot });
  }
  if (!a && l.decalage && l.decalage.ecart > 0) a = jalonDecale(finances, w, l.decalage.ecart);
  // 23/11 (Max, point 7) : le SEUL jalon financé non libéré du contrat, au montant dû, est pris pour la semaine due,
  // quel que soit son nom (« Week 46 » financé pour la semaine 47, etc.).
  // Jamais un jalon nommé pour une semaine à venir.
  if (!a && finances.length === 1 && finances[0].depot !== null && !semaineAVenir(semaineDe(finances[0]), w) &&
      Math.abs(finances[0].depot - arrondi(l.montant_calcule + l.retenue)) < 0.009) a = finances[0];
  if (!a) {
    return sansNumero.length > 1
      ? vide("refuse", `${sansNumero.length} milestones financées sans numéro de semaine : laquelle approuver ? à vérifier`)
      : vide("refuse", `milestone financée pour une autre semaine (${finances.map((x) => x.nom || x.id).join(", ")}), attendu Week ${w}`);
  }
  // La semaine suivante peut déjà être financée ; toute autre milestone financée : à vérifier.
  const suivanteFinancee = finances.filter((x) => x !== a && semaineDe(x) === n);
  const autres = finances.filter((x) => x !== a && semaineDe(x) !== n);
  if (autres.length > 0 || suivanteFinancee.length > 1) {
    return vide("refuse", `${finances.length} milestones financées et non payées (${finances.map((x) => x.nom || x.id).join(", ")}) : laquelle approuver ? à vérifier`);
  }
  if (a.depot === null) return vide("refuse", `${a.nom || "milestone"} : montant illisible`);
  const attendu = arrondi(l.montant_calcule + l.retenue);
  // B9 : le 2e compte d'un Double a commencé cette semaine, la milestone n'était
  // financée que pour un compte. Le reste (au plus un tarif) part
  // dans une milestone de complément, jamais plus que le calcul de l'OS.
  const reste = arrondi(attendu - a.depot);
  const complement = reste > 0.009 && (l.nb_comptes ?? 1) >= 2 && l.tarif !== null && reste <= l.tarif + 0.009 &&
      Math.abs(l.montant - attendu) < 0.009
    ? { nom: nomJalonComplement(semaine), montant: reste }
    : null;
  // 0453 : plus de +1 $ en 1re semaine. Transition : une milestone déjà financée au tarif + 1 $
  // (offre acceptée avant la suppression) est payée en entier, sans rien réclamer.
  const transition = !complement && l.retenue === 0 && Math.abs(a.depot - attendu - 1) < 0.009;
  if (!complement && !transition && Math.abs(a.depot - attendu) > 0.009) {
    return vide("refuse", `${a.nom || "milestone"} vaut ${a.depot} $, attendu ${attendu} $ : à vérifier`);
  }
  if (!complement && !transition && l.montant > a.depot + 0.009) return vide("refuse", `montant ${l.montant} $ au-dessus de la milestone (${a.depot} $)`);
  if (l.montant > r.plafond_ligne) return vide("refuse", `montant ${l.montant} $ au-dessus du plafond par ligne (${r.plafond_ligne} $)`);
  const sous = !complement && !transition && l.montant < a.depot - 0.009
    ? (l.raison_correction?.trim() || `Missed posts: ${arrondi(a.depot - l.montant)} $ deducted`)
    : null;
  const approuver = {
    jalon_id: a.id, nom: a.nom, montant: complement || transition ? a.depot : arrondi(l.montant), depot: a.depot, sous_paiement: sous,
  };

  if (l.action === "kill") {
    return {
      ...vide("pret", null), approuver, complement, lien: "fermer",
      total: arrondi(approuver.montant + (complement?.montant ?? 0)),
    };
  }

  let financer: PlanPaiement["financer"] = null;
  // Week n déjà financée (par la HM, ou un passage précédent) : au bon montant, rien à refaire.
  if (suivanteFinancee.length === 1 && FINANCER_ACTIONS.includes(l.suivante_action ?? "")) {
    const deja = suivanteFinancee[0];
    if (l.suivante_montant !== null && deja.depot !== null && Math.abs(deja.depot - l.suivante_montant) > 0.009) {
      // 21/11 (Max) : doublement accepté après le financement (au tarif d'un compte) : on ne bloque jamais la paie.
      // Upwork ne modifie pas un milestone financé ; la différence (au plus un tarif) part le lundi suivant, au
      // paiement de cette semaine, dans le milestone « complément 2e compte » (B9).
      const manque = arrondi(l.suivante_montant - deja.depot);
      if (l.suivante_action === "financer_double" && manque > 0 && l.tarif !== null && manque <= l.tarif + 0.009) {
        return { ...vide("pret", null), approuver, complement, financer: null, total: arrondi(approuver.montant + (complement?.montant ?? 0)) };
      }
      return vide("refuse", `${deja.nom} déjà financée à ${deja.depot} $, attendu ${l.suivante_montant} $ : à vérifier`);
    }
    return { ...vide("pret", null), approuver, complement, financer: null, total: arrondi(approuver.montant + (complement?.montant ?? 0)) };
  }
  switch (l.suivante_action) {
    case "financer":
    case "financer_normal":
    case "financer_double": {
      const double = l.suivante_action === "financer_double";
      const montant = l.suivante_montant;
      if (montant === null || !(montant > 0)) return vide("refuse", `Week ${n} : tarif manquant, à vérifier`);
      if (montant > r.plafond_ligne) {
        return vide("refuse", `Week ${n} : ${montant} $ au-dessus du plafond par ligne (${r.plafond_ligne} $)`);
      }
      const nom = nomJalonSemaine(ajouterJours(semaine, 7), double ? (l.suivante_comptes ?? 2) : 1);
      const candidates = jalons.filter((j) => j.etat === "NotFunded" && j.sequence > a.sequence && semaineDe(j) === n);
      if (candidates.length > 1) return vide("refuse", `${candidates.length} milestones « Week ${n} » non financées : à vérifier`);
      const existante = candidates[0];
      financer = existante
        ? {
          mode: "existant",
          jalon_id: existante.id,
          nom,
          montant: arrondi(montant),
          editer: existante.depot === null || Math.abs(existante.depot - montant) > 0.009 || existante.nom !== nom,
        }
        : { mode: "creer", jalon_id: null, nom, montant: arrondi(montant), editer: false };
      break;
    }
    case "a_voir":
      return vide("refuse", `Week ${n} : à vérifier avant de financer`);
    default:
      // deja_financee, ne_pas_financer, ou rien : on n'en crée pas.
      financer = null;
  }
  return {
    ...vide("pret", null),
    approuver,
    complement,
    financer,
    total: arrondi(approuver.montant + (complement?.montant ?? 0) + (financer?.montant ?? 0)),
  };
}


/**
 * 09/12 (Calyra sur MK) : les jours au prorata partent avec la semaine, seulement si elle part
 * (plan « pret ») ; au-dessus du plafond par ligne : à vérifier, rien ne part.
 */
export function avecJours(plan: PlanPaiement, jours: LignePaieApi["jours"], r: Pick<ReglagesPaieApi, "plafond_ligne">): PlanPaiement {
  if (!jours || !(jours.montant > 0) || plan.statut !== "pret") return plan;
  const montant = arrondi(jours.montant);
  if (montant > r.plafond_ligne) return vide("refuse", `${jours.nom} : ${montant} $ au-dessus du plafond par ligne (${r.plafond_ligne} $)`);
  return { ...plan, jours: { nom: jours.nom, montant }, total: arrondi(plan.total + montant) };
}

/**
 * Prompt 26 : 0 post dans la semaine, gardé le samedi. Rien n'est payé ni
 * financé : la milestone financée « Week w » sert la semaine suivante, elle
 * devient « Week n » (le reste du nom gardé, « (2 acc) » compris).
 */
/**
 * 19/11 (Max) : cohorte décalée : la milestone financée de la semaine d'avant (nom « Week w-ecart »), sinon la
 * première active (par ordre de création) dont le nom n'est pas une semaine à venir. null : aucune.
 */
export function jalonDecale(finances: JalonUpwork[], w: number, ecart: number): JalonUpwork | null {
  const avant = finances.filter((x) => semaineDe(x) === w - ecart);
  if (avant.length === 1) return avant[0];
  if (avant.length > 1) return null;
  return [...finances].sort((x, y) => x.sequence - y.sequence).find((x) => (semaineDe(x) ?? 0) < w) ?? null;
}

export function planRenommer(jalons: JalonUpwork[], w: number, n: number): PlanPaiement {
  const finances = jalons.filter((j) => ETATS_FINANCES.includes(j.etat));
  const cible = finances.filter((j) => semaineDe(j) === w);
  if (cible.length === 1) {
    const c = cible[0];
    return { ...vide("renommer", null), renommer: { jalon_id: c.id, de: c.nom, vers: c.nom.replace(/week\s*\d{1,2}/i, `Week ${n}`) } };
  }
  if (cible.length > 1) return vide("refuse", `0 post : ${cible.length} milestones « Week ${w} » financées, laquelle renommer ? à vérifier`);
  if (finances.some((j) => semaineDe(j) === n)) return vide("rien", `0 post : Week ${n} déjà financée, rien à renommer`);
  if (finances.length === 0) return vide("rien", "0 post : aucune milestone financée, rien à renommer");
  return vide("refuse", `0 post : milestone financée « ${finances.map((j) => j.nom || j.id).join(", ")} » à renommer en Week ${n} à la main`);
}

/**
 * 19/11 (Max) : cohorte décalée de `ecart` semaines (paie_decalages, statut « prevu ») : ce qu'il faut faire de ses
 * milestones à partir de la semaine prévue (`depuis`). Pas financées : renommées (« Week 46 » → « Week 47 »), de la
 * plus lointaine à la plus proche pour ne jamais créer deux fois le même nom. Financées ou payées (Upwork refuse de
 * les renommer) : comptées pour leur nouvelle semaine (paie_jalons_semaine). `lundiDe` : le lundi d'un numéro ISO.
 */
export function planDecalage(
  jalons: JalonUpwork[],
  depuis: number,
  ecart: number,
  lundiDe: (n: number) => string,
): { renommer: { jalon_id: string; de: string; vers: string }[]; compter: { jalon_id: string; nom: string; semaine: string }[] } {
  const renommer: { jalon_id: string; de: string; vers: string; n: number }[] = [];
  const compter: { jalon_id: string; nom: string; semaine: string }[] = [];
  if (!(ecart > 0)) return { renommer: [], compter: [] };
  for (const j of jalons) {
    if (j.semaine !== undefined && j.semaine !== null) continue;
    const n = semaineDuNom(j.nom);
    if (n === null || n < depuis) continue;
    if (j.etat === "NotFunded") renommer.push({ jalon_id: j.id, de: j.nom, vers: j.nom.replace(/week\s*\d{1,2}/i, `Week ${n + ecart}`), n });
    else compter.push({ jalon_id: j.id, nom: j.nom, semaine: lundiDe(n + ecart) });
  }
  renommer.sort((a, b) => b.n - a.n);
  return { renommer: renommer.map(({ n: _n, ...r }) => r), compter };
}
