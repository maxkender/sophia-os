import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn(async (nom: string) =>
  nom === "mes_annonces_reponse"
    ? { data: [{ id: "v1", texte: "You haven't posted this week. Maybe this is a mistake?", cree_at: "2026-12-04T07:17:00Z" }], error: null }
    : { data: null, error: null }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc } }));

import { AnnonceReponsePopup } from "./AnnonceReponsePopup";

describe("04/12 : le pop-up du vendredi, à réponse libre", () => {
  it("montre le texte ; Send enregistre la réponse", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <AnnonceReponsePopup />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/You haven't posted this week/)).toBeTruthy();
    const envoyer = screen.getByRole("button", { name: "Send" });
    expect((envoyer as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByPlaceholderText("Enter your response here"), { target: { value: "I was sick" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("annonce_repondre", { p_id: "v1", p_texte: "I was sick" }));
  });
});
