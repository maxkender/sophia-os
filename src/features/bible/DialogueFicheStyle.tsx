/** 08/12 (Max, veille 0b) : la fiche de style d'un compte de la Bible, ouverte depuis le menu « ⋯ » de sa tuile. */
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";

import { dateCourte, type FicheStyle, lignesFiche, sansFiche } from "./ficheStyle";

export function DialogueFicheStyle({ handle, fiche, onFermer }: { handle: string | null; fiche: FicheStyle | null | undefined; onFermer: () => void }) {
  const raison = sansFiche(fiche);
  const lignes = fiche && !raison ? lignesFiche(fiche) : [];
  const preuves = (fiche?.preuves ?? []).filter(Boolean);
  const releve = fiche?.releve_le ? `relevée le ${dateCourte(fiche.releve_le)}` : null;
  return (
    <Dialog open={Boolean(handle)} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">Fiche de style</DialogTitle>
          <DialogDescription>{[`@${handle ?? ""}`, releve].filter(Boolean).join(" · ")}</DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3 pb-5">
          {raison ? (
            <p className="text-sm text-stone-500">{raison[0].toUpperCase() + raison.slice(1)}.</p>
          ) : (
            <>
              {fiche?.resume && <p className="text-sm font-medium text-stone-800 dark:text-stone-100">{fiche.resume}</p>}
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                {lignes.map((l) => (
                  <div key={l.libelle} className="contents">
                    <dt className="text-stone-500">{l.libelle}</dt>
                    <dd className={l.libelle === "Attention" ? "font-medium text-amber-700" : "text-stone-800 dark:text-stone-200"}>{l.valeur}</dd>
                  </div>
                ))}
              </dl>
              {preuves.length > 0 && (
                <p className="text-xs text-stone-500">
                  Vu sur{" "}
                  {preuves.map((u, i) => (
                    <a key={u} href={u} target="_blank" rel="noreferrer" className="underline hover:text-stone-900">
                      {i + 1}
                    </a>
                  )).flatMap((a, i) => (i ? [" ", a] : [a]))}
                </p>
              )}
            </>
          )}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
