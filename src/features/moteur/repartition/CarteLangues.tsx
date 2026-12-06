import * as React from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";

import { nomAffiche } from "@/components/brand/identiteApplications";
import { LogoApplication } from "@/components/brand/LogoApplication";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { nomLangue } from "@/features/moteur/langues";
import { drapeauPays, nomPaysIso } from "@/features/moteur/pays";
import { cn } from "@/lib/utils";

import { Aide, NomLabel } from "./graphes";
import { repartitionParLangue, type LabelDansLangue } from "./parLangue";
import type { ApplicationCandidate } from "./scoreApplication";
import type { ReglagesChoixLabel, StatLabel } from "./scoreLabel";

/** Langues montrées d'emblée ; le reste se déplie. */
const LANGUES_VISIBLES = 12;

/**
 * Langue par langue : combien de comptes chaque label y a, et ce qu'il lui
 * reste à y poster. La langue est ce que le moteur équilibre (0877) : un label
 * qui s'empile dans une langue y poste les mêmes slideshows sur tous ses
 * comptes. Logique dans `parLangue.ts`.
 */
export function CarteLangues({
  applications,
  applicationParDefaut,
  marchesParApp,
  reglages,
}: {
  applications: ApplicationCandidate[];
  applicationParDefaut: string | null;
  marchesParApp: Record<string, Array<{ langue: string; pays: string | null; stats: StatLabel[] }>>;
  reglages: ReglagesChoixLabel;
}) {
  const { t } = useTranslation();
  const [choix, setChoix] = React.useState<string | null>(null);
  const [toutes, setToutes] = React.useState(false);
  const appId =
    choix ?? (applications.some((a) => a.id === applicationParDefaut) ? applicationParDefaut : applications[0]?.id) ?? null;

  const lignes = React.useMemo(
    () => (appId ? repartitionParLangue(marchesParApp[appId] ?? [], reglages, appId) : []),
    [appId, marchesParApp, reglages],
  );
  const vues = toutes ? lignes : lignes.slice(0, LANGUES_VISIBLES);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              {t("repartition.languesTitre")}
              <Aide libelle={t("repartition.languesTitre")}>{t("repartition.languesBulle")}</Aide>
            </CardTitle>
            <CardDescription>
              {t("repartition.languesAide", { n: reglages.contenusParCompteLangue })}
            </CardDescription>
          </div>
          <div className="inline-flex gap-1 rounded-lg border bg-muted/40 p-1" role="group" aria-label={t("repartition.colApp")}>
            {applications.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={a.id === appId}
                onClick={() => setChoix(a.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition-colors",
                  a.id === appId ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LogoApplication slug={a.slug} taille="xs" decoratif />
                {nomAffiche(a.slug)}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("repartition.languesVide")}</p>
        ) : (
          <table className="w-full border-collapse text-sm md:min-w-[46rem]" data-testid="table-langues">
            <thead>
              <tr className="border-b text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="pb-2 pr-4 text-left font-medium">{t("repartition.colLangue")}</th>
                <th className="pb-2 pr-4 text-right font-medium">{t("repartition.colComptesLangue")}</th>
                <th className="pb-2 pr-4 text-left font-medium">{t("repartition.colLabelsLangue")}</th>
                <th className="hidden pb-2 text-left font-medium md:table-cell">{t("repartition.colProchainLabel")}</th>
              </tr>
            </thead>
            <tbody>
              {vues.map((l) => (
                <tr key={l.langue} className="border-b border-border/40 align-top" data-testid={`langue-${l.langue}`}>
                  <td className="py-2 pr-4">
                    <span className="font-medium">{nomLangue(l.langue)}</span>
                    {l.pays.length > 0 && (
                      <span className="mt-0.5 block text-xs text-muted-foreground" title={l.pays.map((p) => nomPaysIso(p)).join(", ")}>
                        {l.pays.slice(0, 6).map((p) => drapeauPays(p)).join(" ")}
                        {l.pays.length > 6 ? ` +${l.pays.length - 6}` : ""}
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">{l.comptes}</td>
                  <td className="py-2 pr-4">
                    <span className="flex flex-wrap gap-1.5">
                      {l.labels.map((x) => (
                        <PastilleLabel key={x.label_id} label={x} seuil={reglages.contenusParCompteLangue} />
                      ))}
                    </span>
                  </td>
                  <td className="hidden py-2 md:table-cell">
                    {l.prochain ? (
                      <span className="flex flex-col gap-0.5">
                        <NomLabel nom={l.prochain.label_nom} className="text-xs" />
                        {l.prochain.pays && l.pays.length > 1 && (
                          <span className="text-xs text-muted-foreground">
                            {t("repartition.prochainPour", { pays: nomPaysIso(l.prochain.pays) })}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">{t("repartition.sansLabelOuvert")}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {lignes.length > LANGUES_VISIBLES && (
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => setToutes(!toutes)}>
            {toutes ? t("repartition.marchesMoins") : t("repartition.languesToutes", { n: lignes.length })}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/** Un label dans une langue : son nom, ses comptes ; en alerte s'il manque de contenus neufs. */
function PastilleLabel({ label, seuil }: { label: LabelDansLangue; seuil: number }) {
  const { t } = useTranslation();
  const detail =
    label.contenusParCompte === null
      ? t("repartition.pastilleLangue", { count: label.comptes, part: Math.round(label.part * 100) })
      : t("repartition.pastilleLangueStock", {
          count: label.comptes,
          part: Math.round(label.part * 100),
          stock: label.stock,
          parCompte: Math.floor(label.contenusParCompte),
          seuil,
        });
  return (
    <span
      title={detail}
      data-sature={label.sature || undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs",
        label.sature
          ? "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300"
          : "border-border bg-muted/40",
      )}
    >
      {label.sature && <AlertTriangle className="size-3 shrink-0" aria-hidden />}
      <NomLabel nom={label.label_nom} pod={label.pod} />
      <span className="tabular-nums font-medium">{label.comptes}</span>
      <span className="sr-only">{detail}</span>
    </span>
  );
}
