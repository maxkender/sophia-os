import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Card, CardContent } from "@/components/ui/card";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { lirePartBonsPosts, type ReglageCkd } from "@/features/ckd/api";
import { pourcentage, REGLAGES } from "@/features/ckd/logique";
import { drapeauPays, nomPaysIso } from "@/features/moteur/pays";
import { cn } from "@/lib/utils";
import { CLE, LIGNE } from "@/features/ckd/decisions/page/constantes";

import { EnTeteReglage } from "./EnTeteReglage";
import { CelluleReglage } from "./CelluleReglage";

export function CarteDefauts({ reglages }: { reglages: ReglageCkd[] }) {
  const { t } = useTranslation();
  return (
    <Card>
      <EnTeteReglage titre={t("ckd.defauts")} aide={t("ckd.defautsAide")} resume={t("ckd.aidesCourtes.defauts")} />
      <CardContent>
        <dl className="grid gap-x-10 sm:grid-cols-2">
          {REGLAGES.map((r) => (
            <div key={r.cle} className={cn(LIGNE, "flex items-center justify-between gap-3 py-1.5")}>
              <dt className="text-sm">{t(`ckd.reglages.${r.cle}`)}</dt>
              <dd>
                <CelluleReglage def={r} reglages={reglages} pays={null} labelId={null} />
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

export function CartePays({ reglages, pays }: { reglages: ReglageCkd[]; pays: string[] }) {
  const { t } = useTranslation();
  const colonnes = REGLAGES.filter((r) => !r.global);
  return (
    <Card>
      <EnTeteReglage titre={t("ckd.parPays")} aide={t("ckd.parPaysAide")} resume={t("ckd.aidesCourtes.parPays")} />
      <CardContent className="relative overflow-x-auto">
        <Table>
          <THead>
            <TRow>
              <TH>{t("ckd.pays")}</TH>
              {colonnes.map((r) => (
                <TH key={r.cle} className={cn("align-bottom")} title={t(`ckd.reglages.${r.cle}`)}>
                  {t(`ckd.reglagesCourts.${r.cle}`)}
                </TH>
              ))}
            </TRow>
          </THead>
          <TBody>
            {pays.map((code) => (
              <TRow key={code} className={LIGNE}>
                <TCell className={cn("align-top", "whitespace-nowrap")}>
                  {drapeauPays(code)} {code}
                </TCell>
                {colonnes.map((r) => (
                  <TCell key={r.cle}>
                    <CelluleReglage def={r} reglages={reglages} pays={code} labelId={null} />
                  </TCell>
                ))}
              </TRow>
            ))}
          </TBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function CartePartBons() {
  const { t } = useTranslation();
  const part = useQuery({ queryKey: [...CLE, "part-bons-posts"], queryFn: lirePartBonsPosts });
  const lignes = [...(part.data ?? [])].sort((a, b) => b.posts - a.posts);
  return (
    <Card>
      <EnTeteReglage titre={t("ckd.partBons")} aide={t("ckd.partBonsAide")} resume={t("ckd.aidesCourtes.partBons")} />
      <CardContent className="relative overflow-x-auto">
        <Table>
          <THead>
            <TRow>
              <TH>{t("ckd.pays")}</TH>
              <TH className={cn("text-right")}>{t("ckd.seuilBon")}</TH>
              <TH className={cn("text-right")}>{t("ckd.posts")}</TH>
              <TH className={cn("text-right")}>{t("ckd.auDessus")}</TH>
              <TH className={cn("hidden w-32 sm:table-cell")}>
                <span className="sr-only">{t("ckd.auDessus")}</span>
              </TH>
              <TH className={cn("text-right")}>{t("ckd.medianePays")}</TH>
            </TRow>
          </THead>
          <TBody>
            {lignes.map((l) => {
              const pct = pourcentage(l.au_dessus, l.posts);
              const horsCible = pct < 3 || pct > 12;
              return (
                <TRow key={l.pays} className={LIGNE}>
                  <TCell className={cn("align-top", "whitespace-nowrap")}>
                    {drapeauPays(l.pays)} {nomPaysIso(l.pays)}
                  </TCell>
                  <TCell className={cn("align-top", "whitespace-nowrap text-right tabular-nums")}>
                    {l.seuil.toLocaleString()} <span className="text-xs text-muted-foreground">({t(`ckd.sources.${l.source}`)})</span>
                  </TCell>
                  <TCell className={cn("align-top", "text-right tabular-nums")}>{l.posts.toLocaleString()}</TCell>
                  <TCell className={cn("align-top", "whitespace-nowrap text-right tabular-nums", horsCible && "font-semibold text-warning-foreground")}>
                    {pct.toLocaleString()} %
                  </TCell>
                  <TCell className={cn("align-top", "hidden sm:table-cell")}>
                    {/* La cible : entre 3 et 12 % des posts au-dessus du seuil ; l'échelle s'arrête à 20 %. */}
                    <div className="relative mt-1.5 h-2 w-full rounded-[3px] bg-muted" aria-hidden>
                      <div className="absolute inset-y-0 bg-foreground/10" style={{ left: "15%", width: "45%" }} />
                      <div
                        className={cn("relative h-full rounded-r-[4px]", horsCible ? "bg-warning" : "bg-foreground/70")}
                        style={{ width: `${Math.min(100, (100 * pct) / 20)}%` }}
                      />
                    </div>
                  </TCell>
                  <TCell className={cn("align-top", "text-right tabular-nums")}>{(l.mediane ?? 0).toLocaleString()}</TCell>
                </TRow>
              );
            })}
          </TBody>
        </Table>
      </CardContent>
    </Card>
  );
}
