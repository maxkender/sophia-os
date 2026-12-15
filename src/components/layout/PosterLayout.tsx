import { PageSure } from "@/components/erreurs/PageSure";
import { SectionSure } from "@/components/erreurs/SectionSure";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CalendarDays, CircleHelp, Gift, Languages, LifeBuoy, Clapperboard, MessageSquareQuote, Wallet } from "lucide-react";

import { BoutonGuideNotion, GUIDE_NOTION_POSTER } from "@/features/documents/BoutonGuideNotion";
import { lireCohorteAccueil } from "@/features/moteur/api";
import { NudgePopup } from "@/features/moteur/NudgePopup";
import { PopupMessagesPosteur } from "@/features/messagesPosteurs/PopupMessagesPosteur";
import { AnnoncesPopup } from "@/features/annonces/AnnoncesPopup";
import { DebutPopup } from "@/features/annonces/DebutPopup";
import { LundiSansTiktokPopup } from "@/features/annonces/LundiSansTiktokPopup";
import { ReviewPopup } from "@/features/reviews/ReviewPopup";
import { OnboardingPopup } from "@/features/onboarding/OnboardingPopup";
import { useEspaceRelecteur } from "@/features/relectureNative/useEspaceRelecteur";
import { AppShell } from "./AppShell";
import { useParrainageActif } from "@/features/bonus/parrainageActif";
import { BandeauEmailRuul } from "@/features/ruul/BandeauEmailRuul";
import { BandeauCompteArrete } from "@/features/fin/BandeauCompteArrete";
import { BanniereWhatsApp } from "@/features/whatsapp/BanniereWhatsApp";
import { BoutonHelp } from "@/features/support/BoutonHelp";
import { QuestionnairePopup } from "@/features/questionnaire/QuestionnairePopup";
import { OffreCommentMasterPopup } from "@/features/commentMasters/OffreCommentMasterPopup";
import { BoutonLangue } from "@/features/posteurLangue/BoutonLangue";
import { useLanguePosteur } from "@/features/posteurLangue/useLanguePosteur";

export function PosterLayout() {
  const { t } = useTranslation();
  // Prompt 15, point 6d : l'interface du posteur est en anglais. 08/12 (Max) : sauf un posteur payé par Mellow, dans
  // sa langue (celle de sa candidature Join), avec le bouton « English / <sa langue> » (useLanguePosteur).
  const langue = useLanguePosteur();
  // Cohorte Ruul (venus du site) : une page Payments en plus.
  const cohorte = useQuery({ queryKey: ["accueil-cohorte"], queryFn: lireCohorteAccueil, staleTime: Infinity });
  // Relecteur natif désigné, espace ouvert par l'admin : un onglet en plus.
  const espaceRelecteur = useEspaceRelecteur();
  const parrainage = useParrainageActif();
  const items = [
    { to: "/calendrier", label: t("nav.calendrier"), icon: CalendarDays },
    ...(cohorte.data?.cohorteRuul ? [{ to: "/createur/paiements", label: t("nav.paiementsRuul"), icon: Wallet }] : []),
    { to: "/createur/retours", label: t("nav.retours"), icon: MessageSquareQuote },
    // 15/12 : gigs vidéo (questionnaire pour tous, commandes pour les invités).
    { to: "/createur/gigs", label: t("nav.gigs"), icon: Clapperboard },
    // 6/11 : les réponses officielles validées par Max.
    { to: "/createur/faq", label: t("nav.faqPosteur"), icon: CircleHelp },
    // 11/11 (0671) : Help, poser une question ou signaler un problème.
    { to: "/createur/help", label: t("nav.help"), icon: LifeBuoy },
    ...(espaceRelecteur.relecteurs.length > 0
      ? [{ to: "/createur/relecture", label: t("nav.relectureNativePoster"), icon: Languages }]
      : []),
    // Prompt 15, point 2 : caché tant que le bonus de parrainage est en pause.
    ...(parrainage ? [{ to: "/createur/parrainage", label: t("nav.parrainerAmi"), icon: Gift }] : []),
  ];
  return (
    <AppShell
      navLabel={t("nav.poster")}
      groups={[{ items }]}
      headerExtra={<BoutonLangue etat={langue} />}
      sidebarExtra={
        <BoutonGuideNotion url={GUIDE_NOTION_POSTER} titre={t("documents.voirRegles")} sousTitre={t("documents.guideNotionPoster")} />
      }
    >
      {/* 13/11 (Max) : le bouton rouge « Question or problem? Ask here », en haut de toutes les pages. */}
      <BoutonHelp />
      {/* 10/11 : posteur Ruul sans email Ruul, en haut de l'espace. */}
      <BandeauEmailRuul />
      {/* 18/11 (Max) : un de ses 2 comptes a été désactivé : en haut, jusqu'à « Got it ». */}
      <BandeauCompteArrete />
      {/* 0839 : numéro WhatsApp + accord ; rien tant que le réglage whatsapp_banniere est éteint (par défaut). */}
      <SectionSure nom="WhatsApp">
        <BanniereWhatsApp />
      </SectionSure>
      {/*
        11/11 : chaque pop-up dans sa SectionSure. Ils s'ouvrent par-dessus le
        calendrier et ne se ferment que par leur bouton : un pop-up qui plantait
        démontait toute l'app (page blanche, calendrier inaccessible, Leidy les
        4, 7 et 11/11). Il ne reste plus à sa place que le message d'erreur, la
        page se voit dessous.
      */}
      <SectionSure nom="Welcome">
        <OnboardingPopup />
      </SectionSure>
      <SectionSure nom="Feedback">
        <ReviewPopup />
      </SectionSure>
      <SectionSure nom="Reminder">
        <NudgePopup />
      </SectionSure>
      <SectionSure nom="Messages">
        <PopupMessagesPosteur />
      </SectionSure>
      <SectionSure nom="Announcements">
        <AnnoncesPopup />
      </SectionSure>
      <SectionSure nom="Getting started">
        {/* 04/12 (Max) : lundi sans compte TikTok installé : départ au lundi suivant. */}
        <LundiSansTiktokPopup />
        <DebutPopup />
      </SectionSure>
      {/* 15/11 : seulement pour les posteurs choisis par Max (page Questionnaires). */}
      <SectionSure nom="Questionnaire">
        <QuestionnairePopup />
        <OffreCommentMasterPopup />
      </SectionSure>
      <PageSure />
    </AppShell>
  );
}
