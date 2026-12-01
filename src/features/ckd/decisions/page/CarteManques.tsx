import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import type { ManqueCkd, PersonneCkd, PropositionCkd } from "@/features/ckd/api";
import { Aide } from "@/features/moteur/repartition/graphes";
import { cn } from "@/lib/utils";
import { HandleTiktok } from "@/features/ckd/cohorte/liens";

import { LIGNE } from "./constantes";
import { nomPersonne } from "./outils";
import { useDate } from "./useDate";

/**
 * Les comptes qui ont manqué des posts cette semaine sans sortir en Absent :
 * pour info (la discipline se règle avec le HM), groupés par HM.
 */
export function CarteManques({
  manques,
  propositions,
  parId,
}: {
  manques: ManqueCkd[];
  propositions: PropositionCkd[];
  parId: Map<string, PersonneCkd>;
}) {
  const { t } = useTranslation();
  const date = useDate();
  const absents = new Set(propositions.filter((p) => p.regle === "absent").map((p) => p.compte_id));
  const lignes = manques
    .filter((m) => !absents.has(m.compte_id))
    .sort(
      (a, b) =>
        b.prevus - b.publies - (a.prevus - a.publies) || (a.handle ?? "").localeCompare(b.handle ?? ""),
    );
  if (lignes.length === 0) return null;
  return (
    <Card data-testid="carte-manques">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {t("ckd.manques.titre", { n: lignes.length })}
          <Aide libelle={t("ckd.manques.titre", { n: lignes.length })}>{t("ckd.manques.aide")}</Aide>
        </CardTitle>
        <CardDescription>{t("ckd.aidesCourtes.manques")}</CardDescription>
      </CardHeader>
      <CardContent className="relative overflow-x-auto">
        <Table>
          <THead>
            <TRow>
              <TH>{t("ckd.manques.compte")}</TH>
              <TH>{t("ckd.hm")}</TH>
              <TH className={cn("text-right")}>{t("ckd.manques.publies")}</TH>
              <TH className={cn("hidden w-32 sm:table-cell")}>
                <span className="sr-only">{t("ckd.manques.publies")}</span>
              </TH>
              <TH>{t("ckd.manques.jours")}</TH>
            </TRow>
          </THead>
          <TBody>
            {lignes.map((m) => (
              <TRow key={m.compte_id} className={LIGNE} data-testid={`manque-${m.handle}`}>
                <TCell className="align-top">
                  <HandleTiktok handle={m.handle} pays={m.pays} className="whitespace-nowrap font-normal" />
                  <Link to={`/admin/createurs/${m.compte_id}`} title={t("ckd.ficheCompte")} className="ml-1 text-xs text-muted-foreground underline-offset-2 hover:underline">
                    OS
                  </Link>
                </TCell>
                <TCell className={cn("align-top", "whitespace-nowrap text-muted-foreground")}>
                  {m.hm_id ? nomPersonne(parId.get(m.hm_id)) : t("ckd.sansHm")}
                </TCell>
                <TCell className={cn("align-top", "text-right tabular-nums")}>
                  {m.publies}/{m.prevus}
                </TCell>
                <TCell className={cn("align-top", "hidden sm:table-cell")}>
                  <PartPubliee publies={m.publies} prevus={m.prevus} />
                </TCell>
                <TCell className={cn("align-top", "text-xs text-muted-foreground")}>{m.jours.map((j) => date(j)).join(", ")}</TCell>
              </TRow>
            ))}
          </TBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/** Publiés sur prévus : la barre pleine, c'est tout publié ; le vide, ce qui manque. */
function PartPubliee({ publies, prevus }: { publies: number; prevus: number }) {
  const part = prevus > 0 ? Math.min(1, publies / prevus) : 0;
  return (
    <div className="mt-1.5 h-2 w-full rounded-[3px] bg-muted" aria-hidden>
      <div
        className={cn("h-full rounded-r-[4px]", part < 0.8 ? "bg-warning" : "bg-foreground/70")}
        style={{ width: `${part * 100}%` }}
      />
    </div>
  );
}
