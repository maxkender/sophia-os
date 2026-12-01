import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Chargement } from "@/components/ui/etats";
import { cn } from "@/lib/utils";

import { messageErreur } from "./outils";
import type { Personnalisation } from "./usePersonnalisationNudge";

/** Les deux textes d'un Nudge : le pop-up du posteur, puis le message au HM. */
export function PanneauNudge({ handle, perso }: { handle: string | null | undefined; perso: Personnalisation }) {
  const { t } = useTranslation();
  const champ = "w-full rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm";
  return (
    <>
      <div className="min-w-0 space-y-1.5 rounded-md border bg-background p-2.5" data-testid={`texte-nudge-${handle}`}>
        <p className="font-medium">{t("ckd.texteNudge.titre")}</p>
        <p className="text-muted-foreground">{t("ckd.texteNudge.aide")}</p>
        {perso.apercuPopup.isLoading ? (
          <Chargement />
        ) : perso.apercuPopup.error ? (
          <p role="alert" className="text-destructive">
            {t("ckd.texteNudge.erreur", { erreur: messageErreur(perso.apercuPopup.error) })}
          </p>
        ) : (
          <>
            <Input
              className="h-7 text-xs"
              aria-label={t("ckd.texteNudge.champTitre")}
              maxLength={200}
              value={perso.popupAffiche?.titre ?? ""}
              onChange={(e) => perso.setPopup({ titre: e.target.value, corps: perso.popupAffiche?.corps ?? "" })}
            />
            <textarea
              className={cn(champ, "min-h-24")}
              aria-label={t("ckd.texteNudge.champCorps")}
              maxLength={3000}
              value={perso.popupAffiche?.corps ?? ""}
              onChange={(e) => perso.setPopup({ titre: perso.popupAffiche?.titre ?? "", corps: e.target.value })}
            />
            <div className="flex flex-wrap items-center gap-2">
              {perso.popupModifie && <Badge variant="outline">{t("ckd.texteNudge.modifie")}</Badge>}
              {perso.popupModifie && (
                <Button size="xs" variant="ghost" onClick={() => perso.setPopup(null)}>
                  {t("ckd.texteNudge.retablir")}
                </Button>
              )}
              {perso.popupVide && <span className="text-destructive">{t("ckd.texteNudge.vide")}</span>}
            </div>
          </>
        )}
      </div>

      {/* Le message au HM et son suivi dans #managers-hq : retirés au prompt 15, point 3. */}
    </>
  );
}
