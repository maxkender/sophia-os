import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/onboarding/maNiche", () => ({ useNicheComptePrincipal: () => null }));
vi.mock("@/features/moteur/api", () => ({ enregistrerIdentiteRuul: vi.fn(), invoke: vi.fn() }));
vi.mock("@/features/onboarding/cinqEtapesApi", () => ({ lireMesDeclarations: vi.fn().mockResolvedValue([]) }));
vi.mock("@/features/regles/api", () => ({ useRegles: () => ({ slack: null }) }));
vi.mock("@/features/onboarding/BoutonDeclarer", () => ({ BoutonDeclarer: ({ libelle }: { libelle: string }) => <button type="button">{libelle}</button> }));

import i18n from "@/locales";
import { commentCaMarche } from "@/features/parrainageEmail/BlocParrainer";
import { ecransPour } from "@/features/onboarding/contenu";
import { BoutonRenvoiMellow, VueGetPaidMellow } from "./BlocGetPaidMellow";
import { VueChecklistMellow } from "./ChecklistMellow";
import { PaiementsMellow } from "./PaiementsMellow";
import {
  checklistMellowFinie,
  emailRefuseParMellow,
  estInfoMellow,
  etatMellow,
  lienMellowDuTexte,
  etapeMellowBloquee,
  etapesMellowFaites,
  etatBlocMellow,
  lienInscriptionMellow,
  type MonMellow,
  numeroFiscal,
  type SuiviMellow,
  type TextesMellowSetup,
} from "./setup";

const UUID = "00000000-0000-4000-8000-000000000001";
const suivi: SuiviMellow = {
  email: "alex@example.com", freelancer_uuid: UUID, invite_at: "2026-12-03T10:00:00Z",
  inscrit: false, profil_complet: false, pret: false, pret_at: null,
};
const base: MonMellow = { canal: "mellow", ancienRuul: false, email: "alex@example.com", suivi, companyId: "42", pays: "HU" };

const INTERDITS = /\b(bot|AI|automat\w*)\b/i;

function avec(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage("en");
});

describe("03/12 : Mellow, données", () => {
  it("le lien d'inscription : l'invitation quand on a la société et le posteur, sinon my.mellow.io", () => {
    // 04/12 : plus de lien d'invitation (« User … was not found » chez Mellow) : toujours la page de Mellow.
    expect(lienInscriptionMellow("42", UUID)).toBe("https://my.mellow.io");
    expect(lienInscriptionMellow(null, UUID)).toBe("https://my.mellow.io");
    expect(lienInscriptionMellow("42", null)).toBe("https://my.mellow.io");
  });

  it("les étapes : une étape plus loin coche les précédentes", () => {
    expect(etapesMellowFaites(null)).toEqual({ invitation: false, profil: false, carte: false });
    expect(etapesMellowFaites({ ...suivi, profil_complet: true })).toEqual({ invitation: true, profil: true, carte: false });
    expect(etapesMellowFaites({ ...suivi, pret: true })).toEqual({ invitation: true, profil: true, carte: true });
    expect(etapeMellowBloquee({ ...suivi, inscrit: true })).toBe("profil");
    expect(etapeMellowBloquee({ ...suivi, pret: true })).toBeNull();
  });

  it("le bloc : rien hors Mellow, les étapes, puis « prêt » 3 jours", () => {
    const now = Date.parse("2026-12-10T12:00:00Z");
    expect(etatBlocMellow({ ...base, canal: "ruul" }, now)).toBe("rien");
    expect(etatBlocMellow({ ...base, suivi: null }, now)).toBe("etapes");
    expect(etatBlocMellow({ ...base, suivi: { ...suivi, pret: true, pret_at: "2026-12-09T12:00:00Z" } }, now)).toBe("pret");
    expect(etatBlocMellow({ ...base, suivi: { ...suivi, pret: true, pret_at: "2026-12-01T12:00:00Z" } }, now)).toBe("rien");
  });

  it("le numéro fiscal du pays, et les adresses refusées par Mellow", () => {
    expect(numeroFiscal("hu")).toContain("adóazonosító jel");
    expect(numeroFiscal("FR")).toContain("13 digits");
    expect(numeroFiscal("US")).toBeNull();
    expect(numeroFiscal(null)).toBeNull();
    expect(emailRefuseParMellow("alex+tiktok@example.com")).toBe(true);
    expect(emailRefuseParMellow("alex-b@example.com")).toBe(true);
    expect(emailRefuseParMellow("alex.b@my-domain.com")).toBe(false);
    // 04/12 : Outlook / Hotmail / Live / MSN, toute extension ; jamais un domaine qui contient seulement le mot.
    for (const e of ["alex@outlook.com", "alex@hotmail.fr", "alex@live.co.uk", "alex@msn.com", "Alex@Outlook.com.br"]) {
      expect(emailRefuseParMellow(e)).toBe(true);
    }
    for (const e of ["alex@olive.com", "alex@delivery.com", "alex@gmail.com", "outlook@gmail.com"]) {
      expect(emailRefuseParMellow(e)).toBe(false);
    }
  });
});

describe("03/12 : Mellow, le bloc « Get paid »", () => {
  it("3 étapes, le lien de l'invitation, la ligne fiscale du pays, le Help prérempli", () => {
    avec(<VueGetPaidMellow m={base} />);
    expect(screen.getByText("To get paid every Monday, set up Mellow (once, about 10 minutes):")).toBeTruthy();
    expect(screen.getByText(/sent to alex@example.com/)).toBeTruthy();
    expect(screen.getByTestId("mellow-etape-invitation").getAttribute("data-fait")).toBe("false");
    expect(screen.getByTestId("ouvrir-mellow").getAttribute("href")).toBe("https://my.mellow.io");
    expect(screen.getByTestId("mellow-fiscal").textContent).toContain("Hungary");
    expect(screen.getByTestId("probleme-mellow").getAttribute("href")).toBe("/createur/help?mellow=invitation");
    expect(screen.getByText(/paid every Monday through Mellow/)).toBeTruthy();
    expect(screen.queryByTestId("mellow-excuse")).toBeNull();
    // 10/12 (Max) : un nouveau posteur : une seule consigne de contact (Help), rien sur des semaines « déjà faites ».
    expect(screen.queryByTestId("mellow-support")).toBeNull();
    expect(document.body.textContent).not.toMatch(/already done|support@mellow\.io/);
    // Hongrie : l'adóazonosító jel, jamais « pas besoin d'être indépendant ».
    expect(screen.getByTestId("mellow-demande").textContent).toContain("adóazonosító jel");
    expect(screen.getByTestId("mellow-demande").textContent).not.toMatch(/self-employed|company/);
    expect(screen.getByTestId("renvoyer-invitation-mellow").textContent).toBe("Resend my Mellow invitation");
    expect(document.body.textContent).not.toMatch(/Ruul/);
    expect(document.body.textContent?.match(INTERDITS)?.[0]).toBeUndefined();
  });

  it("un ancien posteur Ruul : la ligne d'excuse, une seule fois", () => {
    avec(<VueGetPaidMellow m={{ ...base, ancienRuul: true }} />);
    expect(screen.getAllByText(/serious problem with our payment contractor/)).toHaveLength(1);
    expect(screen.getByTestId("mellow-excuse").textContent).toMatch(/kept and paid on Mellow\./);
    expect(screen.getByTestId("mellow-excuse").textContent).not.toMatch(/performance/i);
    // Les anciens gardent leurs lignes (support Mellow, semaines déjà faites), sans la ligne des nouveaux.
    expect(screen.getByTestId("mellow-support").textContent).toContain("support@mellow.io");
    expect(screen.queryByTestId("mellow-demande")).toBeNull();
  });

  it("10/12 : un nouveau hors de Hongrie : numéro fiscal, pas besoin d'être indépendant, Visa / Mastercard", () => {
    avec(<VueGetPaidMellow m={{ ...base, pays: "RO" }} />);
    const t = screen.getByTestId("mellow-demande").textContent ?? "";
    expect(t).toMatch(/national ID number/);
    expect(t).toMatch(/don't need to be self-employed or to have a company/);
    expect(t).toMatch(/Visa or Mastercard/);
  });

  it("10/12 : « Resend my Mellow invitation » : un clic, la réponse, puis le bouton reste grisé", async () => {
    const renvoyer = vi.fn().mockResolvedValue({ etat: "renvoye", email: "alex@example.com" });
    avec(<BoutonRenvoiMellow renvoyer={renvoyer} />);
    fireEvent.click(screen.getByTestId("renvoyer-invitation-mellow"));
    await waitFor(() => expect(screen.getByTestId("renvoi-mellow-resultat").textContent).toContain("alex@example.com"));
    expect(renvoyer).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("renvoi-mellow-resultat").getAttribute("data-etat")).toBe("renvoye");
    expect((screen.getByTestId("renvoyer-invitation-mellow") as HTMLButtonElement).disabled).toBe(true);
    expect(document.body.textContent?.match(INTERDITS)?.[0]).toBeUndefined();
  });

  it("10/12 : renvoi déjà fait il y a moins d'une heure, ou impossible : la phrase (Help), jamais d'erreur brute", async () => {
    const { unmount } = avec(<BoutonRenvoiMellow renvoyer={vi.fn().mockResolvedValue({ etat: "attendre", email: null })} />);
    fireEvent.click(screen.getByTestId("renvoyer-invitation-mellow"));
    await waitFor(() => expect(screen.getByTestId("renvoi-mellow-resultat").textContent).toMatch(/less than an hour ago/));
    unmount();
    avec(<BoutonRenvoiMellow renvoyer={vi.fn().mockResolvedValue({ etat: "equipe", email: null })} />);
    fireEvent.click(screen.getByTestId("renvoyer-invitation-mellow"));
    await waitFor(() => expect(screen.getByTestId("renvoi-mellow-resultat").textContent).toMatch(/Click Help/));
  });

  it("03/12 : traduit par le serveur (langue du posteur) : ses textes, {email} et la ligne fiscale traduite", () => {
    const hu: TextesMellowSetup = {
      excuse: "Ruul helyett Mellow.", titre: "A fizetéshez állítsd be a Mellow-t:", invitation: "Nyisd meg a Mellow meghívóját ({email}).",
      invitationSansEmail: "Nyisd meg a Mellow meghívóját.", pasDEmail: "Nincs email? my.mellow.io", profil: "Töltsd ki a profilodat.",
      fiscalPays: "Adószámod: {ligne}.", carte: "Add hozzá a Visa vagy Mastercard kártyádat.", paie: "Minden hétfőn fizetünk a Mellow-n keresztül.",
      limite: "Semmi sem vész el.", support: "Mellow-problémák: support@mellow.io.", probleme: "Problémám van a Mellow-val", ouvrir: "Mellow megnyitása", pret: "✅ Kész.",
      fiscal: "Magyarország: adóazonosító jel (10 számjegy)",
    };
    avec(<VueGetPaidMellow m={base} textes={hu} />);
    expect(screen.getByText("A fizetéshez állítsd be a Mellow-t:")).toBeTruthy();
    expect(screen.getByText("Nyisd meg a Mellow meghívóját (alex@example.com).")).toBeTruthy();
    expect(screen.getByTestId("mellow-fiscal").textContent).toBe("Adószámod: Magyarország: adóazonosító jel (10 számjegy).");
    expect(screen.getByTestId("ouvrir-mellow").textContent).toBe("Mellow megnyitása");
    expect(document.body.textContent).not.toMatch(/To get paid|\{email\}|\{ligne\}/);
  });

  it("prêt : « You're all set »", () => {
    const now = Date.parse("2026-12-10T12:00:00Z");
    avec(<VueGetPaidMellow m={{ ...base, suivi: { ...suivi, pret: true, pret_at: "2026-12-09T12:00:00Z" } }} maintenant={now} />);
    expect(screen.getByTestId("bloc-get-paid-mellow-pret").textContent).toContain("paid every Monday through Mellow");
  });
});

describe("03/12 : Mellow, la checklist et la page Payments", () => {
  const o = {
    ruul: false, cohorte_lundi: "2026-12-07", prenom_legal: "Alex", nom_legal: "Doe", ruul_email: "alex@example.com",
    email_candidature: "alex@example.com", handle: "alex.x1", tiktok: true, warmup_lance: true, abonnements: 5,
    pret_warmup: false, slack: false, ruul_statut: null, ruul_invite: false, ruul_pret: false,
  };

  it("l'étape de paie suit Mellow ; finie quand Mellow est prêt (Slack recommandé)", () => {
    expect(etatMellow(null)).toBe("attente");
    expect(etatMellow(base)).toBe("invite");
    expect(checklistMellowFinie(o, base)).toBe(false);
    expect(checklistMellowFinie(o, { ...base, suivi: { ...suivi, pret: true } })).toBe(true);
    avec(<VueChecklistMellow o={o} m={base} />);
    expect(screen.getByTestId("checklist-mellow")).toBeTruthy();
    expect(screen.getByText("Finish your Mellow account")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Ruul|Upwork/);
  });

  it("la page Payments : chaque lundi, sans frais, les problèmes fréquents", () => {
    avec(<PaiementsMellow m={base} debutLe={null} slack={null} />);
    expect(screen.getByText(/Every Monday, we pay your validated week/)).toBeTruthy();
    expect(screen.getByText(/Mellow refuses it/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Ruul|50 €/);
    expect(document.body.textContent?.match(INTERDITS)?.[0]).toBeUndefined();
  });
});

describe("03/12 : Mellow, onboarding, pop-up et parrainage", () => {
  it("la cohorte du site payée par Mellow : écrans Mellow, jamais Ruul ni le minimum de 50 €", () => {
    const ecrans = ecransPour({ cohorteRuul: true, emailRuul: "alex@example.com", paie: "mellow", premierPaiement: "Monday 14 December" });
    const texte = JSON.stringify(ecrans.filter((e) => e.cle === "compte" || e.cle === "paiements"));
    expect(texte).toContain("Mellow");
    expect(texte).toContain("alex@example.com");
    expect(texte).not.toMatch(/Ruul|50 €/);
    expect(texte).not.toMatch(INTERDITS);
    // Les US (Ruul) : inchangé.
    const ruul = JSON.stringify(ecransPour({ cohorteRuul: true, emailRuul: "alex@example.com", paie: "ruul" }));
    expect(ruul).toContain("Ruul");
    expect(ruul).not.toContain("Mellow");
  });

  it("la pop-up : une relance qui cite my.mellow.io ouvre le lien du message", () => {
    const texte = "Finish your setup: https://my.mellow.io/registration/invite?hashtoken=x";
    expect(estInfoMellow(texte)).toBe(true);
    expect(estInfoMellow("https://app.ruul.io")).toBe(false);
    expect(lienMellowDuTexte(texte)).toBe("https://my.mellow.io/registration/invite?hashtoken=x");
    expect(lienMellowDuTexte("my.mellow.io")).toBe("https://my.mellow.io");
  });

  it("le parrainage : le bonus part avec le paiement Mellow du lundi", () => {
    const lignes = commentCaMarche(false, true);
    expect(lignes.some((l) => l.includes("Mellow payment"))).toBe(true);
    expect(lignes.join(" ")).not.toMatch(/Upwork|Ruul/);
  });
});
