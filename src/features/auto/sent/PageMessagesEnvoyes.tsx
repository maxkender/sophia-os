import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { Prevues, StatsRelances } from "@/features/nudges/PageNudges";
import { ReglagesRegles } from "@/features/regles/ReglagesRegles";
import { EnvoisMain } from "@/features/envoisMain/EnvoisMain";
import { CompteursHm } from "@/features/envoisMain/CompteursHm";

import { OngletsAuto, PanneauOnglet } from "../OngletsAuto";
import { CarteAujourdhui } from "../Overview";
import { PageLogs } from "../PageLogs";
import { useOnglet } from "../useOnglet";
import { ApercuMessages } from "./Attente";
import { IncomprisTextes } from "./IncomprisTextes";
import { JournalMessages } from "./JournalMessages";
import { TextesMessages } from "./TextesMessages";
import { TimingMessages } from "./TimingMessages";

const ONGLETS = ["journal", "automatisation", "main", "prevus", "apercu", "textes", "timing"] as const;

/**
 * Messages sent (prompt 22, partie 6) : tout ce que l'OS envoie. Le journal
 * (avec les chiffres des étapes sur 7 jours, la raison de chaque message ;
 * prompt 25 MAJ : plus de To approve, tout part automatiquement), ce qui partirait au prochain
 * passage (Planned), tous les textes (Texts) et les délais (Timing). Remplace
 * Follow-ups ; le mode des relances est dans Réglages.
 *
 * 30/11 (nettoyage, étape 2) : UNE page pour les deux journaux. « Journal » lit
 * messages_envoyes (les messages) ; « Journal de l'automatisation » lit auto_journal
 * (toutes les actions : recrues, Upwork, arrêts, kills, paie, réglages, pause), avec
 * la carte du jour en tête. L'ancienne adresse /admin/auto/logs ouvre cet onglet.
 */
export function PageMessagesEnvoyes() {
  const { t } = useTranslation();
  const [onglet, choisir] = useOnglet(ONGLETS, "journal");
  // Un clic sur un compteur de la carte du jour change l'adresse : le journal relit ses filtres.
  const { search } = useLocation();
  return (
    <div className="space-y-6" data-testid="page-messages-envoyes">
      <OngletsAuto
        id="sent"
        libelle={t("autoOnglets.sent.ongletsAria")}
        onglets={ONGLETS.map((o) => ({ cle: o, titre: t(`autoOnglets.sent.onglets.${o}`) }))}
        actif={onglet}
        onChange={choisir}
      />
      <PanneauOnglet id="sent" actif={onglet}>
        {onglet === "journal" ? (
          <>
            <StatsRelances />
            <JournalMessages />
          </>
        ) : onglet === "automatisation" ? (
          <>
            <CarteAujourdhui />
            <PageLogs key={search} />
          </>
        ) : onglet === "main" ? (
          // Prompt 25 v4 : Upwork plein, les messages que les HM envoient à la main.
          <>
            <EnvoisMain avecHm toujours />
            <CompteursHm />
          </>
        ) : onglet === "prevus" ? (
          <Prevues />
        ) : onglet === "apercu" ? (
          <ApercuMessages />
        ) : onglet === "textes" ? (
          <>
            {/* 6/11 : tous les textes automatiques avec les « What does it mean » reçus après chacun. */}
            <IncomprisTextes />
            <TextesMessages />
            {/* Les règles dites aux posteurs sur leur tableau de bord (lien le jour même, warm-up, bienvenue). */}
            <ReglagesRegles />
          </>
        ) : (
          <TimingMessages />
        )}
      </PanneauOnglet>
    </div>
  );
}
