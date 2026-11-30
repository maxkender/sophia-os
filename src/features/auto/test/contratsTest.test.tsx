import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const api = vi.hoisted(() => ({
  lancerTest: vi.fn<(p: string, q: string) => Promise<{ ok: boolean; partis?: string[] }>>(async () => ({ ok: true, partis: ["slack", "upwork"] })),
}));
vi.mock("./api", async (orig) => ({ ...(await orig<typeof import("./api")>()), ...api }));

import { BoutonsTest } from "./ContratsTest";

function rendu() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <BoutonsTest posterId="t1" />
    </QueryClientProvider>,
  );
}

describe("posteur de test : « Run now » (prompt 25 v4)", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("en");
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("chaque bouton demande une confirmation, puis part", async () => {
    rendu();
    const boutons = await screen.findByTestId("boutons-test");
    expect([...boutons.querySelectorAll("[data-lancer]")].map((b) => b.textContent)).toEqual([
      "Welcome", "Step 0 (Slack)", "Step 1 (login)", "Step 2 (TikTok)", "Step 3 (warm-up started)", "Step 4 (warm-up done)", "Monday, 20:00 (Paris)",
      "Message from the fallback account", "Reset test poster",
    ]);
    fireEvent.click(within(boutons).getByRole("button", { name: "Step 2 (TikTok)" }));
    await waitFor(() => expect(api.lancerTest).toHaveBeenCalledWith("t1", "etape2"));
    expect(await within(boutons).findByText("Step 2 (TikTok): sent (slack + upwork).")).toBeTruthy();
    vi.mocked(window.confirm).mockReturnValue(false);
    fireEvent.click(within(boutons).getByRole("button", { name: "Welcome" }));
    expect(api.lancerTest).toHaveBeenCalledTimes(1);
  });
});
