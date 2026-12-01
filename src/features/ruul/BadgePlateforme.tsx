/**
 * 21/11 (Max) : une plateforme par posteur (profiles.canal_paie : RUUL ou UPWORK), visible partout.
 */
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { plateformeDe, useIdsRuul } from "./canal";

/** Le badge de plateforme. */
export function BadgePlateforme({ ruul, className }: { ruul: boolean; className?: string }) {
  return (
    <Badge size="sm" variant={ruul ? "info" : "success"} className={cn("font-semibold tracking-wide", className)} data-testid="badge-plateforme">
      {ruul ? "RUUL" : "UPWORK"}
    </Badge>
  );
}

/** Le badge d'un posteur, d'après sa plateforme dans l'OS. */
export function BadgePosteur({ posterId, className }: { posterId: string | null | undefined; className?: string }) {
  const ids = useIdsRuul();
  if (!posterId) return null;
  return <BadgePlateforme ruul={plateformeDe(ids, posterId) === "ruul"} className={className} />;
}
