import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui/card";
import { Chargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { type DecisionCkd, listerHistorique, listerPersonnes } from "@/features/ckd/api";
import { resumerHistorique, type ResumeDecision, type Tendance } from "@/features/ckd/logique";
import { Aide, BarreRepartition } from "@/features/moteur/repartition/graphes";
import { cn } from "@/lib/utils";

import { CLE, LIGNE, selectClass } from "./constantes";
import { messageErreur } from "./outils";
import { LigneHistorique } from "./LigneHistorique";

// ---------------------------------------------------------------------------
// Historique : ce que les décisions sont devenues (0329)
// ---------------------------------------------------------------------------

/** Hausse et baisse en couleur, stable en gris : la couleur ne sert qu'à ce qui bouge. */
const COULEUR_TENDANCE: Record<Tendance, string> = {
  hausse: "var(--success)",
  stable: "var(--muted-foreground)",
  baisse: "var(--destructive)",
};

/**
 * Toutes les décisions des 12 dernières semaines et, sur les 2 semaines qui
 * suivent, les chiffres du compte gardé ou doublé, et du compte créé. Pour voir
 * si les seuils sont trop durs (les gardés remontent) ou trop mous.
 */
export function VueHistorique() {
  const { t } = useTranslation();
  const historique = useQuery({ queryKey: [...CLE, "historique"], queryFn: () => listerHistorique(12) });
  const [filtre, setFiltre] = React.useState<DecisionCkd | "">("");
  const lignes = React.useMemo(() => historique.data ?? [], [historique.data]);
  const ids = React.useMemo(
    () => [...new Set(lignes.flatMap((h) => [h.poster_id, h.decision_par]).filter(Boolean))].sort() as string[],
    [lignes],
  );
  const personnes = useQuery({
    queryKey: [...CLE, "personnes", ids],
    queryFn: () => listerPersonnes(ids),
    enabled: ids.length > 0,
  });
  const parId = React.useMemo(
    () => new Map((personnes.data ?? []).map((p) => [p.id, p] as const)),
    [personnes.data],
  );
  const resume = resumerHistorique(lignes);
  const visibles = filtre ? lignes.filter((h) => h.decision === filtre) : lignes;

  if (historique.error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {messageErreur(historique.error)}
      </p>
    );
  }
  return (
    <Card data-testid="vue-historique">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {t("ckd.historique.titre")}
          <Aide libelle={t("ckd.historique.titre")}>{t("ckd.historique.aide")}</Aide>
        </CardTitle>
        <CardDescription>{t("ckd.aidesCourtes.historique")}</CardDescription>
        {lignes.length > 0 && (
          <CardAction>
            <select
              className={selectClass}
              aria-label={t("ckd.historique.filtre")}
              value={filtre}
              onChange={(e) => setFiltre(e.target.value as DecisionCkd | "")}
            >
              <option value="">{t("ckd.historique.toutes", { n: lignes.length })}</option>
              {resume.map((r) => (
                <option key={r.decision} value={r.decision}>
                  {t(`ckd.decisions.${r.decision}`)} ({r.total})
                </option>
              ))}
            </select>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {historique.isPending ? (
          <Chargement />
        ) : lignes.length === 0 ? (
          <EmptyState title={t("ckd.historique.vide")} />
        ) : (
          <>
            <ResumeHistorique resume={resume} filtre={filtre} onFiltre={setFiltre} />
            <div className="relative overflow-x-auto">
              <Table>
                <THead>
                  <TRow>
                    <TH>{t("ckd.historique.colonnes.decision")}</TH>
                    <TH>{t("ckd.historique.colonnes.compte")}</TH>
                    <TH>{t("ckd.historique.colonnes.avant")}</TH>
                    <TH>{t("ckd.historique.colonnes.apres")}</TH>
                    <TH>{t("ckd.historique.colonnes.nouveau")}</TH>
                    <TH>{t("ckd.historique.colonnes.tendance")}</TH>
                  </TRow>
                </THead>
                <TBody>
                  {visibles.map((h) => (
                    <LigneHistorique key={h.id} h={h} poster={parId.get(h.poster_id)} decideur={h.decision_par ? parId.get(h.decision_par) : undefined} />
                  ))}
                </TBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Une ligne par décision : combien, combien suivies jusqu'au bout, et ce que
 * ces dernières sont devenues. Un clic sur la ligne filtre le tableau.
 */
function ResumeHistorique({
  resume,
  filtre,
  onFiltre,
}: {
  resume: ResumeDecision[];
  filtre: DecisionCkd | "";
  onFiltre: (d: DecisionCkd | "") => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="relative overflow-x-auto">
      <Table data-testid="resume-historique">
        <THead>
          <TRow>
            <TH>{t("ckd.resume.decision")}</TH>
            <TH className={cn("text-right")}>{t("ckd.resume.total")}</TH>
            <TH className={cn("text-right")}>{t("ckd.resume.suivies")}</TH>
            <TH className={cn("w-1/2")}>{t("ckd.resume.apres")}</TH>
          </TRow>
        </THead>
        <TBody>
          {resume.map((r) => (
            <TRow
              key={r.decision}
              title={t("ckd.resume.filtrer")}
              className={cn(LIGNE, "cursor-pointer hover:bg-muted/50", filtre === r.decision && "bg-muted/60")}
              onClick={() => onFiltre(filtre === r.decision ? "" : r.decision)}
            >
              <TCell className={cn("align-top", "font-medium")}>{t(`ckd.decisions.${r.decision}`)}</TCell>
              <TCell className={cn("align-top", "text-right tabular-nums")}>{r.total}</TCell>
              <TCell className={cn("align-top", "text-right tabular-nums")}>{r.complets}</TCell>
              <TCell className="align-top">
                {r.complets === 0 ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="w-32 shrink-0">
                      <BarreRepartition
                        hauteur="sm"
                        aria-label={t(`ckd.decisions.${r.decision}`)}
                        segments={(["hausse", "stable", "baisse"] as const).map((k) => ({
                          cle: k,
                          valeur: r[k],
                          couleur: COULEUR_TENDANCE[k],
                          libelle: t(`ckd.resume.${k}`),
                          valeurAffichee: String(r[k]),
                        }))}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{t("ckd.resume.tendances", { ...r })}</span>
                  </div>
                )}
              </TCell>
            </TRow>
          ))}
        </TBody>
      </Table>
    </div>
  );
}
