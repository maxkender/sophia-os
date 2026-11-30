import { useTranslation } from "react-i18next";
import { ChevronDown, Link2Off } from "lucide-react";

import { CelluleContrat } from "@/features/paie/TableauPaie";

import type { LigneListePaie } from "./api";
import { actionAffichee } from "./logique";

/** « Contrats à compléter » : les posteurs à payer sans lien de contrat, avec le champ pour le coller. */
export function ContratsACompleter({ lignes }: { lignes: LigneListePaie[] }) {
  const { t } = useTranslation();
  const manquants = lignes.filter((l) => !l.contrat_url && !l.exclu && actionAffichee(l) !== "rien");
  if (manquants.length === 0) return null;
  return (
    <details className="group rounded-xl border border-destructive/30 bg-destructive/5" data-testid="paie-contrats-a-completer">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3">
        <ChevronDown className="size-4 transition-transform group-[:not([open])]:-rotate-90" aria-hidden />
        <Link2Off className="size-4 text-destructive" aria-hidden />
        <span className="font-medium">{t("paie.liste.contratsACompleter", { n: manquants.length })}</span>
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <p className="text-xs text-muted-foreground">{t("paie.liste.contratsACompleterDesc")}</p>
        <ul className="divide-y rounded-lg border bg-card">
          {manquants.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <span className="text-sm">
                <span className="font-medium">{l.poster_nom}</span>
                <span className="text-muted-foreground"> · {l.equipe ?? t("paie.liste.sansEquipe")}</span>
              </span>
              <CelluleContrat posterId={l.poster_id} lien={l.contrat_url} />
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
