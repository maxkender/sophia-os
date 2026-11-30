import * as React from "react";
import { useTranslation } from "react-i18next";

import { Replie } from "@/components/ui/replie";
import { BonusAVenir } from "@/features/bonus/BonusAVenir";
import { ChoixHm } from "@/features/ckd/vueHm/ChoixHm";
import { PagePaie } from "@/features/paie/PagePaie";
import { PagePaieRuul } from "@/features/ruul/PagePaieRuul";
import { PaieRuul } from "@/features/ruul/PaieRuul";

/**
 * Admin → Paie : la liste de paie du lundi (v3, 0380), le bloc Ruul (0574 : posteurs
 * du site payés chaque semaine par un lot Ruul), puis les bonus à venir
 * par HM (avant dans Paiements de la vue HM du Head of Ops, retiré du menu au
 * prompt 15).
 *
 * 30/11 (nettoyage, étape 1) : l'ancienne page « Paie Ruul » redirige ici ; son
 * contenu en lecture seule (détail par posteur, rappels aux reportés, historique
 * des lots) est replié sous le bloc Ruul, rien n'est perdu.
 */
export function AdminPaiePage() {
  const { t } = useTranslation();
  const [hm, setHm] = React.useState("");
  return (
    <PagePaie
      apres={
        <div className="space-y-3">
          <PaieRuul />
          <Replie titre={t("paie.ruulDetail.titre")} aide={t("paie.ruulDetail.aide")} paresseux testId="paie-ruul-detail">
            <PagePaieRuul />
          </Replie>
          <ChoixHm valeur={hm} onChange={setHm} />
          <BonusAVenir hm={hm} />
        </div>
      }
    />
  );
}
