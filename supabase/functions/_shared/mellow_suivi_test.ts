import { assertEquals } from "jsr:@std/assert@1";
import {
  aChercherParEmail, aDesBlocages, calculerPret, champsListe, champsPret, compterPlusAnciens, dateMellow, detailsAFaire, estVrai,
  type FreelanceMellow, indexerFreelances, lireMoyens, normaliserFreelance, prioriserDetails, profilComplet, trouverFreelance,
} from "./mellow_suivi.ts";

Deno.test("estVrai : booléens et 0/1 de Mellow", () => {
  assertEquals([true, 1, "1", "true"].map(estVrai), [true, true, true, true]);
  assertEquals([false, 0, "0", null, undefined, "oui"].map(estVrai), [false, false, false, false, false, false]);
});

Deno.test("lireMoyens : seule une carte vérifiée (4) ou un compte vérifié (1) compte", () => {
  assertEquals(lireMoyens(null), { carte: false, moyen_paiement: false });
  assertEquals(lireMoyens({ cards: [{ status: 1 }, { status: 7 }, { status: 3 }], ibans: [{ status: 3 }], wallets: [{ status: 1 }] }),
    { carte: false, moyen_paiement: false });
  assertEquals(lireMoyens({ cards: [{ status: 4 }] }), { carte: true, moyen_paiement: true });
  assertEquals(lireMoyens({ cards: [{ status: "4" }] }), { carte: true, moyen_paiement: true });
  assertEquals(lireMoyens({ cards: [], ibans: [{ status: 1 }] }), { carte: false, moyen_paiement: true });
  assertEquals(lireMoyens({ iban: [{ status: 1 }] }), { carte: false, moyen_paiement: true });
});

Deno.test("profilComplet : pays de résidence fiscale requis", () => {
  assertEquals(profilComplet({ taxResidenceCountry: "FR" }), true);
  assertEquals(profilComplet({ taxResidenceCountry: " " }), false);
  assertEquals(profilComplet({ taxResidenceCountry: null }), false);
  assertEquals(profilComplet(null), false);
});

Deno.test("calculerPret : inscrit + moyen, sans blocage (09/12 : le profil fiscal n'est plus exigé, Mellow décide)", () => {
  const base = { inscrit: true, profil_complet: true, moyen_paiement: true };
  assertEquals(calculerPret(base), true);
  assertEquals(calculerPret({ ...base, blocages: [] }), true);
  assertEquals(calculerPret({ ...base, blocages: [{ name: "profileNotCompleted" }] }), false);
  assertEquals(calculerPret({ ...base, inscrit: false }), false);
  assertEquals(calculerPret({ ...base, profil_complet: null }), true);
  assertEquals(calculerPret({ ...base, moyen_paiement: false }), false);
});

Deno.test("champsPret : pret_at posé la première fois seulement, jamais effacé", () => {
  const t = new Date("2026-12-03T10:00:00Z");
  const base = { inscrit: true, profil_complet: true, moyen_paiement: true };
  assertEquals(champsPret(base, t), { pret: true, pret_at: "2026-12-03T10:00:00.000Z" });
  assertEquals(champsPret({ ...base, pret_at: "2026-12-01T00:00:00Z" }, t), { pret: true });
  assertEquals(champsPret({ ...base, moyen_paiement: false, pret_at: "2026-12-01T00:00:00Z" }, t), { pret: false });
});

Deno.test("champsListe : drapeaux de la liste des freelances", () => {
  assertEquals(champsListe({
    id: 100253618, uuid: "25e26903-0809-4b54-9989-416d96321dd1", email: "a@b.c", isVerified: true, isRegistered: false,
    emailConfirmationStatus: 0, phoneConfirmationStatus: 1, inviteSentAt: "2024-01-31 12:46:53",
  }), {
    freelancer_id: 100253618, freelancer_uuid: "25e26903-0809-4b54-9989-416d96321dd1", inscrit: false, verifie: true,
    email_confirme: false, tel_confirme: true, mellow_invite_at: "2024-01-31T12:46:53.000Z",
  });
});

Deno.test("dateMellow : format Mellow, ISO, illisible", () => {
  assertEquals(dateMellow("2024-01-31 12:46"), "2024-01-31T12:46:00.000Z");
  assertEquals(dateMellow("2024-01-31T12:46:53Z"), "2024-01-31T12:46:53.000Z");
  assertEquals(dateMellow("n'importe"), null);
  assertEquals(dateMellow(null), null);
});

Deno.test("detailsAFaire : seulement pour un inscrit, seulement ce qui manque", () => {
  assertEquals(detailsAFaire(false, {}), { fiscal: false, moyens: false });
  assertEquals(detailsAFaire(true, {}), { fiscal: true, moyens: true });
  assertEquals(detailsAFaire(true, { profil_complet: true, moyen_paiement: false }), { fiscal: false, moyens: true });
  assertEquals(detailsAFaire(true, { profil_complet: true, moyen_paiement: true }), { fiscal: false, moyens: false });
});

// ---- 04/12 : sync tour à tour, recherche par email, blocages ----

Deno.test("prioriserDetails : jamais relus d'abord, puis les plus anciens ; stable", () => {
  const l = [
    { n: "recent", moyens_lu_at: "2026-12-03T10:00:00Z" },
    { n: "jamais1", moyens_lu_at: null },
    { n: "ancien", moyens_lu_at: "2026-12-01T10:00:00Z" },
    { n: "jamais2" },
    { n: "illisible", moyens_lu_at: "x" },
  ];
  assertEquals(prioriserDetails(l).map((x) => x.n), ["jamais1", "jamais2", "illisible", "ancien", "recent"]);
});

Deno.test("trouverFreelance : par email, sinon par uuid ou id connus", () => {
  const f1 = { id: 1, uuid: "AAA", email: "un@exemple.test" } as FreelanceMellow;
  const f2 = { id: 2, uuid: "bbb", email: "deux-nouveau@exemple.test" } as FreelanceMellow;
  const liste = indexerFreelances([f1, f2]);
  assertEquals(trouverFreelance({ email: "UN@exemple.test" }, liste)?.id, 1);
  assertEquals(trouverFreelance({ email: "deux@exemple.test", freelancer_uuid: "BBB" }, liste)?.id, 2);
  assertEquals(trouverFreelance({ email: "deux@exemple.test", freelancer_id: 2 }, liste)?.id, 2);
  assertEquals(trouverFreelance({ email: "trois@exemple.test", freelancer_uuid: "ccc" }, liste), null);
});

Deno.test("aChercherParEmail : uuid connu, jamais lu, email présent", () => {
  assertEquals(aChercherParEmail({ email: "a@exemple.test", freelancer_uuid: "u", lu_at: null }), true);
  assertEquals(aChercherParEmail({ email: "a@exemple.test", freelancer_uuid: "u", lu_at: "2026-12-01T00:00:00Z" }), false);
  assertEquals(aChercherParEmail({ email: "a@exemple.test", freelancer_uuid: null, lu_at: null }), false);
  assertEquals(aChercherParEmail({ email: " ", freelancer_uuid: "u", lu_at: null }), false);
});

Deno.test("normaliserFreelance : id ou freelancerId, uuid requis", () => {
  assertEquals(normaliserFreelance({ freelancerId: 7, uuid: "u", email: "a@exemple.test", isRegistered: 1 })?.id, 7);
  assertEquals(normaliserFreelance({ id: 8, uuid: "u" })?.email, "");
  assertEquals(normaliserFreelance({ id: 8 }), null);
  assertEquals(normaliserFreelance(null), null);
  assertEquals(normaliserFreelance("introuvable"), null);
});

Deno.test("aDesBlocages et champsPret : des blocages effacés rendent le posteur prêt (pret_at déjà posé)", () => {
  assertEquals([aDesBlocages(null), aDesBlocages([]), aDesBlocages([{ type: "nda" }])], [false, false, true]);
  const base = { inscrit: true, profil_complet: true, moyen_paiement: true, pret_at: "2026-11-20T00:00:00Z" };
  assertEquals(champsPret({ ...base, blocages: [{ type: "nda" }] }), { pret: false });
  assertEquals(champsPret({ ...base, blocages: null }), { pret: true });
});

Deno.test("compterPlusAnciens : les éligibles hors de la fenêtre récente", () => {
  assertEquals(compterPlusAnciens([{ poster_id: "a" }, { poster_id: "b" }, { poster_id: "c" }], [{ poster_id: "b" }]), 2);
  assertEquals(compterPlusAnciens([], []), 0);
});
