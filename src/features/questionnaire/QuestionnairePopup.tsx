import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/AuthContext";

import { fermerPopup, lienQuestionnaire, lireMonPopup, type MonPopup, noterPopupVu } from "./api";
import { montantDollars } from "./questions";
import { useTextes } from "./textes";

/**
 * 15/11 (Max) : le pop-up du questionnaire, seulement pour les posteurs choisis. Il disparaît quand le posteur a
 * répondu. 20/11 (Max) : dans la langue de son compte, avec le bonus de 5 $ en titre ; « Later » le cache jusqu'à
 * la connexion suivante, 3 fois au plus. 05/12 (Max, 2e vague) : le titre DEMANDE s'il veut répondre, avec le bonus de
 * SON pop-up (3 $ pour la 2e vague, 5 $ sinon) ; « Yes » ouvre le questionnaire, « Later » le cache.
 */
export function QuestionnairePopup() {
  const { roleReel } = useAuth();
  if (roleReel !== "poster") return null;
  return <Popup />;
}

function Popup() {
  const q = useQuery({ queryKey: ["questionnaire-popup"], queryFn: lireMonPopup, refetchInterval: 15 * 60_000 });
  if (!q.data) return null;
  return <Contenu p={q.data} />;
}

function Contenu({ p }: { p: MonPopup }) {
  const qc = useQueryClient();
  const [ferme, setFerme] = React.useState(false);
  const { t, dir, chargement } = useTextes(p.slug, p.langue);
  // 20/11 : « vu » dès que le pop-up s'affiche (suivi de Max).
  React.useEffect(() => {
    if (!chargement) void noterPopupVu(p.slug).catch(() => undefined);
  }, [chargement, p.slug]);
  if (ferme || chargement) return null;
  const plusTard = () => {
    setFerme(true);
    void fermerPopup(p.slug, false).finally(() => qc.invalidateQueries({ queryKey: ["questionnaire-popup"] }));
  };
  return (
    <Dialog open onOpenChange={(o) => !o && plusTard()}>
      <DialogPopup data-testid="questionnaire-popup" dir={dir}>
        <DialogHeader>
          <DialogTitle data-testid="questionnaire-popup-titre">{t("ui.popup_titre", { montant: montantDollars(p.bonus) })}</DialogTitle>
        </DialogHeader>
        <DialogPanel>
          <p className="text-sm leading-relaxed">{t("ui.popup_texte")}</p>
        </DialogPanel>
        <DialogFooter>
          <Button variant="outline" onClick={plusTard}>{t("ui.popup_plus_tard")}</Button>
          <Button
            render={<a href={lienQuestionnaire(p.slug, undefined, p.langue, { t: p.jeton, comptes: p.nb_comptes, bonus: p.bonus })} target="_blank" rel="noreferrer" />}
            onClick={() => { setFerme(true); void fermerPopup(p.slug, true); }}
          >
            {t("ui.popup_repondre")}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
