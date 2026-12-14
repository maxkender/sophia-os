/** 08/12 (Max) : la première semaine d'un posteur Mellow : une étape à la fois, et sa paie en une phrase. */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const reglage = vi.hoisted(() => ({ videos: null as unknown }));

vi.mock("@/features/moteur/api", () => ({ enregistrerIdentiteRuul: vi.fn(), invoke: vi.fn(), demarrerWarmup: vi.fn() }));
vi.mock("@/features/onboarding/cinqEtapesApi", () => ({ lireMesDeclarations: vi.fn().mockResolvedValue([]) }));
vi.mock("@/features/regles/api", () => ({ useRegles: () => ({ slack: "https://join.slack.com/t/x" }) }));
vi.mock("@/features/onboarding/BoutonDeclarer", () => ({
  BoutonDeclarer: ({ libelle, etape }: { libelle: string; etape: string }) => (
    <button type="button" data-testid={`declarer-${etape}`}>{libelle}</button>
  ),
}));
vi.mock("@/lib/supabase/client", () => {
  const requete = {
    select: () => requete,
    eq: () => requete,
    maybeSingle: async () => ({ data: reglage.videos ? { valeur: reglage.videos } : null, error: null }),
  };
  return { supabase: { from: () => requete, rpc: async () => ({ data: null, error: null }) } };
});

import i18n from "@/locales";
import type { MonCompte } from "@/features/moteur/api";
import type { MonOnboardingRuul } from "@/features/ruul/api";

import { VuePhrasePaie } from "./PhrasePaieMellow";
import { calculerPhrasePaie, montantLocal } from "./phrasePaie";
import { ProchaineEtapeMellow } from "./ProchaineEtapeMellow";
import { etapeCouranteMellow, etapesParcoursMellow, modeAccueilMellow, videoEtape } from "./prochaineEtape";
import type { MonMellow, SuiviMellow } from "./setup";

const INTERDITS = /\b(bot|AI|automat\w*)\b/i;

const o0: MonOnboardingRuul = {
  ruul: false,
  cohorte_lundi: "2026-12-14",
  prenom_legal: null,
  nom_legal: null,
  ruul_email: null,
  email_candidature: "alex@example.com",
  handle: "alex.studio12",
  tiktok: false,
  warmup_lance: false,
  abonnements: 0,
  pret_warmup: false,
  slack: false,
  ruul_statut: null,
  ruul_invite: false,
  ruul_pret: false,
};
const suivi: SuiviMellow = { email: "alex@example.com", freelancer_uuid: null, invite_at: "2026-12-08T10:00:00Z", inscrit: false, profil_complet: false, pret: false, pret_at: null };
const m: MonMellow = { canal: "mellow", ancienRuul: false, email: "alex@example.com", suivi, companyId: null, pays: "HU" };
const nommee = { ...o0, prenom_legal: "Alex", nom_legal: "Kovacs" };
const compte = {
  id: "c1", type_compte: "perso", persona_nom: null, persona_bio: null, handle_tiktok: "alex.studio12", handle_instagram: null,
  videos_uniquement: false, avatar_url: null, langue: "hu", pays: "HU", warmup_started_at: null, warmup_ends_at: null,
} as MonCompte;

function avec(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  reglage.videos = null;
  await i18n.changeLanguage("en");
});

describe("les étapes, dans l'ordre", () => {
  it("nom légal → TikTok → warm-up → Mellow → premiers posts ; Slack n'en est pas une", () => {
    const f = (o: MonOnboardingRuul, mm: MonMellow | null, fini = false) => etapeCouranteMellow(etapesParcoursMellow(o, mm, fini));
    expect(f(o0, m)).toBe("identite");
    expect(f(nommee, m)).toBe("tiktok");
    expect(f({ ...nommee, tiktok: true }, m)).toBe("warmup");
    expect(f({ ...nommee, tiktok: true, warmup_lance: true, abonnements: 3 }, m)).toBe("warmup");
    const pret = { ...nommee, tiktok: true, warmup_lance: true, abonnements: 5 };
    expect(f(pret, m)).toBe("mellow");
    const mPret = { ...m, suivi: { ...suivi, pret: true } };
    expect(f(pret, mPret)).toBe("post");
    expect(f(pret, mPret, true)).toBeNull();
    // Slack pas rejoint : ne bloque rien.
    expect(f({ ...pret, slack: false }, mPret, true)).toBeNull();
  });

  it("le mode de l'accueil : rien ne change hors Mellow ; la carte seule avant les premiers posts", () => {
    expect(modeAccueilMellow(false, o0, m, false)).toBe("autre");
    expect(modeAccueilMellow(false, undefined, null, false)).toBe("autre");
    expect(modeAccueilMellow(true, undefined, m, false)).toBe("chargement");
    expect(modeAccueilMellow(true, undefined, m, false, true)).toBe("fini");
    expect(modeAccueilMellow(true, o0, m, false)).toBe("debut");
    // Déjà en posts, son nom légal manque : la carte, le reste de la page comme avant.
    expect(modeAccueilMellow(true, o0, m, true)).toBe("posts");
    const tout = { ...nommee, tiktok: true, warmup_lance: true, abonnements: 5 };
    expect(modeAccueilMellow(true, tout, { ...m, suivi: { ...suivi, pret: true } }, true)).toBe("fini");
  });

  it("la vidéo d'une étape : seulement une URL https du réglage", () => {
    expect(videoEtape(null, "tiktok")).toBeNull();
    expect(videoEtape({ tiktok: "https://cdn.example.com/t.mp4" }, "tiktok")).toBe("https://cdn.example.com/t.mp4");
    expect(videoEtape({ tiktok: { video: "https://cdn.example.com/t.mp4" } }, "tiktok")).toBe("https://cdn.example.com/t.mp4");
    expect(videoEtape({ tiktok: "javascript:alert(1)" }, "tiktok")).toBeNull();
    expect(videoEtape({ warmup: "https://cdn.example.com/w.mp4" }, "tiktok")).toBeNull();
  });
});

describe("la carte « Your next step »", () => {
  it("étape 1 : le nom légal, son formulaire, « Step 1 of 5 », Slack en ligne facultative", async () => {
    avec(<ProchaineEtapeMellow o={o0} m={m} compte={compte} warmupFini={false} premiersPostsLe={null} />);
    const carte = screen.getByTestId("prochaine-etape-mellow");
    expect(carte.getAttribute("data-etape")).toBe("identite");
    expect(within(carte).getByText("Step 1 of 5")).toBeTruthy();
    expect(within(carte).getByRole("heading", { name: "Write your legal name" })).toBeTruthy();
    expect(within(carte).getByLabelText("First name")).toBeTruthy();
    expect(within(carte).getByTestId("slack-facultatif").textContent).toContain("Optional: join our Slack");
    expect(within(carte).queryByTestId("etapes-faites")).toBeNull();
    // Une seule étape : rien des suivantes.
    expect(carte.textContent).not.toContain("TikTok");
    expect(carte.textContent).not.toContain("Mellow");
    expect(screen.queryByTestId("etape-video")).toBeNull();
    expect(carte.textContent?.match(INTERDITS)?.[0]).toBeUndefined();
  });

  it("étape 2 : le @ exact en grand, un seul bouton, l'étape 1 repliée en ✓ (sans compte : « I created it »)", () => {
    avec(<ProchaineEtapeMellow o={nommee} m={m} compte={null} warmupFini={false} premiersPostsLe={null} />);
    expect(screen.getByText("Step 2 of 5")).toBeTruthy();
    expect(screen.getByTestId("handle-exact").textContent).toBe("@alex.studio12");
    expect(screen.getByTestId("declarer-tiktok").textContent).toBe("I created it");
    const faites = screen.getByTestId("etapes-faites");
    expect(faites.textContent).toContain("1 step done");
    expect(faites.textContent).toContain("Your legal name");
    expect(faites.hasAttribute("open")).toBe(false);
  });

  it("10/12 : étape 2 : la photo (téléchargeable), le nom, le @ et la bio (copiables) en haut, Start warmup juste dessous", async () => {
    const ecrire = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText: ecrire }, configurable: true });
    const complet = { ...compte, persona_nom: "Sample Persona", persona_bio: "study tips & notes", avatar_url: "https://cdn.example.com/a.jpg" };
    avec(<ProchaineEtapeMellow o={nommee} m={m} compte={complet} warmupFini={false} premiersPostsLe={null} />);
    const carte = screen.getByTestId("prochaine-etape-mellow");
    const bloc = within(carte).getByTestId("identite-a-copier");
    expect(within(bloc).getByTestId("identite-photo").querySelector("img")?.getAttribute("src")).toBe("https://cdn.example.com/a.jpg");
    expect(within(bloc).getByRole("button", { name: /Download photo/ })).toBeTruthy();
    expect(within(bloc).getByTestId("identite-nom").textContent).toContain("Sample Persona");
    expect(within(bloc).getByTestId("identite-pseudo").textContent).toContain("@alex.studio12");
    expect(within(bloc).getByTestId("identite-bio").textContent).toContain("study tips & notes");
    // « Start warmup » juste sous le bloc ; plus de « I created it ».
    const start = within(carte).getByTestId("start-warmup-handle");
    expect(bloc.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(carte).queryByTestId("declarer-tiktok")).toBeNull();
    expect(within(carte).getByTestId("consigne-warmup").textContent).toBe(
      "Follow 5 accounts once, then use TikTok for a few minutes a day (watch, like). Don't post anything before Monday.",
    );
    // Un clic copie, « Copied » s'affiche.
    fireEvent.click(within(bloc).getByRole("button", { name: "Copy · Bio" }));
    expect(ecrire).toHaveBeenCalledWith("study tips & notes");
    expect(await within(bloc).findByText("Copied")).toBeTruthy();
    fireEvent.click(within(bloc).getByRole("button", { name: "Copy · Username" }));
    expect(ecrire).toHaveBeenLastCalledWith("alex.studio12");
    expect(carte.textContent?.match(INTERDITS)?.[0]).toBeUndefined();
  });

  it("étape 3 : Start warmup avec la confirmation du @ (Mellow), la consigne unique, puis « follow 5 accounts »", () => {
    const { unmount } = avec(<ProchaineEtapeMellow o={{ ...nommee, tiktok: true }} m={m} compte={compte} warmupFini={false} premiersPostsLe={null} niche="study tips" />);
    expect(screen.getByText("Step 3 of 5")).toBeTruthy();
    expect(screen.getByTestId("start-warmup-handle")).toBeTruthy();
    expect(screen.getByTestId("consigne-warmup").textContent).toContain("Follow 5 accounts once");
    unmount();
    avec(<ProchaineEtapeMellow o={{ ...nommee, tiktok: true, warmup_lance: true, abonnements: 2 }} m={m} compte={compte} warmupFini={false} premiersPostsLe={null} />);
    expect(screen.getByRole("heading", { name: "Follow 5 accounts" })).toBeTruthy();
    expect(screen.getByText("You follow 2 of 5 accounts for now.")).toBeTruthy();
    expect(screen.getByText(/Don't post anything before Monday/)).toBeTruthy();
    // La photo, le nom et la bio restent à portée, repliés.
    expect(screen.getByTestId("identite-tiktok-repliee").hasAttribute("open")).toBe(false);
  });

  it("étape 4 : Mellow, invitation partie : Open Mellow, la ligne fiscale du pays ; en attente : rien à faire", () => {
    const etape4 = { ...nommee, tiktok: true, warmup_lance: true, abonnements: 5 };
    const { unmount } = avec(<ProchaineEtapeMellow o={etape4} m={m} compte={compte} warmupFini={false} premiersPostsLe={null} />);
    expect(screen.getByText("Step 4 of 5")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Create your Mellow account" })).toBeTruthy();
    expect(screen.getByTestId("ouvrir-mellow").getAttribute("href")).toBe("https://my.mellow.io");
    expect(screen.getByTestId("mellow-fiscal").textContent).toContain("Hungary");
    unmount();
    avec(<ProchaineEtapeMellow o={etape4} m={{ ...m, suivi: null }} compte={compte} warmupFini={false} premiersPostsLe={null} />);
    expect(screen.getByRole("heading", { name: "Mellow: your invitation is coming" })).toBeTruthy();
    expect(screen.queryByTestId("ouvrir-mellow")).toBeNull();
  });

  it("étape 5 : le jour des premiers posts ; tout fait : plus de carte", () => {
    const tout = { ...nommee, tiktok: true, warmup_lance: true, abonnements: 5, slack: true };
    const mPret = { ...m, suivi: { ...suivi, pret: true } };
    const { unmount } = avec(<ProchaineEtapeMellow o={tout} m={mPret} compte={compte} warmupFini={false} premiersPostsLe="2026-12-14" />);
    expect(screen.getByText("Step 5 of 5")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Your first posts: Monday 14 December" })).toBeTruthy();
    expect(screen.getByTestId("etapes-faites").textContent).toContain("4 steps done");
    // Slack déjà rejoint : plus de ligne.
    expect(screen.queryByTestId("slack-facultatif")).toBeNull();
    unmount();
    avec(<ProchaineEtapeMellow o={tout} m={mPret} compte={compte} warmupFini premiersPostsLe="2026-12-14" />);
    expect(screen.queryByTestId("prochaine-etape-mellow")).toBeNull();
  });

  it("une vidéo pour l'étape quand le réglage en donne une", async () => {
    reglage.videos = { identite: { video: "https://cdn.example.com/nom.mp4" } };
    avec(<ProchaineEtapeMellow o={o0} m={m} compte={compte} warmupFini={false} premiersPostsLe={null} />);
    expect((await screen.findByTestId("etape-video")).getAttribute("src")).toBe("https://cdn.example.com/nom.mp4");
  });
});

describe("la paie en une phrase", () => {
  const un = [{ type_compte: "perso", posts_par_jour: 2 }];

  it("le montant : tarif × comptes perso ; les posts : la somme de leurs posts_par_jour", () => {
    expect(calculerPhrasePaie({ tarif: 10, comptes: un, pays: "HU" })).toEqual({ montant: 10, postsParJour: 2, local: { montant: 3300, devise: "HUF" } });
    const deux = [...un, { type_compte: "perso", posts_par_jour: 2 }, { type_compte: "cm", posts_par_jour: 3 }];
    expect(calculerPhrasePaie({ tarif: 7, comptes: deux, pays: "RS" })).toEqual({ montant: 14, postsParJour: 4, local: { montant: 1400, devise: "RSD" } });
  });

  it("une valeur manquante : la phrase sans elle, jamais un chiffre faux", () => {
    expect(calculerPhrasePaie({ tarif: null, comptes: un, pays: "HU" })).toEqual({ montant: null, postsParJour: 2, local: null });
    expect(calculerPhrasePaie({ tarif: 10, comptes: null, pays: "HU" })).toEqual({ montant: null, postsParJour: null, local: null });
    expect(calculerPhrasePaie({ tarif: 10, comptes: [{ type_compte: "perso", posts_par_jour: null }], pays: null }).postsParJour).toBeNull();
    expect(calculerPhrasePaie({ tarif: 10, comptes: [{ type_compte: "perso", posts_par_jour: 1, videos_uniquement: true }], pays: "HU" }).postsParJour).toBeNull();
    // Pays inconnu, au dollar, ou monnaie hors table : pas de montant local.
    expect(montantLocal(10, null)).toBeNull();
    expect(montantLocal(10, "US")).toBeNull();
    expect(montantLocal(7, "TR")).toBeNull();
    expect(montantLocal(10, "IT")).toEqual({ montant: 9, devise: "EUR" });
    expect(montantLocal(7, "BA")).toEqual({ montant: 12, devise: "BAM" });
    expect(montantLocal(7, "ME")).toEqual({ montant: 6, devise: "EUR" });
  });

  it("la phrase affichée", () => {
    const { unmount } = avec(<VuePhrasePaie donnees={{ tarif: 10, comptes: un, pays: "HU" }} />);
    expect(screen.getByTestId("phrase-paie-mellow").textContent).toBe(
      "You earn $10 a week (≈ 3,300 HUF) when you post 2 slideshows a day. Paid every Monday on Mellow, for the week before.",
    );
    unmount();
    const r2 = avec(<VuePhrasePaie donnees={{ tarif: 10, comptes: [{ type_compte: "perso", posts_par_jour: 1 }], pays: "US" }} />);
    expect(screen.getByTestId("phrase-paie-mellow").textContent).toBe(
      "You earn $10 a week when you post 1 slideshow a day. Paid every Monday on Mellow, for the week before.",
    );
    r2.unmount();
    avec(<VuePhrasePaie donnees={{ tarif: null, comptes: null, pays: null }} />);
    expect(screen.getByTestId("phrase-paie-mellow").textContent).toBe("Paid every Monday on Mellow, for the week before.");
    expect(document.body.textContent?.match(INTERDITS)?.[0]).toBeUndefined();
  });
});
