import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AVANT_9_DECEMBRE, BlocParrainer, commentCaMarche, LIEN_OBLIGATOIRE, type PropsUpwork } from "./BlocParrainer";

describe("9/11 : Refer a friend", () => {
  it("« How it works » toujours visible, même sans ami invité", () => {
    render(<BlocParrainer pays={[]} filleuls={[]} ceMois={0} envoyer={async () => ({ attente: false })} />);
    const bloc = screen.getByTestId("parrainer-comment");
    expect(bloc).toHaveTextContent("How it works");
    for (const l of commentCaMarche(false)) expect(bloc).toHaveTextContent(l);
    expect(bloc).toHaveTextContent("invited → applied → accepted → started → bonus paid");
    expect(screen.queryByText(/12 posts/)).toBeNull();
  });

  it("le statut de chaque ami : invited, applied, accepted, started, bonus paid", () => {
    const filleuls = (["envoye", "postule", "accepte", "actif", "bonus_paye"] as const).map((statut, i) => ({
      id: String(i), prenom: `Ami${i}`, pays: "Greece", statut, cree_at: "",
    }));
    render(<BlocParrainer pays={[]} filleuls={filleuls} ceMois={5} envoyer={async () => ({ attente: false })} />);
    const liste = screen.getByTestId("mes-filleuls");
    for (const t of ["Invited", "Applied", "Accepted", "Started", "Bonus paid"]) expect(liste).toHaveTextContent(t);
  });
});

describe("1130 : Refer a friend, l'ami a-t-il Upwork ?", () => {
  const paysEmail = [{ code: "DE", nom: "Germany", ouvert: true }];
  const upwork = (envoyer: PropsUpwork["envoyer"]): PropsUpwork => ({
    pays: [
      { code: "TR", nom: "Turkey", ouvert: true, attente: false, langue: "tr" },
      { code: "BR", nom: "Brazil", ouvert: false, attente: true, langue: "pt-BR" },
    ],
    filleuls: [{ id: "1", prenom: "Zelia", pays: "Turkey", statut: "invite", raison: null }],
    ceMois: 1, maxMois: 10, bonus: 10, envoyer,
  });

  it("sans option Upwork : le formulaire email d'avant, sans question", () => {
    render(<BlocParrainer pays={paysEmail} filleuls={[]} ceMois={0} envoyer={async () => ({ attente: false })} />);
    expect(screen.queryByTestId("parrainer-a-upwork")).toBeNull();
    expect(screen.getByText("Friend's email")).toBeInTheDocument();
  });

  it("avec option : on demande d'abord, « No » ouvre le flux email existant", async () => {
    const email = vi.fn(async () => ({ attente: false }));
    render(<BlocParrainer pays={paysEmail} filleuls={[]} ceMois={0} envoyer={email} upwork={upwork(vi.fn())} />);
    expect(screen.getByText("Does your friend have Upwork?")).toBeInTheDocument();
    expect(screen.queryByText("Send the invitation")).toBeNull();
    fireEvent.click(screen.getByLabelText("No"));
    expect(screen.getByText(/paid through Mellow/)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("name@email.com"), { target: { value: "orvan@example.test" } });
    fireEvent.change(screen.getByPlaceholderText("Maria"), { target: { value: "Orvan" } });
    fireEvent.change(screen.getByLabelText("Country"), { target: { value: "DE" } });
    fireEvent.click(screen.getByLabelText(/agreed to receive an email/));
    fireEvent.click(screen.getByRole("button", { name: "Send the invitation" }));
    await waitFor(() => expect(email).toHaveBeenCalledWith({ email: "orvan@example.test", prenom: "Orvan", pays: "DE" }));
  });

  it("« Yes » : lien obligatoire et vérifié, email facultatif, liste des amis Upwork", async () => {
    const envoyer = vi.fn(async () => ({ attente: false }));
    render(<BlocParrainer pays={paysEmail} filleuls={[]} ceMois={0} envoyer={vi.fn()} upwork={upwork(envoyer)} />);
    fireEvent.click(screen.getByLabelText("Yes, they have Upwork"));
    expect(screen.getByTestId("mes-filleuls-upwork")).toHaveTextContent("Invited on Upwork");
    const bouton = screen.getByRole("button", { name: "Refer on Upwork" });
    fireEvent.change(screen.getByPlaceholderText("Maria"), { target: { value: "Zelia" } });
    fireEvent.change(screen.getByLabelText("Country (Upwork)"), { target: { value: "TR" } });
    expect(bouton).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText(/upwork.com\/freelancers/), { target: { value: "https://example.com/me" } });
    expect(screen.getByText(LIEN_OBLIGATOIRE)).toBeInTheDocument();
    expect(bouton).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText(/upwork.com\/freelancers/), { target: { value: "https://www.upwork.com/freelancers/~01aaaaaaaaaaaaaaaa" } });
    expect(bouton).not.toBeDisabled();
    // Avec un email : l'accord devient obligatoire.
    fireEvent.change(screen.getByPlaceholderText("name@email.com"), { target: { value: "zelia@example.test" } });
    expect(bouton).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/agreed to receive an email/));
    fireEvent.click(bouton);
    await waitFor(() => expect(envoyer).toHaveBeenCalledWith({
      lien: "https://www.upwork.com/freelancers/~01aaaaaaaaaaaaaaaa", email: "zelia@example.test", prenom: "Zelia", pays: "TR", langue: "tr", accord: true,
    }));
    expect(await screen.findByTestId("parrainer-upwork-ok")).toHaveTextContent("Upwork messages and their inbox");
  });

  it("aucun mot interdit dans les textes Upwork du posteur", () => {
    render(<BlocParrainer pays={paysEmail} filleuls={[]} ceMois={0} envoyer={vi.fn()} upwork={upwork(vi.fn())} />);
    fireEvent.click(screen.getByLabelText("Yes, they have Upwork"));
    expect(screen.getByTestId("bloc-parrainer").textContent ?? "").not.toMatch(/\b(bot|ai|automatic(ally)?)\b/i);
  });
});

describe("17/12 : le bonus vient du réglage (bonus.parrainage_montant)", () => {
  it("en tête et dans « How it works » : 10 $ par défaut, plus de 5 $ ni de ligne « avant le 9 décembre »", () => {
    render(<BlocParrainer pays={[]} filleuls={[]} ceMois={0} envoyer={async () => ({ attente: false })} />);
    const bloc = screen.getByTestId("bloc-parrainer");
    expect(bloc).toHaveTextContent("You get a $10 bonus once they complete their first full week of posts.");
    expect(bloc).toHaveTextContent("Your $10 bonus is paid on Upwork");
    expect(bloc.textContent).not.toContain("$5");
    expect(bloc).not.toHaveTextContent(AVANT_9_DECEMBRE);
  });

  it("le montant suit le réglage (Mellow, Ruul compris)", () => {
    render(<BlocParrainer pays={[]} filleuls={[]} ceMois={0} bonus={12} mellow envoyer={async () => ({ attente: false })} />);
    expect(screen.getByTestId("bloc-parrainer")).toHaveTextContent("You get a $12 bonus");
    expect(commentCaMarche(false, true, 12).join(" ")).toContain("Your $12 bonus is added to your Mellow payment");
    expect(commentCaMarche(true, false, 12).join(" ")).toContain("Your $12 bonus is added to your next Ruul payment");
    // Un bonus sous 10 $ garde la ligne des amis invités avant le 9 décembre.
    expect(commentCaMarche(false, false, 5)).toContain(AVANT_9_DECEMBRE);
  });
});
