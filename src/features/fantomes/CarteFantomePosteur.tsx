import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Ghost } from "lucide-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import type { MonCompte } from "@/features/moteur/api";
import { messageErreur } from "@/lib/utils";

import { fantomeRevenir } from "./api";

/**
 * App du posteur (1136, décision d'Adrien du 17/12) : un compte FANTÔME dont le warm-up était lancé. Le compte est
 * en pause ; un bouton « I'm here, sorry, I can start » le remet en route (il redevient actif et reçoit des posts au
 * tirage suivant). Un fantôme qui n'a jamais lancé son warm-up n'a pas cette carte : le « Start warmup » habituel le
 * remet en route (manage-users, start_warmup).
 */
export function CarteFantomePosteur({ compte, onRevenu }: { compte: MonCompte; onRevenu?: (id: string) => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const revenir = useMutation({
    mutationFn: () => fantomeRevenir(compte.id),
    onSuccess: (r) => {
      if (!r.ok) return;
      onRevenu?.(compte.id);
      for (const k of ["mes-comptes", "mes-posts"]) void qc.invalidateQueries({ queryKey: [k] });
    },
  });
  const refus = revenir.data && !revenir.data.ok ? revenir.data.error : null;
  const handle = compte.handle_tiktok ? `@${compte.handle_tiktok.replace(/^@/, "")}` : (compte.persona_nom ?? "");

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning/10 p-4 text-sm leading-relaxed sm:flex-row sm:items-center sm:justify-between"
      data-testid="carte-fantome-posteur"
    >
      <div className="flex gap-3">
        <Ghost className="mt-0.5 size-5 shrink-0 text-warning-foreground" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium">{t("fantomesPosteur.titre", { handle })}</p>
          <p className="text-muted-foreground">{t("fantomesPosteur.texte")}</p>
          {refus && (
            <p className="text-destructive" role="alert">
              {t(refus === "coupe" ? "fantomesPosteur.coupe" : "fantomesPosteur.erreur")}
            </p>
          )}
          {revenir.isError && (
            <p className="text-destructive" role="alert">
              {messageErreur(revenir.error)}
            </p>
          )}
        </div>
      </div>
      <Button className="shrink-0" disabled={revenir.isPending} onClick={() => revenir.mutate()}>
        {t("fantomesPosteur.bouton")}
      </Button>
    </div>
  );
}

/** Un compte fantôme en pause : son warm-up est lancé (sinon, le « Start warmup » habituel le remet en route). */
export const fantomeEnPause = (c: MonCompte) => Boolean(c.fantome && c.warmup_started_at);

/**
 * Les cartes de tous les comptes en pause du posteur (pas seulement le compte affiché), puis « Welcome back » pour
 * un compte qui vient de revenir : la carte part avec le rechargement des comptes, le message reste.
 */
export function CartesFantomesPosteur({ comptes }: { comptes: readonly MonCompte[] | undefined }) {
  const { t } = useTranslation();
  const [revenus, setRevenus] = React.useState<string[]>([]);
  const enPause = (comptes ?? []).filter(fantomeEnPause);
  if (enPause.length === 0 && revenus.length === 0) return null;
  return (
    <div className="space-y-3">
      {enPause.map((c) => (
        <CarteFantomePosteur key={c.id} compte={c} onRevenu={(id) => setRevenus((r) => [...r, id])} />
      ))}
      {revenus.length > 0 && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-sm"
          data-testid="fantome-revenu"
        >
          <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
          {t("fantomesPosteur.revenu")}
        </p>
      )}
    </div>
  );
}
