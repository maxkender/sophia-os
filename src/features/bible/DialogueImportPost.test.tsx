import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ip = vi.hoisted(() => ({ importerPost: vi.fn(), lirePostsImportes: vi.fn() }));
vi.mock("./importPost", async (orig) => ({ ...(await orig<typeof import("./importPost")>()), ...ip }));
const mb = vi.hoisted(() => ({ lireApplications: vi.fn() }));
vi.mock("./moodboard", async (orig) => ({ ...(await orig<typeof import("./moodboard")>()), ...mb }));

import { DialogueImportPost } from "./DialogueImportPost";

const rendre = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <DialogueImportPost ouvert labels={[{ id: "lab-1", nom: "clean_study" }]} onFermer={() => {}} />
  </QueryClientProvider>,
);

describe("DialogueImportPost", () => {
  beforeEach(() => {
    ip.importerPost.mockReset();
    mb.lireApplications.mockResolvedValue([{ id: "app-1", slug: "sophia", nom: "Sophia" }]);
    ip.lirePostsImportes.mockResolvedValue([
      { id: "p1", langue: "fr", source_url: "https://www.tiktok.com/@un.compte/photo/7581234567890123456", handle: "un.compte", label_id: "lab-1",
        application_id: "app-1", note: "garder la couverture", statut: "pret", erreur: null, vues: 250000, slides: ["a", "b"], created_at: "2026-12-08T10:00:00Z" },
    ]);
  });

  it("liste les posts importés avec leur statut, leur app, leur label et leur note", async () => {
    rendre();
    expect(await screen.findByText("@un.compte")).toBeTruthy();
    expect(screen.getByText("Lu · 2 slides")).toBeTruthy();
    expect(screen.getByText("garder la couverture")).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/Sophia · clean_study/)).toBeTruthy());
  });

  it("importe le post avec la langue, l'app, le label et la note choisis", async () => {
    ip.importerPost.mockResolvedValue({ ok: true, lien: "x" });
    rendre();
    await screen.findByRole("option", { name: "Sophia" });
    const bouton = screen.getByRole("button", { name: "Importer" }) as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText("Lien du post"), { target: { value: "https://vm.tiktok.com/ZMabc123/" } });
    expect(bouton.disabled).toBe(true); // pas encore de langue
    fireEvent.change(screen.getByLabelText("Langue du post"), { target: { value: "fr" } });
    fireEvent.change(screen.getByLabelText("App"), { target: { value: "app-1" } });
    fireEvent.change(screen.getByLabelText("Label"), { target: { value: "lab-1" } });
    fireEvent.change(screen.getByLabelText("Note"), { target: { value: "refaire avec Sophia en 4e" } });
    fireEvent.click(bouton);
    await screen.findByText("Post ajouté : ses slides sont lues dans la minute.");
    expect(ip.importerPost).toHaveBeenCalledWith({ lien: "https://vm.tiktok.com/ZMabc123/", langue: "fr", applicationId: "app-1", labelId: "lab-1", note: "refaire avec Sophia en 4e" });
  });

  it("dit pourquoi un post n'est pas importé", async () => {
    ip.importerPost.mockResolvedValue({ ok: false, raison: "Ce post est déjà importé dans cette langue." });
    rendre();
    fireEvent.change(screen.getByLabelText("Lien du post"), { target: { value: "https://www.tiktok.com/@un.compte/photo/7581234567890123456" } });
    fireEvent.change(screen.getByLabelText("Langue du post"), { target: { value: "fr" } });
    fireEvent.click(screen.getByRole("button", { name: "Importer" }));
    expect(await screen.findByText("Ce post est déjà importé dans cette langue.")).toBeTruthy();
  });
});
