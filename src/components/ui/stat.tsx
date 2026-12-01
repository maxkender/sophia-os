import type React from "react";

import { Card } from "@/components/ui/card";
import { MICRO_LABEL } from "@/components/ui/micro-label";
import { Sparkline } from "@/components/charts/Sparkline";
import { cn } from "@/lib/utils";

/**
 * Les chiffres clés d'une page, dans UNE carte découpée en cases plutôt qu'en
 * quatre cartes : on les lit comme une ligne de tableau.
 */
export function StatGroup({
  children,
  className,
  grilleClassName,
  ...props
}: Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  children: React.ReactNode;
  /** Remplace le nombre de colonnes (par défaut 2, puis 4 sur grand écran). */
  grilleClassName?: string;
}) {
  return (
    <Card className={cn("overflow-hidden", className)} {...props}>
      <div className={cn("grid grid-cols-2 gap-px bg-border/70 lg:grid-cols-4", grilleClassName)}>{children}</div>
    </Card>
  );
}

/**
 * Une case : intitulé en petites capitales, la valeur, une ligne de détail,
 * et une mini-tendance si on a l'historique. `alerte` met la valeur en rouge,
 * comme la page Allocation le fait pour un stock sous 7 jours.
 */
export function StatTile({
  label,
  icone,
  value,
  unit,
  detail,
  aide,
  trend,
  tone = "neutre",
  compact = false,
}: {
  label: string;
  /** Une petite icône devant l'intitulé (facultative). */
  icone?: React.ReactNode;
  value: React.ReactNode;
  /** Après la valeur, en plus petit (« / 24 »). */
  unit?: React.ReactNode;
  detail?: React.ReactNode;
  /** L'aide « i » qui dit comment le chiffre est calculé, posée après l'intitulé. */
  aide?: React.ReactNode;
  trend?: ReadonlyArray<number | null>;
  /** `alerte` en rouge, `attention` en orange, `succes` en vert (couleurs du thème). */
  tone?: "neutre" | "alerte" | "attention" | "succes";
  /** Une case plus serrée, pour une carte étroite (trois chiffres côte à côte). */
  compact?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1 bg-card", compact ? "px-3 py-2.5" : "px-5 py-4")}>
      <p className={cn(MICRO_LABEL, "flex items-start gap-1")}>
        {icone}
        <span>{label}</span>
        {aide}
      </p>
      <p
        className={cn(
          compact ? "text-xl font-semibold leading-tight tabular-nums" : "text-2xl font-semibold leading-tight",
          tone === "alerte" && "text-destructive",
          tone === "attention" && "text-warning-foreground",
          tone === "succes" && "text-success-foreground",
        )}
      >
        {value}
        {unit ? <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span> : null}
      </p>
      {detail ? <p className={cn("text-xs text-muted-foreground", compact && "truncate")}>{detail}</p> : null}

      {trend ? <Sparkline values={trend} className="mt-1" /> : null}
    </div>
  );
}
