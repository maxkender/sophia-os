import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useTranslation } from "react-i18next";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  auth: { roleReel: "poster" as string | null, user: { id: "p1" } as { id: string } | null },
  canal: "mellow" as string | null,
  rpc: vi.fn(),
}));

vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => m.auth }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc: m.rpc } }));
vi.mock("@/features/mellow/setup", async () => {
  const { useQuery } = await import("@tanstack/react-query");
  return {
    useMonMellow: (actif = true) =>
      useQuery({ queryKey: ["mon-mellow", m.canal], queryFn: async () => ({ canal: m.canal }), enabled: actif }),
  };
});

import i18n from "@/locales";

import { BoutonLangue } from "./BoutonLangue";
import { langueAffichee, useLanguePosteur } from "./useLanguePosteur";

function Ecran() {
  const etat = useLanguePosteur();
  const { t } = useTranslation();
  return (
    <div>
      <BoutonLangue etat={etat} />
      <p data-testid="help">{t("nav.help")}</p>
      <p data-testid="titre">{t("identite.titre")}</p>
      <p data-testid="admin">{t("nav.pilotage")}</p>
    </div>
  );
}

function rendu() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Ecran />
    </QueryClientProvider>,
  );
}

describe("langue des écrans posteur (08/12)", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    m.auth = { roleReel: "poster", user: { id: "p1" } };
    m.canal = "mellow";
    m.rpc.mockReset();
    await act(() => i18n.changeLanguage("fr"));
  });

  it("un posteur pas Mellow (Upwork, Ruul) reste en anglais, sans bouton de langue", async () => {
    for (const canal of ["ruul", "upwork", null]) {
      m.canal = canal;
      m.rpc.mockResolvedValue({ data: "hu", error: null });
      await act(() => i18n.changeLanguage("fr"));
      const { unmount } = rendu();
      await waitFor(() => expect(i18n.language).toBe("en"));
      expect(screen.queryByTestId("bouton-langue")).toBeNull();
      expect(screen.getByTestId("titre")).toHaveTextContent("Your TikTok identity");
      unmount();
    }
    // Sa langue n'est même pas demandée.
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("un posteur Mellow hongrois : en hongrois, l'anglais pour une clé non traduite, et le bouton « English / Magyar »", async () => {
    m.rpc.mockResolvedValue({ data: "hu", error: null });
    rendu();
    await waitFor(() => expect(i18n.language).toBe("hu"));
    expect(m.rpc).toHaveBeenCalledWith("ma_langue_join");
    await waitFor(() => expect(screen.getByTestId("titre")).not.toHaveTextContent("Your TikTok identity"));
    // Les écrans admin ne sont pas traduits : l'anglais, jamais le français.
    expect(screen.getByTestId("admin").textContent).toBe(i18n.getFixedT("en")("nav.pilotage"));
    const bouton = screen.getByTestId("bouton-langue");
    expect(bouton).toHaveTextContent("English");
    expect(bouton).toHaveTextContent("Magyar");

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() => expect(i18n.language).toBe("en"));
    expect(JSON.parse(window.localStorage.getItem("sophia.langue-posteur.p1")!)).toMatchObject({ choix: "en", natif: "hu" });
    fireEvent.click(screen.getByRole("button", { name: "Magyar" }));
    await waitFor(() => expect(i18n.language).toBe("hu"));
  });

  it("un posteur Mellow dont la langue n'est pas traduite (ou inconnue) : l'anglais, sans bouton", async () => {
    m.rpc.mockResolvedValue({ data: "nl", error: null });
    rendu();
    await waitFor(() => expect(i18n.language).toBe("en"));
    await waitFor(() => expect(m.rpc).toHaveBeenCalled());
    expect(screen.queryByTestId("bouton-langue")).toBeNull();
  });

  it("la fonction pas encore en base : l'anglais", async () => {
    m.rpc.mockResolvedValue({ data: null, error: { message: "function ma_langue_join does not exist" } });
    rendu();
    await waitFor(() => expect(m.rpc).toHaveBeenCalled());
    await waitFor(() => expect(i18n.language).toBe("en"));
  });

  it("l'admin qui ouvre un post : rien ne change", async () => {
    m.auth = { roleReel: "admin", user: { id: "a1" } };
    rendu();
    await new Promise((r) => setTimeout(r, 20));
    expect(i18n.language).toBe("fr");
  });

  it("langueAffichee", () => {
    expect(langueAffichee({ estPoster: false, estMellow: true, natif: "hu", choix: null })).toBeNull();
    expect(langueAffichee({ estPoster: true, estMellow: false, natif: "hu", choix: "natif" })).toBe("en");
    expect(langueAffichee({ estPoster: true, estMellow: true, natif: "hu", choix: null })).toBe("hu");
    expect(langueAffichee({ estPoster: true, estMellow: true, natif: "hu", choix: "en" })).toBe("en");
    expect(langueAffichee({ estPoster: true, estMellow: true, natif: null, choix: null })).toBe("en");
  });
});
