import type * as React from "react";

import { MICRO_LABEL } from "@/components/ui/micro-label";
import { cn } from "@/lib/utils";

/**
 * Les briques d'un tableau de l'admin, au gabarit de la page Allocation :
 * le tableau défile à l'horizontale dans son cadre (jamais la page), les
 * titres de colonne en petites capitales (MICRO_LABEL, `text-[11px]` voulu :
 * c'est un tableau dense), un filet discret entre les lignes, des couleurs
 * du thème seulement (le mode sombre suit). Pour un tableau décrit par ses
 * colonnes, voir `Tableau` (moteur/repartition).
 */
export function Table({
  className,
  cadreClassName,
  ...props
}: React.ComponentProps<"table"> & {
  /** Classe du cadre qui défile (marges, hauteur maximale…). */
  cadreClassName?: string;
}) {
  return (
    <div className={cn("w-full overflow-x-auto", cadreClassName)} data-slot="tableau">
      <table className={cn("w-full border-collapse text-sm", className)} {...props} />
    </div>
  );
}

export function THead({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead className={cn("border-b text-left", className)} {...props} />;
}

export function TBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody className={className} {...props} />;
}

export function TRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr className={cn("border-b border-border/40 last:border-0", className)} {...props} />;
}

export function TH({
  className,
  align,
  ...props
}: Omit<React.ComponentProps<"th">, "align"> & { align?: "gauche" | "droite" }) {
  return (
    <th
      className={cn(MICRO_LABEL, "py-2 pr-3 align-bottom last:pr-0", align === "droite" ? "text-right" : "text-left", className)}
      {...props}
    />
  );
}

export function TCell({
  className,
  align,
  ...props
}: Omit<React.ComponentProps<"td">, "align"> & { align?: "gauche" | "droite" }) {
  return <td className={cn("py-1.5 pr-3 last:pr-0", align === "droite" && "text-right tabular-nums", className)} {...props} />;
}
