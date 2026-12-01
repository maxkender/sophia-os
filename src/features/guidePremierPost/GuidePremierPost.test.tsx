import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn(async () => ({ data: null, error: null })));
const invoke = vi.hoisted(() => vi.fn(async () => ({ ok: true, url: "https://www.tiktok.com/@demo_account/photo/7412345678901234567" })));
vi.mock("@/lib/supabase/client", () => ({
  supabase: { rpc, from: () => ({ select: async () => ({ data: [], error: null }) }) },
}));
vi.mock("@/features/moteur/api", () => ({ invoke }));

import { GuidePremierPost, type DonneesGuide } from "./GuidePremierPost";

const donnees: DonneesGuide = {
  compteId: "c1",
  handle: "demo_account",
  hashtags: "caption #fyp",
  musiqueUrl: "https://www.tiktok.com/music/x-1",
  musiqueTitre: null,
  slides: [{ position: 1, url: null, texte: "slide one" }],
};

function monter(mode: "complet" | "compact" = "complet") {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GuidePremierPost donnees={donnees} langue="en" mode={mode} test />
    </QueryClientProvider>,
  );
}

describe("1/12 : le guide premier post (test)", () => {
  it("montre les 7 étapes, note l'ouverture puis les cases cochées", async () => {
    monter();
    expect(screen.getByTestId("guide-pp-loom")).toBeTruthy();
    for (let e = 1; e <= 7; e++) expect(screen.getByTestId(`guide-pp-etape-${e}`)).toBeTruthy();
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("guide_pp_noter", { p_test: true, p_etapes: null }));
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("guide_pp_noter", { p_test: true, p_etapes: [2] }));
  });

  it("refuse un lien /video/ à l'écran, accepte un /photo/ du bon compte via le serveur", async () => {
    monter();
    const champ = screen.getByLabelText("Publish and paste the link here");
    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@demo_account/video/7412345678901234567" } });
    fireEvent.click(screen.getByRole("button", { name: /Check my link/ }));
    expect((await screen.findByTestId("guide-pp-lien-refus")).textContent).toMatch(/published as a video/);
    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@demo_account/photo/7412345678901234567" } });
    fireEvent.click(screen.getByRole("button", { name: /Check my link/ }));
    expect(await screen.findByTestId("guide-pp-lien-ok")).toBeTruthy();
  });

  it("après 3 posts : la checklist compacte, rouvrable", () => {
    monter("compact");
    expect(screen.getByTestId("guide-pp-compact")).toBeTruthy();
    fireEvent.click(screen.getByText("Show the step-by-step guide"));
    expect(screen.getByTestId("guide-pp")).toBeTruthy();
  });
});
