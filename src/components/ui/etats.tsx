import { useTranslation } from "react-i18next";

import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * Les états d'une section qui lit des données : « Chargement… » (une seule
 * façon de le dire dans l'admin) et l'erreur d'une requête. Le vide, lui,
 * passe par `EmptyState` (card.tsx).
 */
export function Chargement({ label, className }: { label?: string; className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)} data-slot="chargement">
      <Spinner className="size-3.5" aria-hidden role="presentation" aria-label={undefined} />
      {label ?? t("common.loading")}
    </p>
  );
}

/** Le message d'une erreur de requête (ou rien quand il n'y en a pas). */
export function ErreurChargement({ erreur, className }: { erreur: unknown; className?: string }) {
  if (!erreur) return null;
  // Une erreur Supabase n'est pas une `Error` mais porte un `message`.
  const message =
    typeof erreur === "string"
      ? erreur
      : typeof erreur === "object" && "message" in erreur
        ? String((erreur as { message: unknown }).message)
        : String(erreur);
  return (
    <p className={cn("text-sm text-destructive", className)} data-slot="erreur-chargement">
      {message}
    </p>
  );
}
