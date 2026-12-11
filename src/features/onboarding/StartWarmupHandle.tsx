import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { demarrerAvecHandle, estDemarre } from "./warmupApi";

/**
 * Prompt 25 MAJ, point 7b : « Start warmup » demande d'abord le @ exact (pré-rempli
 * avec celui de l'OS). L'OS le lit tout de suite sur TikTok : « ✓ Account found »
 * (le @ est mis à jour s'il diffère) et le warm-up démarre ; introuvable : « We
 * can't find this account, check the spelling » et le warm-up ne démarre pas.
 *
 * 08/12 (Max) : `confirmerSiIntrouvable` (posteurs payés par Mellow seulement) : introuvable, on montre le @ en
 * grand et « Is this exactly your TikTok name, letter by letter? ». « Yes » démarre le warm-up quand même (un compte
 * tout neuf met souvent un jour à apparaître ; les relevés suivants le revérifient), « No » rend le champ.
 */
export function StartWarmupHandle({
  compteId,
  handle,
  onFerme,
  confirmerSiIntrouvable = false,
}: {
  compteId: string;
  handle: string | null;
  onFerme?: () => void;
  confirmerSiIntrouvable?: boolean;
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [saisie, setSaisie] = React.useState(handle ?? "");
  const champ = React.useRef<HTMLInputElement>(null);
  const demarrer = useMutation({
    mutationFn: (confirmer: boolean) => demarrerAvecHandle(compteId, saisie, confirmer ? { confirmer: true } : {}),
    onSuccess: (r) => {
      if (estDemarre(r.issue)) {
        void qc.invalidateQueries({ queryKey: ["mes-comptes"] });
        void qc.invalidateQueries({ queryKey: ["ruul-mon-onboarding"] });
      }
    },
  });
  const r = demarrer.data;
  const ok = estDemarre(r?.issue);
  const aConfirmer = confirmerSiIntrouvable && r?.issue === "introuvable";

  if (aConfirmer) {
    return (
      <div className="w-full space-y-3" data-testid="start-warmup-confirmer">
        <p className="break-all text-2xl font-bold">@{r.handle}</p>
        <p className="text-sm">{t("warmup.confirmerQuestion")}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" loading={demarrer.isPending} onClick={() => demarrer.mutate(true)}>
            {t("warmup.confirmerOui")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={demarrer.isPending}
            onClick={() => {
              demarrer.reset();
              window.setTimeout(() => champ.current?.focus(), 0);
            }}
          >
            {t("warmup.confirmerNon")}
          </Button>
        </div>
        {demarrer.isError && <p className="text-sm text-destructive">{(demarrer.error as Error).message}</p>}
      </div>
    );
  }

  return (
    <div className="w-full space-y-1.5" data-testid="start-warmup-handle">
      <form
        className="flex flex-wrap items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (saisie.trim()) demarrer.mutate(false);
        }}
      >
        <label className="text-sm" htmlFor="start-warmup-handle">{t("warmup.handleQuestion")}</label>
        <span className="text-sm text-muted-foreground">@</span>
        <input
          id="start-warmup-handle"
          ref={champ}
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder="your.exact.handle"
          className="h-8 min-w-40 flex-1 rounded-md border border-input bg-background px-2 text-sm"
          disabled={ok}
        />
        {!ok && (
          <>
            <Button type="submit" size="sm" loading={demarrer.isPending} disabled={!saisie.trim()}>
              {t("warmup.start")}
            </Button>
            {onFerme && (
              <Button type="button" size="sm" variant="ghost" onClick={onFerme}>
                {t("common.cancel")}
              </Button>
            )}
          </>
        )}
      </form>
      {r && (
        <p className={ok ? "text-sm text-success" : "text-sm text-warning"} role="status">
          {r.issue === "trouve" && t("warmup.handleTrouve", { handle: r.handle })}
          {r.issue === "illisible" && t("warmup.handleIllisible", { handle: r.handle })}
          {r.issue === "confirme" && t("warmup.handleConfirme")}
          {r.issue === "introuvable" && t("warmup.handleIntrouvable", { handle: r.handle })}
          {r.issue === "invalide" && t("warmup.handleInvalide")}
        </p>
      )}
      {demarrer.isError && <p className="text-sm text-destructive">{(demarrer.error as Error).message}</p>}
    </div>
  );
}
