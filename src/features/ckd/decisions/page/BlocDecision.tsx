import * as React from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  annulerCkd,
  type ArretCkd,
  deciderCkd,
  type PersonneCkd,
  type PropositionCkd,
  type TypeControle,
} from "@/features/ckd/api";
import {
  aEnvoyer,
  annulable,
  boutonDeLaDecision,
  boutonPropose,
  boutonsPour,
  creeUnCompte,
  DECISION_DU_BOUTON,
  enRetard,
} from "@/features/ckd/logique";

import { CLE } from "./constantes";
import { messageErreur, nomPersonne } from "./outils";
import { useDate } from "./useDate";
import { usePersonnalisationNudge } from "./usePersonnalisationNudge";
import { PanneauNudge } from "./PanneauNudge";

/**
 * Les boutons tant que rien n'est décidé (un clic ouvre la confirmation, avec
 * une note facultative pour le HM et, pour un Nudge, le texte du pop-up à
 * modifier pour ce posteur), puis ce que la décision est devenue : compte
 * créé, arrêt prévu ou fait, envoi au HM, Done.
 */
export function BlocDecision({
  p,
  type,
  decideur,
  arret,
  nouveauHandle,
  slackPosteur,
}: {
  p: PropositionCkd;
  type: TypeControle;
  decideur?: PersonneCkd;
  arret?: ArretCkd;
  nouveauHandle: string | null;
  slackPosteur?: string | null;
}) {
  const { t } = useTranslation();
  const date = useDate();
  const queryClient = useQueryClient();
  // Le jeudi, « Recréer » proposé est choisi d'avance (0368) : reste à confirmer.
  const [choix, setChoix] = React.useState<string | null>(() => boutonPropose(p));
  const [note, setNote] = React.useState("");
  const nudge = choix !== null && DECISION_DU_BOUTON[choix] === "nudge";
  const perso = usePersonnalisationNudge(p, nudge);
  const fermer = () => {
    setChoix(null);
    setNote("");
    perso.reinitialiser();
  };
  const invalider = () => queryClient.invalidateQueries({ queryKey: CLE });
  const decider = useMutation({
    mutationFn: (bouton: string) => {
      const decision = DECISION_DU_BOUTON[bouton];
      const n = note.trim() || null;
      const modifs = decision === "nudge" ? perso.personnalisation() : null;
      return modifs ? deciderCkd(p.id, decision, n, modifs) : deciderCkd(p.id, decision, n);
    },
    onSuccess: fermer,
    onSettled: invalider,
  });
  const annuler = useMutation({ mutationFn: () => annulerCkd(p.id), onSettled: invalider });
  const heure = { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" } as const;
  const erreur = decider.error ?? annuler.error;

  if (!p.decision) {
    return (
      <div className="space-y-2" data-testid={`decision-${p.donnees.handle}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {boutonsPour(p.regle, type).map((b) => (
            <Button
              key={b}
              size="sm"
              variant={choix === b ? "default" : "outline"}
              disabled={decider.isPending}
              onClick={() => {
                perso.reinitialiser();
                setChoix(choix === b ? null : b);
              }}
            >
              {t(`ckd.boutons.${b}`)}
            </Button>
          ))}
          {enRetard(p, type) && <span className="ml-1 text-xs font-semibold text-destructive">{t("ckd.retard")}</span>}
        </div>
        {choix && (
          <div className="space-y-2.5 rounded-lg border bg-muted/40 p-3 text-xs">
            <p className="text-sm">{t(`ckd.consequences.${DECISION_DU_BOUTON[choix]}`, { handle: p.donnees.handle })}</p>
            {nudge ? (
              <div className="grid gap-2 lg:grid-cols-2">
                <PanneauNudge handle={p.donnees.handle} perso={perso} />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {!nudge && (
                <Input
                  className="h-8 max-w-xs text-xs"
                  placeholder={t("ckd.notePlaceholder")}
                  aria-label={t("ckd.note")}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              )}
              <Button
                size="sm"
                loading={decider.isPending}
                disabled={nudge && perso.bloquant}
                onClick={() => decider.mutate(choix)}
              >
                {t("ckd.confirmer", { action: t(`ckd.boutons.${choix}`) })}
              </Button>
              <Button size="sm" variant="ghost" disabled={decider.isPending} onClick={fermer}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        )}
        {(erreur || p.erreur) && (
          <p role="alert" className="text-xs text-destructive">
            {erreur ? messageErreur(erreur) : t("ckd.erreurPrecedente", { erreur: p.erreur })}
          </p>
        )}
      </div>
    );
  }

  const statut: string[] = [];
  if (creeUnCompte(p.decision)) {
    statut.push(p.nouveau_compte_id ? t("ckd.statut.compteCree", { handle: nouveauHandle ?? "…" }) : t("ckd.statut.compteAttente"));
  } else if (p.decision === "doubler") {
    // v3 (0382) : une offre au posteur ; le compte n'existe que s'il a dit oui.
    statut.push(p.nouveau_compte_id ? t("ckd.statut.compteCree", { handle: nouveauHandle ?? "…" }) : t("ckd.statut.offreDouble"));
  }
  if (arret && !arret.annule_at) {
    statut.push(
      arret.fait_at
        ? t("ckd.statut.arrete", { date: date(arret.fait_at, heure) })
        : t("ckd.statut.arretPrevu", { date: date(arret.prevu_at, heure) }),
    );
  }
  if (p.decision === "recreer" && p.nouveau_compte_id) {
    if (slackPosteur === "envoye") statut.push(t("ckd.statut.slackEnvoye"));
    else if (slackPosteur === "introuvable") statut.push(t("ckd.statut.slackIntrouvable"));
    else if (slackPosteur === "erreur") statut.push(t("ckd.statut.slackErreur"));
    if (type === "jeudi") statut.push(t("ckd.statut.hmNonNotifiee"));
  }
  if (p.envoye_at) statut.push(t("ckd.statut.envoye", { date: date(p.envoye_at, heure) }));
  else if (aEnvoyer(p)) statut.push(t("ckd.statut.aEnvoyer"));
  if (p.fait_at) statut.push(t("ckd.statut.fait", { date: date(p.fait_at, heure) }));

  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-muted/30 px-3 py-2 text-xs"
      data-testid={`decision-${p.donnees.handle}`}
    >
      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
        <Check className="size-3.5" aria-hidden />
        {t(`ckd.boutons.${boutonDeLaDecision(p.decision)}`)}
      </span>
      <span className="text-muted-foreground">
        {t("ckd.decidePar", { nom: nomPersonne(decideur) || "?", date: date(p.decision_at, heure) })}
      </span>
      {p.nouveau_compte_id && (
        <Link to={`/admin/createurs/${p.nouveau_compte_id}`} className="underline-offset-2 hover:underline">
          @{nouveauHandle ?? "…"}
        </Link>
      )}
      {statut.length > 0 && <span>{statut.join(" · ")}</span>}
      {annulable(p, arret) && (
        <Button className="ml-auto" size="xs" variant="ghost" loading={annuler.isPending} onClick={() => annuler.mutate()}>
          {t("ckd.annuler")}
        </Button>
      )}
      {p.note && <p className="basis-full text-muted-foreground">{t("ckd.noteValeur", { note: p.note })}</p>}
      {(erreur || p.erreur) && (
        <p role="alert" className="basis-full text-destructive">
          {erreur ? messageErreur(erreur) : p.erreur}
        </p>
      )}
    </div>
  );
}
