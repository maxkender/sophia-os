import * as React from "react";
import { useTranslation } from "react-i18next";
import { GraduationCap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { OnboardingParcours } from "./OnboardingParcours";
import { ECRANS, type ContexteAccueil } from "./contenu";
import { NB_ETAPES } from "./parcours";

/** Adresse d'exemple : le vrai parcours affiche celle donnée sur le site. */
const COHORTE_RUUL_EXEMPLE: ContexteAccueil = { cohorteRuul: true, emailRuul: "name@example.com" };
/** 03/12 : la même cohorte, payée par Mellow (tous sauf les US). */
const COHORTE_MELLOW_EXEMPLE: ContexteAccueil = { ...COHORTE_RUUL_EXEMPLE, paie: "mellow" };

/**
 * Aperçu admin : voir exactement l'accueil que reçoit un créateur slideshow,
 * sans toucher à son propre profil.
 *
 * Le parcours tourne en mode `simulation` : aucune étape enregistrée, aucun
 * `onboarding_vu_at` posé, et la croix revient pour pouvoir en sortir. On peut
 * aussi démarrer à un écran précis, parce que relire les six écrans pour
 * vérifier une virgule du quiz serait absurde. `cohorteRuul` montre l'accueil
 * des posters venus du site (sans HM, payés par Ruul) au lieu de l'accueil
 * standard ; c'est une entrée à part dans les tests admin.
 */
export function SimulerOnboardingCard({ cohorteRuul = false, mellow = false }: { cohorteRuul?: boolean; mellow?: boolean }) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = React.useState(false);
  const [depart, setDepart] = React.useState(0);

  const choix = (actif: boolean) =>
    actif
      ? "rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground text-xs"
      : "rounded-md border px-2.5 py-1 text-xs";

  return (
    <>
      <Card className="border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="size-4 text-primary" />
            {t(mellow ? "tests.onboardingMellowTitre" : cohorteRuul ? "tests.onboardingRuulTitre" : "tests.onboardingTitre")}
          </CardTitle>
          <CardDescription>{t(mellow ? "tests.onboardingMellowDesc" : cohorteRuul ? "tests.onboardingRuulDesc" : "tests.onboardingDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-sm">{t("tests.onboardingDepart")}</span>
            {ECRANS.map((e, i) => (
              <button
                key={e.cle}
                type="button"
                onClick={() => setDepart(i)}
                className={choix(i === depart)}
              >
                {i + 1}. {e.titre}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDepart(NB_ETAPES - 1)}
              className={choix(depart === NB_ETAPES - 1)}
            >
              {NB_ETAPES}. {t("tests.onboardingQuiz")}
            </button>
          </div>
          <Button onClick={() => setOuvert(true)}>
            <GraduationCap />
            {t("tests.onboardingOuvrir")}
          </Button>
          <p className="text-muted-foreground text-xs">
            {t(mellow ? "tests.onboardingNoteMellow" : cohorteRuul ? "tests.onboardingNoteRuul" : "tests.onboardingNote")}
          </p>
        </CardContent>
      </Card>

      {ouvert && (
        <OnboardingParcours
          simulation
          contexteSimule={mellow ? COHORTE_MELLOW_EXEMPLE : cohorteRuul ? COHORTE_RUUL_EXEMPLE : null}
          etapeInitiale={depart}
          onTermine={() => setOuvert(false)}
        />
      )}
    </>
  );
}
