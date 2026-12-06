import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn(async () => ({ data: null, error: null })));
const invoke = vi.hoisted(() => vi.fn(async () => ({ ok: true, url: "https://www.tiktok.com/@demo_account/photo/7412345678901234567" })));
vi.mock("@/lib/supabase/client", () => ({
  supabase: { rpc, from: () => ({ select: async () => ({ data: [], error: null }) }) },
}));
vi.mock("@/features/moteur/api", () => ({ invoke }));

import { GuidePremierPost } from "./GuidePremierPost";

function monter(mode: "complet" | "compact" = "complet") {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <GuidePremierPost donnees={{ compteId: "c1", handle: "demo_account" }} langue="en" mode={mode} test />
    </QueryClientProvider>,
  );
}

describe("1/12 : le guide premier post (test) : le Loom, puis le lien du post", () => {
  it("montre le Loom et le rappel du lien, note l'ouverture", async () => {
    monter();
    expect(screen.getByTestId("guide-pp-loom")).toBeTruthy();
    expect(screen.getByTestId("guide-pp-rappel-lien").textContent).toMatch(/Copy link/);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("guide_pp_noter", { p_test: true, p_etapes: null }));
  });

  it("refuse un lien /video/ à l'écran, accepte un /photo/ du bon compte via le serveur", async () => {
    monter();
    const champ = screen.getByLabelText("Paste the link of your post");
    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@demo_account/video/7412345678901234567" } });
    fireEvent.click(screen.getByRole("button", { name: /Check my link/ }));
    expect((await screen.findByTestId("guide-pp-lien-refus")).textContent).toMatch(/published as a video/);
    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@demo_account/photo/7412345678901234567" } });
    fireEvent.click(screen.getByRole("button", { name: /Check my link/ }));
    expect(await screen.findByTestId("guide-pp-lien-ok")).toBeTruthy();
  });

  it("après 3 posts : la vidéo repliée (rouvrable), le rappel du lien reste", () => {
    monter("compact");
    expect(screen.queryByTestId("guide-pp-loom")).toBeNull();
    expect(screen.getByTestId("guide-pp-rappel-lien")).toBeTruthy();
    fireEvent.click(screen.getByTestId("guide-pp-compact"));
    expect(screen.getByTestId("guide-pp-loom")).toBeTruthy();
  });
});
