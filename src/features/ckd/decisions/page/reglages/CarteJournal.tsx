import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Card, CardContent } from "@/components/ui/card";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { type LabelCkd, listerJournal, listerPersonnes } from "@/features/ckd/api";
import { defReglage, formaterValeur } from "@/features/ckd/logique";
import { cn } from "@/lib/utils";
import { CLE, LIGNE } from "@/features/ckd/decisions/page/constantes";
import { nomPersonne } from "@/features/ckd/decisions/page/outils";
import { useDate } from "@/features/ckd/decisions/page/useDate";

import { EnTeteReglage } from "./EnTeteReglage";

export function CarteJournal({ labels }: { labels: LabelCkd[] }) {
  const { t } = useTranslation();
  const date = useDate();
  const journal = useQuery({ queryKey: [...CLE, "journal"], queryFn: listerJournal });
  const auteurs = React.useMemo(
    () => [...new Set((journal.data ?? []).map((j) => j.par).filter((p): p is string => Boolean(p)))].sort(),
    [journal.data],
  );
  const personnes = useQuery({
    queryKey: [...CLE, "personnes", auteurs],
    queryFn: () => listerPersonnes(auteurs),
    enabled: auteurs.length > 0,
  });
  const nom = new Map((personnes.data ?? []).map((p) => [p.id, nomPersonne(p)] as const));
  const labelParId = new Map(labels.map((l) => [l.id, l.nom] as const));
  const lignes = journal.data ?? [];
  return (
    <Card>
      <EnTeteReglage titre={t("ckd.journal")} />
      <CardContent className="relative overflow-x-auto">
        {lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("ckd.journalVide")}</p>
        ) : (
          <Table>
            <THead>
              <TRow>
                <TH>{t("ckd.colonnesJournal.quand")}</TH>
                <TH>{t("ckd.colonnesJournal.par")}</TH>
                <TH>{t("ckd.colonnesJournal.reglage")}</TH>
                <TH>{t("ckd.colonnesJournal.niveau")}</TH>
                <TH>{t("ckd.colonnesJournal.changement")}</TH>
              </TRow>
            </THead>
            <TBody>
              {lignes.map((j) => {
                const def = defReglage(j.cle);
                const niveau =
                  [j.pays, j.label_id ? labelParId.get(j.label_id) : null].filter(Boolean).join(" × ") || t("ckd.niveauDefaut");
                return (
                  <TRow key={j.id} className={cn(LIGNE, "text-xs")}>
                    <TCell className={cn("align-top", "whitespace-nowrap tabular-nums text-muted-foreground")}>
                      {date(j.at, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </TCell>
                    <TCell className={cn("align-top", "whitespace-nowrap")}>{j.par ? nom.get(j.par) ?? "" : t("ckd.systeme")}</TCell>
                    <TCell className="align-top">{t(`ckd.reglages.${j.cle}`)}</TCell>
                    <TCell className={cn("align-top", "whitespace-nowrap text-muted-foreground")}>{niveau}</TCell>
                    <TCell className={cn("align-top", "whitespace-nowrap tabular-nums")}>
                      {formaterValeur(def, j.ancienne, t("ckd.oui"), t("ckd.non"))} →{" "}
                      <span className="font-semibold">{formaterValeur(def, j.nouvelle, t("ckd.oui"), t("ckd.non"))}</span>
                    </TCell>
                  </TRow>
                );
              })}
            </TBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
