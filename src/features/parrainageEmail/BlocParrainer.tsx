import { Gift } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { cleDuLien } from "../../../supabase/functions/_shared/parrainage_upwork";

/** Statut d'un filleul, vu par le parrain. */
/** invited → applied → accepted → started → bonus paid (9/11) ; plus « liste d'attente » et « arrêté ». */
export type StatutFilleul = "attente" | "envoye" | "postule" | "accepte" | "actif" | "bonus_paye" | "arrete";

export interface Filleul {
  id: string;
  prenom: string;
  pays: string;
  statut: StatutFilleul;
  cree_at: string;
}

export interface PaysParrainable {
  code: string;
  nom: string;
  /** Recrutement ouvert et envoi automatique : l'email part. Sinon : liste d'attente. */
  ouvert: boolean;
}

export const LIBELLE_FILLEUL: Record<StatutFilleul, string> = {
  attente: "Waiting list",
  envoye: "Invited",
  postule: "Applied",
  accepte: "Accepted",
  actif: "Started",
  bonus_paye: "Bonus paid 🎉",
  arrete: "Stopped",
};

const COULEUR: Record<StatutFilleul, string> = {
  attente: "bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
  envoye: "bg-sky-100 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200",
  postule: "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200",
  accepte: "bg-violet-100 text-violet-900 dark:bg-violet-950/40 dark:text-violet-200",
  actif: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200",
  bonus_paye: "bg-emerald-200 text-emerald-950 dark:bg-emerald-900/50 dark:text-emerald-100",
  arrete: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

/** 09/12 (Max) : le bonus passe de 10 $ à 5 $ ; les amis invités avant le 9 décembre gardent 10 $. */
export const AVANT_9_DECEMBRE = "Friends you invited before December 9 still earn you $10.";

/** 17/12 (Max) : le bonus vient du réglage (bonus.parrainage_montant, rendu par mon_parrainage) ; 10 $ par défaut. */
export const BONUS_DEFAUT = 10;

/** 9/11 : « How it works », toujours visible (le texte de Max, mot pour mot ; le montant suit le réglage). */
export const COMMENT_CA_MARCHE = [
  "Your friend doesn't need Upwork or any freelancing account: they apply directly with the link we email them.",
  "Same job as yours: 2 posts a day, 7 days a week, warm-up first, start on a Monday, ongoing week after week.",
  "Your friend will see their weekly rate on their dashboard.",
  "Your $5 bonus is paid on Upwork, as a bonus on your current contract, the Monday after your friend completes their first full week of posts. Nothing to do.",
  "Tell your friend to watch their inbox (and spam folder): the email comes from Sophia.",
  "You can follow each referral's status here: invited → applied → accepted → started → bonus paid.",
  // 09/12 (Max) : 5 $ par ami invité à partir du 09/12 ; les amis invités avant gardent 10 $.
  AVANT_9_DECEMBRE,
];

/** 0592 : pour un posteur payé par Ruul, le bonus part avec sa paie Ruul (jamais Upwork). */
// 02/12 (Max) : plus de paie Ruul chaque lundi (minimum de 50 € par paiement) : le bonus part avec le paiement suivant.
export const BONUS_RUUL = "Your $5 bonus is added to your next Ruul payment once your friend completes their first full week of posts. Nothing to do.";

export const AMI_RUUL = "Your friend doesn't need any freelancing account: they apply directly with the link we email them.";

/** 03/12 (Max) : un parrain payé par Mellow (chaque lundi) : le bonus part avec son paiement Mellow. */
export const BONUS_MELLOW = "Your $5 bonus is added to your Mellow payment the Monday after your friend completes their first full week of posts. Nothing to do.";

export function commentCaMarche(ruul: boolean, mellow = false, montant: number = BONUS_DEFAUT): string[] {
  const lignes = !ruul && !mellow ? COMMENT_CA_MARCHE : COMMENT_CA_MARCHE.map((l) =>
    l.startsWith("Your $5 bonus is paid on Upwork") ? (mellow ? BONUS_MELLOW : BONUS_RUUL)
    : l.startsWith("Your friend doesn't need Upwork") ? AMI_RUUL
    : l);
  // 17/12 : le montant du réglage ; la ligne « avant le 9 décembre, 10 $ » n'a plus de sens dès que le bonus est à 10 $ ou plus.
  return lignes
    .filter((l) => !(l === AVANT_9_DECEMBRE && montant >= 10))
    .map((l) => l.replace("Your $5 bonus", `Your $${montant} bonus`));
}

/** 1130 : le statut d'un ami parrainé par Upwork, vu par le parrain. */
export type StatutFilleulUpwork = "verification" | "attente" | "invite" | "offre" | "accepte" | "expire" | "refuse";

export interface FilleulUpwork {
  id: string;
  prenom: string;
  pays: string;
  statut: StatutFilleulUpwork;
  /** Texte anglais d'un refus ou d'une attente (déjà rédigé côté base). */
  raison: string | null;
}

export const LIBELLE_FILLEUL_UPWORK: Record<StatutFilleulUpwork, string> = {
  verification: "Checking profile",
  attente: "Waiting list",
  invite: "Invited on Upwork",
  offre: "Offer sent",
  accepte: "Accepted 🎉",
  expire: "No answer",
  refuse: "Not possible",
};

const COULEUR_UPWORK: Record<StatutFilleulUpwork, string> = {
  verification: COULEUR.envoye,
  attente: COULEUR.attente,
  invite: COULEUR.postule,
  offre: COULEUR.accepte,
  accepte: COULEUR.actif,
  expire: COULEUR.arrete,
  refuse: COULEUR.arrete,
};

/** 1130 : un pays pour le parrainage via Upwork (le Brésil en pause = liste d'attente). */
export interface PaysUpwork {
  code: string;
  nom: string;
  ouvert: boolean;
  attente: boolean;
  /** Langue de l'invitation par défaut (celle du pays). */
  langue: string;
}

export interface PropsUpwork {
  pays: PaysUpwork[];
  filleuls: FilleulUpwork[];
  ceMois: number;
  maxMois: number;
  bonus: number;
  envoyer: (f: { lien: string; email: string | null; prenom: string; pays: string; langue: string; accord: boolean }) => Promise<{ attente: boolean }>;
}

/** 17/12 (Max) : l'ami a Upwork → lien obligatoire ; sinon email (payé par Mellow). */
export const TEXTE_UPWORK_OUI =
  "Paid through Upwork: add their Upwork profile link. We'll invite them on Upwork, and they just reply \"yes\" to get the offer.";
export const TEXTE_UPWORK_NON = "No Upwork needed: we email them the link to apply, and they're paid through Mellow.";
export const LIEN_OBLIGATOIRE =
  "To be paid through Upwork, add your friend's Upwork profile link (it looks like upwork.com/freelancers/~01…). Otherwise the referral won't count for Upwork.";

function nomLangue(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export const MAX_PAR_MOIS = 10;
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface PropsBlocParrainer {
  pays: PaysParrainable[];
  filleuls: Filleul[];
  /** Filleuls ajoutés ce mois-ci (10 au plus). */
  ceMois: number;
  envoyer: (f: { email: string; prenom: string; pays: string }) => Promise<{ attente: boolean }>;
  /** 0592 : le parrain est payé par Ruul (aucun texte Upwork). */
  ruul?: boolean;
  /** 03/12 : le parrain est payé par Mellow (aucun texte Upwork ni Ruul). */
  mellow?: boolean;
  /** 1130 : le parrainage via Upwork (absent tant qu'il n'est pas ouvert à ce posteur). */
  upwork?: PropsUpwork;
  /** 1131 : le bonus du parrain (réglage bonus.parrainage_montant). */
  bonus?: number;
}

/**
 * 8/11 : « Refer a friend » sur le dashboard du posteur. L'email part de
 * Sophia (site vik-studios-creators.com, expéditeur noreply@sophia-culture.com) dans la langue du pays de l'ami ; 10 amis par
 * mois au plus ; l'accord de l'ami est obligatoire.
 */
export function BlocParrainer({ pays, filleuls, ceMois, envoyer, ruul = false, mellow = false, upwork, bonus = BONUS_DEFAUT }: PropsBlocParrainer) {
  // 1130 : « Does your friend have Upwork? » ; rien de choisi au départ quand l'option existe.
  const [aUpwork, setAUpwork] = React.useState<boolean | null>(upwork ? null : false);
  const [email, setEmail] = React.useState("");
  const [prenom, setPrenom] = React.useState("");
  const [code, setCode] = React.useState("");
  const [accord, setAccord] = React.useState(false);
  const [etat, setEtat] = React.useState<{ envoi: boolean; fait: { prenom: string; attente: boolean } | null; erreur: string | null }>({
    envoi: false, fait: null, erreur: null,
  });
  const plein = ceMois >= MAX_PAR_MOIS;
  const pret = EMAIL_OK.test(email.trim()) && prenom.trim().length >= 1 && !!code && accord && !plein;
  const paysChoisi = pays.find((p) => p.code === code);

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pret) return;
    setEtat({ envoi: true, fait: null, erreur: null });
    try {
      const r = await envoyer({ email: email.trim().toLowerCase(), prenom: prenom.trim(), pays: code });
      setEtat({ envoi: false, fait: { prenom: prenom.trim(), attente: r.attente }, erreur: null });
      setEmail("");
      setPrenom("");
      setCode("");
      setAccord(false);
    } catch (err) {
      setEtat({ envoi: false, fait: null, erreur: (err as Error).message || "Something went wrong. Please try again." });
    }
  };

  return (
    <Card data-testid="bloc-parrainer">
      <CardContent className="space-y-4 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success-foreground">
            <Gift className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold">Refer a friend</h2>
            <p className="text-sm text-muted-foreground">
              Know someone who'd like this job? Add them here. You get a <b>${bonus} bonus</b> once they complete their first full week of posts.
            </p>
          </div>
        </div>

        <div className="rounded-lg border bg-muted/40 p-3 text-sm" data-testid="parrainer-comment">
          <h3 className="mb-1 font-semibold">How it works</h3>
          <ul className="list-disc space-y-1 pl-5">
            {commentCaMarche(ruul, mellow, bonus).map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>

        {etat.fait && (
          <p className="rounded-lg bg-success/10 p-3 text-sm" role="status" data-testid="parrainer-ok">
            {etat.fait.attente
              ? "We're not recruiting in this country right now, we'll contact your friend as soon as we are."
              : `Done! ${etat.fait.prenom} will get an email from Sophia in a few minutes. Tell them to look out for it 🙂`}
          </p>
        )}

        {upwork && (
          <fieldset className="space-y-2" data-testid="parrainer-a-upwork">
            <legend className="text-sm font-medium">Does your friend have Upwork?</legend>
            <div className="flex flex-wrap gap-2">
              {([true, false] as const).map((v) => (
                <label
                  key={String(v)}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${aUpwork === v ? "border-primary bg-primary/10 font-medium" : ""}`}
                >
                  <input type="radio" name="a-upwork" className="size-4" checked={aUpwork === v} onChange={() => setAUpwork(v)} />
                  {v ? "Yes, they have Upwork" : "No"}
                </label>
              ))}
            </div>
            {aUpwork !== null && <p className="text-xs text-muted-foreground">{aUpwork ? TEXTE_UPWORK_OUI : TEXTE_UPWORK_NON}</p>}
          </fieldset>
        )}

        {upwork && aUpwork === true && <FormulaireUpwork {...upwork} />}

        {aUpwork === false && (
        <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => void soumettre(e)}>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Friend's email</span>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" autoComplete="off" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">First name</span>
            <Input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Maria" autoComplete="off" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Country</span>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Country"
            >
              <option value="">Choose…</option>
              {pays.map((p) => (
                <option key={p.code} value={p.code}>{p.nom}</option>
              ))}
            </select>
          </label>
          <label className="flex items-start gap-2 text-sm sm:col-span-3">
            <input type="checkbox" className="mt-0.5 size-4" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
            <span>My friend agreed to receive an email from Sophia</span>
          </label>
          {paysChoisi && !paysChoisi.ouvert && (
            <p className="text-xs text-warning-foreground sm:col-span-3">
              We're not recruiting in this country right now, we'll contact your friend as soon as we are.
            </p>
          )}
          <p className="rounded-md border border-primary/30 bg-primary/5 p-2 text-sm font-medium sm:col-span-3" data-testid="parrainer-prevenir">
            👉 Let your friend know they'll receive an email from Sophia (check the spam folder too!)
          </p>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
            <Button type="submit" disabled={!pret || etat.envoi}>{etat.envoi ? "Sending…" : "Send the invitation"}</Button>
            <span className="text-xs text-muted-foreground">{Math.min(ceMois, MAX_PAR_MOIS)}/{MAX_PAR_MOIS} friends this month</span>
            {plein && <span className="text-xs text-warning-foreground">You've reached 10 friends this month. You can add more next month.</span>}
          </div>
          {etat.erreur && <p className="text-sm text-destructive sm:col-span-3">{etat.erreur}</p>}
        </form>
        )}

        {upwork && upwork.filleuls.length > 0 && (
          <div className="space-y-2" data-testid="mes-filleuls-upwork">
            <h3 className="text-sm font-semibold">Your friends on Upwork</h3>
            <ul className="divide-y rounded-lg border">
              {upwork.filleuls.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                  <span className="font-medium">{f.prenom}</span>
                  <span className="text-xs text-muted-foreground">{f.pays}</span>
                  <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium ${COULEUR_UPWORK[f.statut]}`}>{LIBELLE_FILLEUL_UPWORK[f.statut]}</span>
                  {f.raison && <span className="w-full text-xs text-muted-foreground">{f.raison}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {filleuls.length > 0 && (
          <div className="space-y-2" data-testid="mes-filleuls">
            <h3 className="text-sm font-semibold">Your friends</h3>
            <ul className="divide-y rounded-lg border">
              {filleuls.map((f) => (
                <li key={f.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="font-medium">{f.prenom}</span>
                  <span className="text-xs text-muted-foreground">{f.pays}</span>
                  <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium ${COULEUR[f.statut]}`}>{LIBELLE_FILLEUL[f.statut]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** 1130 : le formulaire « l'ami a Upwork » : lien de profil obligatoire, email facultatif. */
function FormulaireUpwork({ pays, ceMois, maxMois, bonus, envoyer }: PropsUpwork) {
  const [lien, setLien] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [prenom, setPrenom] = React.useState("");
  const [code, setCode] = React.useState("");
  const [langue, setLangue] = React.useState("");
  const [accord, setAccord] = React.useState(false);
  const [etat, setEtat] = React.useState<{ envoi: boolean; fait: { prenom: string; attente: boolean; email: boolean } | null; erreur: string | null }>({
    envoi: false, fait: null, erreur: null,
  });
  const cle = cleDuLien(lien);
  const paysChoisi = pays.find((p) => p.code === code);
  const emailSaisi = email.trim().length > 0;
  const emailOk = !emailSaisi || EMAIL_OK.test(email.trim());
  const plein = ceMois >= maxMois;
  const pret = cle.ok && emailOk && (!emailSaisi || accord) && prenom.trim().length >= 1 && !!code && !plein;
  const langues = paysChoisi ? Array.from(new Set([paysChoisi.langue, "en"])) : [];

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pret) return;
    setEtat({ envoi: true, fait: null, erreur: null });
    try {
      const r = await envoyer({
        lien: lien.trim(), email: emailSaisi ? email.trim().toLowerCase() : null, prenom: prenom.trim(), pays: code,
        langue: langue || paysChoisi?.langue || "en", accord,
      });
      setEtat({ envoi: false, fait: { prenom: prenom.trim(), attente: r.attente, email: emailSaisi }, erreur: null });
      setLien(""); setEmail(""); setPrenom(""); setCode(""); setLangue(""); setAccord(false);
    } catch (err) {
      setEtat({ envoi: false, fait: null, erreur: (err as Error).message || "Something went wrong. Please try again." });
    }
  };

  return (
    <div className="space-y-3" data-testid="parrainer-upwork">
      <p className="text-sm text-muted-foreground">
        Your bonus: <b>${bonus}</b> once your friend completes 2 weeks with 12+ posts.
      </p>
      {etat.fait && (
        <p className="rounded-lg bg-success/10 p-3 text-sm" role="status" data-testid="parrainer-upwork-ok">
          {etat.fait.attente
            ? `Thanks! ${etat.fait.prenom} is on our waiting list for this country. We'll invite them on Upwork as soon as we can.`
            : `Done! We'll check ${etat.fait.prenom}'s profile and invite them on Upwork. Tell them to watch their Upwork messages${etat.fait.email ? " and their inbox" : ""} 🙂`}
        </p>
      )}
      <form className="grid gap-3 sm:grid-cols-3" onSubmit={(e) => void soumettre(e)}>
        <label className="space-y-1 text-sm sm:col-span-3">
          <span className="font-medium">Friend's Upwork profile link</span>
          <Input value={lien} onChange={(e) => setLien(e.target.value)} placeholder="https://www.upwork.com/freelancers/~01…" autoComplete="off" />
          {lien.trim() !== "" && !cle.ok && <span className="block text-xs text-destructive">{LIEN_OBLIGATOIRE}</span>}
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">First name</span>
          <Input value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Maria" autoComplete="off" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Country</span>
          <select
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            value={code}
            onChange={(e) => { setCode(e.target.value); setLangue(""); }}
            aria-label="Country (Upwork)"
          >
            <option value="">Choose…</option>
            {pays.map((p) => <option key={p.code} value={p.code}>{p.nom}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Language</span>
          <select
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            value={langue || paysChoisi?.langue || ""}
            onChange={(e) => setLangue(e.target.value)}
            aria-label="Language"
            disabled={!paysChoisi}
          >
            {!paysChoisi && <option value="">Choose a country first</option>}
            {langues.map((l) => <option key={l} value={l}>{nomLangue(l)}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm sm:col-span-3">
          <span className="font-medium">Friend's email <span className="font-normal text-muted-foreground">(optional)</span></span>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" autoComplete="off" />
          {!emailOk && <span className="block text-xs text-destructive">Please enter a valid email address.</span>}
        </label>
        {emailSaisi && (
          <label className="flex items-start gap-2 text-sm sm:col-span-3">
            <input type="checkbox" className="mt-0.5 size-4" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
            <span>My friend agreed to receive an email from Sophia</span>
          </label>
        )}
        {paysChoisi?.attente && (
          <p className="text-xs text-warning-foreground sm:col-span-3">
            We have more creators than spots in this country right now: your friend goes on the waiting list.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <Button type="submit" disabled={!pret || etat.envoi}>{etat.envoi ? "Sending…" : "Refer on Upwork"}</Button>
          <span className="text-xs text-muted-foreground">{Math.min(ceMois, maxMois)}/{maxMois} Upwork friends this month</span>
          {plein && <span className="text-xs text-warning-foreground">You've reached {maxMois} friends this month. You can add more next month.</span>}
        </div>
        {etat.erreur && <p className="text-sm text-destructive sm:col-span-3">{etat.erreur}</p>}
      </form>
    </div>
  );
}
