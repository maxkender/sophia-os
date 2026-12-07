import * as React from "react";
import { DetailPaie } from "./DetailPaie";
import { ResumePlateformes } from "./ResumePlateformes";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

import { EnteteMasquee } from "@/components/layout/enteteMasquee";
import { Button } from "@/components/ui/button";
import { OngletsAuto } from "@/features/auto/OngletsAuto";
import { useAuth } from "@/features/auth/AuthContext";
import { aujourdhuiParis, semaineIso } from "@/features/moteur/cohortes";
import { ajouterJours } from "@/features/onboarding/datesRuul";
import { genererPaie } from "./api";
import { ListePaie } from "./liste/ListePaie";
import { semaineAPayer } from "./logique";
import { ListeAFinancer } from "./api-upwork/ListeAFinancer";
import { PaiementsManuels } from "./api-upwork/PaiementsManuels";
import { RattrapagePaie } from "./api-upwork/RattrapagePaie";
import { PlanPaie } from "./api-upwork/PlanPaie";
import { BonusQuestionnairePaie } from "@/features/questionnaire/BonusQuestionnairePaie";
import { ReglagesPaiementApi } from "./api-upwork/ReglagesPaiementApi";
import { ReglagesPaie } from "./ReglagesPaie";
import { ZonesPaie } from "@/features/reglagesOs/ZonesPaie";
import { useOnglet } from "@/features/auto/useOnglet";

const ONGLETS_PAIE = ["liste", "reglages", "zones"] as const;

/**
 * La paie du lundi (0361, v3 0380), pour l'admin et le Head of Ops (Lucia) :
 * la liste pour la semaine qui vient de finir, par équipe, le bloc Comment
 * Masters le lundi bonus, et les réglages. Recalculer : admin seulement.
 * Montée dans Admin → Paie et dans Paiements (vue HM du Head of Ops).
 */
export function PagePaie({ apres }: { apres?: React.ReactNode }) {
  const { t } = useTranslation();
  const { role } = useAuth();
  // Dans « Recruitment Automation », le titre est celui de la page (PageAuto) : pas de 2e h1.
  const enteteMasquee = React.useContext(EnteteMasquee);
  const queryClient = useQueryClient();
  const [semaine, setSemaine] = React.useState(() => semaineAPayer(aujourdhuiParis()));
  const recalculer = useMutation({
    mutationFn: () => genererPaie(semaine),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["paie"] }),
  });
  const fin = ajouterJours(semaine, 6);
  const [simulation, setSimulation] = React.useState(false);
  // Partie E : un onglet « Zones » (tarif par zone, pays → zone). Prompt 22,
  // partie 8 : un onglet « Réglages » (paie et bonus, paie par l'API : mode,
  // contrats de test, plafonds). La liste reste le premier onglet.
  // 30/11 (étape 2) : l'onglet vit dans l'adresse (?onglet=reglages), pour le lien de Réglages › Autres réglages.
  const [onglet, setOnglet] = useOnglet(ONGLETS_PAIE, "liste");

  return (
    <div className="space-y-6">
      <ResumePlateformes semaine={semaine} />
      <DetailPaie />
      <OngletsAuto
        id="paie"
        libelle={t("paie.ongletsAria")}
        onglets={ONGLETS_PAIE.map((o) => ({ cle: o, titre: t(`paie.onglets.${o}`) }))}
        actif={onglet}
        onChange={setOnglet}
      />
      {onglet === "zones" ? (
        <ZonesPaie />
      ) : onglet === "reglages" ? (
        <div className="space-y-4">
          <ReglagesPaiementApi ouvert />
          <ReglagesPaie ouvert />
        </div>
      ) : (
        <>
          <div>
            {!enteteMasquee && (
              <h1 className="text-lg font-semibold tracking-tight">
                {t("paie.liste.titre", { numero: semaineIso(semaine), debut: semaine, fin })}
              </h1>
            )}
            <p className="text-sm text-muted-foreground">{t("paie.liste.sous")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="icon" variant="ghost" aria-label={t("paie.semainePrecedente")} onClick={() => setSemaine((s) => ajouterJours(s, -7))}>
              <ChevronLeft />
            </Button>
            <span className="text-sm font-medium">{t("paie.semaine", { numero: semaineIso(semaine), debut: semaine, fin })}</span>
            <Button size="icon" variant="ghost" aria-label={t("paie.semaineSuivante")} onClick={() => setSemaine((s) => ajouterJours(s, 7))}>
              <ChevronRight />
            </Button>
            {role === "admin" && (
              <Button variant="outline" size="sm" disabled={recalculer.isPending} onClick={() => recalculer.mutate()}>
                <RefreshCw />
                {t("paie.recalculer")}
              </Button>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--color-primary)]"
                checked={simulation}
                onChange={(e) => setSimulation(e.target.checked)}
              />
              {t("paie.liste.simuler")}
            </label>
            {recalculer.data !== undefined && (
              <span className="text-xs text-muted-foreground">{t("paie.recalcule", { n: recalculer.data })}</span>
            )}
            {recalculer.error && <span className="text-xs text-destructive">{(recalculer.error as Error).message}</span>}
          </div>

          {/* 07/12 (Max : « je vois pas les boutons ») : la paie bloquée de la semaine passe en premier ; l'ancien plan W47
              (libérer, fermer, Grok, kills, contrats ouverts sans posteur) reste là, replié, sous la liste. */}
          {!simulation && <RattrapagePaie />}
          {/* 20/11 (Max) : les bonus du questionnaire « top posters ». */}
          {!simulation && <BonusQuestionnairePaie />}
          {!simulation && <PaiementsManuels />}
          {!simulation && <ListeAFinancer />}

          <ListePaie semaine={semaine} simulation={simulation} />

          {!simulation && (
            <details className="rounded-xl border px-4 py-3" data-testid="plan-w47-replie">
              <summary className="cursor-pointer text-sm font-medium">Plan W47 (consignes du 23/11) : ancien, replié</summary>
              <div className="pt-3">
                <PlanPaie />
              </div>
            </details>
          )}

          {apres}
        </>
      )}
    </div>
  );
}
