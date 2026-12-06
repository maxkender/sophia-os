import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const a = vi.hoisted(() => ({ lireMonPopup: vi.fn(), noterPopupVu: vi.fn(), fermerPopup: vi.fn() }));
vi.mock("./api", async (orig) => ({ ...(await orig<typeof import("./api")>()), ...a }));
vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => ({ roleReel: "poster" }) }));

import { QuestionnairePopup } from "./QuestionnairePopup";

function rendu() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <QuestionnairePopup />
    </QueryClientProvider>,
  );
}

const POPUP = { slug: "top-posters", titre: "Top posters", langue: "en", jeton: "j1", nb_comptes: 1, plus_tard_restants: 3 };

describe("Pop-up du questionnaire (05/12, 2e vague)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    a.noterPopupVu.mockResolvedValue(undefined);
    a.fermerPopup.mockResolvedValue(undefined);
  });

  it("demande d'abord, avec le bonus de SON pop-up (3 $) ; « Yes » ouvre le questionnaire avec ce bonus", async () => {
    a.lireMonPopup.mockResolvedValue({ ...POPUP, bonus: 3 });
    rendu();
    expect(await screen.findByTestId("questionnaire-popup-titre")).toHaveTextContent(
      "Would you like to answer a short questionnaire? You'll get $3 when you finish it.",
    );
    const oui = screen.getByRole("link", { name: "Yes, answer the questions" });
    expect(oui.getAttribute("href")).toContain("/questionnaire/top-posters?t=j1&b=3");
    expect(screen.getByRole("button", { name: "Later" })).toBeTruthy();
    const texte = document.body.textContent!.toLowerCase();
    expect(texte).not.toMatch(/\bbot\b|\bai\b|automat/);
    fireEvent.click(oui);
    await waitFor(() => expect(a.fermerPopup).toHaveBeenCalledWith("top-posters", true));
  });

  it("vague 1 : le bonus du questionnaire (5 $) ; « Later » compte un plus tard", async () => {
    a.lireMonPopup.mockResolvedValue({ ...POPUP, bonus: 5 });
    rendu();
    expect(await screen.findByTestId("questionnaire-popup-titre")).toHaveTextContent("You'll get $5 when you finish it.");
    fireEvent.click(screen.getByRole("button", { name: "Later" }));
    await waitFor(() => expect(a.fermerPopup).toHaveBeenCalledWith("top-posters", false));
  });
});
