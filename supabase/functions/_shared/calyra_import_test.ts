import { assertEquals } from "jsr:@std/assert";
import { prenomMessage, regrouper, TAG_KENDER } from "./calyra_import.ts";

const ligne = (o: Record<string, string>) => ({
  "Nom OS (identique Calyra)": "Alex P",
  "Adresse de connexion": "AlexP@example.com",
  "Nom Upwork": "Alex Example",
  "ID contrat Upwork": "40000001",
  "Code pays": "gr",
  "Langue": "el",
  "Statut paie": "mensuel",
  "Tarif actuel ($/semaine)": "32.31",
  "Plateforme": "tiktok",
  "Compte TikTok (handle)": "@alex.test1",
  "Label OS": "male_fit",
  "ID compte Calyra": "a1",
  "Posts par jour (objectif)": "2",
  "Stats du": "2026-12-05",
  "Abonnés": "137",
  ...o,
});

Deno.test("regrouper : un créateur, deux comptes TikTok et un Instagram, tarif réparti sur les TikTok", () => {
  const c = regrouper([
    ligne({}),
    ligne({ "ID compte Calyra": "a2", "Compte TikTok (handle)": "alex.test2" }),
    ligne({ "ID compte Calyra": "a3", "Plateforme": "instagram", "Compte TikTok (handle)": "alex.insta", "Label OS": "" }),
  ]);
  assertEquals(c.length, 1);
  assertEquals(c[0].email, "alexp@example.com");
  assertEquals(c[0].pays, "GR");
  assertEquals(c[0].comptes.map((k) => k.handle), ["alex.test1", "alex.test2", "alex.insta"]);
  assertEquals(c[0].comptes.every((k) => k.actif === false), true);
  assertEquals(c[0].comptes[2].plateforme, "instagram");
  assertEquals(c[0].tarifHebdoCompte, 16.16);
  assertEquals(c[0].comptes[0].abonnes, 137);
  assertEquals(c[0].ecarts, []);
  assertEquals(TAG_KENDER, "équipe maximilien kender");
});

Deno.test("regrouper : contrat vide, tarif absent et label manquant sont des écarts", () => {
  const c = regrouper([ligne({ "ID contrat Upwork": "", "Tarif actuel ($/semaine)": "", "Statut paie": "paie non trouvée", "Label OS": "" })]);
  assertEquals(c[0].contratId, null);
  assertEquals(c[0].tarifHebdoCompte, null);
  assertEquals(c[0].ecarts, ["ID contrat Upwork vide", "pas de tarif (paie non trouvée)", "@alex.test1 : pas de label OS"]);
});

Deno.test("prenomMessage : premier mot du nom Upwork", () => {
  assertEquals(prenomMessage({ nomUpwork: "alex example", nom: "Alex P" }), "Alex");
  assertEquals(prenomMessage({ nomUpwork: "", nom: "jo" }), "Jo");
});
