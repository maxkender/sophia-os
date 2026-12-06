import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { lancerTest, LANCEMENTS_TEST, type LancementTest } from "./api";

/**
 * Prompt 25 v4 : « Run now » sur le posteur de test (fiche Accueil). Chaque
 * bouton demande une confirmation, puis le message part tout de suite, pour de
 * vrai (Slack s'il y est, et Upwork), quel que soit l'interrupteur. Noté dans le
 * Journal (type « test_… »).
 *
 * 30/11 (nettoyage, étape 1) : la carte « Contrats de test » de Vue d'ensemble est
 * retirée ; seuls ces boutons restent.
 */
export function BoutonsTest({ posterId }: { posterId: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [bilan, setBilan] = React.useState<string | null>(null);
  const lancer = useMutation({
    mutationFn: (quoi: LancementTest) => lancerTest(posterId, quoi),
    onSuccess: (r, quoi) => {
      setBilan(
        r.ok
          ? t("autoTest.lance", { quoi: t(`autoTest.boutons.${quoi}`), canaux: (r.partis ?? []).join(" + ") || "—" })
          : t("autoTest.echec", { erreur: r.error ?? (r.erreurs ?? []).join(" · ") }),
      );
      void qc.invalidateQueries({ queryKey: ["contrats-test"] });
    },
  });
  return (
    <div className="space-y-1.5" data-testid="boutons-test">
      <div className="flex flex-wrap gap-1.5">
        {LANCEMENTS_TEST.map((quoi) => (
          <Button
            key={quoi}
            size="xs"
            variant={quoi === "reset" ? "outline" : "secondary"}
            disabled={lancer.isPending}
            data-lancer={quoi}
            onClick={() => {
              if (window.confirm(t(quoi === "reset" ? "autoTest.confirmReset" : "autoTest.confirm", { quoi: t(`autoTest.boutons.${quoi}`) }))) {
                lancer.mutate(quoi);
              }
            }}
          >
            {t(`autoTest.boutons.${quoi}`)}
          </Button>
        ))}
      </div>
      {bilan && <p className="text-xs">{bilan}</p>}
      {lancer.error && <p className="text-xs text-destructive">{(lancer.error as Error).message}</p>}
    </div>
  );
}
