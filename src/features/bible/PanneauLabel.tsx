/**
 * 11/12 (Max) : la fiche d'un label (celle de Labels & applications), ouverte dans un panneau depuis le titre d'un
 * label des propositions. On la ferme (croix, Échap, clic à côté) et on retrouve la Bible où on l'avait laissée.
 * La fiche n'est chargée qu'à la première ouverture.
 */
import * as React from "react";

import { Sheet, SheetPopup } from "@/components/ui/sheet";

const FicheLabel = React.lazy(() => import("@/pages/admin/AdminLabelPage").then((m) => ({ default: m.FicheLabel })));

export function PanneauLabel({ labelId, onFermer }: { labelId: string | null; onFermer: () => void }) {
  return (
    <Sheet open={labelId !== null} onOpenChange={(ouvert) => { if (!ouvert) onFermer(); }}>
      <SheetPopup className="max-w-5xl" aria-label="Fiche du label" data-testid="panneau-label">
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-12">
          {labelId && (
            <React.Suspense fallback={<p className="text-sm text-stone-500">Chargement…</p>}>
              <FicheLabel id={labelId} />
            </React.Suspense>
          )}
        </div>
      </SheetPopup>
    </Sheet>
  );
}
