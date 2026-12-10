import { useId, useState } from "react";

import type { PaysPaie } from "./api";
import type { T } from "./i18n";
import { VoirPaie } from "./pages/Arrivee";
import { paysConnu } from "./paysConnu";

/**
 * 09/12 (Max) : « combien je serai payé par semaine », pour le pays du visiteur, avec le choix du pays pour en changer.
 * Le même composant sur l'écran de la paie de la présentation et dans la FAQ (« Voir ma paie »). Les tarifs sont ceux
 * de l'action `pays_et_paie` de l'API (la même source que la carte « Votre paie » de l'accueil et le formulaire).
 * Le pays de départ : celui du visiteur (paysConnu : le lien ou l'adresse IP), une fois la liste des pays lue. Pays
 * inconnu : un message neutre (aucun montant) et le choix du pays ; pays sans tarif : « aucun tarif pour ce pays ».
 */
export default function MaPaie({ t, langue, pays }: { t: T; langue: string; pays: PaysPaie[] }) {
  const id = useId();
  const [choix, setChoix] = useState<string | null>(null);
  const valeur = choix ?? (pays.length ? paysConnu() : "");
  return (
    <div className="ma-paie">
      <VoirPaie id={`pays-${id}`} t={t} langue={langue} pays={pays} valeur={valeur} onChoix={setChoix} />
      {!valeur && <p className="paie__vide" aria-live="polite">{t("pay.pick")}</p>}
    </div>
  );
}
