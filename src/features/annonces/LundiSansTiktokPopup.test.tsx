import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const premiereSemaine = vi.fn();
const monWarmup = vi.fn();
const rpc = vi.fn();
vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => ({ roleReel: "poster" }) }));
vi.mock("@/features/onboarding/cinqEtapesApi", () => ({
  lireMaPremiereSemaine: () => premiereSemaine(),
  lireMonWarmup: () => monWarmup(),
}));
vi.mock("./lundiSansTiktok", async (orig) => ({
  ...(await orig<typeof import("./lundiSansTiktok")>()),
  reporterLundiSansTiktok: () => rpc(),
}));

import { LundiSansTiktokPopup } from "./LundiSansTiktokPopup";

const LUNDI = new Date("2026-12-07T09:00:00Z");

function rendre() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LundiSansTiktokPopup maintenant={LUNDI} />
    </QueryClientProvider>,
  );
}

describe("04/12 : lundi sans compte TikTok installé", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    vi.clearAllMocks();
    window.sessionStorage.clear();
    premiereSemaine.mockResolvedValue({ cohorteLundi: "2026-12-07", slackLie: false, premierPostLienAt: null, canalPaie: "upwork" });
    monWarmup.mockResolvedValue({ compte_id: "c1", pret: false, abonnements: null, existe: null, releve_at: null, warmup_started_at: null, pays: "FR" });
    rpc.mockResolvedValue({ reporte: true, nouveau_lundi: "2026-12-14", compte_existe: false });
  });

  it("reporté par la base : « Create your TikTok account; you'll start next Monday », et le pop-up Postpone attend demain", async () => {
    rendre();
    const p = await screen.findByTestId("lundi-sans-tiktok");
    expect(p.textContent).toContain("Create your TikTok account; you'll start next Monday (14 December).");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem("debut-popup:reporter:2026-12-07")).toBe("1");
  });

  it("compte TikTok trouvé mais Start warmup pas cliqué : pas de report (il clique et poste dès mardi), la base n'est pas appelée", async () => {
    monWarmup.mockResolvedValue({ compte_id: "c1", pret: false, abonnements: 0, existe: true, releve_at: null, warmup_started_at: null, pays: "FR" });
    rendre();
    await waitFor(() => expect(monWarmup).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.queryByTestId("lundi-sans-tiktok")).toBeNull();
  });

  it("Start warmup déjà cliqué : la base n'est même pas appelée", async () => {
    monWarmup.mockResolvedValue({ compte_id: "c1", pret: false, abonnements: 2, existe: true, releve_at: null, warmup_started_at: "2026-12-05T10:00:00Z", pays: "FR" });
    rendre();
    await waitFor(() => expect(monWarmup).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.queryByTestId("lundi-sans-tiktok")).toBeNull();
  });

  it("la base ne reporte pas (conditions revues en base) : rien", async () => {
    rpc.mockResolvedValue({ reporte: false });
    rendre();
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    expect(screen.queryByTestId("lundi-sans-tiktok")).toBeNull();
  });
});
