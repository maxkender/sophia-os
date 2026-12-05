import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { CarteUpwork } from "@/features/upwork/CarteUpwork";
import { Lien1000Card } from "@/features/moteur/Lien1000Card";
import { PageMessagesEnvoyes } from "@/features/auto/sent/PageMessagesEnvoyes";
import { CarteSante } from "@/features/frequences/Frequences";
import { PageDisputes } from "@/features/disputes/PageDisputes";
import { BandeauCoherence } from "@/features/coherence/BandeauCoherence";
import { SectionDoubles } from "@/features/doubles/SectionDoubles";
import { PageProblemesClaire } from "@/features/problemes/PageProblemesClaire";
import { SectionSure } from "@/components/erreurs/SectionSure";
import { SectionSupport } from "@/features/support/SectionSupport";
import { PageAujourdhui } from "@/features/auto/aujourdhui/PageAujourdhui";
import { PageQualite } from "@/features/auto/aujourdhui/PageQualite";
import { PageReglagesAuto } from "@/features/auto/PageReglagesAuto";
import { SuiviParrainage } from "@/features/parrainageEmail/Branches";
import { PageBonus } from "@/features/bonus/PageBonus";
import { DernierImportRuul } from "@/features/ruul/AgentRuul";
import { SectionAjoutRuul } from "@/features/ruul/SectionAjoutRuul";
import { PageRapportKills } from "@/features/ckd/rapportKills/PageRapportKills";
import { PageVendredi } from "@/features/ckd/vendredi/PageVendredi";
import { InjoignablesRuul } from "@/features/ruul/InjoignablesRuul";
import { SuiviRuul } from "@/features/ruul/SuiviRuul";
import { PlateformesPosteurs } from "@/features/ruul/PlateformesPosteurs";
import { StatutsRuulApi } from "@/features/ruul/StatutsRuulApi";
import { VueParcoursRuul } from "@/features/ruul/VueParcoursRuul";
import { PageCandidatsRuul } from "@/features/ruul/PagesRuul";
import { PageMellow } from "@/features/mellow/admin/PageMellow";
import { PageRetirerSlack } from "@/features/slackRetrait/PageRetirerSlack";
import { ResumeNeedsYou } from "@/features/needsYou/ResumeNeedsYou";
import { PageReponses } from "@/features/reponses/PageReponses";
import { PageCohortesTableau } from "@/features/cohortesTableau/PageCohortesTableau";
import { AdminCheckKillDoublePage } from "@/pages/admin/AdminCheckKillDoublePage";
import { AdminPaiePage } from "@/pages/admin/AdminPaiePage";

import { CarteSemaine, SanteAuto } from "./Overview";
import { PageAuto } from "./PageAuto";
import { PageBotAuto } from "./PageBotAuto";
import { PageProblemes } from "./PageProblemes";
import { PageRecruits } from "./PageRecruits";
import { CarteWhatsApp } from "@/features/whatsapp/CarteWhatsApp";
import { PageUpworkAAjouter } from "@/features/upworkAjouter/PageUpworkAAjouter";

/**
 * Prompt 22 : les pages de « Recruitment Automation » (les 22 de PAGES_AUTO).
 * Chacune reprend la page d'avant ; les parties suivantes du prompt les refondent une à une.
 */

/**
 * Partie 3 : la santé de l'automatisation. Le résumé des problèmes (prompt 21, U6 : en haut),
 * la santé, cette semaine ; puis le détail de la connexion Upwork et le lien à 1 000 abonnés.
 * 30/11 (nettoyage, étape 2) : le grand interrupteur, les freins et les interrupteurs sont dans
 * Réglages ; les compteurs par HM dans Messages envoyés › Envois à la main ; la carte du jour
 * (messages par type, kills en cours) en tête de Messages envoyés › Journal de l'automatisation.
 */
export function OverviewPage() {
  return (
    <PageAuto cle="overview">
      <ResumeNeedsYou />
      <CarteSante>
        <SanteAuto />
      </CarteSante>
      <CarteSemaine />
      <CarteUpwork />
      <Lien1000Card />
    </PageAuto>
  );
}

export function RecruitsPage() {
  return (
    <PageAuto cle="recruits">
      <div className="space-y-4">
        {/* 0839 : la carte WhatsApp (numéro + accord, envois de la semaine, coût). */}
        <CarteWhatsApp />
        <PageRecruits />
      </div>
    </PageAuto>
  );
}

export function CohortsPage() {
  return (
    <PageAuto cle="cohorts">
      <PageCohortesTableau />
    </PageAuto>
  );
}

/** 5/11 : Décisions de la semaine = LA page où Max décide : « À décider maintenant », puis jeudi, samedi, dimanche. */
export function DecisionsPage() {
  const { t } = useTranslation();
  return (
    <PageAuto cle="decisions">
      <div className="space-y-6">
        <SectionSure nom={t("auto.decisions.sections.coherence")}>
          <BandeauCoherence />
        </SectionSure>
        {/* 21/11 (Max) : « À décider maintenant » est sur « Aujourd'hui ». */}
        {/* 30/11 (étape 2) : les bonus du lundi sont sur la page Bonus (un seul endroit) ; ici, le lien. */}
        <Link to="/admin/auto/bonus" className="inline-block text-sm font-medium underline" data-testid="lien-bonus-semaine">
          {t("auto.decisions.lienBonus")}
        </Link>
        {/* 04/12 (Max) : le kill du vendredi, exécuté samedi 18 h : la liste du moteur, décision par décision. */}
        <SectionSure nom="Vendredi : ce qui part samedi">
          <PageVendredi />
        </SectionSure>
        <SectionSure nom={t("auto.pages.decisions.titre")}>
          <AdminCheckKillDoublePage />
        </SectionSure>
        {/* 0559 : Doubler = une proposition au posteur ; son suivi. */}
        <SectionSure nom={t("auto.decisions.sections.doubles")}>
          <SectionDoubles />
        </SectionSure>
      </div>
    </PageAuto>
  );
}

export function SentPage() {
  return (
    <PageAuto cle="sent">
      <PageMessagesEnvoyes />
    </PageAuto>
  );
}

export function ReceivedPage() {
  return (
    <PageAuto cle="received">
      <PageReponses />
    </PageAuto>
  );
}

/**
 * Bloc C (2/11) : « Problèmes » remplace Needs you (même place dans le menu).
 * 30/11 (étape 2) : l'ancienne vue des cartes y est repliée (bots, problèmes fermés).
 */
export function NeedsYouPage() {
  return (
    <PageAuto cle="needs">
      <PageProblemesClaire />
    </PageAuto>
  );
}

export function ProblemsPage() {
  return (
    <PageAuto cle="problems">
      <PageProblemes />
    </PageAuto>
  );
}

export function DisputesPage() {
  return (
    <PageAuto cle="disputes">
      <PageDisputes />
    </PageAuto>
  );
}

export function PayrollPage() {
  return (
    <PageAuto cle="payroll">
      <AdminPaiePage />
    </PageAuto>
  );
}

/** 18/11 (Max) : le rapport des kills du samedi et le contrôle de toute la base. */
export function RapportKillsPage() {
  return (
    <PageAuto cle="rapport_kills">
      <PageRapportKills />
    </PageAuto>
  );
}

/** 30/11 (étape 2) : « Bot », en onglets : FAQ, Réponses officielles, Règles des bots (admin). */
export function FaqPage() {
  return (
    <PageAuto cle="faq">
      <PageBotAuto />
    </PageAuto>
  );
}

/** 12/11 (OS clair) : Support, une section : Boîte, Aperçu posteur, Tester, Consignes, Règles, Catalogue, Tests, Suivi. */
export function SupportPage() {
  return (
    <PageAuto cle="support">
      <SectionSupport />
    </PageAuto>
  );
}

/** 12/11 (OS clair) : ce que Max doit faire maintenant. */
export function AujourdhuiPage() {
  return (
    <PageAuto cle="aujourdhui">
      <PageAujourdhui />
    </PageAuto>
  );
}

/** 21/11 (Max, point 10) : le rapport qualité du support, semaine par semaine. */
export function QualitePage() {
  return (
    <PageAuto cle="qualite">
      <PageQualite />
    </PageAuto>
  );
}

/** 30/11 (étape 2) : LA page des réglages : grand interrupteur, freins, interrupteurs, relances Ruul, liens. */
export function ReglagesAutoPage() {
  return (
    <PageAuto cle="reglages">
      <PageReglagesAuto />
    </PageAuto>
  );
}

/** 8/11 : le parrainage par email (par pays et par semaine, top des parrains, pays). */
export function ParrainagePage() {
  return (
    <PageAuto cle="parrainage">
      <SuiviParrainage />
    </PageAuto>
  );
}

/** 8/11 : les bonus (Donner un bonus, bonus de lundi, historique). */
export function BonusPage() {
  return (
    <PageAuto cle="bonus">
      <PageBonus />
    </PageAuto>
  );
}

/** 8/11 : les personnes désactivées dans l'OS encore membres actifs de Slack. */
export function RetirerSlackPage() {
  return (
    <PageAuto cle="slack">
      <PageRetirerSlack />
    </PageAuto>
  );
}

/** 9/11 (0577) : les candidatures du site (Ruul). */
export function CandidatsRuulPage() {
  return (
    <PageAuto cle="candidats_ruul">
      <PageCandidatsRuul />
    </PageAuto>
  );
}

/**
 * 10/11 : Ruul. En haut, la cohorte étape par étape et une ligne de pastilles
 * par posteur ; en bas, replié, l'agent Ruul et les imports (« Marquer ajouté »).
 */
/** 03/12 (Max) : Mellow (remplace Ruul hors US) : solde, lot de la semaine, validation, aperçu et paiement. Admin seulement. */
export function MellowPage() {
  return (
    <PageAuto cle="mellow">
      <PageMellow />
    </PageAuto>
  );
}

export function UpworkAAjouterPage() {
  return (
    <PageAuto cle="upwork_ajouter">
      <PageUpworkAAjouter />
    </PageAuto>
  );
}

export function RuulSuiviPage() {
  return (
    <PageAuto cle="ruul_suivi">
      <div className="space-y-4">
        <SuiviRuul />
        {/* 0839 : la carte WhatsApp (numéro + accord, envois de la semaine, coût). */}
        <CarteWhatsApp />
        <PlateformesPosteurs />
        <StatutsRuulApi />
        <InjoignablesRuul />
        <VueParcoursRuul />
        {/* 30/11 (étape 2) : la seule place des listes « à ajouter / inviter sur Ruul » (sorties de Paie). */}
        <DernierImportRuul />
        <SectionAjoutRuul />
      </div>
    </PageAuto>
  );
}
