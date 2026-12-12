/**
 * Le kill du vendredi, exécuté le samedi (Max, 04/12 ; 0947). Un seul moteur : ce module classe chaque compte qui
 * poste (catégorie, décision proposée, raison) d'après les chiffres de `vendredi_entrees` et, pour un « zéro post »,
 * le relevé Apify du profil TikTok. Rien ici ne touche la base ni le réseau (testé dans vendredi_test.ts).
 *
 *   a. Shadowban : les 4 derniers posts relevés à 48 h ou plus, tous sous le seuil (100 vues) → Kill, sans
 *      renouvellement, même avant 15 jours. Exception : un posteur fidèle (2 semaines postées ou payées) dont la chute
 *      est récente (vues normales avant, chute dans les 7 derniers jours) → Recréer, une seule fois dans sa vie.
 *   b. A posté dans la semaine → un Kill est « kill & pay ».
 *   c. Zéro post dans la semaine → « kill & don't pay » seulement avec la preuve Apify (aucun post sur TikTok dans la
 *      semaine). Des posts sur TikTok sans lien collé : il a posté (jamais don't pay). Apify en échec : « pas sûr ».
 *   d. Pas sûr (ventre mou) : globalement faible (médiane 28 jours sous une part de la médiane de référence), même avec
 *      quelques posts au-dessus de 400 : signalé à Max ; sans décision de Max, le posteur reste.
 *   e. Les Kills du moteur du samedi (anciens, absent, première semaine) sont repris (kill & pay). La règle « absent »
 *      ne compte que les liens : le profil TikTok est relevé d'abord ; des posts sans lien collé ou un relevé en échec
 *      → « pas sûr » (jamais un Kill sur la seule absence de liens).
 *   f. Jamais « kill & don't pay » avec une demande support ouverte ou une absence excusée ; jamais de Kill pour un
 *      posteur Upwork sans contrat relié.
 *   g. Pas rentable (Max, 08/12) : un compte de 3 semaines ou plus qui, sur 28 jours, rapporte moins que ce qu'il
 *      coûte (vues par semaine × revenu pour 1 000 vues de sa langue, contre le tarif de sa zone) et n'a fait aucun
 *      post au-dessus du seuil viral de son pays : compte jamais recréé → Recréer ; compte déjà né d'une recréation
 *      → Kill & pay (une recréation par compte : chaque compte d'un double a la sienne). Proposé, jamais exécuté sans la décision de Max. Un vrai shadowban reste au a (kill direct).
 */

export type Decision = "kill_pay" | "kill_np" | "recreate" | "keep";
export type Categorie =
  | "shadowban"
  | "zero_post"
  | "poste_sans_lien"
  | "pas_sur"
  | "regle_ckd"
  | "absence"
  | "inactif"
  | "rentabilite"
  | "ok";

export interface PostReleve {
  jour: string;
  vues: number;
}

/** Une ligne de `vendredi_entrees` (0947). */
export interface EntreeVendredi {
  compte_id: string;
  poster_id: string;
  handle: string | null;
  nom: string | null;
  pays: string | null;
  langue: string | null;
  canal: string;
  contrat: string | null;
  hm_id: string | null;
  cohorte_lundi: string | null;
  j0: string | null;
  prevus_semaine: number;
  echus_semaine: number;
  faits_semaine: number;
  credites_semaine: number;
  derniers: PostReleve[];
  med28: number | null;
  n28: number;
  max28: number | null;
  med_ref: number | null;
  semaines_postees: number;
  semaines_payees: number;
  recreations: number;
  /** 08/12 (Max, « pareil pour les doubles ») : ce compte est-il lui-même un compte recréé ? Absent : ancien cache. */
  compte_recree?: boolean | null;
  contestations: number;
  contestations_ouvertes: number;
  support_ouvert: boolean;
  jours_excuses: number;
  pause_en_cours: boolean;
  jours_credites: number;
  autres_comptes: number;
  regle_ckd: { regle: string; action: string } | null;
  /** 08/12 (1010) : de quoi juger la rentabilité. Absents des anciens caches : la règle ne s'applique pas. */
  application_id?: string | null;
  /** Début du compte (premiers posts, sinon démarrage). */
  debut?: string | null;
  /** Tarif de la zone du pays, en $ par semaine. */
  tarif?: number | null;
  /** Seuil viral du pays (comment_master_pays). */
  seuil_viral?: number | null;
  /** 1011 : les posts avec lien des 28 jours qui finissent le mercredi : vues (au dernier relevé), nombre, meilleur. */
  metriques?: { vues: number; posts: number; max: number | null } | null;
}

/** Le relevé Apify du profil TikTok, pour un zéro post. */
export interface PreuveApify {
  statut: "poste" | "rien" | "echec";
  verifie_at: string;
  /** Relevé fait le samedi (la semaine est finie) : seule preuve pour un « kill & don't pay » sans Max. */
  definitive: boolean;
  posts_semaine: number;
  posts_lus: number;
  dernier_post: string | null;
  erreur?: string | null;
}

export interface Seuils {
  shadowban_vues: number;
  fidele_semaines: number;
  ventre_mou_part: number;
  ventre_mou_posts_min: number;
  /** 05/12 (Max) : médiane 28 j à partir de laquelle une série de posts bas n'est pas un kill (schéma de virales). */
  moyenne_haute: number;
  /** 05/12 (Max) : vues d'un post viral ; un viral parmi les derniers relevés = compte vivant. */
  viral_vues: number;
  /** 05/12 (Max) : en dessous de ce nombre de posts bas d'affilée, le shadowban est ponctuel. */
  ponctuel_posts: number;
  /**
   * 11/12 (Max) : « les pas sûr c'est tous ceux qui sont vraiment dans un ventre mou (les 30/40 % les plus faibles) ».
   * La part des comptes qui postent (au moins ventre_mou_posts_min posts en 28 j) qui tombent en « pas sûr » :
   * le seuil ventre_mou_part est recalculé à chaque calcul sur la population (voir partVentreMou). Entre 0 et 1.
   */
  ventre_mou_quantile: number;
  /** 11/12 (Max) : « il faut kill quelqu'un que si moins de 4 posts depuis le début de la semaine ». */
  absent_posts_min: number;
}

export const SEUILS_DEFAUT: Seuils = {
  shadowban_vues: 100, fidele_semaines: 2, ventre_mou_part: 0.5, ventre_mou_posts_min: 5,
  moyenne_haute: 300, viral_vues: 1000, ponctuel_posts: 6, ventre_mou_quantile: 0.35, absent_posts_min: 4,
};

/**
 * 08/12 (Max) : « en fonction des comptes […] trouve un système cohérent pour économiser de l'argent, avec le RPM […]
 * calcule ça par pays et fais une règle en fonction ». Réglage `vendredi_rentabilite` (1010) : le revenu pour 1 000 vues
 * de chaque langue (RevenueCat ÷ vues de nos comptes, plafonné à 6 $), pour l'application concernée.
 */
export interface Rentabilite {
  actif: boolean;
  application_id: string | null;
  rpm: Record<string, number>;
  rpm_defaut: number;
  /** Part du seuil de rentabilité sous laquelle le compte est proposé (1 = sous le seuil). */
  part: number;
  age_min_jours: number;
  /** Posts avec lien minimum sur les 28 jours pour juger (sinon : pas assez de liens, d'autres règles s'en chargent). */
  posts_min: number;
  seuil_viral_defaut: number;
}

export const RENTABILITE_DEFAUT: Rentabilite = {
  actif: false, application_id: null, rpm: {}, rpm_defaut: 0.96, part: 1, age_min_jours: 21, posts_min: 8, seuil_viral_defaut: 5000,
};

export function lireRentabilite(v: unknown): Rentabilite {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const pos = (k: keyof Rentabilite) => {
    const x = Number(o[k]);
    return Number.isFinite(x) && x > 0 ? x : (RENTABILITE_DEFAUT[k] as number);
  };
  const rpm: Record<string, number> = {};
  if (o.rpm && typeof o.rpm === "object") {
    for (const [k, x] of Object.entries(o.rpm as Record<string, unknown>)) {
      const n = Number(x);
      if (Number.isFinite(n) && n > 0) rpm[k] = n;
    }
  }
  return {
    actif: o.actif === true,
    application_id: typeof o.application_id === "string" ? o.application_id : null,
    rpm,
    rpm_defaut: pos("rpm_defaut"),
    part: pos("part"),
    age_min_jours: pos("age_min_jours"),
    posts_min: pos("posts_min"),
    seuil_viral_defaut: pos("seuil_viral_defaut"),
  };
}

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ");

/**
 * La raison du kill pour rentabilité, ou null si le compte se paie, est trop jeune, a fait un viral, ou si un chiffre
 * manque (jamais de kill sur une donnée absente).
 */
/**
 * 08/12 (Max, « pareil pour les doubles ») : une recréation par compte, plus une par posteur. Un compte est « déjà
 * recréé » s'il est lui-même né d'une recréation ; l'autre compte d'un double garde droit à la sienne. Sans le champ
 * (ancien cache), on garde la règle d'avant : le posteur a déjà eu une recréation.
 */
export function dejaRecree(e: Pick<EntreeVendredi, "recreations" | "compte_recree">): boolean {
  return typeof e.compte_recree === "boolean" ? e.compte_recree : e.recreations > 0;
}

export function pasRentable(
  e: Pick<EntreeVendredi, "application_id" | "debut" | "tarif" | "seuil_viral" | "metriques" | "max28" | "langue">,
  r: Rentabilite,
  lundi: string,
): string | null {
  if (!r.actif || !r.application_id || e.application_id !== r.application_id) return null;
  const tarif = Number(e.tarif);
  if (!Number.isFinite(tarif) || tarif <= 0) return null;
  if (!e.debut) return null;
  const vendredi = ajouterJours(lundi, 4);
  const age = (Date.parse(`${vendredi}T12:00:00Z`) - Date.parse(`${e.debut}T12:00:00Z`)) / 86_400_000;
  if (!Number.isFinite(age) || age < r.age_min_jours) return null;
  const m = e.metriques;
  const posts = Number(m?.posts);
  if (!m || !Number.isFinite(posts) || posts < r.posts_min || !Number.isFinite(Number(m.vues))) return null;
  const vuesSemaine = Math.max(Number(m.vues), 0) / 4;
  const rpm = r.rpm[e.langue ?? ""] ?? r.rpm_defaut;
  const seuil = (tarif * 1000) / rpm;
  if (vuesSemaine >= r.part * seuil) return null;
  const viral = Number(e.seuil_viral) > 0 ? Number(e.seuil_viral) : r.seuil_viral_defaut;
  // Un post au seuil viral du pays dans les 28 jours : on garde.
  const meilleur = Math.max(Number(e.max28 ?? 0), Number(m.max ?? 0));
  if (meilleur >= viral) return null;
  return `Pas rentable : ${fmt(vuesSemaine)} vues/sem (${posts} posts sur 4 semaines) pour un seuil de ${fmt(seuil)} ` +
    `(${Math.round((vuesSemaine / seuil) * 100)} %) ; meilleur post ${fmt(meilleur)}, sous le seuil viral ${fmt(viral)} ; ` +
    `coût ${tarif} $/sem, ${rpm} $ pour 1 000 vues (${e.langue ?? "?"})`;
}

export interface Classement {
  categorie: Categorie;
  decision: Decision;
  raison: string;
  drapeaux: string[];
}

const ajouterJours = (jour: string, n: number) =>
  new Date(Date.parse(`${jour}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export function mediane(v: number[]): number | null {
  if (!v.length) return null;
  const t = [...v].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m]! : (t[m - 1]! + t[m]!) / 2;
}

export function lireSeuils(v: unknown): Seuils {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const n = (k: keyof Seuils) => {
    const x = Number(o[k]);
    return Number.isFinite(x) && x > 0 ? x : SEUILS_DEFAUT[k];
  };
  return {
    shadowban_vues: n("shadowban_vues"), fidele_semaines: n("fidele_semaines"), ventre_mou_part: n("ventre_mou_part"),
    ventre_mou_posts_min: n("ventre_mou_posts_min"), moyenne_haute: n("moyenne_haute"), viral_vues: n("viral_vues"),
    ponctuel_posts: n("ponctuel_posts"),
    absent_posts_min: n("absent_posts_min"),
    ventre_mou_quantile: Number(o.ventre_mou_quantile) > 0 && Number(o.ventre_mou_quantile) < 1
      ? Number(o.ventre_mou_quantile) : SEUILS_DEFAUT.ventre_mou_quantile,
  };
}

/**
 * 11/12 (Max) : le ventre mou n'est plus un ratio fixe mais les ventre_mou_quantile (35 %) plus faibles des comptes
 * qui postent, mesurés par médiane 28 j / médiane de référence. Rend le ratio à passer en ventre_mou_part :
 * un compte est « pas sûr » si med28 < ratio × med_ref. Sans population, le ratio fixe du réglage reste.
 */
export function partVentreMou(
  entrees: Pick<EntreeVendredi, "n28" | "med28" | "med_ref">[],
  s: Seuils,
): number {
  const ratios = entrees
    .filter((e) => e.n28 >= s.ventre_mou_posts_min && e.med28 !== null && !!e.med_ref && e.med_ref > 0)
    .map((e) => (e.med28 as number) / (e.med_ref as number))
    .sort((a, b) => a - b);
  if (ratios.length < 10) return s.ventre_mou_part;
  return ratios[Math.min(ratios.length - 1, Math.floor(s.ventre_mou_quantile * ratios.length))]!;
}

/**
 * 05/12 (Max) : « il ne faut pas kill quelqu'un si sa moyenne est haute car il peut y avoir un schéma comme ça
 * [beaucoup de posts à ~100 vues et des virales à 3K, 32K, 83K] ; regarder l'ancienneté du dernier post viral et si le
 * shadowban est juste ponctuel ». La raison de garder le compte, ou null si la série basse est un vrai shadowban.
 */
export function shadowbanPonctuel(e: Pick<EntreeVendredi, "derniers" | "med28" | "max28">, s: Seuils): string | null {
  if (e.med28 !== null && e.med28 >= s.moyenne_haute) {
    return `médiane 28 j haute (${e.med28} vues${e.max28 ? `, meilleur post ${e.max28}` : ""})`;
  }
  const viral = e.derniers.find((p) => Number(p.vues) >= s.viral_vues);
  if (viral) return `post viral récent (${viral.vues} vues le ${viral.jour})`;
  let serie = 0;
  while (serie < e.derniers.length && Number(e.derniers[serie]!.vues) < s.shadowban_vues) serie++;
  if (serie < s.ponctuel_posts && serie < e.derniers.length) return `seulement ${serie} posts bas d'affilée`;
  return null;
}

/** Shadowban : les 4 derniers posts relevés (48 h ou plus) tous sous le seuil. */
export function estShadowban(e: Pick<EntreeVendredi, "derniers">, seuil: number): boolean {
  const q = e.derniers.slice(0, 4);
  return q.length === 4 && q.every((p) => Number(p.vues) < seuil);
}

/**
 * Chute récente : le plus ancien des 4 posts bas date des 7 derniers jours (jusqu'au vendredi), et les posts
 * relevés d'avant avaient des vues normales (médiane au seuil ou plus).
 */
export function chuteRecente(e: Pick<EntreeVendredi, "derniers">, seuil: number, lundi: string): boolean {
  const bas = e.derniers.slice(0, 4);
  const avant = e.derniers.slice(4, 8).map((p) => Number(p.vues));
  if (bas.length < 4 || avant.length === 0) return false;
  const m = mediane(avant);
  return bas[3]!.jour >= ajouterJours(lundi, 4 - 7) && m !== null && m >= seuil;
}

export function estFidele(e: Pick<EntreeVendredi, "semaines_postees" | "semaines_payees">, s: Seuils): boolean {
  return Math.max(e.semaines_postees, e.semaines_payees) >= s.fidele_semaines;
}

/** Zéro post : des posts attendus et échus cette semaine, aucun fait (crédités compris), compte parti au plus tard lundi. */
export function estZeroPost(e: Pick<EntreeVendredi, "echus_semaine" | "faits_semaine" | "j0">, lundi: string): boolean {
  return e.echus_semaine >= 1 && e.faits_semaine === 0 && !!e.j0 && e.j0 <= lundi;
}

/** Faut-il relever le profil TikTok (Apify) ? Zéro post, ou règle « absent » (jours sans lien), sans excuse. */
export function besoinApify(e: Pick<EntreeVendredi, "echus_semaine" | "faits_semaine" | "j0" | "regle_ckd" | "jours_excuses" | "pause_en_cours">, lundi: string): boolean {
  if (estExcuse(e)) return false;
  return estZeroPost(e, lundi) || e.regle_ckd?.regle === "absent";
}

/** Excusé toute la semaine (absence déclarée, pause, jours de panne) : jamais de Kill pour absence. */
export function estExcuse(e: Pick<EntreeVendredi, "jours_excuses" | "pause_en_cours" | "echus_semaine">): boolean {
  return e.pause_en_cours || (e.jours_excuses > 0 && e.jours_excuses >= e.echus_semaine);
}

/** Les posts du relevé Apify publiés dans la semaine (lundi 00:00 → samedi 00:00, heure de Paris). */
export function postsDansSemaine(createTimes: (number | null)[], lundi: string, jours = 5): number {
  const jourParis = (s: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(s * 1000));
  const fin = ajouterJours(lundi, jours - 1);
  return createTimes.filter((t): t is number => typeof t === "number" && t > 0)
    .filter((t) => {
      const j = jourParis(t);
      return j >= lundi && j <= fin;
    }).length;
}

/** Le relevé Apify en preuve : posts lus (ou rien du tout : échec, jamais une preuve). */
export function preuveDepuisApify(
  r: { ok: true; createTimes: (number | null)[] } | { ok: false; erreur: string },
  lundi: string,
  maintenant: Date,
): PreuveApify {
  const at = maintenant.toISOString();
  const jourParis = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant);
  const definitive = jourParis >= ajouterJours(lundi, 5);
  if (!r.ok) return { statut: "echec", verifie_at: at, definitive: false, posts_semaine: 0, posts_lus: 0, dernier_post: null, erreur: r.erreur };
  const temps = r.createTimes.filter((t): t is number => typeof t === "number" && t > 0);
  // Aucun post rendu : un compte vide et un relevé raté se ressemblent ; jamais une preuve.
  if (temps.length === 0) {
    return { statut: "echec", verifie_at: at, definitive: false, posts_semaine: 0, posts_lus: 0, dernier_post: null, erreur: "aucun post rendu par Apify" };
  }
  const n = postsDansSemaine(temps, lundi);
  const dernier = new Date(Math.max(...temps) * 1000).toISOString();
  return { statut: n > 0 ? "poste" : "rien", verifie_at: at, definitive, posts_semaine: n, posts_lus: temps.length, dernier_post: dernier };
}

/** La décision d'un Kill selon la semaine : a posté (liens ou TikTok) → pay ; sinon don't pay seulement avec la preuve. */
function killSelonSemaine(e: EntreeVendredi, apify: PreuveApify | null, lundi: string): { decision: Decision; drapeaux: string[] } {
  if (!estZeroPost(e, lundi)) return { decision: "kill_pay", drapeaux: [] };
  if (apify?.statut === "rien" && !e.support_ouvert && !estExcuse(e)) {
    return { decision: "kill_np", drapeaux: apify.definitive ? [] : ["preuve_provisoire"] };
  }
  return { decision: "kill_pay", drapeaux: [] };
}

/** 05/12 (Max) : les comptes américains coûtent cher, Max décide lui-même de chacun, chaque semaine. */
export function estAmericain(e: Pick<EntreeVendredi, "pays">): boolean {
  return (e.pays ?? "").trim().toUpperCase() === "US";
}

export interface OptionsClassement {
  lundi: string;
  seuils?: Seuils;
  rentabilite?: Rentabilite;
}

export function classerCompte(e: EntreeVendredi, apify: PreuveApify | null, o: OptionsClassement): Classement {
  const r = classerSansPays(e, apify, o);
  return estAmericain(e) ? { ...r, drapeaux: [...r.drapeaux, "us"] } : r;
}

/** Les drapeaux qui attendent Max : américain (05/12), pas rentable (08/12). */
export const DRAPEAUX_MAX = ["us", "rentabilite"];

/** Une ligne américaine ou « pas rentable » sans décision de Max n'est jamais exécutée (le compte reste). */
export function attendMax(l: { drapeaux?: string[] | null; decision_max?: string | null }): boolean {
  return (l.drapeaux ?? []).some((d) => DRAPEAUX_MAX.includes(d)) && !l.decision_max;
}

function classerSansPays(e: EntreeVendredi, apify: PreuveApify | null, o: OptionsClassement): Classement {
  const s = o.seuils ?? SEUILS_DEFAUT;
  const r = classerBrut(e, apify, o.lundi, s, o.rentabilite ?? RENTABILITE_DEFAUT);
  // Upwork sans contrat relié : jamais de Kill (Max décide).
  if ((r.decision === "kill_pay" || r.decision === "kill_np") && e.canal === "upwork" && !e.contrat) {
    return { categorie: "pas_sur", decision: "keep", raison: `${r.raison} — mais contrat Upwork non relié`, drapeaux: [...r.drapeaux, "sans_contrat"] };
  }
  return r;
}

function classerBrut(e: EntreeVendredi, apify: PreuveApify | null, lundi: string, s: Seuils, rentab: Rentabilite): Classement {
  const drapeaux: string[] = [];
  if (e.support_ouvert) drapeaux.push("support_ouvert");
  if (e.contestations_ouvertes > 0) drapeaux.push("contestation");
  const zero = estZeroPost(e, lundi);

  // a. Shadowban.
  if (estShadowban(e, s.shadowban_vues)) {
    const vues = e.derniers.slice(0, 4).map((p) => p.vues).join(", ");
    const ponctuel = shadowbanPonctuel(e, s);
    if (ponctuel) {
      return {
        categorie: "shadowban", decision: "keep",
        raison: `Posts bas (${vues} vues) mais shadowban ponctuel : ${ponctuel} ; on garde et on revoit la semaine prochaine`,
        drapeaux: [...drapeaux, "shadowban_ponctuel"],
      };
    }
    if (estFidele(e, s) && chuteRecente(e, s.shadowban_vues, lundi)) {
      if (!dejaRecree(e)) {
        return { categorie: "shadowban", decision: "recreate", raison: `Shadowban récent (4 derniers posts : ${vues} vues) chez un posteur fidèle : nouveau compte`, drapeaux };
      }
      drapeaux.push("deja_recree");
    }
    const k = killSelonSemaine(e, apify, lundi);
    return {
      categorie: "shadowban",
      decision: k.decision,
      raison: `Shadowban : 4 derniers posts sous ${s.shadowban_vues} vues (${vues})${dejaRecree(e) ? " · compte déjà recréé une fois" : ""}`,
      drapeaux: [...drapeaux, ...k.drapeaux],
    };
  }

  // c. Zéro post dans la semaine.
  if (zero) {
    if (estExcuse(e)) {
      return { categorie: "absence", decision: "keep", raison: "Aucun post, mais absence excusée (absence déclarée, pause ou panne)", drapeaux };
    }
    if (!apify || apify.statut === "echec") {
      return { categorie: "pas_sur", decision: "keep", raison: `Aucun lien cette semaine ; profil TikTok non vérifié (${apify?.erreur ?? "relevé Apify pas encore fait"})`, drapeaux: [...drapeaux, "apify_echec"] };
    }
    if (apify.statut === "poste") {
      // Il a posté sur TikTok sans coller ses liens : jamais « don't pay » ; jamais un Kill « absent » (les jours ne sont
      // pas manqués) ; les règles de performance (anciens, première semaine) restent en kill & pay.
      if (e.regle_ckd && e.regle_ckd.regle !== "absent") {
        return { categorie: "regle_ckd", decision: "kill_pay", raison: `Règle « ${e.regle_ckd.regle} » ; ${apify.posts_semaine} post(s) sur TikTok sans lien collé`, drapeaux: [...drapeaux, "poste_sans_lien"] };
      }
      return { categorie: "poste_sans_lien", decision: "keep", raison: `Aucun lien collé, mais ${apify.posts_semaine} post(s) sur TikTok cette semaine`, drapeaux };
    }
    if (e.support_ouvert) {
      return { categorie: "pas_sur", decision: "keep", raison: "Aucun post cette semaine (vérifié sur TikTok), mais une demande support est ouverte", drapeaux };
    }
    return {
      categorie: "zero_post",
      decision: "kill_np",
      raison: `Aucun post cette semaine, ni lien ni post sur TikTok (dernier post TikTok : ${apify.dernier_post?.slice(0, 10) ?? "?"})`,
      drapeaux: apify.definitive ? drapeaux : [...drapeaux, "preuve_provisoire"],
    };
  }

  // e. Les Kills du moteur du samedi (anciens, absent, première semaine) : kill & pay (il a posté).
  if (e.regle_ckd && e.regle_ckd.action === "ne_pas_renouveler") {
    // Règle « absent » (jours manqués, comptés sur les seuls liens) : jamais un Kill sur la seule absence de liens.
    // Le profil TikTok est relevé : des posts sans lien collé → pas sûr ; relevé en échec → pas sûr.
    if (e.regle_ckd.regle === "absent") {
      if (estExcuse(e)) {
        return { categorie: "absence", decision: "keep", raison: "Jours manqués, mais absence excusée (absence déclarée, pause ou panne)", drapeaux };
      }
      if (!apify || apify.statut === "echec") {
        return { categorie: "pas_sur", decision: "keep", raison: `Règle « absent » (jours sans lien) ; profil TikTok non vérifié (${apify?.erreur ?? "relevé Apify pas encore fait"})`, drapeaux: [...drapeaux, "apify_echec"] };
      }
      if (apify.posts_semaine > e.faits_semaine) {
        return {
          categorie: "pas_sur",
          decision: "keep",
          raison: `Règle « absent » : ${e.faits_semaine} lien(s) collé(s) mais ${apify.posts_semaine} post(s) sur TikTok cette semaine (liens non collés)`,
          drapeaux: [...drapeaux, "liens_non_colles"],
        };
      }
      // 11/12 (Max) : kill seulement sous 4 posts depuis le lundi (liens ou TikTok) ; au-dessus, la règle « absent »
      // ne joue pas et le compte passe aux règles suivantes (rentabilité, ventre mou).
      const postes = Math.max(e.faits_semaine, apify.posts_semaine);
      if (postes >= s.absent_posts_min) return classerApresRegle(e, apify, lundi, s, rentab, drapeaux);
    }
    if (e.support_ouvert) {
      return { categorie: "pas_sur", decision: "keep", raison: `Règle « ${e.regle_ckd.regle} », mais une demande support est ouverte`, drapeaux };
    }
    return { categorie: "regle_ckd", decision: "kill_pay", raison: raisonRegleCkd(e, apify), drapeaux };
  }

  return classerApresRegle(e, apify, lundi, s, rentab, drapeaux);
}

/** Les règles après celles du samedi : rentabilité, ventre mou, sinon rien à signaler. */
function classerApresRegle(
  e: EntreeVendredi, _apify: PreuveApify | null, lundi: string, s: Seuils, rentab: Rentabilite, drapeaux: string[],
): Classement {
  // g. Pas rentable (08/12, Max) : « si c'est le premier compte de la personne […] on le recreate ; si c'est le deuxième
  // compte qui est en dessous du seuil, là on va vraiment le kill ». Jamais exécuté sans Max.
  const cher = pasRentable(e, rentab, lundi);
  if (cher) {
    return !dejaRecree(e)
      ? { categorie: "rentabilite", decision: "recreate", raison: `${cher} · compte jamais recréé : on le recrée`, drapeaux: [...drapeaux, "rentabilite"] }
      : { categorie: "rentabilite", decision: "kill_pay", raison: `${cher} · compte déjà recréé une fois : kill`, drapeaux: [...drapeaux, "rentabilite", "deja_recree"] };
  }

  // d. Ventre mou : globalement faible, même avec quelques bons posts. Sans décision de Max, il reste.
  if (e.n28 >= s.ventre_mou_posts_min && e.med28 !== null && e.med_ref && e.med28 < s.ventre_mou_part * e.med_ref) {
    return {
      categorie: "pas_sur",
      decision: "keep",
      raison: `Ventre mou : médiane 28 j ${e.med28} vues contre ${e.med_ref} de référence${e.max28 ? ` (meilleur post ${e.max28})` : ""}`,
      drapeaux: [...drapeaux, "ventre_mou"],
    };
  }

  return { categorie: "ok", decision: "keep", raison: "Rien à signaler", drapeaux };
}

/** 11/12 (Max) : « la cause du kill doit être précise » : la règle du samedi dite avec ses chiffres. */
export function raisonRegleCkd(
  e: Pick<EntreeVendredi, "regle_ckd" | "faits_semaine" | "echus_semaine" | "med28" | "med_ref" | "max28" | "n28">,
  apify: PreuveApify | null,
): string {
  const r = e.regle_ckd?.regle ?? "?";
  const tiktok = apify && apify.statut !== "echec" ? ` ; ${apify.posts_semaine} post(s) vus sur TikTok` : "";
  if (r === "absent") {
    return `Absent : ${e.faits_semaine} post(s) faits sur ${e.echus_semaine} prévus cette semaine${tiktok}`;
  }
  const perf = e.med28 !== null
    ? `médiane 28 j ${e.med28} vues contre ${e.med_ref ?? "?"} de référence, meilleur post ${e.max28 ?? "?"} (${e.n28} posts)`
    : "pas de vues mesurées";
  if (r === "anciens") return `Ancien compte trop faible sur 28 jours : ${perf}`;
  if (r === "premiere_semaine") return `Première semaine trop faible : ${perf}`;
  return `Règle du samedi « ${r} » : ${perf}`;
}

/** L'historique montré à Max, sur chaque ligne. */
export function historique(e: EntreeVendredi) {
  return {
    j0: e.j0,
    cohorte_lundi: e.cohorte_lundi,
    semaines_postees: e.semaines_postees,
    semaines_payees: e.semaines_payees,
    recreations: e.recreations,
    compte_recree: e.compte_recree ?? null,
    contestations: e.contestations,
    contestations_ouvertes: e.contestations_ouvertes,
    support_ouvert: e.support_ouvert,
    jours_excuses: e.jours_excuses,
    pause_en_cours: e.pause_en_cours,
    jours_credites: e.jours_credites,
    autres_comptes: e.autres_comptes,
  };
}

// ---------------------------------------------------------------------------
// Le pop-up « You haven't posted this week » et le classement de la réponse
// ---------------------------------------------------------------------------

/** Anglais, traduit dans la langue du posteur avant l'envoi (jamais un mot sur un bot ou une automatisation). */
export const TEXTE_POPUP_ZERO =
  "You haven't posted this week. Maybe this is a mistake? Tell us what happened in the box below.";

export type ClasseReponse = "absent" | "erreur" | "poste_sans_lien" | "autre";

const MOTS: [ClasseReponse, RegExp][] = [
  // A posté sans coller ses liens (en premier : « I posted but forgot the links »).
  ["poste_sans_lien", /(\bi (did |have )?post(ed)?\b|already posted|posted (it|them|every|all|on tiktok|but)|forgot (to )?(paste|add|put|submit|send)|didn'?t (paste|add|submit|send) (the |my )?links?|j'?ai (bien )?(post|publi)|he publicado|lo publiqu|ho pubblicato|gepostet|eu postei)/i],
  ["absent", /\b(sick|ill|hospital|vacation|holiday|travel(l?ing)?|trip|away|family|funeral|exam|malad|vacances|voyage|enfermo|enferma|vacaciones|viaje|malato|vacanz|krank|urlaub|reise|doente|férias)/i],
  ["erreur", /\b(mistake|error|bug|problem|issue|couldn'?t|can'?t|could not|cannot|not working|didn'?t work|banned|ban|blocked|login|log in|erreur|probl[eè]me|error|fallo|errore|fehler|problema)/i],
];

/** Classement simple par mots-clés (plusieurs langues) ; « autre » quand rien ne ressort. */
export function classerReponseMots(texte: string): ClasseReponse {
  const t = texte.normalize("NFC");
  for (const [classe, re] of MOTS) if (re.test(t)) return classe;
  return "autre";
}

export function consigneClassement(texte: string): string {
  return [
    "A content creator was told they had not posted this week and answered with the message below.",
    "Classify the answer with exactly one word:",
    "- absent: they were away, sick, travelling, on holiday, busy with family or exams;",
    "- poste_sans_lien: they say they did post but did not paste/submit the links;",
    "- erreur: a technical problem, a mistake, an account problem;",
    "- autre: anything else.",
    "Reply with the single word only.",
    "",
    texte.slice(0, 1500),
  ].join("\n");
}

/** Mots-clés d'abord ; « autre » → le LLM s'il est donné (sa réponse est lue strictement). */
export async function classerReponse(
  texte: string,
  llm?: (prompt: string) => Promise<string>,
): Promise<{ classe: ClasseReponse; par: "mots" | "llm" }> {
  const m = classerReponseMots(texte);
  if (m !== "autre" || !llm) return { classe: m, par: "mots" };
  try {
    const r = (await llm(consigneClassement(texte))).trim().toLowerCase().replace(/[^a-z_]/g, "");
    if (r === "absent" || r === "erreur" || r === "poste_sans_lien" || r === "autre") return { classe: r, par: "llm" };
  } catch { /* les mots-clés */ }
  return { classe: "autre", par: "mots" };
}

// ---------------------------------------------------------------------------
// Le résumé pour Max (WhatsApp, branché par la session principale)
// ---------------------------------------------------------------------------

export interface LigneResume {
  handle: string | null;
  categorie: string;
  decision_finale: Decision;
  executable: boolean;
  drapeaux?: string[] | null;
  decision_max?: string | null;
}

export const LIEN_PAGE = "https://sophia-marketing-orga.vercel.app/admin/auto/decisions?vue=vendredi";

export function texteResume(lignes: readonly LigneResume[], lundi: string, lien = LIEN_PAGE): string {
  const ex = lignes.filter((l) => l.executable);
  const n = (d: Decision) => ex.filter((l) => l.decision_finale === d).length;
  const pasSur = ex.filter((l) => l.categorie === "pas_sur").length;
  const inactifs = lignes.filter((l) => l.categorie === "inactif").length;
  const handles = (d: Decision) => ex.filter((l) => l.decision_finale === d).map((l) => `@${l.handle ?? "?"}`).slice(0, 15);
  const plus = (d: Decision) => (n(d) > 15 ? ` +${n(d) - 15}` : "");
  const provisoires = ex.filter((l) => l.decision_finale === "kill_np" && (l.drapeaux ?? []).includes("preuve_provisoire")).length;
  const morceaux = [
    `Kills du samedi (semaine du ${lundi}) : ${ex.length} comptes vus.`,
    `Kill & pay : ${n("kill_pay")}${n("kill_pay") ? ` (${handles("kill_pay").join(", ")}${plus("kill_pay")})` : ""}`,
    `Kill & don't pay : ${n("kill_np")}${n("kill_np") ? ` (${handles("kill_np").join(", ")}${plus("kill_np")})` : ""}${provisoires ? ` · ${provisoires} à revérifier samedi` : ""}`,
    `Recréer : ${n("recreate")}${n("recreate") ? ` (${handles("recreate").join(", ")}${plus("recreate")})` : ""}`,
    `Pas sûr (gardés si tu ne décides rien) : ${pasSur}`,
  ];
  if (inactifs) morceaux.push(`Inactifs (arrêtés par les inactifs automatiques) : ${inactifs}`);
  const us = ex.filter((l) => (l.drapeaux ?? []).includes("us"));
  const cher = ex.filter((l) => (l.drapeaux ?? []).includes("rentabilite") && !(l.drapeaux ?? []).includes("us"));
  if (cher.length) {
    const aTrancher = cher.filter((l) => attendMax(l));
    morceaux.push(
      `💸 Pas rentables : ${cher.length} (${cher.filter((l) => l.decision_finale === "recreate").length} à recréer, ` +
        `${cher.filter((l) => l.decision_finale === "kill_pay" || l.decision_finale === "kill_np").length} au kill), ${aTrancher.length} sans ta décision` +
        (aTrancher.length ? ` (${aTrancher.map((l) => `@${l.handle ?? "?"}`).slice(0, 15).join(", ")}${aTrancher.length > 15 ? ` +${aTrancher.length - 15}` : ""})` : "") +
        ". Sans décision de ta part, rien n'est exécuté pour eux.",
    );
  }
  if (us.length) {
    const aTrancher = us.filter((l) => attendMax(l));
    const proposes = aTrancher.filter((l) => l.decision_finale !== "keep");
    morceaux.push(
      `🇺🇸 Américains : ${us.length} comptes, ${aTrancher.length} sans ta décision` +
        (proposes.length ? ` (dont ${proposes.length} proposés au kill ou à recréer : ${proposes.map((l) => `@${l.handle ?? "?"} ${l.decision_finale}`).slice(0, 15).join(", ")})` : "") +
        ". Sans décision de ta part, rien n'est exécuté pour eux.",
    );
  }
  morceaux.push("Exécution samedi 18 h (Paris). Pour changer une décision : " + lien);
  return morceaux.join("\n");
}

/** Le samedi 18 h (Paris) : jour ISO 6, heure 18. */
export function estSamedi18h(p: { isoJour: number; heure: number }): boolean {
  return p.isoJour === 6 && p.heure === 18;
}

/** Le lundi de la semaine d'un jour (YYYY-MM-DD). */
export function lundiDe(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`);
  const iso = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  return ajouterJours(jour, 1 - iso);
}
