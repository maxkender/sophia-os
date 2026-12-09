/**
 * Bot support v2 (05/12, Max) : la fiche du posteur lue à CHAQUE réponse (une seule fonction, fichePosteurSupport).
 * Pays, langue, canal de paie ; Mellow détaillé (inscrit, email / téléphone confirmés, profil, vérifié, carte, moyen de
 * paiement, prêt, blocages, email et date d'invitation) ; comptes et warm-up (abonnements relevés, jours) ; posts de la
 * semaine (faits, manqués, liens cassés, sons) ; prochain paiement (date, montant prévu) ; paies passées et contexte paie
 * (support_contexte_paie, 0966) ; dernières demandes support et nos réponses.
 *
 * Le bot répond à SA situation (« your invitation went to x@hotmail.com; the only step left is adding a payment method »),
 * jamais par l'annonce générale. La mise en texte (ficheV2Texte) est sans réseau ni base (testée).
 */

import { accordMellowAAccepter } from "./mellow_bot.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

export interface FicheV2 {
  base?: Record<string, unknown> | null;
  profil?: {
    prenom?: string | null;
    langues?: string[] | null;
    langue_comptes?: string[] | null;
    canal_paie?: string | null;
    actif?: boolean | null;
    debut?: string | null;
    premiere_connexion?: string | null;
    slack_relie?: boolean | null;
    whatsapp?: { connu?: boolean; optin?: boolean; stop?: boolean } | null;
  } | null;
  mellow?: {
    email_invitation?: string | null;
    invite_at?: string | null;
    inscrit?: boolean | null;
    email_confirme?: boolean | null;
    tel_confirme?: boolean | null;
    profil_complet?: boolean | null;
    verifie?: boolean | null;
    carte?: boolean | null;
    moyen_paiement?: boolean | null;
    contrat_signe?: boolean | null;
    pret?: boolean | null;
    pret_at?: string | null;
    blocages?: unknown;
    lu_chez_mellow_at?: string | null;
    erreur?: string | null;
  } | null;
  comptes?: {
    handle?: string | null;
    actif?: boolean | null;
    langue?: string | null;
    demarre_le?: string | null;
    premiers_posts_le?: string | null;
    warmup_debut?: string | null;
    warmup_fin?: string | null;
    warmup_jours_restants?: number | null;
    warmup_pret?: boolean | null;
    abonnements_releves?: number | null;
    compte_tiktok_trouve?: boolean | null;
    releve_at?: string | null;
    non_renouveler?: boolean | null;
  }[] | null;
  posts_semaine?: {
    lundi?: string;
    aujourdhui?: string;
    liste?: { post_id?: string; compte?: string | null; prevu?: string; publie_at?: string | null; lien?: string | null; etat?: string; son?: string | null; son_lien?: boolean; erreur?: string | null }[];
  } | null;
  prochain_paiement?: {
    date?: string | null;
    pour_la_semaine_du?: string | null;
    pas_encore_commence?: boolean | null;
    canal?: string | null;
    tarif_semaine_par_compte?: number | null;
    comptes_actifs?: number | null;
    montant_prevu_si_tous_les_posts_faits?: number | null;
    calcul_de_la_semaine?: Record<string, unknown> | null;
  } | null;
  paie_semaines?: { semaine: string; prevus?: number; faits?: number; manques?: number; montant?: number | null; statut?: string | null; paye_at?: string | null; raison?: string | null }[] | null;
  demandes_support?: { id: string; at: string; canal?: string | null; statut?: string | null; niveau?: string | null; categorie?: string | null; texte?: string | null; notre_reponse?: string | null; echanges?: { de: string; at: string; texte: string }[] }[] | null;
  /** support_contexte_paie (0966) : tâches Mellow, lignes et paquets Ruul. */
  paie?: Record<string, unknown> | null;
}

const oui = (v: unknown) => (v === true ? "oui" : v === false ? "NON" : "?");
const jour = (iso: unknown) => (typeof iso === "string" && iso.length >= 10 ? iso.slice(0, 10) : "?");
const heure = (iso: unknown) => (typeof iso === "string" && iso.length >= 16 ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}` : jour(iso));
const nomCanal = (c: unknown) => (c === "mellow" ? "Mellow" : c === "ruul" ? "Ruul" : c === "upwork" ? "Upwork" : String(c ?? "?"));

/** L'étape Mellow qui manque, dans l'ordre du parcours, d'après les cases lues chez Mellow. */
export function etapeMellowV2(m: FicheV2["mellow"], pays: string | null): string {
  if (!m) return "pas encore de fiche Mellow (pas encore invité)";
  if (m.pret) return "aucune : son compte Mellow est prêt, il est payé sur Mellow";
  if (!m.invite_at) return "pas encore invité : l'invitation Mellow part par email";
  if (!m.inscrit) return `ouvrir l'email d'invitation de Mellow envoyé à ${m.email_invitation ?? "son adresse"} et créer son compte avec cette adresse (sans la changer)`;
  if (m.email_confirme === false) return "confirmer son adresse email dans Mellow (code reçu par email)";
  if (!m.profil_complet) return `compléter son profil dans Mellow (onglet Tasks, « Complete Sign Up »)${m.tel_confirme === false ? ", dont confirmer son téléphone par SMS" : ""}`;
  const verif = new Set(["BG", "BA", "KE", "VN", "BO", "DZ", "LB", "PA", "KW", "NA", "NP", "CM", "CI", "AO", "IQ", "VE", "YE"]);
  if (verif.has(String(pays ?? "").toUpperCase()) && !m.verifie) return "la vérification d'identité dans Mellow (Profile, « Get verified »), obligatoire dans son pays";
  if (accordMellowAAccepter(m.blocages)) return "accepter le NOUVEL accord d'utilisation de Mellow : se connecter sur my.mellow.io (ou l'appli Mellow) et accepter l'accord affiché ; Mellow bloque sa paie jusque-là (rien d'autre à faire)";
  if (!m.carte && !m.moyen_paiement) return "ajouter un moyen de paiement (carte de débit Visa ou Mastercard) dans Mellow, onglet Finances : c'est la seule étape qui reste";
  return "rien côté posteur d'après Mellow : son compte doit passer « prêt » (synchronisation à faire de notre côté)";
}

/** La fiche en texte pour le modèle (et pour l'équipe). `exclure` : la demande en cours (déjà dans la conversation). */
export function ficheV2Texte(f: FicheV2 | null, o: { exclureDemande?: string | null; maintenant?: Date } = {}): string {
  if (!f) return "FICHE : personne introuvable dans l'OS (aucun posteur relié à ce numéro / ce compte).";
  const b = (f.base ?? {}) as Record<string, unknown>;
  const p = f.profil ?? {};
  const pays = (b.pays as string | null) ?? null;
  const lignes: string[] = [];
  lignes.push(
    `- ${p.prenom ?? "?"} · pays ${pays ?? "?"} · langues du profil : ${(p.langues ?? []).join(", ") || "?"} · langue de ses comptes : ${(p.langue_comptes ?? []).join(", ") || "?"} · ` +
      `canal de paie : ${nomCanal(p.canal_paie)} · statut : ${b.statut ?? (p.actif ? "actif" : "inactif")} · 1re semaine de posts : ${jour(p.debut)} · zone ${b.zone ?? "?"} · ` +
      `tarif ${b.tarif ?? "?"} $ par semaine et par compte · Slack relié : ${oui(p.slack_relie)} · WhatsApp : ${p.whatsapp?.connu ? (p.whatsapp.stop ? "STOP" : "oui") : "non"}`,
  );
  if (p.canal_paie === "mellow" || f.mellow) {
    const m = f.mellow;
    if (!m) lignes.push("- Mellow : pas encore de fiche (pas encore invité).");
    else {
      const blocages = m.blocages && (Array.isArray(m.blocages) ? m.blocages.length : Object.keys(m.blocages as object).length) ? JSON.stringify(m.blocages) : "aucun";
      lignes.push(
        `- Mellow : invitation envoyée le ${jour(m.invite_at)} à ${m.email_invitation ?? "?"} ; inscrit : ${oui(m.inscrit)} ; email confirmé : ${oui(m.email_confirme)} ; ` +
          `téléphone confirmé : ${oui(m.tel_confirme)} ; profil complet : ${oui(m.profil_complet)} ; vérifié : ${oui(m.verifie)} ; carte : ${oui(m.carte)} ; ` +
          `moyen de paiement : ${oui(m.moyen_paiement)} ; prêt à être payé : ${oui(m.pret)}${m.pret_at ? ` (depuis le ${jour(m.pret_at)})` : ""} ; blocages : ${blocages}` +
          `${m.erreur ? ` ; erreur de lecture : ${m.erreur}` : ""} (lu chez Mellow le ${heure(m.lu_chez_mellow_at)})`,
      );
      lignes.push(`- Étape Mellow qui lui manque : ${etapeMellowV2(m, pays)}.`);
    }
  }
  const manque = Array.isArray(b.manque) ? (b.manque as string[]) : [];
  if (manque.length) lignes.push(`- Ce que son dashboard lui demande encore : ${manque.join(" | ")}`);
  for (const c of f.comptes ?? []) {
    const w = c.warmup_debut
      ? `warm-up commencé le ${jour(c.warmup_debut)}, fin le ${jour(c.warmup_fin)}${c.warmup_jours_restants != null ? ` (${c.warmup_jours_restants} jour(s) restant(s))` : ""}`
      : "warm-up pas commencé (bouton « Start warmup » pas cliqué)";
    const ab = c.abonnements_releves != null
      ? `abonnements relevés sur son TikTok : ${c.abonnements_releves} (le ${heure(c.releve_at)})`
      : c.compte_tiktok_trouve === false ? "compte TikTok introuvable au dernier relevé" : "abonnements pas encore relevés";
    lignes.push(`- Compte TikTok @${c.handle ?? "?"} (${c.actif ? "actif" : "inactif"}, langue ${c.langue ?? "?"}) : ${w} ; ${ab} ; warm-up validé : ${oui(c.warmup_pret)}` +
      `${c.premiers_posts_le ? ` ; premiers posts le ${jour(c.premiers_posts_le)}` : ""}${c.non_renouveler ? " ; NE PAS RENOUVELER" : ""}`);
  }
  const posts = f.posts_semaine?.liste ?? [];
  if (posts.length) {
    const lundi = f.posts_semaine?.lundi ?? "";
    const cette = posts.filter((x) => (x.prevu ?? "") >= lundi);
    const avant = posts.filter((x) => (x.prevu ?? "") < lundi);
    const compter = (l: typeof posts) => {
      const n = (e: string) => l.filter((x) => x.etat === e).length;
      return `${l.length} prévus : ${n("fait")} faits, ${n("manque")} manqués, ${n("lien_casse")} liens cassés, ${n("aujourd_hui")} aujourd'hui, ${n("a_venir")} à venir`;
    };
    lignes.push(`- Posts de la semaine du ${lundi} : ${compter(cette)}${avant.length ? ` ; semaine d'avant : ${compter(avant)}` : ""}`);
    for (const x of cette.slice(0, 21)) {
      lignes.push(`  · ${x.prevu} @${x.compte ?? "?"} : ${x.etat}${x.lien ? ` (${x.lien})` : ""}${x.son ? ` ; son « ${x.son} »${x.son_lien === false ? " (sans lien)" : ""}` : ""}${x.erreur ? ` ; erreur ${x.erreur}` : ""} [post ${x.post_id ?? "?"}]`);
    }
  } else {
    lignes.push(`- Posts de la semaine du ${f.posts_semaine?.lundi ?? "?"} : aucun post prévu.`);
  }
  const pp = f.prochain_paiement;
  if (pp) {
    const calc = pp.calcul_de_la_semaine as Record<string, unknown> | null | undefined;
    lignes.push(
      `- Prochain paiement : ${pp.date ? `lundi ${pp.date}` : "date selon le minimum du prestataire (voir paie Ruul)"} pour la semaine du ${pp.pour_la_semaine_du ?? "?"}` +
        `${pp.pas_encore_commence ? " (sa première semaine : il n'a pas encore commencé)" : ""} ; ` +
        (calc && calc.montant != null
          ? `montant calculé pour cette semaine : ${calc.montant} $ (${calc.faits ?? "?"} posts faits sur ${calc.prevus ?? "?"}, statut ${calc.statut ?? "?"})`
          : `montant prévu si tous les posts sont faits : ${pp.montant_prevu_si_tous_les_posts_faits ?? "?"} $ (${pp.tarif_semaine_par_compte ?? "?"} $ × ${pp.comptes_actifs ?? "?"} compte(s))`),
    );
  }
  const ps = f.paie_semaines ?? [];
  if (ps.length) {
    lignes.push(`- Semaines de paie : ${ps.map((s) => `${s.semaine} ${s.montant ?? "?"} $ ${s.statut ?? "?"}${s.paye_at ? ` payée le ${jour(s.paye_at)}` : ""} (${s.faits ?? "?"}/${s.prevus ?? "?"} posts)`).join(" ; ")}`);
  }
  const paie = f.paie ?? {};
  const taches = (paie.mellow_taches ?? []) as Record<string, unknown>[];
  if (taches.length) {
    lignes.push(`- Tâches de paie Mellow : ${taches.map((t) => `${t.semaine ?? "?"} ${t.montant ?? "?"} ${t.devise ?? ""} ${t.statut ?? "?"}${t.payee_at ? ` payée le ${jour(t.payee_at)}` : ""}${t.erreur ? ` (erreur ${String(t.erreur).slice(0, 80)})` : ""}`).join(" ; ")}`);
  }
  const ruul = (paie.ruul_lignes ?? []) as Record<string, unknown>[];
  if (ruul.length) {
    lignes.push(`- Anciennes lignes Ruul : ${ruul.map((r) => `${r.semaine ?? "?"} ${r.montant ?? "?"} $ ${r.statut ?? "?"}${r.paye_at ? ` payée le ${jour(r.paye_at)}` : ""}${r.raison_report ? ` (${String(r.raison_report).slice(0, 60)})` : ""}`).join(" ; ")}`);
  }
  const demandes = (f.demandes_support ?? []).filter((d) => d.id !== o.exclureDemande);
  if (demandes.length) {
    lignes.push("- Ses demandes support précédentes (et nos réponses) :");
    for (const d of demandes.slice(0, 6)) {
      lignes.push(`  · ${heure(d.at)} [${d.canal ?? "?"}, ${d.statut ?? "?"}] « ${(d.texte ?? "").replace(/\s+/g, " ").slice(0, 160)} »` +
        `${d.notre_reponse ? ` → nous : « ${d.notre_reponse.replace(/\s+/g, " ").slice(0, 220)} »` : ""}`);
      for (const e of (d.echanges ?? []).filter((e) => e.de !== "posteur" && e.texte !== d.notre_reponse).slice(-2)) {
        lignes.push(`    ${e.de === "bot" ? "nous" : e.de} (${heure(e.at)}) : « ${e.texte.replace(/\s+/g, " ").slice(0, 200)} »`);
      }
    }
  }
  return `FICHE DU POSTEUR (données de l'OS, lues à l'instant ; montants en dollars sauf devise indiquée)\n${lignes.join("\n")}`;
}

/** Les réponses déjà données à cette personne (nous : bot et équipe), pour ne jamais répéter. */
export function reponsesDejaDonnees(f: FicheV2 | null): string[] {
  const out: string[] = [];
  for (const d of f?.demandes_support ?? []) {
    if (d.notre_reponse) out.push(d.notre_reponse);
    for (const e of d.echanges ?? []) if (e.de !== "posteur" && e.texte) out.push(e.texte);
  }
  return [...new Set(out)];
}

/** La langue la plus probable du posteur d'après sa fiche (langue de ses comptes, puis de son profil hors anglais/français). */
export function langueFiche(f: FicheV2 | null): string | null {
  const c = (f?.profil?.langue_comptes ?? []).filter(Boolean);
  if (c.length === 1) return c[0]!;
  const l = (f?.profil?.langues ?? []).filter((x) => x && x !== "en" && x !== "fr");
  return l[0] ?? c[0] ?? null;
}

/**
 * La fiche complète du posteur, lue à chaque réponse (support_fiche_v2 + support_contexte_paie). Ne lève pas : null si la
 * personne est introuvable ou si la lecture échoue (le bot le sait et escalade s'il lui faut un fait).
 */
export async function fichePosteurSupport(db: Db, posterId: string | null): Promise<FicheV2 | null> {
  if (!posterId) return null;
  const [fiche, paie] = await Promise.all([
    db.rpc("support_fiche_v2", { p_poster: posterId }),
    db.rpc("support_contexte_paie", { p_poster: posterId }),
  ]);
  if (paie.error) console.warn(`[support v2] contexte paie : ${paie.error.message}`);
  let f = (fiche.data ?? null) as FicheV2 | null;
  if (fiche.error) {
    // La fonction SQL manque (migration pas encore appliquée) ou a échoué : la même fiche, lue table par table.
    console.warn(`[support v2] fiche (support_fiche_v2) : ${fiche.error.message} ; lecture directe`);
    try {
      f = await ficheDepuisTables(db, posterId);
    } catch (e) {
      console.warn(`[support v2] fiche (tables) : ${e instanceof Error ? e.message : e}`);
      return null;
    }
  }
  if (!f) return null;
  return { ...f, paie: (paie.data ?? null) as Record<string, unknown> | null };
}

/** Le jour (AAAA-MM-JJ) à Paris et le lundi de sa semaine. */
export function jourEtLundiParis(maintenant = new Date()): { jour: string; lundi: string } {
  const jourIso = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
  const d = new Date(`${jourIso}T12:00:00Z`);
  const decalage = (d.getUTCDay() + 6) % 7;
  return { jour: jourIso, lundi: new Date(d.getTime() - decalage * 86_400_000).toISOString().slice(0, 10) };
}

const plusJours = (jourIso: string, n: number) => new Date(Date.parse(`${jourIso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * La fiche du posteur lue table par table (même contenu que support_fiche_v2) : repli quand la fonction SQL manque.
 * Lecture seule.
 */
export async function ficheDepuisTables(db: Db, poster: string, maintenant = new Date()): Promise<FicheV2 | null> {
  const { data: pr } = await db.from("profiles")
    .select("id, prenom, langues, canal_paie, is_active, cohorte_lundi, premiere_connexion_at, slack_user_id").eq("id", poster).maybeSingle();
  if (!pr) return null;
  const { jour: aujourdhui, lundi } = jourEtLundiParis(maintenant);
  const payee = pr.cohorte_lundi && pr.cohorte_lundi > lundi ? String(pr.cohorte_lundi) : lundi;
  const [base, contacts, mellow, comptes, paies, demandes] = await Promise.all([
    db.rpc("support_fiche", { p_poster: poster }),
    db.from("posteur_contacts").select("whatsapp_e164, whatsapp_optin_at, whatsapp_optout_at, maj_at").eq("poster_id", poster).not("whatsapp_e164", "is", null).order("maj_at", { ascending: false }).limit(1),
    db.from("mellow_posteurs").select("*").eq("poster_id", poster).maybeSingle(),
    db.from("comptes").select("id, handle_tiktok, is_active, langue, demarre_le, premiers_posts_le, warmup_started_at, warmup_ends_at, non_renouveler, type_compte, created_at")
      .eq("poster_id", poster).order("created_at"),
    db.from("paie_semaines").select("semaine, prevus, faits, manques, nb_comptes, tarif, montant, montant_corrige, statut, calcule_at, paye_at, raison")
      .eq("poster_id", poster).order("semaine", { ascending: false }).limit(6),
    db.from("support_demandes").select("id, cree_at, source, statut, niveau, categorie, texte, bot_reponse").eq("poster_id", poster).order("cree_at", { ascending: false }).limit(10),
  ]);
  const b = (base.data ?? null) as Record<string, unknown> | null;
  const tarif = b && b.tarif != null && b.tarif !== "" ? Number(b.tarif) : null;
  const ilYa30j = new Date(maintenant.getTime() - 30 * 86_400_000).toISOString();
  const cs = ((comptes.data ?? []) as Record<string, unknown>[])
    .filter((c) => (c.type_compte ?? "perso") === "perso" && (c.is_active || String(c.created_at) > ilYa30j));
  const ids = cs.map((c) => String(c.id));
  const [releves, prets, posts] = await Promise.all([
    ids.length
      ? db.from("ckd_warmup_releves").select("compte_id, existe, abonnements, releve_at").in("compte_id", ids).not("existe", "is", null).order("releve_at", { ascending: false }).limit(200)
      : Promise.resolve({ data: [] }),
    Promise.all(ids.map((id) => db.rpc("compte_pret", { p_compte: id }).then((r: { data: unknown }) => r.data as boolean | null).catch(() => null))),
    ids.length
      ? db.from("posts").select("id, compte_id, date_publication_prevue, publie_at, publie_url, musique_titre, musique_url, pipeline_erreur, est_test, pipeline_statut")
        .in("compte_id", ids).eq("pipeline_statut", "done").gte("date_publication_prevue", plusJours(lundi, -7)).lte("date_publication_prevue", plusJours(lundi, 6)).limit(300)
      : Promise.resolve({ data: [] }),
  ]);
  const dernierReleve = new Map<string, Record<string, unknown>>();
  for (const r of (releves.data ?? []) as Record<string, unknown>[]) if (!dernierReleve.has(String(r.compte_id))) dernierReleve.set(String(r.compte_id), r);
  const handle = new Map(cs.map((c) => [String(c.id), (c.handle_tiktok as string | null) ?? null]));
  const m = (mellow.data ?? null) as Record<string, unknown> | null;
  const ps = (paies.data ?? []) as Record<string, unknown>[];
  const semaine = ps.find((x) => x.semaine === payee) ?? null;
  const ds = (demandes.data ?? []) as Record<string, unknown>[];
  const { data: msgs } = ds.length
    ? await db.from("support_messages").select("demande_id, auteur, cree_at, texte").in("demande_id", ds.map((d) => String(d.id))).order("cree_at").limit(200)
    : { data: [] };
  const actifs = cs.filter((c) => c.is_active).length;
  const contact = ((contacts.data ?? []) as Record<string, unknown>[])[0];
  return {
    base: b,
    profil: {
      prenom: pr.prenom ?? null, langues: pr.langues ?? null,
      langue_comptes: [...new Set(cs.filter((c) => c.is_active).map((c) => c.langue as string).filter(Boolean))],
      canal_paie: pr.canal_paie ?? "upwork", actif: pr.is_active ?? null, debut: pr.cohorte_lundi ?? null, premiere_connexion: pr.premiere_connexion_at ?? null,
      slack_relie: !!pr.slack_user_id,
      whatsapp: contact ? { connu: true, optin: !!contact.whatsapp_optin_at, stop: !!contact.whatsapp_optout_at } : null,
    },
    mellow: m
      ? {
        email_invitation: (m.email as string) ?? null, invite_at: ((m.mellow_invite_at ?? m.invite_at) as string) ?? null, inscrit: m.inscrit as boolean,
        email_confirme: m.email_confirme as boolean, tel_confirme: m.tel_confirme as boolean, profil_complet: m.profil_complet as boolean, verifie: m.verifie as boolean,
        carte: m.carte as boolean, moyen_paiement: m.moyen_paiement as boolean, contrat_signe: m.contrat_signe as boolean, pret: m.pret as boolean,
        pret_at: (m.pret_at as string) ?? null, blocages: m.blocages ?? null, lu_chez_mellow_at: (m.lu_at as string) ?? null, erreur: (m.erreur as string) ?? null,
      }
      : null,
    comptes: cs.map((c, i) => {
      const r = dernierReleve.get(String(c.id));
      const fin = c.warmup_ends_at ? Date.parse(String(c.warmup_ends_at)) : null;
      return {
        handle: (c.handle_tiktok as string) ?? null, actif: c.is_active as boolean, langue: (c.langue as string) ?? null, demarre_le: (c.demarre_le as string) ?? null,
        premiers_posts_le: (c.premiers_posts_le as string) ?? null, warmup_debut: (c.warmup_started_at as string) ?? null, warmup_fin: (c.warmup_ends_at as string) ?? null,
        warmup_jours_restants: fin == null ? null : Math.max(0, Math.ceil((fin - maintenant.getTime()) / 86_400_000)), warmup_pret: prets[i] ?? null,
        abonnements_releves: (r?.abonnements as number) ?? null, compte_tiktok_trouve: (r?.existe as boolean) ?? null, releve_at: (r?.releve_at as string) ?? null,
        non_renouveler: (c.non_renouveler as boolean) ?? null,
      };
    }),
    posts_semaine: {
      lundi, aujourdhui,
      liste: ((posts.data ?? []) as Record<string, unknown>[]).filter((p) => !p.est_test)
        .sort((a, b) => String(a.date_publication_prevue).localeCompare(String(b.date_publication_prevue)))
        .map((p) => {
          const prevu = String(p.date_publication_prevue);
          const etat = p.publie_at && p.publie_url && !/tiktok\.com/i.test(String(p.publie_url)) ? "lien_casse"
            : p.publie_at ? "fait" : prevu < aujourdhui ? "manque" : prevu === aujourdhui ? "aujourd_hui" : "a_venir";
          return {
            post_id: String(p.id), compte: handle.get(String(p.compte_id)) ?? null, prevu, publie_at: (p.publie_at as string) ?? null, lien: (p.publie_url as string) ?? null,
            etat, son: (p.musique_titre as string) ?? null, son_lien: p.musique_url != null, erreur: p.pipeline_erreur ? String(p.pipeline_erreur).slice(0, 200) : null,
          };
        }),
    },
    prochain_paiement: {
      date: pr.canal_paie === "ruul" ? null : plusJours(payee, 7), pour_la_semaine_du: payee, pas_encore_commence: !!(pr.cohorte_lundi && pr.cohorte_lundi > lundi),
      canal: pr.canal_paie ?? "upwork", tarif_semaine_par_compte: tarif, comptes_actifs: actifs,
      montant_prevu_si_tous_les_posts_faits: tarif == null ? null : tarif * Math.max(actifs, 1),
      calcul_de_la_semaine: semaine ? { ...semaine, montant: semaine.montant_corrige ?? semaine.montant } : null,
    },
    paie_semaines: ps.slice(0, 5).map((x) => ({
      semaine: String(x.semaine), prevus: x.prevus as number, faits: x.faits as number, manques: x.manques as number, montant: (x.montant_corrige ?? x.montant) as number | null,
      statut: (x.statut as string) ?? null, paye_at: (x.paye_at as string) ?? null, raison: x.raison ? String(x.raison).slice(0, 200) : null,
    })),
    demandes_support: ds.map((d) => ({
      id: String(d.id), at: String(d.cree_at), canal: (d.source as string) ?? null, statut: (d.statut as string) ?? null, niveau: (d.niveau as string) ?? null,
      categorie: (d.categorie as string) ?? null, texte: d.texte ? String(d.texte).slice(0, 300) : null, notre_reponse: d.bot_reponse ? String(d.bot_reponse).slice(0, 500) : null,
      echanges: ((msgs ?? []) as Record<string, unknown>[]).filter((x) => x.demande_id === d.id).slice(-8)
        .map((x) => ({ de: String(x.auteur), at: String(x.cree_at), texte: String(x.texte ?? "").slice(0, 400) })),
    })),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Candidat (Join) : sa candidature, en lecture seule (le système de tickets d'Adrien n'est pas touché)
// ---------------------------------------------------------------------------------------------------------------

export interface CandidatV2 {
  pays: string | null;
  zone: string | null;
  decision: string | null;
  decision_at: string | null;
  cohorte: string | null;
  email_donne: boolean;
  candidature_at: string | null;
  compte_cree: boolean;
}

const EMAIL_TEXTE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** Les adresses email écrites dans des messages. */
export function emailsDans(textes: readonly string[]): string[] {
  return [...new Set(textes.flatMap((t) => [...String(t).matchAll(EMAIL_TEXTE)].map((m) => m[0].toLowerCase())))].slice(0, 5);
}

/** La candidature Join d'une personne inconnue (par son numéro WhatsApp ou une adresse qu'elle a écrite). Ne lève pas. */
export async function ficheCandidat(db: Db, o: { e164?: string | null; emails?: readonly string[] }): Promise<CandidatV2 | null> {
  try {
    const colonnes = "pays, decision, decision_at, cohorte, email, cree_at, profile_id, test";
    let ligne: Record<string, unknown> | null = null;
    if (o.e164) {
      const { data } = await db.from("join_candidatures").select(colonnes).eq("whatsapp_e164", o.e164).order("cree_at", { ascending: false }).limit(1);
      ligne = ((data ?? []) as Record<string, unknown>[])[0] ?? null;
    }
    if (!ligne && o.emails?.length) {
      const { data } = await db.from("join_candidatures").select(colonnes).in("email", [...o.emails]).order("cree_at", { ascending: false }).limit(1);
      ligne = ((data ?? []) as Record<string, unknown>[])[0] ?? null;
    }
    if (!ligne || ligne.test === true) return null;
    const pays = (ligne.pays as string | null) ?? null;
    const { data: z } = pays
      ? await db.from("zones_paie_pays").select("zone").eq("pays", pays).is("retire_at", null).limit(1)
      : { data: [] };
    return {
      pays,
      zone: (((z ?? []) as { zone: string }[])[0]?.zone) ?? null,
      decision: (ligne.decision as string | null) ?? null,
      decision_at: (ligne.decision_at as string | null) ?? null,
      cohorte: (ligne.cohorte as string | null) ?? null,
      email_donne: !!ligne.email,
      candidature_at: (ligne.cree_at as string | null) ?? null,
      compte_cree: !!ligne.profile_id,
    };
  } catch (e) {
    console.warn(`[support v2] candidature : ${e instanceof Error ? e.message : e}`);
    return null;
  }
}

export function candidatTexte(c: CandidatV2): string {
  return `FICHE : pas de compte posteur ; c'est un CANDIDAT (candidature Join du ${jour(c.candidature_at)}) : pays déclaré ${c.pays ?? "?"}, ` +
    `${c.zone ? `zone de paie ${c.zone}` : "pays absent des zones de paie (aucun tarif : l'équipe confirme avant toute signature)"} ; décision ${c.decision ?? "en attente"}` +
    `${c.decision_at ? ` le ${jour(c.decision_at)}` : ""} ; cohorte ${jour(c.cohorte)} ; email déjà donné : ${c.email_donne ? "oui (ne pas le redemander)" : "non"} ; ` +
    `compte posteur créé : ${c.compte_cree ? "oui" : "non (contrat pas encore signé)"}.`;
}
