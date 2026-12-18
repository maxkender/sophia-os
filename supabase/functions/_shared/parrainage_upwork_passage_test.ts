/**
 * Les parrainages via Upwork, de bout en bout, sur une base et un Upwork en mémoire (profils fictifs, rien
 * n'est envoyé). Parcours complets (Upwork seul, Upwork + email, Brésil), puis les garde-fous.
 * Le parcours « email seul » est le parcours email / Join existant (parrainage_inviter) : il ne passe jamais
 * ici ; son aiguillage est testé en SQL (scratchpad, voir la PR) et dans le formulaire (BlocParrainer.test.tsx).
 */
import { assert, assertEquals } from "jsr:@std/assert@1";

import { emailUpwork, montantBonus, REGLAGE_DEFAUT, type ReglageParrainageUpwork, texteInvitation } from "./parrainage_upwork.ts";
import { type ConfigPassage, type LigneParrainage, passageParrainage, type Patch, type PortParrainage, type ProfilUpwork } from "./parrainage_upwork_passage.ts";

interface Envoi {
  type: "invitation" | "relance" | "offre" | "email";
  referral: string;
  // deno-lint-ignore no-explicit-any
  detail: any;
}

/** Une base et un Upwork en mémoire. */
class Monde {
  lignes = new Map<string, LigneParrainage & Record<string, unknown>>();
  statutReferral = new Map<string, string>();
  pays = new Map<string, { envoi_auto: boolean; recrutement_ouvert: boolean }>([
    ["TR", { envoi_auto: true, recrutement_ouvert: true }],
    ["DE", { envoi_auto: true, recrutement_ouvert: true }],
    ["BR", { envoi_auto: false, recrutement_ouvert: true }],
    ["US", { envoi_auto: true, recrutement_ouvert: false }],
  ]);
  annonces: Record<string, { job_id: string; titre: string | null }> = {
    TR: { job_id: "job-tr", titre: "TikTok Content Posting for Slideshows (about 10 minutes a day) — [Turkey, Bulgaria, Serbia, Bosnia]" },
    DE: { job_id: "job-de", titre: null },
    BR: { job_id: "job-br", titre: "TikTok Content Posting for Slideshows (about 10 minutes a day) — Brazil" },
  };
  tarifs: Record<string, number> = { TR: 7, DE: 14, BR: 7 };
  profils = new Map<string, ProfilUpwork>();
  contratsExistants = new Set<string>();
  /** 1131 : contrats Vik créés après une offre faite à la main par le HM. */
  contratsVik = new Set<string>();
  messages = new Map<string, { texte: string; at: string }[]>();
  statutInvitation = new Map<string, string>();
  etatsOffres = new Map<string, string>();
  posteurs = new Set<string>();
  envois: Envoi[] = [];
  budget: number | null = 30;
  offresBrAvant = 0;
  majAppels = 0;
  emailActif = false;

  ajouter(id: string, o: { prenom: string; pays: string; cle: string; etape?: LigneParrainage["etape"]; email?: string }) {
    this.lignes.set(id, {
      referral_id: id, parrain_id: "parrain-1", parrain_prenom: "Mara", prenom: o.prenom, pays: o.pays, profil_cle: o.cle,
      etape: o.etape ?? "a_verifier", freelancer_id: null, job_id: null, invitation_id: null, room_id: null, offre_id: null,
      invite_at: null, relance_at: null, recrue_id: null, offre_at: null, email: o.email ?? null, email_at: null,
    });
    this.statutReferral.set(id, "en_attente");
  }

  aTraiter(): LigneParrainage[] {
    return [...this.lignes.values()].filter((l) => !["expire", "refuse"].includes(l.etape) && !(l.etape === "accepte" && l.recrue_id))
      .map((l) => ({ ...l }));
  }

  port(): PortParrainage {
    return {
      paysEtat: async (p) => this.pays.get(p) ?? null,
      invitesDepuis: async (debut) => [...this.lignes.values()].filter((l) => l.invite_at && l.invite_at >= debut).length,
      offresPaysDepuis: async (p) => (p === "BR" ? this.offresBrAvant : 0) + [...this.lignes.values()].filter((l) => l.pays === p && l.offre_at).length,
      budgetUpwork: async () => this.budget,
      annonce: async (p) => this.annonces[p] ?? null,
      statutAnnonce: async () => "REQUESTED",
      tarif: async (p) => this.tarifs[p] ?? null,
      profil: async (cle) => this.profils.get(cle) ?? null,
      doublon: async (f) => (this.contratsExistants.has(f.id) ? "contrat Upwork c-1" : null),
      invitationExistante: async () => false,
      inviter: async ({ job, freelancer, texte, ligne }) => {
        this.envois.push({ type: "invitation", referral: ligne.referral_id, detail: { job, freelancer, texte } });
        return { ok: true, valeur: `inv-${ligne.referral_id}` };
      },
      lireInvitation: async (l) => ({
        statut: this.statutInvitation.get(l.referral_id) ?? "Pending",
        room_id: this.messages.has(l.freelancer_id!) ? `room-${l.referral_id}` : null,
        messages: (this.messages.get(l.freelancer_id!) ?? []).map((m) => ({ ...m, de_ami: true })),
      }),
      relancer: async (l, texte) => {
        this.envois.push({ type: "relance", referral: l.referral_id, detail: { texte } });
        return { ok: true, valeur: `room-${l.referral_id}` };
      },
      envoyerOffre: async (l, entree) => {
        this.envois.push({ type: "offre", referral: l.referral_id, detail: entree });
        this.etatsOffres.set(`offre-${l.referral_id}`, "ACTIVE");
        return { ok: true, valeur: `offre-${l.referral_id}` };
      },
      // Comme le vrai port : email_actif off → « simule », rien ne part (on le note quand même ici pour le vérifier).
      emailUpwork: async (l) => {
        const e = emailUpwork(l.prenom, l.parrain_prenom ?? "");
        this.envois.push({ type: "email", referral: l.referral_id, detail: { to: l.email, ...e, parti: this.emailActif } });
        return { ok: true, valeur: this.emailActif ? "envoye" : "simule" };
      },
      etatOffre: async (id) => this.etatsOffres.get(id) ?? null,
      rattacher: async (l) => {
        if (!this.posteurs.has(l.freelancer_id!)) return false;
        this.lignes.get(l.referral_id)!.recrue_id = `posteur-${l.freelancer_id}`;
        return true;
      },
      contratAmi: async (l) => this.contratsVik.has(l.freelancer_id!),
      maj: async (l, patch: Patch) => {
        this.majAppels++;
        Object.assign(this.lignes.get(l.referral_id)!, patch);
        if (patch.etape === "expire" || patch.etape === "refuse") this.statutReferral.set(l.referral_id, "refuse");
        if (patch.etape === "accepte") this.statutReferral.set(l.referral_id, "accepte");
      },
    };
  }

  async passage(quand: string, o: { simulation?: boolean; reglage?: Partial<ReglageParrainageUpwork> } = {}) {
    const c: ConfigPassage = {
      // Les parcours ci-dessous testent l'offre par l'API (offre_auto) ; le mode par défaut (offre à la main) a son test.
      reglage: { ...REGLAGE_DEFAUT, actif: true, simulation: false, offre_auto: true, ...o.reglage },
      simulation: o.simulation ?? false,
      maintenant: new Date(quand),
      equipe: "org-vik",
      client: "client-max",
      nomPays: (p) => ({ TR: "Türkiye", DE: "Germany", BR: "Brazil" } as Record<string, string>)[p] ?? p,
    };
    return await passageParrainage(this.port(), this.aTraiter(), c);
  }

  etape(id: string) {
    return this.lignes.get(id)!.etape;
  }
}

Deno.test("e2e 1, Upwork seul (TR) : invitation, « Evet! », offre standard 7 $, acceptée, reliée au posteur ; bonus 10 $ ; aucun email", async () => {
  const m = new Monde();
  m.profils.set("~01aa11bb22cc33dd44", { id: "fl-zelia", nid: "zelia01", nom: "Zelia K.", prenom: "Zelia", pays: "TR" });
  m.ajouter("r1", { prenom: "Zelia", pays: "TR", cle: "~01aa11bb22cc33dd44" });

  // Jeudi 17/12, 10 h : vérifié et invité dans le même passage.
  const b1 = await m.passage("2026-12-17T09:00:00Z");
  assertEquals(m.etape("r1"), "invite");
  assertEquals(b1.invitations, 1);
  assertEquals(m.envois.length, 1);
  assertEquals(m.envois[0].detail, { job: "job-tr", freelancer: "fl-zelia", texte: texteInvitation("Zelia", "Mara") });

  // Rien le lendemain matin.
  await m.passage("2026-12-18T07:00:00Z");
  assertEquals(m.etape("r1"), "invite");

  // Elle répond « Evet! » : l'offre part dans le même passage.
  m.messages.set("fl-zelia", [{ texte: "Evet! 🙂", at: "2026-12-18T09:30:00Z" }]);
  const b3 = await m.passage("2026-12-18T10:00:00Z");
  assertEquals(m.etape("r1"), "offre_envoyee");
  assertEquals(b3.offres, 1);
  const offre = m.envois.find((e) => e.type === "offre")!.detail;
  assertEquals(offre.jobPostingUid, "job-tr");
  assertEquals(offre.freelancerId, "fl-zelia");
  assertEquals(offre.clientTeamId, "org-vik");
  assertEquals(offre.source, { roomId: "room-r1" });
  assertEquals(offre.startDateTime, "2026-12-21T00:00:00Z");
  assertEquals(offre.title, "TikTok Content Posting for Slideshows (about 10 minutes a day) — [Turkey, Bulgaria, Serbia, Bosnia]");
  // deno-lint-ignore no-explicit-any
  assertEquals(offre.offerTerms.milestoneTerms.milestones.map((j: any) => [j.description, j.amount.amount]), [
    ["Week 52", "7.00"], ["Week 53", "7.00"], ["Week 1", "7.00"], ["Week 2", "7.00"],
  ]);

  // Offre acceptée, puis posteur créé par l'accueil : le parrainage est relié (bonus possible).
  m.etatsOffres.set("offre-r1", "ACCEPTED");
  await m.passage("2026-12-18T16:00:00Z");
  assertEquals(m.etape("r1"), "accepte");
  assertEquals(m.statutReferral.get("r1"), "accepte");
  m.posteurs.add("fl-zelia");
  const b5 = await m.passage("2026-12-21T10:00:00Z");
  assert(b5.actions.some((a) => a.action === "relie"));
  assertEquals(m.lignes.get("r1")!.recrue_id, "posteur-fl-zelia");
  assertEquals(m.aTraiter().length, 0);
  assertEquals(montantBonus("TR", REGLAGE_DEFAUT), 10);
  // Une invitation, une offre ; ni relance ni email (pas d'email donné).
  assertEquals(m.envois.map((e) => e.type), ["invitation", "offre"]);
});

Deno.test("e2e 2, Upwork + email (DE) : invitation puis UN email « côté Upwork c'est bon » (simulé) ; sans réponse : une relance à J+5, puis expiré", async () => {
  const m = new Monde();
  m.profils.set("~01ee55ff66aa77bb88", { id: "fl-orvan", nom: "Orvan T.", prenom: "Orvan", pays: "DE" });
  m.ajouter("r2", { prenom: "Orvan", pays: "DE", cle: "~01ee55ff66aa77bb88", email: "orvan.fictif@example.com" });

  const b = await m.passage("2026-12-17T09:00:00Z");
  assertEquals(m.etape("r2"), "invite");
  assertEquals(m.envois.map((e) => e.type), ["invitation", "email"]);
  const email = m.envois[1].detail;
  assertEquals(email.to, "orvan.fictif@example.com");
  assertEquals(email.parti, false); // email_actif off : simulé
  assert(email.texte.includes("You're all set on Upwork"));
  assert(email.texte.includes("Didn't get anything on Upwork? Just reply to this email"));
  assertEquals(b.emails, 0);
  assertEquals(m.lignes.get("r2")!.email_statut, "simule");
  // Un seul email, jamais répété.
  await m.passage("2026-12-21T09:00:00Z"); // J+4
  assertEquals(m.etape("r2"), "invite");
  assertEquals(m.envois.filter((e) => e.type === "email").length, 1);

  const b2 = await m.passage("2026-12-22T09:30:00Z"); // J+5
  assertEquals(m.etape("r2"), "relance");
  assertEquals(b2.relances, 1);
  assert(m.envois[2].detail.texte.startsWith("Hi Orvan, just checking in! Mara recommended you"));
  await m.passage("2026-12-24T09:30:00Z"); // 2 jours après la relance : on attend
  assertEquals(m.etape("r2"), "relance");
  await m.passage("2026-12-27T09:30:00Z"); // 5 jours après la relance : expiré
  assertEquals(m.etape("r2"), "expire");
  assertEquals(m.lignes.get("r2")!.raison, "sans_reponse");
  assertEquals(m.statutReferral.get("r2"), "refuse");
  assertEquals(m.envois.map((e) => e.type), ["invitation", "email", "relance"]);
  await m.passage("2027-01-10T09:30:00Z");
  assertEquals(m.envois.length, 3);
});

Deno.test("e2e 3, Brésil : en attente tant qu'il est en pause, invitation acceptée = yes, plafond de 15 offres, offre la semaine suivante", async () => {
  const m = new Monde();
  m.profils.set("~01cc99dd00ee11ff22", { id: "fl-kimo", nom: "Kimo R.", prenom: "Kimo", pays: "BR" });
  m.ajouter("r3", { prenom: "Kimo", pays: "BR", cle: "~01cc99dd00ee11ff22", etape: "attente_pays" });

  await m.passage("2026-12-17T09:00:00Z");
  assertEquals(m.etape("r3"), "attente_pays");
  assertEquals(m.envois.length, 0);

  m.pays.set("BR", { envoi_auto: true, recrutement_ouvert: true });
  await m.passage("2026-12-18T09:00:00Z");
  assertEquals(m.etape("r3"), "invite");

  m.statutInvitation.set("r3", "Accepted");
  m.offresBrAvant = 15;
  await m.passage("2026-12-19T09:00:00Z");
  assertEquals(m.etape("r3"), "attente_plafond");
  assertEquals(m.lignes.get("r3")!.raison, "plafond_bresil");
  assertEquals(m.envois.filter((e) => e.type === "offre").length, 0);

  m.offresBrAvant = 0;
  await m.passage("2026-12-21T09:00:00Z");
  assertEquals(m.etape("r3"), "offre_envoyee");
  const offre = m.envois.find((e) => e.type === "offre")!.detail;
  assertEquals(offre.startDateTime, "2026-12-28T00:00:00Z");
  assertEquals(offre.offerTerms.milestoneTerms.milestones[0].amount.amount, "7.00");
  assertEquals(offre.source, { useClientInfo: true });
  assertEquals(montantBonus("BR", REGLAGE_DEFAUT), 10);
});

Deno.test("plafond du jour : 25 amis prêts, 20 invitations ; le reste part le lendemain", async () => {
  const m = new Monde();
  for (let i = 0; i < 25; i++) {
    const cle = `~01${String(i).padStart(16, "0")}`;
    m.profils.set(cle, { id: `fl-${i}`, nom: null, prenom: null, pays: "TR" });
    m.ajouter(`p${i}`, { prenom: `Ami${i}`, pays: "TR", cle });
  }
  const b = await m.passage("2026-12-17T09:00:00Z");
  assertEquals(b.invitations, 20);
  assertEquals([...m.lignes.values()].filter((l) => l.etape === "a_inviter").length, 5);
  assertEquals((await m.passage("2026-12-17T20:00:00Z")).invitations, 0);
  assertEquals((await m.passage("2026-12-18T09:00:00Z")).invitations, 5);
});

Deno.test("budget Upwork du jour épuisé : aucune invitation", async () => {
  const m = new Monde();
  m.profils.set("~01aa11bb22cc33dd44", { id: "fl-1", nom: null, prenom: null, pays: "TR" });
  m.ajouter("b1", { prenom: "Ama", pays: "TR", cle: "~01aa11bb22cc33dd44" });
  m.budget = 0;
  await m.passage("2026-12-17T09:00:00Z");
  assertEquals(m.etape("b1"), "a_inviter");
  assertEquals(m.envois.length, 0);
});

Deno.test("refus à la vérification : profil introuvable, autre pays, déjà sous contrat, pays fermé", async () => {
  const m = new Monde();
  m.profils.set("~01000000000000000b", { id: "fl-b", nom: null, prenom: null, pays: "FR" });
  m.profils.set("~01000000000000000c", { id: "fl-c", nom: null, prenom: null, pays: "TR" });
  m.profils.set("~01000000000000000d", { id: "fl-d", nom: null, prenom: null, pays: "US" });
  m.contratsExistants.add("fl-c");
  m.ajouter("a", { prenom: "A", pays: "TR", cle: "~01000000000000000a" });
  m.ajouter("b", { prenom: "B", pays: "TR", cle: "~01000000000000000b" });
  m.ajouter("c", { prenom: "C", pays: "TR", cle: "~01000000000000000c" });
  m.ajouter("d", { prenom: "D", pays: "US", cle: "~01000000000000000d" });
  await m.passage("2026-12-17T09:00:00Z");
  assertEquals(["a", "b", "c", "d"].map((x) => [m.etape(x), m.lignes.get(x)!.raison]), [
    ["refuse", "profil_introuvable"], ["refuse", "pays_different"], ["refuse", "doublon"], ["refuse", "pays_ferme"],
  ]);
  assertEquals(m.envois.length, 0);
});

Deno.test("« no » de l'ami : expiré, sans relance ni offre", async () => {
  const m = new Monde();
  m.profils.set("~01aa11bb22cc33dd44", { id: "fl-n", nom: null, prenom: null, pays: "DE" });
  m.ajouter("n", { prenom: "Nel", pays: "DE", cle: "~01aa11bb22cc33dd44" });
  await m.passage("2026-12-17T09:00:00Z");
  m.messages.set("fl-n", [{ texte: "No thanks, not interested", at: "2026-12-17T12:00:00Z" }]);
  await m.passage("2026-12-17T13:00:00Z");
  assertEquals(m.etape("n"), "expire");
  assertEquals(m.lignes.get("n")!.raison, "refus_ami");
  assertEquals(m.envois.map((e) => e.type), ["invitation"]);
});

Deno.test("simulation : le plan est rendu, rien n'est écrit ni envoyé", async () => {
  const m = new Monde();
  m.profils.set("~01aa11bb22cc33dd44", { id: "fl-s", nom: null, prenom: null, pays: "TR" });
  m.ajouter("s", { prenom: "Sia", pays: "TR", cle: "~01aa11bb22cc33dd44", email: "sia.fictif@example.com" });
  const b = await m.passage("2026-12-17T09:00:00Z", { simulation: true });
  assertEquals(b.simulation, true);
  assertEquals(b.actions.map((a) => [a.action, a.vers, a.simule]), [["profil_ok", "a_inviter", true]]);
  assertEquals(m.etape("s"), "a_verifier");
  assertEquals(m.envois.length, 0);
  assertEquals(m.majAppels, 0);
});

Deno.test("1131, mode par défaut : « yes » → offre à faire à la main (rien n'est envoyé par l'API) ; contrat Vik → accepté ; sinon expiré à J+10", async () => {
  const m = new Monde();
  m.profils.set("~01aa11bb22cc33dd44", { id: "fl-ilan", nom: null, prenom: "Ilan", pays: "TR" });
  m.profils.set("~01bb11bb22cc33dd44", { id: "fl-oda", nom: null, prenom: "Oda", pays: "TR" });
  m.ajouter("i", { prenom: "Ilan", pays: "TR", cle: "~01aa11bb22cc33dd44" });
  m.ajouter("o", { prenom: "Oda", pays: "TR", cle: "~01bb11bb22cc33dd44" });
  const manuel = { reglage: { offre_auto: false } };
  await m.passage("2026-12-17T09:00:00Z", manuel);
  m.statutInvitation.set("i", "Accepted");
  m.statutInvitation.set("o", "Accepted");
  const b = await m.passage("2026-12-17T10:00:00Z", manuel);
  assertEquals([m.etape("i"), m.etape("o")], ["offre_a_faire", "offre_a_faire"]);
  assertEquals(b.offres, 2);
  assertEquals(m.lignes.get("i")!.tarif, 7);
  assertEquals(m.lignes.get("i")!.cohorte_lundi, "2026-12-21");
  // Aucune offre par l'API : seulement les deux invitations.
  assertEquals(m.envois.map((e) => e.type), ["invitation", "invitation"]);
  // Le HM a fait l'offre d'Ilan, qui l'a acceptée : le contrat apparaît.
  m.contratsVik.add("fl-ilan");
  await m.passage("2026-12-19T10:00:00Z", manuel);
  assertEquals([m.etape("i"), m.etape("o")], ["accepte", "offre_a_faire"]);
  await m.passage("2026-12-27T10:00:00Z", manuel);
  assertEquals(m.etape("o"), "expire");
  assertEquals(m.lignes.get("o")!.raison, "sans_reponse");
});
