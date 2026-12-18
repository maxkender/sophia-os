/** 1136 (Adrien, 17/12) : le posteur d'un compte fantôme le voit, et le remet en route. */
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MonCompte } from "@/features/moteur/api";
import i18n from "@/locales";

const api = vi.hoisted(() => ({ fantomeRevenir: vi.fn() }));
vi.mock("./api", () => api);

import { CartesFantomesPosteur, fantomeEnPause } from "./CarteFantomePosteur";

function compte(p: Partial<MonCompte> = {}): MonCompte {
  return {
    id: "c1",
    type_compte: "perso",
    persona_nom: "Sara",
    persona_bio: null,
    handle_tiktok: "sara.studio746",
    handle_instagram: null,
    videos_uniquement: false,
    avatar_url: null,
    langue: "en",
    pays: null,
    warmup_started_at: "2026-12-10T10:00:00Z",
    warmup_ends_at: "2026-12-14T00:00:00Z",
    fantome: { regle: "assigne_sans_post", depuis: "2026-12-16" },
    ...p,
  };
}

function rendu(comptes: MonCompte[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <CartesFantomesPosteur comptes={comptes} />
    </QueryClientProvider>,
  );
}

describe("compte fantôme dans l'app du posteur", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("en");
  });

  it("en pause seulement si fantôme ET warm-up lancé (sinon le Start warmup habituel)", () => {
    expect(fantomeEnPause(compte())).toBe(true);
    expect(fantomeEnPause(compte({ warmup_started_at: null }))).toBe(false);
    expect(fantomeEnPause(compte({ fantome: null }))).toBe(false);
    expect(fantomeEnPause(compte({ fantome: undefined }))).toBe(false);
  });

  it("rien pour un compte actif, ni pour un fantôme qui n'a pas lancé son warm-up", () => {
    rendu([compte({ fantome: null }), compte({ id: "c2", warmup_started_at: null })]);
    expect(screen.queryByTestId("carte-fantome-posteur")).toBeNull();
  });

  it("« I'm here » remet le compte en route, puis « Welcome back »", async () => {
    api.fantomeRevenir.mockResolvedValue({ ok: true });
    rendu([compte()]);
    expect(screen.getByTestId("carte-fantome-posteur")).toHaveTextContent("Your account @sara.studio746 is paused");
    fireEvent.click(screen.getByRole("button", { name: "I'm here, sorry, I can start" }));
    expect(await screen.findByTestId("fantome-revenu")).toHaveTextContent("Welcome back!");
    expect(api.fantomeRevenir).toHaveBeenCalledWith("c1");
  });

  it("un compte coupé au Kill du samedi ne revient pas : on le dit", async () => {
    api.fantomeRevenir.mockResolvedValue({ ok: false, error: "coupe" });
    rendu([compte()]);
    fireEvent.click(screen.getByRole("button", { name: "I'm here, sorry, I can start" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("closed on Saturday");
    expect(screen.queryByTestId("fantome-revenu")).toBeNull();
  });

  it("une carte par compte en pause, pas seulement le compte affiché", () => {
    rendu([compte(), compte({ id: "c2", handle_tiktok: "sara.two" })]);
    expect(screen.getAllByTestId("carte-fantome-posteur")).toHaveLength(2);
  });
});
