import { PageLienEmail } from "@/features/liens/PageLienEmail";
import { PageQuestionnaire } from "@/features/questionnaire/PageQuestionnaire";
import { PageQuestionnaires } from "@/features/questionnaire/PageQuestionnaires";
import { Navigate, Route, Routes } from "react-router-dom";

import { SetPasswordPage } from "@/features/auth/SetPasswordPage";
import { LoginPage } from "@/features/auth/LoginPage";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { PublicOnlyRoute } from "@/features/auth/PublicOnlyRoute";
import { RoleGate } from "@/features/auth/RoleGate";
import { estRoleManager, useAuth } from "@/features/auth/AuthContext";
import { ACCUEIL_HO } from "@/features/auth/pagesHeadOfOps";
import { ACCUEIL_ADMIN, ANCIENNES_ADRESSES } from "@/features/auto/pages";
import { Redirection } from "@/features/auto/Redirection";
import {
  DecisionsPage,
  FaqPage,
  SupportPage,
  AujourdhuiPage,
  ReglagesAutoPage,
  ParrainagePage,
  RetirerSlackPage,
  BonusPage,
  CandidatsRuulPage,
  RuulSuiviPage,
  MellowPage,
  UpworkAAjouterPage,
  QualitePage,
  NeedsYouPage,
  ProblemsPage,
  DisputesPage,
  OverviewPage,
  PayrollPage,
  RapportKillsPage,
  ReceivedPage,
  RecruitsPage,
  CohortsPage,
  SentPage,
} from "@/features/auto/PagesAuto";
import { HiringDocumentsPage } from "@/pages/hiring/HiringDocumentsPage";
import { HiringRecruteursPage } from "@/pages/hiring/HiringRecruteursPage";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { PosterLayout } from "@/components/layout/PosterLayout";
import { HiringLayout } from "@/components/layout/HiringLayout";
import { HiringAccueilPage } from "@/pages/hiring/HiringAccueilPage";
import { HiringPaiementsPage } from "@/pages/hiring/HiringPaiementsPage";
import { HiringCalendrierPage } from "@/pages/hiring/HiringCalendrierPage";
import { HiringPosterPage } from "@/pages/hiring/HiringPosterPage";
import { HiringRecruterPage } from "@/pages/hiring/HiringRecruterPage";
import { AdminDocumentsPage } from "@/pages/admin/AdminDocumentsPage";
import { AdminCommentMastersHubPage } from "@/pages/admin/AdminCommentMastersHubPage";
import { GUIDE_NOTION_HM, GUIDE_NOTION_POSTER } from "@/features/documents/BoutonGuideNotion";
import { RedirectionGuideNotion } from "@/features/documents/RedirectionGuideNotion";
import { PageFaqPosteur } from "@/features/officielles/PageFaqPosteur";
import { PageHelp } from "@/features/support/PageHelp";
import { PageBot } from "@/features/bot/PageBot";
import { AdminPilotagePage } from "@/pages/admin/AdminPilotagePage";
import { AdminSourcesPage } from "@/pages/admin/AdminSourcesPage";
import { PageBible } from "@/features/bible/PageBible";
import { AdminPostersPage } from "@/pages/admin/AdminPostersPage";
import { AdminBibliothequePage } from "@/pages/admin/AdminBibliothequePage";
import { AdminUgcIaPage } from "@/pages/admin/AdminUgcIaPage";
import { AdminMotionPage } from "@/pages/admin/AdminMotionPage";
import { AdminVideosPage } from "@/pages/admin/AdminVideosPage";
import { AdminReglagesPage } from "@/pages/admin/AdminReglagesPage";
import { AdminRepartitionPage } from "@/pages/admin/AdminRepartitionPage";
import { AdminChainePage } from "@/pages/admin/AdminChainePage";
import { AdminLabelPage } from "@/pages/admin/AdminLabelPage";
import { AdminLabelsPage } from "@/pages/admin/AdminLabelsPage";
import { AdminAnalyticsPage } from "@/pages/admin/AdminAnalyticsPage";
import { AdminSuiviRcPage } from "@/pages/admin/AdminSuiviRcPage";
import { PageDecisionPays } from "@/features/decisionPays/PageDecisionPays";
import { PageQualite } from "@/features/qualite/PageQualite";
import { PagePostsLiens, PageQualityFeedback } from "@/features/disputes/PagesTracking";
import { AdminFileReviewsPage } from "@/pages/admin/AdminFileReviewsPage";
import { AdminBancRelecturePage } from "@/pages/admin/AdminBancRelecturePage";
import { AdminReferralsPage } from "@/pages/admin/AdminReferralsPage";
import { AdminCalendrierPage } from "@/pages/admin/AdminCalendrierPage";
import { AdminCreateurPage } from "@/pages/admin/AdminCreateurPage";
import { AdminMinuitPage } from "@/pages/admin/AdminMinuitPage";
import { AdminSlideshowsPage } from "@/pages/admin/AdminSlideshowsPage";
import { AdminPostDetailPage } from "@/pages/admin/AdminPostDetailPage";
import { AdminTestsPage } from "@/pages/admin/AdminTestsPage";
import { GuidePremierPostTestPage } from "@/features/guidePremierPost/GuidePremierPostTestCard";
import { SlackARelier } from "@/features/slack/SlackARelier";
import { AdminCreationPage } from "@/pages/admin/AdminCreationPage";
import { AdminPodsPage } from "@/pages/admin/AdminPodsPage";
import { AdminPodzFichePage } from "@/pages/admin/AdminPodzFichePage";
import { AdminFichesPage } from "@/pages/admin/AdminFichesPage";
import { AdminRelectureNativePage } from "@/pages/admin/AdminRelectureNativePage";
import { AdminBleoPage } from "@/pages/admin/AdminBleoPage";
import { AdminBleoPlanPage } from "@/pages/admin/AdminBleoPlanPage";
import { AdminBleoTableauPage } from "@/pages/admin/AdminBleoTableauPage";
import { AdminBleoFamillesPage } from "@/pages/admin/AdminBleoFamillesPage";
import { AdminBleoFamillePage } from "@/pages/admin/AdminBleoFamillePage";
import { AdminBleoReglagesPage } from "@/pages/admin/AdminBleoReglagesPage";
import { AdminBleoTribusPage } from "@/pages/admin/AdminBleoTribusPage";
import { PosterCalendrierPage } from "@/pages/poster/PosterCalendrierPage";
import { PosterLierSlackPage } from "@/pages/poster/PosterLierSlackPage";
import { PosterParrainerPage } from "@/pages/poster/PosterParrainerPage";
import { PosterPaiementsPage } from "@/pages/poster/PosterPaiementsPage";
import { PosterRetoursPage } from "@/pages/poster/PosterRetoursPage";
import { PosterGigsPage } from "@/pages/poster/PosterGigsPage";
import { PosterPostPage } from "@/pages/poster/PosterPostPage";
import { PosterRelecturePage } from "@/pages/poster/PosterRelecturePage";
import { NotFoundPage } from "@/pages/NotFoundPage";

function Accueil() {
  const { role } = useAuth();
  // Prompt 22 : l'admin arrive sur Overview (Recruitment Automation).
  if (role === "admin") return <Navigate to={ACCUEIL_ADMIN} replace />;
  // Avant estRoleManager : le Head of Ops est un manager, mais il atterrit dans sa
  // coquille admin, pas dans l'espace recrutement qu'il garde par ailleurs.
  if (role === "head_of_ops") return <Navigate to={ACCUEIL_HO} replace />;
  if (estRoleManager(role)) return <Navigate to="/manager/accueil" replace />;
  if (role === "poster") return <Navigate to="/calendrier" replace />;
  return <Navigate to="/login" replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      {/* 1/11 : le lien « Set my password » du welcome, connecté ou non. */}
      <Route path="/set-password" element={<SetPasswordPage />} />
      {/* 0696 : les liens des emails aux posteurs (jeton à usage unique), sans connexion. */}
      <Route path="/r/:action" element={<PageLienEmail />} />
      {/* 15/11 : le questionnaire public, par lien, sans connexion. */}
      <Route path="/questionnaire/:slug" element={<PageQuestionnaire />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Accueil />} />

        {/* Porte extérieure : l'admin ET le Head of Ops entrent dans la
            coquille. La porte intérieure referme ensuite tout ce qui reste
            réservé à l'admin. La liste des routes ouvertes au Head of Ops vit dans
            `ROUTES_HO`, que la barre de navigation lit aussi — un test
            vérifie que les deux ne peuvent pas diverger. */}
        <Route element={<RoleGate allow={["admin", "head_of_ops"]} />}>
          <Route element={<AdminLayout />}>
            {/* Prompt 22 : Recruitment Automation, 22 pages. Réglages et Messages
                envoyés en lecture pour le Head of Ops (interrupteurs et textes :
                admin seulement, vérifiés en base). Les Règles des bots (onglet de
                Bot) restent admin seulement : l'onglet n'est montré qu'à l'admin. */}
            <Route path="/admin/auto" element={<OverviewPage />} />
            <Route path="/admin/auto/aujourdhui" element={<AujourdhuiPage />} />
            <Route path="/admin/auto/reglages" element={<ReglagesAutoPage />} />
            <Route path="/admin/auto/recruits" element={<RecruitsPage />} />
            <Route path="/admin/auto/cohorts" element={<CohortsPage />} />
            <Route path="/admin/auto/decisions" element={<DecisionsPage />} />
            <Route path="/admin/auto/sent" element={<SentPage />} />
            <Route path="/admin/auto/received" element={<ReceivedPage />} />
            <Route path="/admin/auto/problemes" element={<NeedsYouPage />} />
            <Route path="/admin/auto/problems" element={<ProblemsPage />} />
            <Route path="/admin/auto/disputes" element={<DisputesPage />} />
            <Route path="/admin/auto/payroll" element={<PayrollPage />} />
            <Route path="/admin/auto/rapport-kills" element={<RapportKillsPage />} />
            <Route path="/admin/auto/bonus" element={<BonusPage />} />
            <Route path="/admin/auto/candidats-ruul" element={<CandidatsRuulPage />} />
            <Route path="/admin/auto/ruul" element={<RuulSuiviPage />} />
            <Route path="/admin/auto/upwork-a-ajouter" element={<UpworkAAjouterPage />} />
            <Route path="/admin/auto/faq" element={<FaqPage />} />
            <Route path="/admin/auto/support" element={<SupportPage />} />
            <Route path="/admin/auto/parrainage" element={<ParrainagePage />} />
            <Route path="/admin/auto/retirer-slack" element={<RetirerSlackPage />} />
            <Route path="/admin/auto/qualite" element={<QualitePage />} />
            {/* Les anciennes adresses redirigent : aucun lien cassé. */}
            {Object.entries(ANCIENNES_ADRESSES).map(([de, vers]) => (
              <Route key={de} path={de} element={<Redirection vers={vers} />} />
            ))}

            {/* L'espace du Head of Ops. */}
            <Route path="/admin/calendrier" element={<AdminCalendrierPage />} />
            <Route path="/admin/posters" element={<AdminPostersPage />} />
            <Route path="/admin/posts-links" element={<PagePostsLiens />} />
            <Route path="/admin/quality-feedback" element={<PageQualityFeedback />} />
            <Route path="/admin/file-reviews" element={<AdminFileReviewsPage />} />
            <Route path="/admin/parrainages" element={<AdminReferralsPage />} />
            <Route path="/admin/documents" element={<AdminDocumentsPage />} />
            <Route path="/admin/comment-masters" element={<AdminCommentMastersHubPage />} />
            <Route path="/admin/comment-masters/suivi" element={<Navigate to="/admin/comment-masters" replace />} />
            <Route path="/admin/slack" element={<SlackARelier />} />
            {/* Sans ces deux-là, Schedule et Account watch sont des culs-de-sac. */}
            <Route path="/admin/createurs/:compteId" element={<AdminCreateurPage />} />
            <Route path="/admin/posts/:id" element={<AdminPostDetailPage />} />

            <Route element={<RoleGate allow={["admin"]} />}>
                <Route path="/admin" element={<AdminPilotagePage />} />
              {/* 12/11 (Support propre) : le bot du support (tester, catalogue, tests, suivi), admin seulement. */}
              <Route path="/admin/bot" element={<PageBot />} />
              {/* 03/12 (Max) : la paie Mellow (paiement réel derrière une confirmation), admin seulement. */}
              <Route path="/admin/auto/mellow" element={<MellowPage />} />
              {/* 15/11 : les questionnaires (lien, réponses, pop-up ciblé), admin seulement. */}
              <Route path="/admin/questionnaires" element={<PageQuestionnaires />} />
              <Route path="/admin/minuit" element={<AdminMinuitPage />} />
              <Route path="/admin/posts" element={<Navigate to="/admin/calendrier" replace />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
              <Route path="/admin/suivi-rc" element={<AdminSuiviRcPage />} />
              {/* 2/11 : page Pays, hors menu tant qu'elle n'est pas validée. */}
              <Route path="/admin/pays" element={<PageDecisionPays />} />
              <Route path="/admin/quality-control" element={<PageQualite />} />
              <Route path="/admin/sources" element={<AdminSourcesPage />} />
              {/* 18/11 : la Bible des comptes, admin au sens strict (pas le Head of Ops). */}
              <Route path="/admin/bible" element={<PageBible />} />
              <Route path="/admin/contenus" element={<Navigate to="/admin/slideshows" replace />} />
              <Route path="/admin/slideshows" element={<AdminSlideshowsPage />} />
              <Route path="/admin/creation" element={<AdminCreationPage />} />
              <Route path="/admin/pods" element={<AdminPodsPage />} />
              <Route path="/admin/pods/:slug" element={<AdminPodzFichePage />} />
              <Route path="/admin/assignation-sources" element={<Navigate to="/admin/sources" replace />} />
              <Route path="/admin/reproduisibles" element={<Navigate to="/admin/slideshows" replace />} />
              <Route path="/admin/bibliotheque" element={<AdminBibliothequePage />} />
              {/* 5/11 : UGC IA, une réaction TikTok refaite par un persona (Genjutsu), hors podz. */}
              <Route path="/admin/ugc-ia" element={<AdminUgcIaPage />} />
              {/* 6/11 : Motion, vidéos explicatives en papier découpé dans chaque langue (moteur Claude Code), hors podz. */}
              <Route path="/admin/motion" element={<AdminMotionPage />} />
              {/* 4/12 : vidéos « fond + texte » (0951), le texte d'une vidéo TikTok sur un fond monté ou fourni, même BLEO. */}
              <Route path="/admin/videos" element={<AdminVideosPage />} />
              <Route path="/admin/tests" element={<AdminTestsPage />} />
              {/* 1/12 : le guide premier post en test, plein écran pour le téléphone (invisible aux posteurs). */}
              <Route path="/admin/tests/guide-premier-post" element={<GuidePremierPostTestPage />} />
              <Route path="/admin/banc-relecture" element={<AdminBancRelecturePage />} />
              <Route path="/admin/test-nettoyage" element={<Navigate to="/admin/tests" replace />} />
              <Route path="/admin/reglages" element={<AdminReglagesPage />} />
              <Route path="/admin/repartition" element={<AdminRepartitionPage />} />
              <Route path="/admin/chaine" element={<AdminChainePage />} />
              {/* Anciennes pages Prompts et Angles de placement : regroupées dans Traduction & placement. */}
              <Route path="/admin/prompts" element={<Navigate to="/admin/chaine?onglet=autres" replace />} />
              <Route path="/admin/angles" element={<Navigate to="/admin/chaine?onglet=placement" replace />} />
              <Route path="/admin/relecture-native" element={<AdminRelectureNativePage />} />
              <Route path="/admin/fiches" element={<AdminFichesPage />} />
              <Route path="/admin/labels" element={<AdminLabelsPage />} />
              <Route path="/admin/labels/:id" element={<AdminLabelPage />} />
              {/* BLEO (docs/bleo.md), en lecture seule : la nuit, les plans, les familles, les podz. */}
              <Route path="/admin/bleo" element={<AdminBleoPage />} />
              <Route path="/admin/bleo/tableau" element={<AdminBleoTableauPage />} />
              <Route path="/admin/bleo/plan" element={<AdminBleoPlanPage />} />
              <Route path="/admin/bleo/familles" element={<AdminBleoFamillesPage />} />
              <Route path="/admin/bleo/familles/:id" element={<AdminBleoFamillePage />} />
              {/* Tribus et sens fermés (1098), réglés à la main ; admin seulement (RLS). */}
              <Route path="/admin/bleo/tribus" element={<AdminBleoTribusPage />} />
              {/* La boîte des podz vit en bas de la page Pods. */}
              <Route path="/admin/bleo/podz" element={<Navigate to="/admin/pods#boite-podz" replace />} />
              <Route path="/admin/bleo/reglages" element={<AdminBleoReglagesPage />} />
              {/* Papier CM et UGC AI retirés — les anciens liens retombent sur le pilotage. */}
              <Route path="/admin/papier" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/ugc/*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>
        </Route>

        <Route element={<RoleGate allow={["poster"]} />}>
          <Route element={<PosterLayout />}>
            <Route path="/calendrier" element={<PosterCalendrierPage />} />
            {/* Prompt 25 MAJ, 7a : le lien du DM Slack et le retour de « Connect my Slack ». */}
            <Route path="/lier-slack" element={<PosterLierSlackPage />} />
            <Route path="/createur/parrainage" element={<PosterParrainerPage />} />
            <Route path="/createur/paiements" element={<PosterPaiementsPage />} />
            <Route path="/createur/retours" element={<PosterRetoursPage />} />
            {/* 15/12 (1108, 1110, 1111) : questionnaire créateur et gigs vidéo. */}
            <Route path="/createur/gigs" element={<PosterGigsPage />} />
            <Route path="/createur/relecture" element={<PosterRelecturePage />} />
            <Route path="/createur/contrat-papier" element={<Navigate to="/calendrier" replace />} />
            {/* Prompt 21, D3 : les anciennes pages Guide et FAQ renvoient vers le guide Notion. */}
            <Route path="/createur/guide" element={<RedirectionGuideNotion url={GUIDE_NOTION_POSTER} />} />
            <Route path="/createur/faq" element={<PageFaqPosteur />} />
            {/* 11/11 (0671) : Help, poser une question ou signaler un problème. */}
            <Route path="/createur/help" element={<PageHelp />} />
          </Route>
        </Route>

        <Route element={<RoleGate allow={["hiring_manager", "directing_manager", "head_of_ops"]} />}>
          <Route element={<HiringLayout />}>
            <Route path="/manager/accueil" element={<HiringAccueilPage />} />
            {/* Paiements : Head of Ops seulement pour l'instant, les HM sont renvoyées à l'accueil. */}
            <Route element={<RoleGate allow={["head_of_ops"]} />}>
              <Route path="/manager/paiements" element={<HiringPaiementsPage />} />
            </Route>
            <Route path="/embauche" element={<HiringPosterPage />} />
            <Route path="/manager/calendrier" element={<HiringCalendrierPage />} />
            <Route path="/manager/slack" element={<SlackARelier />} />
            <Route path="/manager/recruteurs" element={<HiringRecruteursPage />} />
            <Route path="/manager/documents" element={<HiringDocumentsPage />} />
            {/* Prompt 21, D : « Recruit », ses cibles de recrutement par pays. */}
            <Route path="/manager/recruit" element={<HiringRecruterPage />} />
            {/* Prompt 21, D3 : les anciennes pages Guide, Onboarding et FAQ renvoient vers le guide Notion. */}
            <Route path="/manager/guide" element={<RedirectionGuideNotion url={GUIDE_NOTION_HM} />} />
            <Route path="/manager/onboarding" element={<RedirectionGuideNotion url={GUIDE_NOTION_HM} />} />
            <Route path="/manager/faq" element={<RedirectionGuideNotion url={GUIDE_NOTION_HM} />} />
          </Route>
        </Route>

        {/* L'admin doit pouvoir relire un post qu'il vient de tester. */}
        <Route element={<RoleGate allow={["poster", "admin"]} />}>
          <Route element={<PosterLayout />}>
            <Route path="/posts/:id" element={<PosterPostPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
