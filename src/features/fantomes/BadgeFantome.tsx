import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ghost } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reactiverCompteArchive } from "@/features/archive/archiveApi";
import { messageErreur } from "@/lib/utils";

import type { Fantome } from "./api";

function jourMois(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}` : iso;
}

/** Le badge d'un compte fantôme (1129) : l'icône, le mot, et en survol depuis quand et pourquoi. */
export function BadgeFantome({ fantome, size }: { fantome: Fantome; size?: "sm" | "default" }) {
  const { t } = useTranslation();
  const aide = t(`fantomes.aide.${fantome.regle}`, { date: jourMois(fantome.depuis) });
  return (
    <Badge variant="neutral" size={size} title={aide} aria-label={aide} data-fantome={fantome.regle}>
      <Ghost aria-hidden />
      {t("fantomes.badge")}
    </Badge>
  );
}

/** L'icône seule, pour les listes serrées. */
export function IconeFantome({ fantome, className }: { fantome: Fantome; className?: string }) {
  const { t } = useTranslation();
  const aide = t(`fantomes.aide.${fantome.regle}`, { date: jourMois(fantome.depuis) });
  return (
    <span title={aide} aria-label={aide} className={className} data-fantome={fantome.regle}>
      <Ghost className="size-3.5 text-muted-foreground" aria-hidden />
    </span>
  );
}

/**
 * Réactiver un fantôme à la main (admin, Head of Ops : archive_reactiver_compte). Le passage suivant de 1129 ferme sa
 * ligne (a_la_main) et la règle A recompte trois jours à partir de là.
 */
export function BoutonReactiverFantome({ compteId }: { compteId: string }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const reactiver = useMutation({
    mutationFn: () => reactiverCompteArchive(compteId),
    onSuccess: () => {
      for (const k of ["comptes", "posters", "etapes-comptes", "comptes-fantomes"]) {
        void qc.invalidateQueries({ queryKey: [k] });
      }
    },
  });
  return (
    <span className="inline-flex items-center gap-1">
      <Button
        size="xs"
        variant="outline"
        disabled={reactiver.isPending}
        onClick={(e) => {
          e.stopPropagation();
          reactiver.mutate();
        }}
      >
        {t("fantomes.reactiver")}
      </Button>
      {reactiver.isError && <span className="text-xs text-destructive">{messageErreur(reactiver.error)}</span>}
    </span>
  );
}
