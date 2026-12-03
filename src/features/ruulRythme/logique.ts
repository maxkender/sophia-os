/** Rythme de paie Ruul : dates, montants et état de chaque semaine, pour la frise du dashboard. */
import { localeDate } from "@/locales/localeDate";

import type { EtatSemaineRuul } from "./api";

const JOUR_ISO = /^\d{4}-\d{2}-\d{2}$/;

function dateMidi(jour: string): Date | null {
  if (!JOUR_ISO.test(jour)) return null;
  const d = new Date(`${jour}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** « 30 Nov » / « 30 nov. » dans la langue du posteur. */
export function jourCourt(jour: string, langue?: string): string {
  const d = dateMidi(jour);
  if (!d) return jour;
  return new Intl.DateTimeFormat(localeDate(langue), { day: "numeric", month: "short", timeZone: "UTC" }).format(d);
}

/** « Monday 11 January » / « lundi 11 janvier » dans la langue du posteur. */
export function jourLong(jour: string, langue?: string): string {
  const d = dateMidi(jour);
  if (!d) return jour;
  return new Intl.DateTimeFormat(localeDate(langue), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
}

/** Les montants du dashboard posteur : « 60 $ », « 7.50 $ ». */
export function montantDollars(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  if (!Number.isFinite(v)) return "0 $";
  return `${Number.isInteger(v) ? v : v.toFixed(2)} $`;
}

export interface StyleEtat {
  icone: string;
  /** Clé i18n du libellé (sous rythmeRuul.etat). */
  cle: `rythmeRuul.etat.${EtatSemaineRuul}`;
  classe: string;
}

export const STYLE_ETAT: Record<EtatSemaineRuul, StyleEtat> = {
  validee: { icone: "✓", cle: "rythmeRuul.etat.validee", classe: "border-success/50 bg-success/10 text-success" },
  en_cours: { icone: "⏳", cle: "rythmeRuul.etat.en_cours", classe: "border-primary/60 bg-primary/10 text-primary" },
  non_validee: { icone: "✗", cle: "rythmeRuul.etat.non_validee", classe: "border-destructive/50 bg-destructive/10 text-destructive" },
  a_venir: { icone: "·", cle: "rythmeRuul.etat.a_venir", classe: "border-dashed border-muted-foreground/40 bg-muted/30 text-muted-foreground" },
};

/** Un état inconnu (contrat qui bouge) retombe sur « à venir » plutôt que de casser la frise. */
export function styleEtat(etat: string): StyleEtat {
  return STYLE_ETAT[etat as EtatSemaineRuul] ?? STYLE_ETAT.a_venir;
}
