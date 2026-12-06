/**
 * 21/11 (Max) : une plateforme par posteur (profiles.canal_paie : RUUL ou UPWORK), visible partout.
 * 03/12 (Max) : MELLOW (tous les posteurs hors US depuis le 03/12) ; RUUL ne concerne plus que les posteurs US.
 */
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { type Plateforme, plateformeDe, useIdsMellow, useIdsRuul } from "./canal";

const VARIANTE = { ruul: "info", mellow: "warning", upwork: "success" } as const;

/** Le badge de plateforme (`plateforme` l'emporte sur `ruul`, gardé pour les anciens appels). */
export function BadgePlateforme({ ruul, plateforme, className }: { ruul?: boolean; plateforme?: Plateforme | null; className?: string }) {
  const p: Plateforme = plateforme ?? (ruul ? "ruul" : "upwork");
  return (
    <Badge size="sm" variant={VARIANTE[p]} className={cn("font-semibold tracking-wide", className)} data-testid="badge-plateforme"
      title={p === "ruul" ? "Payé par Ruul (posteur US)" : p === "mellow" ? "Payé par Mellow (hors US)" : "Payé sur Upwork"}>
      {p.toUpperCase()}
    </Badge>
  );
}

/** Le badge d'un posteur, d'après sa plateforme dans l'OS. */
export function BadgePosteur({ posterId, className }: { posterId: string | null | undefined; className?: string }) {
  const ids = useIdsRuul();
  const idsMellow = useIdsMellow();
  if (!posterId) return null;
  return <BadgePlateforme plateforme={plateformeDe(ids, posterId, idsMellow)} className={className} />;
}
