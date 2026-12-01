import * as React from "react";
import { useTranslation } from "react-i18next";

import { Input } from "@/components/ui/input";
import type { ReglageCkd } from "@/features/ckd/api";
import {
  type DefReglage,
  formaterValeur,
  lireSaisie,
  reglageDuNiveau,
  valeurEffective,
  valeurEnSaisie,
} from "@/features/ckd/logique";
import { cn } from "@/lib/utils";
import { messageErreur } from "@/features/ckd/decisions/page/outils";

import { useRegler } from "./useRegler";

/**
 * Une case de réglage : affiche la valeur qui s'applique (grisée si elle est
 * héritée), se modifie au clic. Vide + Entrée = retirer l'exception.
 */
export function CelluleReglage({
  def,
  reglages,
  pays,
  labelId,
}: {
  def: DefReglage;
  reglages: ReglageCkd[];
  pays: string | null;
  labelId: string | null;
}) {
  const { t } = useTranslation();
  const regler = useRegler();
  const [edition, setEdition] = React.useState(false);
  const [texte, setTexte] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);

  const propre = reglageDuNiveau(reglages, def.cle, pays, labelId);
  const effective = valeurEffective(reglages, def.cle, pays, labelId);
  const herite = !propre;
  const affichage =
    def.cle === "seuil_bon_post" && (effective?.valeur ?? null) === null
      ? t("ckd.commentMasters")
      : formaterValeur(def, effective?.valeur, t("ckd.oui"), t("ckd.non"));
  const niveauDefaut = pays === null && labelId === null;

  const ouvrir = () => {
    setTexte(propre ? valeurEnSaisie(def, propre.valeur) : "");
    setErreur(null);
    setEdition(true);
  };
  const valider = () => {
    const lu = lireSaisie(def, texte);
    if ("erreur" in lu) {
      setErreur(t(`ckd.erreursSaisie.${lu.erreur}`));
      return;
    }
    if (lu.valeur === null && niveauDefaut && !def.videAutorise) {
      setErreur(t("ckd.erreursSaisie.defautRequis"));
      return;
    }
    regler.mutate(
      { cle: def.cle, pays, labelId, valeur: lu.valeur },
      { onSuccess: () => setEdition(false), onError: (e) => setErreur(messageErreur(e)) },
    );
  };

  if (edition) {
    return (
      <div className="space-y-1">
        <Input
          autoFocus
          className="h-7 w-24 text-xs"
          value={texte}
          placeholder={def.type === "oui_non" ? t("ckd.ouiNon") : def.type === "part" ? "%" : ""}
          aria-label={t(`ckd.reglages.${def.cle}`)}
          onChange={(e) => setTexte(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") valider();
            if (e.key === "Escape") setEdition(false);
          }}
          onBlur={() => {
            if (!regler.isPending) setEdition(false);
          }}
        />
        {erreur && <p className="text-xs text-destructive">{erreur}</p>}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={ouvrir}
      className={cn(
        "-mx-1.5 rounded px-1.5 py-0.5 text-left text-sm whitespace-nowrap tabular-nums hover:bg-accent",
        herite ? "text-muted-foreground" : "font-semibold text-foreground",
      )}
      title={herite ? t("ckd.herite") : t("ckd.remplace")}
    >
      {affichage}
    </button>
  );
}
