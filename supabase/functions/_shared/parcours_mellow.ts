/**
 * 03/12 (Max) : les relances Mellow (Mellow remplace Ruul ; les posteurs US restent sur Ruul et gardent leurs relances
 * Ruul). Partie sans réseau ni base (testée) : qui relancer, quand, et le texte (anglais, traduit à l'envoi).
 *
 *   Une fois par jour au plus, à un posteur Mellow (canal_paie = 'mellow') invité sur Mellow et pas encore prêt :
 *   un email avec l'étape qui lui manque (invitation, profil, vérification si son pays l'exige, carte). 7 relances au
 *   plus, puis plus rien. Jamais un posteur arrêté, en STOP ou « ne plus contacter ». Les excuses pour le changement
 *   sont dans la 1re relance seulement.
 */
import { etapeMellow, type EtapeMellow, type SuiviMellow, TEXTES_MELLOW, texteEtapeMellow } from "./mellow_bot.ts";

export const MAX_RELANCES_MELLOW = 7;
/** La 1re relance part au plus tôt le lendemain de l'invitation (l'email de Mellow arrive d'abord). */
export const DELAI_APRES_INVITATION_H = 20;
/** Les relances partent entre 9 h et 20 h (Paris). */
export const FENETRE_MELLOW = { debut: 9, fin: 20 } as const;
const PARIS = "Europe/Paris";

export interface EtatRelanceMellow extends SuiviMellow {
  poster_id: string;
  prenom: string | null;
  canal_paie: string | null;
  actif: boolean;
  /** STOP, arrêt, « ne plus contacter » (ne_plus_contacter_bloque, relances_stop_at). */
  bloque: boolean;
  pays: string | null;
  /** Les relances Mellow déjà envoyées (mellow_relances). */
  relances: number;
  derniere_at: string | null;
}

export type DecisionRelanceMellow =
  | { envoyer: true; etape: EtapeMellow; numero: number }
  | { envoyer: false; raison: string; etape: EtapeMellow | null };

/** AAAA-MM-JJ et l'heure à Paris. */
export function paris(d: Date): { jour: string; heure: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: PARIS, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(d).map((x) => [x.type, x.value]),
  );
  return { jour: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour) };
}

export function dansFenetreMellow(maintenant: Date): boolean {
  const h = paris(maintenant).heure;
  return h >= FENETRE_MELLOW.debut && h < FENETRE_MELLOW.fin;
}

/** Relancer aujourd'hui ? Seulement les posteurs Mellow (jamais un posteur Ruul : US, relances Ruul). */
export function decisionRelanceMellow(e: EtatRelanceMellow, maintenant: Date): DecisionRelanceMellow {
  const non = (raison: string, etape: EtapeMellow | null = null): DecisionRelanceMellow => ({ envoyer: false, raison, etape });
  if (e.canal_paie !== "mellow") return non(`canal de paie ${e.canal_paie ?? "?"} (pas Mellow)`);
  if (!e.actif) return non("inactif");
  if (e.bloque) return non("STOP / ne plus contacter");
  const etape = etapeMellow(e, e.pays);
  if (etape === "pas_invite") return non("pas encore invité sur Mellow", etape);
  if (etape === "pret") return non("compte Mellow prêt", etape);
  if (e.relances >= MAX_RELANCES_MELLOW) return non(`${MAX_RELANCES_MELLOW} relances déjà envoyées`, etape);
  if (e.invite_at && maintenant.getTime() - Date.parse(e.invite_at) < DELAI_APRES_INVITATION_H * 3_600_000) return non("invité il y a moins de 20 h", etape);
  if (e.derniere_at && paris(new Date(e.derniere_at)).jour === paris(maintenant).jour) return non("déjà relancé aujourd'hui", etape);
  return { envoyer: true, etape, numero: e.relances + 1 };
}

/** 07/12 (Max) : l'entrée de la 1re relance Mellow, à la place des excuses du 03/12. */
export const INTRO_RELANCE_MELLOW = "Your pay is waiting for you on Mellow. To receive it, you just need to finish one step.";

const OBJETS: Record<Exclude<EtapeMellow, "pas_invite" | "pret">, string> = {
  invitation: "Create your Mellow account to get paid",
  profil: "One step left on Mellow: complete your sign-up",
  verification: "Mellow: verify your identity to get paid",
  accord: "Mellow: accept the new agreement to get paid",
  carte: "Mellow: add your card to get paid",
};

/**
 * L'email de relance (anglais). La 1re relance s'excuse du changement ; ensuite, seulement l'étape. Pas de mot « bot »,
 * « IA » ni « automatique ». 03/12 (parcours Mellow) : `excuses` force le choix (une nouvelle recrue, jamais passée par
 * Ruul, n'a pas d'excuses à recevoir).
 */
export function emailRelanceMellow(
  e: SuiviMellow & Pick<EtatRelanceMellow, "prenom" | "pays">, numero: number, o: { excuses?: boolean } = {},
): { objet: string; corps: string } {
  const etape = etapeMellow(e, e.pays);
  const objet = etape === "pas_invite" || etape === "pret" ? "Your Mellow account" : OBJETS[etape];
  const prenom = (e.prenom ?? "").trim();
  const prochaine = texteEtapeMellow(e, e.pays);
  const paragraphes = [
    prenom ? `Hi ${prenom},` : "Hi,",
    // 07/12 (Max) : plus d'excuses du 03/12 dans la relance (datées) ; la phrase d'entrée dit que la paie attend.
    ...((o.excuses ?? numero <= 1) ? [INTRO_RELANCE_MELLOW] : []),
    `Your next step to get paid: ${prochaine}`,
    "The whole setup takes about 10 minutes: open the Mellow invitation email (check your spam), create your account with the email already filled in, complete your profile (your tax number is your national ID number in most countries) and add a Visa or Mastercard debit card (a card in your local currency works too, your bank converts). Once your Mellow account is ready, you're paid every Monday via Mellow, and the weeks you've already done are kept and paid on Mellow.",
    TEXTES_MELLOW.ligne_support,
    "Tell us only if Mellow refuses your email or says it already exists, or if you got no invitation after checking your spam: just reply to this email.",
  ];
  return { objet, corps: paragraphes.join("\n\n") };
}
