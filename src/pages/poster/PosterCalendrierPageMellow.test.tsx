/**
 * 08/12 (Max) : l'accueil d'un posteur payé par MELLOW pendant sa première semaine : sa paie en une phrase tout en
 * haut, puis UNE carte « Your next step » à la place de l'empilement des blocs d'onboarding. Un posteur Ruul ou
 * Upwork voit exactement la page d'avant.
 */
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";
import type { MonCompte } from "@/features/moteur/api";
import type { MonOnboardingRuul } from "@/features/ruul/api";
import type { MonMellow } from "@/features/mellow/setup";

const etat = vi.hoisted(() => ({
  mellow: null as unknown,
  onboarding: null as unknown,
  comptes: [] as unknown[],
  cohorte: { cohorteRuul: false, emailRuul: null } as unknown,
}));

vi.mock("@/features/auth/AuthContext", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/auth/AuthContext")>()),
  useAuth: () => ({ user: { id: "poster-1" }, role: "poster" }),
}));
vi.mock("@/features/moteur/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/moteur/api")>()),
  mesComptes: async () => etat.comptes,
  lireCohorteAccueil: async () => etat.cohorte,
}));
vi.mock("@/features/mellow/setup", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/mellow/setup")>()),
  useMonMellow: () => ({ data: etat.mellow, isSuccess: true, isError: false }),
}));
vi.mock("@/features/ruul/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/ruul/api")>()),
  lireMonOnboardingRuul: async () => etat.onboarding,
  lireMonEmailRuul: async () => ({ ruul: false }),
}));
vi.mock("@/features/mellow/phrasePaie", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/mellow/phrasePaie")>()),
  useDonneesPaieMellow: (actif: boolean) => ({
    data: actif ? { tarif: 10, comptes: [{ type_compte: "perso", posts_par_jour: 2 }], pays: "HU" } : undefined,
  }),
}));
vi.mock("@/features/pods/VideosAPoster", () => ({ VideosAPoster: () => null }));
vi.mock("@/features/moteur/gel", () => ({ lireMesComptesGeles: async () => [] }));
vi.mock("@/features/onboarding/maNiche", () => ({ useMaNiche: () => null, useNicheComptePrincipal: () => null }));
vi.mock("@/features/onboarding/cinqEtapesApi", () => ({
  lireMaPremiereSemaine: async () => ({ cohorteLundi: "2026-12-14", slackLie: false }),
  lireMonWarmup: async () => null,
  lireMesDeclarations: async () => [],
  lireMesTextesDebut: async () => ({}),
  declarerEtape: async () => "en_attente",
}));
vi.mock("@/lib/supabase/client", () => {
  const requete = {
    select: () => requete,
    order: () => requete,
    eq: () => requete,
    limit: async () => ({ data: [], error: null }),
    maybeSingle: async () => ({ data: null, error: null }),
    in: async () => ({ data: [{ cle: "slack_lien_invitation", valeur: "https://join.slack.com/t/x" }], error: null }),
  };
  return { supabase: { from: () => requete, rpc: async () => ({ data: null, error: null }) } };
});

import { PosterCalendrierPage } from "./PosterCalendrierPage";

const compte = {
  id: "c1", type_compte: "perso", persona_nom: null, persona_bio: "bio", handle_tiktok: "alex.studio12", handle_instagram: null,
  videos_uniquement: false, avatar_url: null, langue: "hu", pays: "HU", warmup_started_at: null, warmup_ends_at: null,
} as MonCompte;

const onboarding: MonOnboardingRuul = {
  ruul: false, cohorte_lundi: "2026-12-14", prenom_legal: "Alex", nom_legal: "Kovacs", ruul_email: null,
  email_candidature: "alex@example.com", handle: "alex.studio12", tiktok: false, warmup_lance: false, abonnements: 0,
  pret_warmup: false, slack: false, ruul_statut: null, ruul_invite: false, ruul_pret: false,
};

const mellow: MonMellow = {
  canal: "mellow", ancienRuul: false, email: "alex@example.com", companyId: null, pays: "HU",
  suivi: { email: "alex@example.com", freelancer_uuid: null, invite_at: "2026-12-08T10:00:00Z", inscrit: false, profil_complet: false, pret: false, pret_at: null },
};

function afficher() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PosterCalendrierPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("08/12 : l'accueil d'un posteur Mellow, une étape à la fois", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-09T10:00:00Z"));
    await i18n.changeLanguage("en");
    etat.comptes = [compte];
    etat.onboarding = onboarding;
    etat.cohorte = { cohorteRuul: true, emailRuul: null, debutLe: "2026-12-14" };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("Mellow, en plein onboarding : la phrase de paie en haut, la carte seule, plus l'ancien empilement", async () => {
    etat.mellow = mellow;
    afficher();

    const carte = await screen.findByTestId("prochaine-etape-mellow");
    expect(carte.getAttribute("data-etape")).toBe("tiktok");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
    expect(screen.getByTestId("phrase-paie-mellow").textContent).toBe(
      "You earn $10 a week (≈ 3,300 HUF) when you post 2 slideshows a day. Paid every Monday on Mellow, for the week before.",
    );
    // La phrase de paie est le tout premier bloc de la page.
    expect(document.querySelector("[data-testid]")?.getAttribute("data-testid")).toBe("phrase-paie-mellow");
    // L'ancien empilement : ni Get paid, ni checklist, ni bandeau du warm-up, ni identité TikTok, ni frise.
    expect(screen.queryByTestId("bloc-get-paid-mellow")).toBeNull();
    expect(screen.queryByTestId("checklist-mellow")).toBeNull();
    expect(screen.queryByText("Before you start")).toBeNull();
    // 10/12 : « Start warmup » seulement dans la carte (sous la photo, le nom et la bio), plus dans le bandeau.
    expect(screen.getAllByRole("button", { name: /Start warmup/ }).every((b) => carte.contains(b))).toBe(true);
    expect(screen.queryByText("Your first week, step by step")).toBeNull();
    // 10/12 : l'ancienne carte identité reste cachée ; la photo, le nom et la bio sont dans la carte de l'étape.
    expect(screen.queryByTestId("identite-tiktok")).toBeNull();
    expect(carte.querySelector("[data-testid=identite-bio]")?.textContent).toContain("bio");
    // Slack : une ligne facultative, pas une étape.
    expect(screen.getByTestId("slack-facultatif")).toBeInTheDocument();
    // Ce que la page montre après l'onboarding reste là : Today et le calendrier.
    expect(screen.getAllByText("Today").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: "Previous week" })).toBeInTheDocument();
  });

  it("Mellow, tout fait : plus de carte, la page d'après l'onboarding", async () => {
    etat.mellow = { ...mellow, suivi: { ...mellow.suivi!, pret: true, pret_at: "2026-12-01T10:00:00Z" } };
    etat.onboarding = { ...onboarding, tiktok: true, warmup_lance: true, abonnements: 5 };
    etat.comptes = [{ ...compte, warmup_started_at: "2026-12-01T08:00:00Z", warmup_ends_at: "2026-12-07T23:00:00Z" }];
    afficher();

    expect(await screen.findByTestId("phrase-paie-mellow")).toBeInTheDocument();
    expect((await screen.findAllByText("Today")).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByTestId("prochaine-etape-mellow")).toBeNull();
    // Comme avant : l'identité TikTok repliée.
    expect(await screen.findByTestId("identite-repliee")).toBeInTheDocument();
  });

  it("Ruul (US) ou Upwork : ni phrase de paie, ni carte ; l'accueil d'avant", async () => {
    for (const canal of ["ruul", "upwork"] as const) {
      etat.mellow = { ...mellow, canal, suivi: null };
      etat.cohorte = { cohorteRuul: false, emailRuul: null };
      afficher();
      expect(await screen.findByTestId("cinq-etapes")).toBeInTheDocument();
      expect(screen.queryByTestId("phrase-paie-mellow")).toBeNull();
      expect(screen.queryByTestId("prochaine-etape-mellow")).toBeNull();
      // Le bandeau du warm-up et la carte d'identité TikTok, comme avant.
      expect(screen.getByRole("button", { name: /Start warmup/ })).toBeInTheDocument();
      expect(screen.getByText("bio")).toBeInTheDocument();
      document.body.innerHTML = "";
    }
  });
});
