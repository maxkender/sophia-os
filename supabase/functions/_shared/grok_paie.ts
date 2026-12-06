/**
 * 05/12 (Max) : l'escalade paie vers Grok dans le salon Slack privé #grok-paie. Pour une demande du support classée
 * paiement que le bot n'a pas pu régler seul, un message structuré : le posteur (prénom + initiale, id), la semaine,
 * le montant attendu, ce que l'OS voit (paie, Mellow, Ruul, contrat Upwork, milestones) et TOUJOURS une ou deux
 * solutions proposées. Une fois par demande. Derrière le réglage support_grok_paie (éteint par défaut).
 * La partie sans réseau ni base (testée dans grok_paie_test.ts). Rien ici ne paie ni n'écrit à un posteur.
 */

/** Le salon privé #grok-paie (créé par Max pour Grok, paie). */
export const CANAL_GROK_PAIE = "C0CNX7P1E1H";

export interface ReglageGrokPaie {
  actif: boolean;
  canal: string;
  maxParPassage: number;
  /** Rien de plus ancien que cette date (ISO) ; absent : 48 h. */
  depuis: string | null;
}

export function lireReglageGrokPaie(v: unknown): ReglageGrokPaie {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const n = Number(r.max_par_passage);
  return {
    actif: r.mode === "on",
    canal: typeof r.canal === "string" && /^[CG][A-Z0-9]{6,}$/.test(r.canal) ? r.canal : CANAL_GROK_PAIE,
    maxParPassage: Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 20) : 5,
    depuis: typeof r.depuis === "string" && !Number.isNaN(Date.parse(r.depuis)) ? r.depuis : null,
  };
}

/** La date en dessous de laquelle rien n'est envoyé : max(depuis, maintenant − 48 h). */
export function seuilGrok(r: ReglageGrokPaie, maintenant = new Date()): string {
  const h48 = maintenant.getTime() - 48 * 3600_000;
  return new Date(r.depuis ? Math.max(Date.parse(r.depuis), h48) : h48).toISOString();
}

/** Une demande « paiement » que le bot n'a pas réglée seul : catégorie paie / paiement (ou risque paiement), niveau adrien ou max, ouverte. */
export function estPaieNonReglee(d: { categorie: string | null; risque?: string[] | null; niveau: string | null; statut: string | null }): boolean {
  const paie = d.categorie === "paie" || d.categorie === "paiement" || (d.risque ?? []).includes("paiement");
  return paie && (d.niveau === "adrien" || d.niveau === "max") && d.statut === "ouvert";
}

/** Jamais le nom complet : le prénom et l'initiale du nom (« Alex D. »). */
export function nomCourt(prenom: string | null | undefined, nom: string | null | undefined): string {
  const p = String(prenom ?? "").trim().split(/\s+/)[0] ?? "";
  const n = String(nom ?? "").trim().replace(/^[-–]+$/, "");
  const initiale = n ? `${n[0].toUpperCase()}.` : "";
  return [p ? p[0].toUpperCase() + p.slice(1) : "?", initiale].filter(Boolean).join(" ");
}

type Ligne = Record<string, unknown>;
const liste = (x: unknown): Ligne[] => (Array.isArray(x) ? x.filter((e) => e && typeof e === "object") as Ligne[] : []);
const jour = (x: unknown) => (typeof x === "string" && x ? x.slice(0, 10) : null);
const usd = (x: unknown) => (x == null || x === "" || Number.isNaN(Number(x)) ? "?" : `${Number(x)} $`);

export interface DonneesPaie {
  canal_paie: string | null;
  contrat_upwork: string | null;
  /** support_contexte + support_contexte_paie, fusionnés. */
  contexte: Record<string, unknown>;
}

/** La semaine en cause et le montant attendu : la plus récente pas encore payée (paie, Ruul, Mellow), sinon la dernière. */
export function semaineAttendue(d: DonneesPaie): { semaine: string | null; montant: string; payee: string | null } {
  const c = d.contexte;
  const sources: { semaine: unknown; montant: unknown; paye: unknown }[] = [
    ...liste(c.paie_semaines).map((l) => ({ semaine: l.semaine, montant: l.montant, paye: l.paye_at })),
    ...liste(c.ruul_lignes).map((l) => ({ semaine: l.semaine, montant: l.montant, paye: l.paye_at })),
    ...liste(c.mellow_taches).map((l) => ({ semaine: l.semaine, montant: l.montant, paye: l.payee_at })),
  ].filter((l) => jour(l.semaine));
  sources.sort((a, b) => String(b.semaine).localeCompare(String(a.semaine)));
  const due = sources.find((l) => !l.paye) ?? sources[0];
  if (!due) return { semaine: null, montant: "?", payee: null };
  return { semaine: jour(due.semaine), montant: usd(due.montant), payee: jour(due.paye) };
}

/** Ce que l'OS voit, une ligne par source (courtes, avec dates et montants). */
export function cequeVoitOS(d: DonneesPaie): string[] {
  const c = d.contexte;
  const l: string[] = [];
  const paie = liste(c.paie_semaines).slice(0, 3)
    .map((s) => `${jour(s.semaine)} ${usd(s.montant)} ${s.paye_at ? `payée le ${jour(s.paye_at)}` : `pas payée (${s.statut ?? "?"}${s.raison ? `, ${String(s.raison).slice(0, 60)}` : ""})`} ${s.faits ?? "?"}/${s.prevus ?? "?"} posts`);
  l.push(`Paie OS : ${paie.length ? paie.join(" ; ") : "aucune semaine"}`);
  const mellow = liste(c.mellow_taches).slice(0, 3)
    .map((t) => `${jour(t.semaine) ?? "?"} ${usd(t.montant)} ${t.statut ?? "?"}${t.payee_at ? ` le ${jour(t.payee_at)}` : ""}${t.erreur ? ` (erreur : ${String(t.erreur).slice(0, 80)})` : ""}`);
  l.push(`Mellow : ${mellow.length ? mellow.join(" ; ") : "aucune tâche"}`);
  const ruul = liste(c.ruul_lignes).slice(0, 3)
    .map((r) => `${jour(r.semaine)} ${usd(r.montant)} ${r.statut ?? "?"}${r.ruul_statut ? ` / Ruul ${r.ruul_statut}` : ""}${r.ruul_echec ? ` (${String(r.ruul_echec).slice(0, 80)})` : ""}${r.paye_at ? ` payée le ${jour(r.paye_at)}` : ""}`);
  const paquets = liste(c.ruul_lot_envois).slice(0, 2).map((p) => `paquet ${p.semaine ?? "?"}#${p.paquet ?? "?"} ${p.statut_ruul ?? p.resultat ?? "?"}`);
  l.push(`Ruul : ${ruul.length ? ruul.join(" ; ") : "aucune ligne"}${paquets.length ? ` · ${paquets.join(" ; ")}` : ""}`);
  const upwork = liste(c.paie_upwork).slice(0, 3)
    .map((u) => `${jour(u.semaine)} ${usd(u.montant)} ${u.statut ?? "?"}${u.erreur ? ` (${String(u.erreur).slice(0, 80)})` : ""}`);
  l.push(`Contrat Upwork : ${d.contrat_upwork ?? "aucun"}${upwork.length ? ` · paiements API : ${upwork.join(" ; ")}` : ""}`);
  const ms = c.milestones && typeof c.milestones === "object" ? liste((c.milestones as Ligne).liste) : [];
  const jalons = ms.slice(-4).map((j) => `${String(j.nom ?? j.id ?? "?").slice(0, 40)} ${usd(j.depot)} ${j.etat ?? "?"}${j.paye ? " payée" : ""}`);
  l.push(`Milestones : ${jalons.length ? jalons.join(" ; ") : d.contrat_upwork ? "illisibles ou aucune" : "sans objet"}`);
  return l;
}

/** Une ou deux solutions quand le modèle ne répond pas : jamais un message sans solution. */
export function solutionsParDefaut(d: DonneesPaie, s: { semaine: string | null; montant: string }): string[] {
  const sem = s.semaine ? `semaine du ${s.semaine}` : "dernière semaine due";
  if (d.canal_paie === "mellow") {
    return [`Vérifier la tâche Mellow de la ${sem} (${s.montant}) : si elle est en erreur ou absente, la recréer dans le lot Mellow après l'OK de Max.`,
      "Si la tâche est payée côté Mellow : répondre au posteur avec la date de paiement et lui demander de regarder son compte Mellow."];
  }
  if (d.canal_paie === "ruul") {
    return [`Vérifier la ligne Ruul de la ${sem} (${s.montant}) et son statut Ruul : FAILED → vérifier ses coordonnées bancaires / son email Ruul puis proposer de la remettre dans le prochain lot.`,
      "Ligne pas encore payée car sous le minimum de 50 € : répondre au posteur avec la date du prochain paiement (dashboard)."];
  }
  return [`Vérifier sur Upwork la milestone de la ${sem} (${s.montant}) : pas financée → proposer de la financer (OK de Max) ; financée mais pas libérée → la libérer.`,
    "Si la semaine n'est pas due (posts manquants) : répondre au posteur avec le nombre de posts comptés."];
}

/** Les solutions rendues par le modèle (JSON : tableau de 1 ou 2 phrases) ; null si illisible. */
export function lireSolutions(brut: string): string[] | null {
  const debut = brut.indexOf("[");
  const fin = brut.lastIndexOf("]");
  if (debut < 0 || fin <= debut) return null;
  try {
    const t = (JSON.parse(brut.slice(debut, fin + 1)) as unknown[]).map((x) => String(x ?? "").replace(/\s+/g, " ").trim()).filter((x) => x.length >= 10);
    return t.length ? t.slice(0, 2).map((x) => x.slice(0, 400)) : null;
  } catch {
    return null;
  }
}

/** Le prompt des solutions (français, faits seulement). */
export function promptSolutions(o: { demande: string; semaine: string | null; montant: string; voit: string[]; canal: string | null }): string {
  return `Tu aides l'équipe paie d'une agence (des posteurs TikTok payés un tarif par semaine, via ${o.canal ?? "Upwork"}). Un posteur se plaint de sa paie et le support n'a pas pu régler seul.
Plainte : « ${o.demande.slice(0, 800)} »
Semaine en cause : ${o.semaine ?? "?"} ; montant attendu : ${o.montant}.
Ce que l'OS voit :
${o.voit.map((x) => `- ${x}`).join("\n")}

Propose UNE ou DEUX solutions concrètes, en français, une phrase chacune, fondées seulement sur ces faits (jamais inventées). Une solution qui fait partir de l'argent dit toujours « après l'OK de Max ».
Réponds uniquement en JSON : ["solution 1", "solution 2"]`;
}

/** Le message pour #grok-paie (Slack, français). */
export function texteGrokPaie(o: {
  nom: string; posteur: string | null; demande: string; code: string | null; canal: string | null; niveau: string | null;
  semaine: string | null; montant: string; payee: string | null; voit: string[]; solutions: string[]; lien: string;
}): string {
  const sol = o.solutions.length ? o.solutions : ["Vérifier la dernière semaine due et répondre au posteur avec les faits."];
  return [
    `💸 *Paie à vérifier* — ${o.nom} · id \`${o.posteur ?? "?"}\` · ${o.canal ?? "?"}${o.code ? ` · ${o.code}` : ""}`,
    `*Semaine* : ${o.semaine ?? "?"} · *Montant attendu* : ${o.montant}${o.payee ? ` (payée le ${o.payee} d'après l'OS)` : ""}`,
    `*Demande* (${o.niveau ?? "?"}) : « ${o.demande.replace(/\s+/g, " ").trim().slice(0, 500)} »`,
    "*Ce que l'OS voit* :",
    ...o.voit.map((x) => `• ${x}`),
    "*Solutions proposées* :",
    ...sol.slice(0, 2).map((x, i) => `${i + 1}. ${x}`),
    `Support : ${o.lien}`,
    "_Proposer seulement : aucun paiement sans l'OK de Max ; rien n'est écrit au posteur d'ici._",
  ].join("\n").slice(0, 3800);
}
