import * as React from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { RattrapageSamedi } from "@/features/ckd/decisions/RattrapageSamedi";
import { PageHeader } from "@/components/layout/PageHeader";
import { Segments } from "@/components/ui/segments";
import { CiblesRecrutementAdmin } from "@/features/recrutementCibles/CiblesAdmin";
import { ListeJeudi } from "@/features/ckd/decisions/ListeJeudi";
import { DoublesJeudi } from "@/features/ckd/doublesJeudi/DoublesJeudi";
import { ListeSamedi } from "@/features/ckd/decisions/ListeSamedi";
import { CheckWarmup } from "@/features/ckd/decisions/CheckWarmup";
import { useNombreADecider } from "@/features/ckd/decisions/useNombreADecider";
import { OngletsAuto, PanneauOnglet } from "@/features/auto/OngletsAuto";
import { useOnglet } from "@/features/auto/useOnglet";
import { SemaineDecisions } from "@/features/ckd/decisions/SemaineDecisions";
import { RituelFait, useRituelsFaits } from "@/features/ckd/decisions/RituelFaitBandeau";
import { faitDansCycle } from "@/features/ckd/decisions/rituelsFaits";
import { aujourdhuiParis } from "@/features/moteur/cohortes";
import { SuiviMessages } from "@/features/messagesPosteurs/SuiviMessages";
import { VueShadowban } from "@/features/ckd/shadowban/VueShadowban";
import { Aide } from "@/features/moteur/repartition/graphes";
import { PlateformeDecisions, type Plateforme } from "@/features/ruul/canal";
import { ANCIENNES_VUES, GROUPES_SAMEDI, ONGLETS } from "@/features/ckd/decisions/page/constantes";
import { ongletDuJour } from "@/features/ckd/decisions/page/outils";
import { VueControles } from "@/features/ckd/decisions/page/VueControles";
import { VueHistorique } from "@/features/ckd/decisions/page/VueHistorique";
import { VueReglages } from "@/features/ckd/decisions/page/reglages/VueReglages";

/**
 * Admin → Weekly decisions (ex Decisions, ex Check, Kill or Double). Prompt
 * 22, partie 5 : trois onglets et les réglages.
 * - Thursday : la liste du nudge du jeudi (prompt 21, C7), ce qui est parti ;
 * - Saturday : Kill / Double, une carte par compte, une phrase et 2 boutons,
 *   rien n'est coché par défaut ; le détail du contrôle et l'historique en
 *   dessous, repliés ;
 * - Dead accounts : Recreate (cartes, puis le détail du contrôle du jeudi) et
 *   Shadowban ;
 * - Settings : les seuils.
 * L'étape « Wed 12:00 » n'existe plus. Les textes (Kill, pop-ups, nudges)
 * sont dans Messages sent → Texts. `?vue=cohorte` renvoie vers Recruits.
 */
export function AdminCheckKillDoublePage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const faits = useRituelsFaits();
  const jeudiFait = Boolean(faitDansCycle(faits.data ?? [], "jeudi", aujourdhuiParis()));
  const [onglet, choisir] = useOnglet(ONGLETS, ongletDuJour(new Date(), jeudiFait), ANCIENNES_VUES);
  const aDeciderSamedi = useNombreADecider(GROUPES_SAMEDI);
  // Parcours Ruul, point 8 : Upwork et Ruul séparés (listes du samedi et du dimanche). 03/12 : + Mellow (hors US).
  const [plateforme, setPlateforme] = React.useState<Plateforme>("upwork");

  if (params.get("vue") === "cohorte") return <Navigate to="/admin/auto/recruits" replace />;

  return (
    <div className="space-y-6" data-testid="page-ckd">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            {t("decisions.titre")}
            <Aide libelle={t("decisions.titre")}>
              <p>{t("ckd.circuit")}</p>
            </Aide>
          </span>
        }
        description={t("decisions.description")}
      />

      <OngletsAuto
        id="decisions"
        libelle={t("ckd.ongletsAria")}
        onglets={ONGLETS.map((o) => ({ cle: o, titre: t(`autoOnglets.decisions.onglets.${o}`) }))}
        actif={onglet}
        onChange={choisir}
        compteurs={{ samedi: aDeciderSamedi }}
        alerte={["samedi"]}
      />

      <Segments
        libelle="Plateforme"
        options={[{ cle: "upwork", contenu: "Upwork" }, { cle: "mellow", contenu: "Mellow" }, { cle: "ruul", contenu: "Ruul (US)" }]}
        actif={plateforme}
        onChange={setPlateforme}
      />

      {/* 16/11 : le samedi de la semaine passée pas validé (kills en brouillon) : à valider ici. */}
      <RattrapageSamedi />

      <PlateformeDecisions.Provider value={plateforme}>
      <PanneauOnglet id="decisions" actif={onglet}>
        {onglet === "jeudi" ? (
          <>
            {/* 19/11 (Max) : le doublement se fait le jeudi, avec le check de la cohorte : les propositions d'abord. */}
            <DoublesJeudi />
            {/* Prompt 25 : tous les comptes actifs, Nudge / Recreate / rien, rien ne part avant Send. 5/11 : fait → replié jusqu'au jeudi suivant. */}
            <RituelFait rituel="jeudi">
              <ListeJeudi />
            </RituelFait>
            {/* Ex « Dead accounts » : le détail du contrôle du jeudi et la page Shadowban. */}
            <details className="space-y-4 rounded-xl border p-4">
              <summary className="cursor-pointer text-sm font-medium">{t("autoOnglets.decisions.detailJeudi")}</summary>
              <div className="mt-4 space-y-6">
                <VueControles type="jeudi" />
                <VueShadowban />
              </div>
            </details>
          </>
        ) : onglet === "samedi" ? (
          <>
            <SemaineDecisions />
            {/* Prompt 25 : la masterlist, tous les comptes, Kill / Double / Keep, rien sans Validate. */}
            <RituelFait rituel="samedi">
              <ListeSamedi />
            </RituelFait>
            {/* Prompt 21, D : le samedi, la cible de recrutement par pays (avec recrutés et écart). */}
            <CiblesRecrutementAdmin />
            <details className="space-y-4 rounded-xl border p-4">
              <summary className="cursor-pointer text-sm font-medium">{t("autoOnglets.decisions.detailSamedi")}</summary>
              <div className="mt-4 space-y-6">
                <VueControles type="samedi" />
                <SuiviMessages admin />
              </div>
            </details>
            <details className="space-y-4 rounded-xl border p-4">
              <summary className="cursor-pointer text-sm font-medium">{t("autoOnglets.decisions.historique")}</summary>
              <div className="mt-4">
                <VueHistorique />
              </div>
            </details>
          </>
        ) : onglet === "dimanche" ? (
          // 0474 : le check du warm-up, dimanche 20:00 ; rien ne part sans clic.
          <RituelFait rituel="dimanche">
            <CheckWarmup />
          </RituelFait>
        ) : (
          <VueReglages />
        )}
      </PanneauOnglet>
      </PlateformeDecisions.Provider>
    </div>
  );
}
