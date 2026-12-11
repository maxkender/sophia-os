import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowRight } from "lucide-react";

import type { Label as LabelMoteur } from "@/features/moteur/types";
import { localeDate } from "@/locales/localeDate";

import { lireRemakesLabels, trierAAgir } from "./pageLabel";

/**
 * 08/12 (Adrien : « mets-le davantage en avant, je ne le vois pas ») : en haut de la page Labels & applications,
 * les labels dont le podz n'a plus assez de remakes à faire ni de gagnants à décliner (`labels_remakes`, 1017),
 * chacun avec ses chiffres et la phrase de l'OS, en lien vers sa page. Rien quand aucun n'est à agir (ou sans la
 * fonction, ou pour un non-admin).
 */
export function LabelsAAgir({ labels }: { labels: readonly LabelMoteur[] | undefined }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const remakes = useQuery({ queryKey: ["labels-remakes"], queryFn: lireRemakesLabels, staleTime: 5 * 60_000, retry: false });
  const aAgir = trierAAgir(remakes.data ?? []);
  if (aAgir.length === 0) return null;
  const parId = new Map((labels ?? []).map((l) => [l.id, l]));
  return (
    <section
      aria-labelledby="labels-a-agir-titre"
      data-testid="labels-a-agir"
      className="rounded-xl border-2 border-destructive bg-destructive/10 p-4 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
        <div className="min-w-0 space-y-0.5">
          <h2 id="labels-a-agir-titre" className="text-base font-semibold text-destructive">
            {t("labelsPage.aAgirBandeau.titre", { count: aAgir.length })}
          </h2>
          <p className="text-sm text-foreground/80">{t("labelsPage.aAgirBandeau.sousTitre")}</p>
        </div>
      </div>
      <ul className="mt-3 grid gap-2 md:grid-cols-2">
        {aAgir.map((r) => {
          const label = parId.get(r.labelId);
          const nom = label?.nom ?? r.pod;
          const chiffres = [
            t("labelsPage.aAgirBandeau.remakes", { count: r.restants }),
            r.joursRestants !== null && r.restants > 0
              ? t("labelsPage.aAgirBandeau.jours", { n: r.joursRestants.toLocaleString(langue, { maximumFractionDigits: 1 }) })
              : null,
            r.famillesEnBoite > 0
              ? t("labelsPage.aAgirBandeau.gagnants", { count: r.famillesEnBoite })
              : t("labelsPage.aAgirBandeau.gagnantsAucun"),
          ].filter(Boolean);
          return (
            <li key={r.labelId}>
              <Link
                to={`/admin/labels/${r.labelId}`}
                data-testid={`a-agir-ligne-${nom}`}
                className="group flex h-full flex-col gap-1 rounded-lg border border-destructive/40 bg-card p-3 transition-colors hover:border-destructive hover:bg-destructive/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: label?.couleur ?? "#888" }} aria-hidden />
                  <span className="min-w-0 truncate font-mono text-sm font-semibold">{nom}</span>
                  <span className="min-w-0 truncate text-xs text-muted-foreground">{r.pod}</span>
                  <ArrowRight className="ml-auto size-4 shrink-0 text-destructive opacity-60 transition-opacity group-hover:opacity-100" aria-hidden />
                </span>
                <span className="text-xs font-semibold tabular-nums text-destructive">{chiffres.join(" · ")}</span>
                {r.aAgirRaison && <span className="text-xs text-foreground/80">{r.aAgirRaison}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
