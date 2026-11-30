import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { relireJalonsUpwork } from "./api";

/** « Read milestones » : relit chez Upwork la milestone à approuver de chaque contrat (F1). Lecture seule. */
export function BoutonJalons() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const relire = useMutation({
    mutationFn: () => relireJalonsUpwork(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["paie", "jalons"] }),
  });
  return (
    <span className="inline-flex items-center gap-2">
      <Button variant="outline" size="sm" disabled={relire.isPending} onClick={() => relire.mutate()} data-testid="relire-jalons">
        <RefreshCw className={cn(relire.isPending && "animate-spin")} />
        {t("paie.liste.jalons.relire")}
      </Button>
      {relire.data && (
        <span className="text-xs text-muted-foreground">
          {t("paie.liste.jalons.lus", { lus: relire.data.lus, contrats: relire.data.contrats })}
        </span>
      )}
      {relire.isError && <span className="text-xs text-destructive">{(relire.error as Error).message}</span>}
    </span>
  );
}
