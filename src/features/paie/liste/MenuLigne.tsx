import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ErreurChargement } from "@/components/ui/etats";
import { dollars } from "@/features/paie/logique";
import { useAuth } from "@/features/auth/AuthContext";

import { corrigerPaie, exclurePaie, fixerTarifContrat, type LigneListePaie, type TarifPaie } from "./api";

/** « Modifier le montant » (raison obligatoire) et « Retirer de la liste », journalisés (0380). */
export function MenuLigne({ l, tarif }: { l: LigneListePaie; tarif?: TarifPaie }) {
  const { t, i18n } = useTranslation();
  const admin = useAuth().role === "admin";
  const queryClient = useQueryClient();
  const [tarifContrat, setTarifContrat] = React.useState(tarif?.tarif_contrat === null || tarif?.tarif_contrat === undefined ? "" : String(tarif.tarif_contrat));
  const fixer = useMutation({
    mutationFn: () => fixerTarifContrat(tarif!.contrat_id!, tarifContrat.trim() === "" ? null : Number(tarifContrat)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["paie"] }),
  });
  const [ouvert, setOuvert] = React.useState(false);
  const [montant, setMontant] = React.useState(String(l.montant));
  const [raison, setRaison] = React.useState("");
  const action = useMutation({
    mutationFn: (quoi: "montant" | "calcul" | "retirer" | "remettre") =>
      quoi === "montant"
        ? corrigerPaie(l.id, Number(montant), raison)
        : quoi === "calcul"
          ? corrigerPaie(l.id, null, raison)
          : exclurePaie(l.id, quoi === "retirer", raison),
    onSuccess: () => {
      setOuvert(false);
      setRaison("");
      void queryClient.invalidateQueries({ queryKey: ["paie"] });
    },
  });
  const raisonOk = raison.trim().length > 0;
  const montantOk = montant.trim() !== "" && Number(montant) >= 0;
  return (
    <>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="size-7"
        disabled={Boolean(l.paye_at)}
        aria-label={t("paie.liste.menu", { nom: l.poster_nom ?? "" })}
        onClick={() => setOuvert(true)}
      >
        <MoreHorizontal className="size-4" />
      </Button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogPopup className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">{l.poster_nom}</DialogTitle>
            <DialogDescription>
              {t("paie.liste.cols.montant")} : {dollars(l.montant, i18n.resolvedLanguage ?? "fr")}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel className="space-y-3 pb-5">
            <label className="block space-y-1 text-sm">
              <span className="text-xs text-muted-foreground">{t("paie.liste.raison")}</span>
              <Input value={raison} onChange={(e) => setRaison(e.target.value)} aria-label={t("paie.liste.raison")} />
            </label>
            {!l.exclu && (
              <div className="flex items-end gap-2">
                <label className="flex-1 space-y-1 text-sm">
                  <span className="text-xs text-muted-foreground">{t("paie.liste.nouveauMontant")}</span>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    aria-label={t("paie.liste.nouveauMontant")}
                  />
                </label>
                <Button
                  size="sm"
                  disabled={!raisonOk || !montantOk || action.isPending}
                  onClick={() => action.mutate("montant")}
                >
                  {t("paie.liste.modifierMontant")}
                </Button>
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {l.montant_corrige !== null && (
                <Button size="sm" variant="ghost" disabled={action.isPending} onClick={() => action.mutate("calcul")}>
                  {t("paie.liste.revenirCalcul")}
                </Button>
              )}
              {l.exclu ? (
                <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate("remettre")}>
                  {t("paie.liste.remettre")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={!raisonOk || action.isPending}
                  onClick={() => action.mutate("retirer")}
                >
                  {t("paie.liste.retirer")}
                </Button>
              )}
            </div>
            <ErreurChargement erreur={action.error} />
            {/* Prompt 21, S : l'admin fixe le tarif d'un contrat impossible à déduire. */}
            {admin && tarif?.contrat_id && (
              <div className="space-y-1 border-t pt-3">
                <p className="text-xs text-muted-foreground">{t("paie.liste.tarifs.fixerAide", { raison: tarif.raison ?? "—" })}</p>
                <div className="flex items-end gap-2">
                  <label className="flex-1 space-y-1 text-sm">
                    <span className="text-xs text-muted-foreground">{t("paie.liste.tarifs.fixer")}</span>
                    <Input
                      type="number"
                      min={1}
                      step="0.01"
                      value={tarifContrat}
                      onChange={(e) => setTarifContrat(e.target.value)}
                      aria-label={t("paie.liste.tarifs.fixer")}
                    />
                  </label>
                  <Button size="sm" variant="outline" disabled={fixer.isPending} onClick={() => fixer.mutate()}>
                    {t("paie.liste.tarifs.enregistrer")}
                  </Button>
                </div>
                <ErreurChargement erreur={fixer.error} />
              </div>
            )}
          </DialogPanel>
        </DialogPopup>
      </Dialog>
    </>
  );
}
