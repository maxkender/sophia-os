import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import type { LabelCkd, ReglageCkd } from "@/features/ckd/api";
import { defReglage, exceptionsLabel, formaterValeur, lireSaisie, REGLAGES } from "@/features/ckd/logique";
import { drapeauPays } from "@/features/moteur/pays";
import { cn } from "@/lib/utils";
import { LIGNE, selectClass } from "@/features/ckd/decisions/page/constantes";
import { messageErreur } from "@/features/ckd/decisions/page/outils";

import { EnTeteReglage } from "./EnTeteReglage";
import { useRegler } from "./useRegler";

export function CarteExceptions({ reglages, labels, pays }: { reglages: ReglageCkd[]; labels: LabelCkd[]; pays: string[] }) {
  const { t } = useTranslation();
  const regler = useRegler();
  const [label, setLabel] = React.useState("");
  const [codePays, setCodePays] = React.useState("");
  const [cle, setCle] = React.useState(REGLAGES[0].cle);
  const [texte, setTexte] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);
  const labelParId = new Map(labels.map((l) => [l.id, l] as const));
  const exceptions = exceptionsLabel(reglages);
  const choix = REGLAGES.filter((r) => !r.global);

  const ajouter = () => {
    const def = defReglage(cle);
    if (!def || !label) return;
    const lu = lireSaisie(def, texte);
    if ("erreur" in lu || lu.valeur === null) {
      setErreur(t(`ckd.erreursSaisie.${"erreur" in lu ? lu.erreur : "nombre"}`));
      return;
    }
    setErreur(null);
    regler.mutate(
      { cle, pays: codePays || null, labelId: label, valeur: lu.valeur },
      { onSuccess: () => setTexte(""), onError: (e) => setErreur(messageErreur(e)) },
    );
  };

  return (
    <Card>
      <EnTeteReglage titre={t("ckd.exceptions")} aide={t("ckd.exceptionsAide")} resume={t("ckd.aidesCourtes.exceptions")} />
      <CardContent className="space-y-4">
        {exceptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("ckd.aucuneException")}</p>
        ) : (
          <div className="relative overflow-x-auto">
            <Table>
              <THead>
                <TRow>
                  <TH>{t("ckd.colonnesExceptions.label")}</TH>
                  <TH>{t("ckd.colonnesExceptions.pays")}</TH>
                  <TH>{t("ckd.colonnesExceptions.reglage")}</TH>
                  <TH className={cn("text-right")}>{t("ckd.colonnesExceptions.valeur")}</TH>
                  <TH>
                    <span className="sr-only">{t("common.delete")}</span>
                  </TH>
                </TRow>
              </THead>
              <TBody>
                {exceptions.map((r) => {
                  const def = defReglage(r.cle);
                  return (
                    <TRow key={r.id} className={LIGNE}>
                      <TCell className={cn("align-top", "font-mono")}>{labelParId.get(r.label_id ?? "")?.nom ?? r.label_id}</TCell>
                      <TCell className={cn("align-top", "whitespace-nowrap")}>{r.pays ? `${drapeauPays(r.pays)} ${r.pays}` : t("ckd.tousPays")}</TCell>
                      <TCell className={cn("align-top", "text-muted-foreground")}>{t(`ckd.reglages.${r.cle}`)}</TCell>
                      <TCell className={cn("align-top", "text-right font-semibold tabular-nums")}>
                        {formaterValeur(def, r.valeur, t("ckd.oui"), t("ckd.non"))}
                      </TCell>
                      <TCell className="text-right">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => regler.mutate({ cle: r.cle, pays: r.pays, labelId: r.label_id, valeur: null })}
                        >
                          {t("common.delete")}
                        </Button>
                      </TCell>
                    </TRow>
                  );
                })}
              </TBody>
            </Table>
          </div>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <select className={selectClass} aria-label={t("ckd.label")} value={label} onChange={(e) => setLabel(e.target.value)}>
            <option value="">{t("ckd.choisirLabel")}</option>
            {labels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </select>
          <select className={selectClass} aria-label={t("ckd.pays")} value={codePays} onChange={(e) => setCodePays(e.target.value)}>
            <option value="">{t("ckd.tousPays")}</option>
            {pays.map((p) => (
              <option key={p} value={p}>
                {drapeauPays(p)} {p}
              </option>
            ))}
          </select>
          <select className={selectClass} aria-label={t("ckd.reglage")} value={cle} onChange={(e) => setCle(e.target.value)}>
            {choix.map((r) => (
              <option key={r.cle} value={r.cle}>
                {t(`ckd.reglages.${r.cle}`)}
              </option>
            ))}
          </select>
          <Input
            className="h-8 w-28"
            value={texte}
            placeholder={t("ckd.valeur")}
            aria-label={t("ckd.valeur")}
            onChange={(e) => setTexte(e.target.value)}
          />
          <Button size="sm" disabled={!label || regler.isPending} onClick={ajouter}>
            {t("ckd.ajouterException")}
          </Button>
        </div>
        {erreur && <p className="text-xs text-destructive">{erreur}</p>}
      </CardContent>
    </Card>
  );
}
