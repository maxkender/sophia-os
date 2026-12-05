import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const aDejaPublie = vi.fn();
const etatOnboarding = vi.fn();
const mesReviewsNonVues = vi.fn();
const mesNudges = vi.fn();
let roleReel = "poster";

vi.mock("@/features/moteur/api", () => ({
  aDejaPublie: () => aDejaPublie(),
  etatOnboarding: () => etatOnboarding(),
  mesReviewsNonVues: () => mesReviewsNonVues(),
  mesNudges: () => mesNudges(),
}));
vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => ({ roleReel, user: { id: "u1" } }) }));
const lireMonWarmup = vi.fn();
vi.mock("./cinqEtapesApi", () => ({ lireMonWarmup: () => lireMonWarmup() }));

const PRET = { compte_id: "c1", pret: true, abonnements: 7, existe: true, releve_at: null, warmup_started_at: "2026-11-28T10:00:00Z", pays: "FR" };

import { ChecklistPremierPost } from "./ChecklistPremierPost";

const TITRE = "⚠️ BEFORE YOUR FIRST POST";

function rendre() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ChecklistPremierPost />
    </QueryClientProvider>,
  );
}

async function pasDePopup() {
  await waitFor(() => expect(aDejaPublie).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 0));
  expect(screen.queryByText(TITRE)).toBeNull();
}

function repondre(question: string, reponse: "Yes" | "No") {
  const groupe = screen.getByRole("radiogroup", { name: question });
  fireEvent.click(Array.from(groupe.querySelectorAll("button")).find((b) => b.textContent === reponse)!);
}

const QUESTIONS = [
  "Did you warm up your account?",
  "Did you follow at least 5 people on this account?",
  "Did you scroll for at least 3 minutes?",
  "Did you comment on at least 3 posts in the niche you're going to post in?",
];

describe("ChecklistPremierPost", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    vi.clearAllMocks();
    window.localStorage.clear();
    roleReel = "poster";
    aDejaPublie.mockResolvedValue(false);
    etatOnboarding.mockResolvedValue({ vu: true, etape: 0 });
    mesReviewsNonVues.mockResolvedValue([]);
    mesNudges.mockResolvedValue([]);
    lireMonWarmup.mockResolvedValue(PRET);
  });

  it("un posteur qui a déjà publié (même sur un autre compte) ne la voit pas", async () => {
    aDejaPublie.mockResolvedValue(true);
    rendre();
    await pasDePopup();
  });

  it("attend l'onboarding, les retours et les messages : un pop-up à la fois", async () => {
    etatOnboarding.mockResolvedValue({ vu: false, etape: 0 });
    const a = rendre();
    await pasDePopup();
    a.unmount();
    etatOnboarding.mockResolvedValue({ vu: true, etape: 0 });
    mesNudges.mockResolvedValue([{ id: "n1" }]);
    rendre();
    await pasDePopup();
  });

  it("un admin qui ouvre le post ne la voit jamais", () => {
    roleReel = "admin";
    rendre();
    expect(aDejaPublie).not.toHaveBeenCalled();
    expect(screen.queryByText(TITRE)).toBeNull();
  });

  it("un No : écran rouge avec ce qui manque, retour aux questions, puis tout Yes : fermé pour de bon", async () => {
    rendre();
    expect(await screen.findByText(TITRE)).toBeInTheDocument();
    const continuer = screen.getByRole("button", { name: "Continue" });
    expect(continuer).toBeDisabled();

    for (const q of QUESTIONS) repondre(q, "Yes");
    repondre(QUESTIONS[1], "No");
    fireEvent.click(continuer);
    expect(screen.getByText("🚫 STOP. DO IT NOW, THEN COME BACK.")).toBeInTheDocument();
    expect(screen.getByText("Follow at least 5 people on this account")).toBeInTheDocument();
    expect(screen.queryByText("Warm up your account")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "I've done it, check again" }));
    // Le No est à redonner, les Yes restent.
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    repondre(QUESTIONS[1], "Yes");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(screen.queryByText(TITRE)).toBeNull());
    expect(window.localStorage.getItem("checklist-premier-post:u1")).toBeTruthy();
  });

  it("30/11 : la niche n'est jamais nommée (elle peut changer au dernier moment), ni dans la question ni sur l'écran rouge", async () => {
    rendre();
    expect(await screen.findByText(TITRE)).toBeInTheDocument();
    expect(screen.getByText(`4. ${QUESTIONS[3]}`)).toBeInTheDocument();
    for (const q of QUESTIONS.slice(0, 3)) repondre(q, "Yes");
    repondre(QUESTIONS[3], "No");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByText("Comment on at least 3 posts in the niche you're going to post in")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/post in \(/);
  });

  it("déjà passée sur ce navigateur, installation finie : rien", async () => {
    window.localStorage.setItem("checklist-premier-post:u1", "2026-10-26T08:00:00Z");
    rendre();
    await pasDePopup();
    expect(screen.queryByTestId("avant-premier-post")).toBeNull();
  });

  it("04/12 : installation pas finie : « Before starting » avec les follows qui manquent, puis la checklist", async () => {
    lireMonWarmup.mockResolvedValue({ ...PRET, pret: false, abonnements: 2 });
    rendre();
    const avert = await screen.findByTestId("avant-premier-post");
    expect(avert.textContent).toContain("Before starting");
    expect(avert.textContent).toContain(
      "You have not finished yet: you need to follow 3 more people, then scroll and repost for just 5 minutes before posting.",
    );
    expect(screen.queryByText(TITRE)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Got it, continue" }));
    expect(await screen.findByText(TITRE)).toBeInTheDocument();
  });

  it("04/12 : l'avertissement revient même si la checklist a déjà été remplie ; jamais pour qui a déjà publié", async () => {
    window.localStorage.setItem("checklist-premier-post:u1", "2026-10-26T08:00:00Z");
    lireMonWarmup.mockResolvedValue({ ...PRET, pret: false, warmup_started_at: null, abonnements: null, existe: null });
    const a = rendre();
    expect((await screen.findByTestId("avant-premier-post")).textContent).toContain(
      "You have not finished yet: scroll and repost for just 5 minutes before posting.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Got it, continue" }));
    await waitFor(() => expect(screen.queryByTestId("avant-premier-post")).toBeNull());
    expect(screen.queryByText(TITRE)).toBeNull();
    a.unmount();
    aDejaPublie.mockResolvedValue(true);
    rendre();
    await pasDePopup();
    expect(screen.queryByTestId("avant-premier-post")).toBeNull();
  });
});
