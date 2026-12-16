import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { proposerHandle } from "./monCompteTiktokApi";

/** Le @ d'un lien TikTok complet (https://www.tiktok.com/@xxx/photo/…), sinon null. */
export function handleDuLien(lien: string): string | null {
  return /tiktok\.com\/@([^/?#\s]+)/i.exec(lien)?.[1]?.replace(/^@+/, "") || null;
}

/**
 * 16/12 (Max) : TikTok a refusé le @ donné (pris ou interdit), le posteur en
 * a pris un autre et son lien est refusé (« pas sur ton compte »). Un clic :
 * « C'est mon compte » envoie le @ du lien par le circuit habituel
 * (handle_proposer : l'OS le lit sur TikTok, puis remplace le @ du compte et
 * relit ses liens). Le lien est ensuite accepté.
 */
export function UtiliserHandleDuLien({ lien, compteId }: { lien: string; compteId: string | null }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const handle = handleDuLien(lien);
  const envoyer = useMutation({
    mutationFn: () => proposerHandle(handle!, compteId),
    onSuccess: (r) => {
      if (r.ok && r.statut === "trouve") void qc.invalidateQueries();
    },
  });
  if (!handle || !compteId) return null;
  const r = envoyer.data;
  return (
    <div className="space-y-1 rounded-lg border p-3 text-sm" data-testid="utiliser-handle-du-lien">
      <p>{t("handleChange.lienAutre", { handle })}</p>
      <Button type="button" size="sm" className="h-8" loading={envoyer.isPending} onClick={() => envoyer.mutate()}>
        {t("handleChange.lienUtiliser", { handle })}
      </Button>
      {r?.ok && r.statut === "trouve" && <p className="text-success-foreground">{t("handleChange.ok", { handle: r.handle })}</p>}
      {r?.ok && r.statut === "introuvable" && <p className="text-destructive">{t("handleChange.introuvable", { handle: r.handle ?? handle })}</p>}
      {r?.ok && r.statut === "illisible" && <p className="text-muted-foreground">{t("handleChange.illisible")}</p>}
      {(envoyer.error || (r && !r.ok)) && <p className="text-destructive">{(envoyer.error as Error | null)?.message ?? r?.error}</p>}
    </div>
  );
}
