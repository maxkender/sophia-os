import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { MICRO_LABEL } from "@/components/ui/micro-label";
import { Chargement } from "@/components/ui/etats";
import { lirePartBonsPosts, listerLabels, listerReglages } from "@/features/ckd/api";
import { CarteSeuilsConfiance } from "@/features/ckd/decisions/CarteSeuilsConfiance";
import { CLE } from "@/features/ckd/decisions/page/constantes";
import { messageErreur } from "@/features/ckd/decisions/page/outils";

import { CarteDefauts, CartePartBons, CartePays } from "./CartesSeuils";
import { CarteExceptions } from "./CarteExceptions";
import { CarteCanalSlack, CarteSlack, CarteTextesNudges } from "./CartesSlack";
import { CarteJournal } from "./CarteJournal";

export function VueReglages() {
  const { t } = useTranslation();
  const reglages = useQuery({ queryKey: [...CLE, "reglages"], queryFn: listerReglages });
  const part = useQuery({ queryKey: [...CLE, "part-bons-posts"], queryFn: lirePartBonsPosts });
  const labels = useQuery({ queryKey: [...CLE, "labels"], queryFn: listerLabels });
  const erreur = reglages.error ?? part.error ?? labels.error;
  const pays = React.useMemo(
    () => [...(part.data ?? [])].sort((a, b) => b.posts - a.posts).map((l) => l.pays),
    [part.data],
  );

  if (erreur) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {messageErreur(erreur)}
      </p>
    );
  }
  if (!reglages.data) return <Chargement />;

  return (
    <div className="space-y-8" data-testid="vue-reglages">
      <section className="space-y-4">
        <h2 className={MICRO_LABEL}>{t("ckd.sections.seuils")}</h2>
        <CarteDefauts reglages={reglages.data} />
        <CartePays reglages={reglages.data} pays={pays} />
        <CarteExceptions reglages={reglages.data} labels={labels.data ?? []} pays={pays} />
        <CartePartBons />
        <CarteSeuilsConfiance />
      </section>
      <section className="space-y-4">
        <h2 className={MICRO_LABEL}>{t("ckd.sections.slack")}</h2>
        <CarteCanalSlack />
        <CarteSlack />
        <CarteTextesNudges />
      </section>
      <CarteJournal labels={labels.data ?? []} />
    </div>
  );
}
