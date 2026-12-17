/**
 * 16/12 (Max) : le conseil d'import d'un label (« À importer », « Pas urgent », « Pas besoin ») en pastille, la
 * raison au survol ; et en ligne entière sous le titre d'un label (Bible → Propositions, « Par label »).
 */
import { cn } from "@/lib/utils";

import type { ConseilImport, VerdictImport } from "./propositions";

const TEINTE: Record<VerdictImport, string> = {
  importer: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900",
  pas_urgent: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900",
  pas_besoin: "bg-stone-100 text-stone-600 ring-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:ring-stone-700",
};

/** Les mots courts, dans la liste des labels à cocher. */
const VERDICT_COURT: Record<VerdictImport, string> = {
  importer: "à importer",
  pas_urgent: "pas urgent",
  pas_besoin: "pas besoin",
};

export function PastilleImport({ conseil, court, className }: { conseil: ConseilImport; court?: boolean; className?: string }) {
  return (
    <span
      title={conseil.raison}
      data-verdict={conseil.verdict}
      className={cn("shrink-0 whitespace-nowrap rounded-full px-1.5 py-px text-[10px] font-medium ring-1", TEINTE[conseil.verdict], className)}
    >
      {court ? VERDICT_COURT[conseil.verdict] : conseil.titre}
    </span>
  );
}

/** La notice sous le titre d'un label : le conseil et sa raison. */
export function NoticeImport({ conseil, testId }: { conseil: ConseilImport; testId?: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[11px] leading-snug text-stone-600 dark:text-stone-300" data-testid={testId}>
      <PastilleImport conseil={conseil} />
      <span>{conseil.raison}</span>
    </p>
  );
}
