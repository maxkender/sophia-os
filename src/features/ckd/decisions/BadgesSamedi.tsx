import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { localeDate } from "@/locales/localeDate";

import {
  type BrouillonSamedi,
  type ChoixSamedi,
  type DemandeArret,
  type ReportsPosteur,
  RAISONS_SANS_PAIE,
} from "./semaineComptes";
import { useFicheSamedi } from "./useFicheSamedi";
import type { RaisonSaisie } from "./samediChoix";

/**
 * Prompt 26 : Kill & don't pay : la raison obligatoire, le montant en jeu et
 * l'avertissement (le freelance a 7 jours pour accepter le remboursement).
 */
export function RaisonSansPaieSaisie({ posterId, lundi, valeur, onChange }: { posterId: string; lundi: string; valeur: RaisonSaisie; onChange: (r: RaisonSaisie) => void }) {
  const { t } = useTranslation();
  const fiche = useFicheSamedi(posterId, lundi, true);
  const p = "autoOnglets.decisions.liste.samedi.sansPaie";
  return (
    <Alert variant="error" className="text-xs" data-testid="raison-sans-paie">
      <AlertTitle>{t(`${p}.enJeu`, { montant: fiche.data?.semaine?.montant ?? "…" })}</AlertTitle>
      <AlertDescription className="gap-1.5">
      <p className="text-destructive">{t(`${p}.avertissement`)}</p>
      <div className="flex flex-wrap items-center gap-2 text-foreground">
        <select
          className="h-8 rounded-md border bg-background px-2"
          aria-label={t(`${p}.raison`)}
          value={valeur.code}
          onChange={(e) => onChange({ ...valeur, code: e.target.value as RaisonSaisie["code"] })}
        >
          <option value="">{t(`${p}.choisir`)}</option>
          {RAISONS_SANS_PAIE.map((r) => <option key={r} value={r}>{t(`${p}.raisons.${r}`)}</option>)}
        </select>
        <Input className="h-8 max-w-md" aria-label={t(`${p}.detail`)} placeholder={t(`${p}.detail`)} value={valeur.detail}
          onChange={(e) => onChange({ ...valeur, detail: e.target.value })} />
      </div>
      </AlertDescription>
    </Alert>
  );
}

/** 0494 : les reports du posteur (Postpone, Start Tuesday), sa première cohorte ; rouge quand la règle propose Kill & don't pay. */
export function CelluleReports({ r }: { r: ReportsPosteur | undefined }) {
  const { t } = useTranslation();
  if (!r) return <span className="text-xs text-muted-foreground">—</span>;
  const date = r.premiere_cohorte
    ? new Intl.DateTimeFormat(localeDate(), { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${r.premiere_cohorte}T12:00:00Z`))
    : "—";
  return (
    <div className="max-w-48 space-y-0.5 text-xs" data-testid="reports" data-regle={r.regle ? "oui" : "non"}>
      <p className={r.regle ? "font-medium text-destructive" : undefined}>
        {t("autoOnglets.decisions.liste.samedi.reports.compte", { reports: r.nb_reports, mardi: r.nb_mardi })}
      </p>
      <p className="text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.reports.premiere", { date, posts: r.posts })}</p>
      {r.regle && <Badge variant="error">{t(r.jamais_commence ? "autoOnglets.decisions.liste.samedi.reports.jamais" : "autoOnglets.decisions.liste.samedi.reports.deuxFois")}</Badge>}
    </div>
  );
}

/** 0492 : la décision préparée avant samedi (fiche Posters), par qui, quand, et sa note. */
export function BadgePreparee({ b }: { b: BrouillonSamedi }) {
  const { t } = useTranslation();
  const quand = b.maj_at
    ? new Intl.DateTimeFormat(localeDate(), { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" }).format(new Date(b.maj_at))
    : "—";
  return (
    <div className="mt-1 max-w-64 space-y-0.5 text-xs" data-testid="decision-preparee">
      <Badge variant={b.choix.startsWith("kill") ? "error" : "info"}>
        {t("autoOnglets.decisions.liste.samedi.preparee", { choix: t(`autoOnglets.decisions.liste.samedi.choix.${b.choix}`) })}
      </Badge>
      <p className="text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.prepareePar", { par: b.par_nom ?? "—", date: quand })}</p>
      {b.raison?.note && <p className="line-clamp-3 text-muted-foreground">« {b.raison.note} »</p>}
    </div>
  );
}

/** 0530 : « Kill · décidé le 3/11 dans Problèmes » (Max n'a rien à refaire, il peut changer d'avis). */
export function BadgeProblemes({ b, choix }: { b: BrouillonSamedi; choix: ChoixSamedi }) {
  const { t } = useTranslation();
  const date = b.raison?.decide_le
    ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(`${b.raison.decide_le}T12:00:00Z`))
    : "—";
  const double = b.raison?.choix_problemes === "double";
  const pris = double ? choix === "double" : choix === "kill" || choix === "kill_np";
  return (
    <div className="mt-1 max-w-64 space-y-0.5 text-xs" data-testid="kill-problemes">
      <Badge variant={pris ? (double ? "info" : "error") : "secondary"}>
        {t(double ? "autoOnglets.decisions.liste.samedi.problemesDouble" : "autoOnglets.decisions.liste.samedi.problemes", { date })}
      </Badge>
      {!pris && <p className="text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.problemesChange", { choix: t(`autoOnglets.decisions.liste.samedi.choix.${choix}`) })}</p>}
    </div>
  );
}

/** Décisions finales : la demande d'arrêt (Kill pré-coché) et sa raison. */
export function BadgeDemande({ d }: { d: DemandeArret }) {
  const { t } = useTranslation();
  return (
    <div className="max-w-64 space-y-0.5 text-xs" data-demande-arret={d.source}>
      <Badge variant="error">{t(`autoOnglets.decisions.liste.samedi.demande.${d.source}`)}</Badge>
      {d.raison && <p className="line-clamp-3 text-muted-foreground">« {d.raison} »</p>}
    </div>
  );
}
