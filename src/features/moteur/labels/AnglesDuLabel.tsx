import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { type AnglePlacement, listerAnglesPlacement } from "@/features/moteur/apiAngles";
import type { GroupeAngles } from "@/features/moteur/multiapp/angles";
import { CarteAnglesLabel } from "@/features/moteur/multiapp/CarteAnglesLabel";
import type { Label as LabelMoteur } from "@/features/moteur/types";

/**
 * 23/11 : les angles du label pour l'application de son groupe (actif, en test, ajout), à la place de l'ancien style
 * d'écriture (thème, prompt, feed). Les mêmes cartes que dans Chaîne → Placement.
 */
export function AnglesDuLabel({ label, applicationId, nomApp, sert, aBlanc }: { label: LabelMoteur; applicationId: string | null; nomApp: string; sert: boolean; aBlanc: boolean }) {
  const { t } = useTranslation();
  const angles = useQuery({ queryKey: ["angles-placement"], queryFn: listerAnglesPlacement, enabled: Boolean(applicationId) });
  if (!applicationId) return <p className="text-xs text-muted-foreground">{t("labelsPage.anglesSansApp")}</p>;
  if (angles.isError) return <p className="text-xs text-destructive">{(angles.error as Error).message}</p>;
  if (!angles.data) return <p className="text-xs text-muted-foreground">{t("common.loading")}</p>;
  const siens = angles.data
    .filter((a) => a.label_id === label.id && a.application_id === applicationId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const groupe: GroupeAngles<AnglePlacement> = {
    labelId: label.id,
    nom: label.nom,
    sert,
    actif: siens.find((a) => a.statut === "actif") ?? null,
    tests: siens.filter((a) => a.statut === "test"),
  };
  return <CarteAnglesLabel groupe={groupe} applicationId={applicationId} nomApplication={nomApp} aBlanc={aBlanc} />;
}
