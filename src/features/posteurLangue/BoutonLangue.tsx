/**
 * 08/12 (Max) : le petit bouton « English / Magyar » d'un posteur Mellow, en haut de toutes ses pages. Rien pour les
 * autres posteurs (anglais seulement).
 */
import { Languages } from "lucide-react";

import { cn } from "@/lib/utils";
import { NOMS_LANGUES_POSTEUR } from "@/locales/posteur/langues";

import type { LanguePosteurEtat } from "./useLanguePosteur";

export function BoutonLangue({ etat }: { etat: LanguePosteurEtat }) {
  const { natif, choix, changer } = etat;
  if (!natif) return null;
  const options = [
    { valeur: "en" as const, nom: NOMS_LANGUES_POSTEUR.en, lang: "en" },
    { valeur: "natif" as const, nom: NOMS_LANGUES_POSTEUR[natif], lang: natif },
  ];
  return (
    <div className="flex items-center gap-1 rounded-md border bg-background p-0.5 text-xs" data-testid="bouton-langue">
      <Languages className="ml-1 size-3.5 text-muted-foreground" aria-hidden />
      {options.map((o) => (
        <button
          key={o.valeur}
          type="button"
          lang={o.lang}
          aria-pressed={choix === o.valeur}
          onClick={() => changer(o.valeur)}
          className={cn(
            "rounded px-2 py-1 font-medium transition-colors",
            choix === o.valeur ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {o.nom}
        </button>
      ))}
    </div>
  );
}
