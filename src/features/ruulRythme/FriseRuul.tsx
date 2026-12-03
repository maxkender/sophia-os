/**
 * 2/12 (Max) : en haut du dashboard d'un posteur payé par Ruul, la frise de sa période de paie : une case par semaine
 * (✓ validée, ⏳ en cours, ✗ non validée, à venir) avec ses posts faits / attendus (une ligne par compte à partir de
 * 2 comptes), le cumul validé et « Next payment: {date} – {montant} ». Dessous, pourquoi il est payé toutes les N
 * semaines. Rien quand le posteur n'est pas payé par Ruul, ni quand la lecture échoue : la page ne casse jamais.
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { lireMonRythmeRuul, type MonRythmeRuul, type SemaineRuul } from "./api";
import { jourCourt, jourLong, montantDollars, styleEtat } from "./logique";

export function FriseRuul() {
  const q = useQuery({ queryKey: ["ruul-mon-rythme"], queryFn: lireMonRythmeRuul, staleTime: 5 * 60_000 });
  if (q.isError || !q.data) return null;
  return (
    <Silencieux>
      <VueFriseRuul r={q.data} />
    </Silencieux>
  );
}

/** La vue seule (tests, aperçu). */
export function VueFriseRuul({ r }: { r: MonRythmeRuul }) {
  const { t, i18n } = useTranslation();
  const semaines = Array.isArray(r.semaines) ? r.semaines : [];
  if (semaines.length === 0) return null;
  const rythme = Number(r.rythme) || semaines.length;
  return (
    <section className="space-y-2" data-testid="frise-ruul">
      <div className="space-y-2 rounded-xl border bg-card p-3 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-semibold text-base tracking-tight">{t("rythmeRuul.titre")}</h2>
          <p className="text-muted-foreground text-xs" data-testid="frise-ruul-periode">
            {t("rythmeRuul.periode", { debut: jourCourt(r.periode_debut, i18n.language), fin: jourCourt(r.periode_fin, i18n.language) })}
          </p>
        </div>

        <ol className="grid grid-cols-[repeat(auto-fit,minmax(5.25rem,1fr))] gap-1.5">
          {semaines.map((s) => (
            <CaseSemaine key={s.semaine} s={s} plusieursComptes={(s.comptes?.length ?? 0) > 1 || r.comptes > 1} />
          ))}
        </ol>

        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
          <p data-testid="frise-ruul-cumul">
            {t("rythmeRuul.cumul")} <span className="font-semibold tabular-nums">{montantDollars(r.cumul_valide)}</span>
          </p>
          {Number(r.bonus_en_attente) > 0 && (
            <p className="text-muted-foreground text-xs" data-testid="frise-ruul-bonus">
              {t("rythmeRuul.bonus", { montant: montantDollars(r.bonus_en_attente) })}
            </p>
          )}
        </div>
        <p className="rounded-md bg-success/10 px-3 py-2 font-medium text-sm" data-testid="frise-ruul-prochain">
          {t("rythmeRuul.prochain", { date: jourLong(r.prochain_paiement, i18n.language), montant: montantDollars(r.montant_prevu) })}
        </p>
      </div>

      {rythme > 1 && (
        <p className="px-1 text-muted-foreground text-xs leading-relaxed" data-testid="frise-ruul-explication">
          {t("rythmeRuul.explication", { count: rythme, minimum: r.minimum_eur ?? 50 })}
          {r.comptes < 2 ? ` ${t("rythmeRuul.deuxiemeCompte")}` : ""}
        </p>
      )}
    </section>
  );
}

function CaseSemaine({ s, plusieursComptes }: { s: SemaineRuul; plusieursComptes: boolean }) {
  const { t, i18n } = useTranslation();
  const style = styleEtat(s.etat);
  const comptes = Array.isArray(s.comptes) ? s.comptes : [];
  const avenir = s.etat === "a_venir";
  return (
    <li
      className={cn("flex min-w-0 flex-col gap-0.5 rounded-lg border px-2 py-1.5", style.classe)}
      data-testid={`frise-ruul-semaine-${s.semaine}`}
      data-etat={s.etat}
      title={t(style.cle)}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold text-foreground text-xs tabular-nums">{jourCourt(s.semaine, i18n.language)}</span>
        <span aria-hidden className="text-sm leading-none">{style.icone}</span>
      </div>
      <span className="truncate font-medium text-[11px] leading-tight">{t(style.cle)}</span>
      {!avenir &&
        comptes.map((c) => (
          <span key={c.handle} className="truncate text-[11px] text-foreground/80 tabular-nums leading-tight" data-testid="frise-ruul-compte">
            {plusieursComptes
              ? t("rythmeRuul.postsCompte", { handle: c.handle.replace(/^@/, ""), faits: c.faits, objectif: c.objectif })
              : t("rythmeRuul.posts", { faits: c.faits, objectif: c.objectif })}
          </span>
        ))}
      {s.montant != null && (
        <span className="font-semibold text-foreground text-xs tabular-nums" data-testid="frise-ruul-montant">{montantDollars(s.montant)}</span>
      )}
    </li>
  );
}

/** Une donnée inattendue ne doit jamais casser le dashboard : la frise disparaît, simplement. */
class Silencieux extends React.Component<{ children: React.ReactNode }, { erreur: boolean }> {
  state = { erreur: false };

  static getDerivedStateFromError() {
    return { erreur: true };
  }

  componentDidCatch(erreur: Error) {
    console.error("[FriseRuul]", erreur);
  }

  render() {
    return this.state.erreur ? null : this.props.children;
  }
}
