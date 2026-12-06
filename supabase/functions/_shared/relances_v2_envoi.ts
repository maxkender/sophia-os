/**
 * 04/12 (Max, « relances cohérentes ») : les relances v2, la partie base + réseau, partagée par recrues-check,
 * whatsapp et ruul. La logique (calendrier, priorités, règle globale) est dans relances_v2.ts et garde_relances.ts
 * (testées sans réseau).
 *
 * Rien ici n'est appelé tant que le réglage relances_v2 n'est pas sur « on » (lireRelancesV2 : absent → « off »).
 *
 *   - gardeGlobaleV2 : la règle commune à toutes les familles (relances_bloquees, heures locales, une relance par
 *     jour tous canaux confondus, plus rien après 3 messages sans réaction), relue juste avant un envoi ;
 *   - compagnonsV2 : la même relance sur WhatsApp (modèle approuvé chez Meta, langue du posteur) et par email (traduit
 *     dans sa langue), sauf sur un canal déjà utilisé par cette relance.
 */
import { type EnvoiJournal, localDe, refusGlobal, type CategorieGlobale } from "./garde_relances.ts";
import { fuseauV2, lireReglageV2, type ReglageV2 } from "./relances_v2.ts";
import { messageErreur, type serviceClient } from "./supabase.ts";
import { aideDejaDite, envoyerEmailSite, PIED_EN, rendreEmailRuul } from "./ruul.ts";
import { normaliserLangue, traduireChamps } from "./traduction_email.ts";
import { contactWhatsApp, envoyerWhatsApp, lireModeWhatsApp, modelesApprouves } from "./whatsapp_envoi.ts";
import { modeLive } from "./whatsapp.ts";

type Db = ReturnType<typeof serviceClient>;

const URL_STOP = "https://mbikecieskoobeizixig.supabase.co/functions/v1/ruul";
const DASHBOARD = "https://sophia-marketing-orga.vercel.app";
const JOURS_JOURNAL = 14;

let reglageLu: { at: number; valeur: Promise<ReglageV2> } | null = null;

/** Le réglage relances_v2 (relu au plus une fois par minute) ; absent ou illisible : « off ». */
export function lireRelancesV2(db: Db): Promise<ReglageV2> {
  if (!reglageLu || Date.now() - reglageLu.at > 60_000) {
    reglageLu = {
      at: Date.now(),
      valeur: Promise.resolve(db.from("reglages").select("valeur").eq("cle", "relances_v2").maybeSingle())
        .then(({ data }) => lireReglageV2(data?.valeur))
        .catch(() => lireReglageV2(null)),
    };
  }
  return reglageLu.valeur;
}

export interface ContexteV2 {
  pays: string | null;
  fuseau: string;
  reaction_at: string | null;
  bloque: string | null;
}

/** Le pays, le fuseau, le dernier signe de vie et le blocage du posteur (relances_v2_contexte, 0953). */
export async function contexteV2(db: Db, posterId: string): Promise<ContexteV2> {
  const { data, error } = await db.rpc("relances_v2_contexte", { p_poster: posterId });
  if (error) throw new Error(`relances_v2_contexte : ${error.message}`);
  const l = ((data ?? []) as { pays: string | null; reaction_at: string | null; bloque: string | null }[])[0];
  return { pays: l?.pays ?? null, fuseau: fuseauV2(l?.pays), reaction_at: l?.reaction_at ?? null, bloque: l?.bloque ?? null };
}

/** Ce qui est parti au posteur depuis 14 jours, tous canaux (relances_v2_journal, 0953). */
export async function journalV2(db: Db, posterId: string, maintenant: Date): Promise<EnvoiJournal[]> {
  const depuis = new Date(maintenant.getTime() - JOURS_JOURNAL * 86_400_000).toISOString();
  const { data, error } = await db.rpc("relances_v2_journal", { p_poster: posterId, p_depuis: depuis }).limit(999);
  if (error) throw new Error(`relances_v2_journal : ${error.message}`);
  return ((data ?? []) as { source: string; type: string | null; at: string }[])
    .map((x) => ({ source: x.source, type: x.type ?? "", at: x.at }));
}

/**
 * La règle globale relue juste avant un envoi : la raison du refus, ou null. `signaler` : au plafond (3 messages sans
 * réaction), le posteur remonte dans Problèmes une fois (comme les relances d'installation, 0913). Une lecture en échec
 * ne bloque pas (comme les autres garde-fous) : l'erreur est journalisée.
 */
export async function gardeGlobaleV2(
  db: Db,
  o: { posterId: string; categorie: CategorieGlobale; maintenant: Date; reglage: ReglageV2; signaler?: boolean; contexte?: ContexteV2 },
): Promise<string | null> {
  let ctx: ContexteV2;
  let journal: EnvoiJournal[];
  try {
    ctx = o.contexte ?? await contexteV2(db, o.posterId);
    journal = await journalV2(db, o.posterId, o.maintenant);
  } catch (e) {
    console.warn(`[relances_v2] garde ${o.posterId} : ${messageErreur(e)}`);
    return null;
  }
  if (ctx.bloque) return `relance bloquée : ${ctx.bloque}`;
  const refus = refusGlobal({
    journal, categorie: o.categorie, maintenant: o.maintenant, fuseau: ctx.fuseau, heures: o.reglage.fenetre,
    reactions: [ctx.reaction_at], maxSansReaction: o.reglage.max_sans_reaction,
  });
  if (refus?.plafond && o.signaler) {
    const { error } = await db.rpc("probleme_ajouter", {
      p_type: "relances_sans_reaction", p_ref: `${o.posterId}:v2:${ctx.reaction_at ?? "jamais"}`,
      p_poster: o.posterId, p_contrat: null, p_categorie: "zero_post",
      p_resume: "3 messages sans réaction : l'OS ne relance plus",
      p_texte: "Ce posteur n'a réagi à aucun des 3 derniers messages (ni réponse, ni post, ni connexion). Plus aucune relance automatique : à décider (Kill, ou relance à la main).",
      p_at: o.maintenant.toISOString(), p_lien: null, p_canal: "os", p_par: null,
    });
    if (error) console.warn(`[relances_v2] Problèmes ${o.posterId} : ${error.message}`);
  }
  return refus?.raison ?? null;
}

let approuvesLus: { at: number; noms: Promise<Set<string>> } | null = null;
function approuves(db: Db): Promise<Set<string>> {
  if (!approuvesLus || Date.now() - approuvesLus.at > 300_000) {
    approuvesLus = { at: Date.now(), noms: modelesApprouves(db).catch(() => new Set<string>()) };
  }
  return approuvesLus.noms;
}

export interface Compagnon {
  posterId: string;
  prenom: string | null;
  /** Le type de la relance (nudges.type) et sa période : la clé anti-doublon des envois compagnons. */
  type: string;
  periode: string;
  /** Le texte anglais (traduit pour l'email). */
  objet: string;
  corps: string;
  /** Le lien du bouton de l'email (le dashboard par défaut). */
  lien?: string | null;
  /** Le modèle WhatsApp et ses variables (anglais ; la langue du posteur est choisie à l'envoi). */
  modele: string;
  variables: string[];
  /** Les canaux déjà utilisés par cette relance (« email », « whatsapp »…) : jamais deux fois le même. */
  dejaCanaux: readonly string[];
  reglage: ReglageV2;
}

/** La langue du posteur (celle de ses emails, email_langue_poster). */
async function langueDe(db: Db, posterId: string): Promise<string> {
  const { data } = await db.rpc("email_langue_poster", { p_poster: posterId });
  return normaliserLangue(typeof data === "string" ? data : "en");
}

/**
 * La même relance sur WhatsApp et par email, en plus de son canal habituel. Rend les canaux partis et les raisons
 * de ceux qui ne sont pas partis (jamais une erreur levée : la relance principale est déjà partie).
 */
export async function compagnonsV2(db: Db, c: Compagnon): Promise<{ partis: string[]; erreurs: string[] }> {
  const partis: string[] = [];
  const erreurs: string[] = [];
  const langue = await langueDe(db, c.posterId).catch(() => "en");

  if (c.reglage.canaux.whatsapp && !c.dejaCanaux.includes("whatsapp")) {
    try {
      const raison = await whatsappPossible(db, c);
      if (raison) erreurs.push(`whatsapp : ${raison}`);
      else {
        const ct = await contactWhatsApp(db, c.posterId);
        const r = await envoyerWhatsApp(db, {
          e164: ct.e164!, posterId: c.posterId, motif: `compagnon:${c.type}`, cle: `compagnon:${c.type}:${c.posterId}:${c.periode}`,
          modele: { nom: c.modele, langue: "en", variables: c.variables }, langueCible: langue, sauterSiInjoignable: true,
        });
        if (r.ok) partis.push("whatsapp");
        else erreurs.push(`whatsapp : ${r.erreur ?? r.statut}`);
      }
    } catch (e) {
      erreurs.push(`whatsapp : ${messageErreur(e)}`);
    }
  }

  if (c.reglage.canaux.email && !c.dejaCanaux.includes("email")) {
    try {
      const { data: adresse } = await db.rpc("ruul_adresse_joignable", { p_poster: c.posterId });
      if (typeof adresse !== "string" || !adresse) erreurs.push("email : pas d'adresse valide");
      else {
        const { data: pr } = await db.from("profiles").select("ruul_jeton").eq("id", c.posterId).maybeSingle();
        const jeton = (pr?.ruul_jeton as string | null) ?? null;
        const lienStop = jeton ? `${URL_STOP}?stop=${jeton}` : DASHBOARD;
        const secrets = [c.prenom ?? ""].filter(Boolean);
        const [{ champs: t }, { champs: pied }] = await Promise.all([
          traduireChamps(db, langue, { objet: c.objet, corps: c.corps }, secrets),
          traduireChamps(db, langue, { ...PIED_EN }),
        ]);
        const e = rendreEmailRuul({
          objet: t.objet, corps: t.corps, titre: "Vik Studios", lienStop, langue, pied, aideDansTexte: aideDejaDite(c.corps),
          bouton: { texte: "Open my dashboard", lien: c.lien || DASHBOARD },
        });
        const r = await envoyerEmailSite(adresse, t.objet, e.html, e.texte, lienStop, ["relance_v2", c.type]);
        if (r.ok) partis.push("email");
        else erreurs.push(`email : ${r.erreur ?? "échec"}`);
      }
    } catch (e) {
      erreurs.push(`email : ${messageErreur(e)}`);
    }
  }
  return { partis, erreurs };
}

/**
 * Pourquoi la doublure WhatsApp ne part pas (null : elle peut) : WhatsApp en live sans le second verrou
 * (whatsapp_relances.live), pas de numéro, pas d'accord ou accord retiré, modèle pas encore APPROVED chez Meta.
 * Le mode test de WhatsApp (numéros autorisés seuls) est revérifié par envoyerWhatsApp.
 */
async function whatsappPossible(db: Db, c: Pick<Compagnon, "posterId" | "modele">): Promise<string | null> {
  const mode = await lireModeWhatsApp(db);
  if (modeLive(mode)) {
    const { data } = await db.from("reglages").select("valeur").eq("cle", "whatsapp_relances").maybeSingle();
    if ((data?.valeur as { live?: unknown } | null)?.live !== true) return "live : réglage whatsapp_relances.live éteint";
  }
  const ct = await contactWhatsApp(db, c.posterId);
  if (!ct.e164) return "pas de numéro";
  if (!ct.optin) return "pas d'accord WhatsApp";
  if (ct.optout) return "accord retiré (STOP)";
  if (!(await approuves(db)).has(c.modele)) return `modèle ${c.modele} pas encore approuvé chez Meta`;
  return null;
}

/** La date locale du posteur (la période d'une relance). */
export function periodeLocale(fuseau: string, maintenant: Date): string {
  return localDe(maintenant, fuseau).date;
}
