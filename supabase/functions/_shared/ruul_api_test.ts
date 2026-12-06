import { assertEquals } from "jsr:@std/assert@1";

import {
  decouperPaquets, descriptionLigne, descriptionLot, octetsJson, onboardingDe, pageSuivanteWorkmates, PAGES_WORKMATES_MAX, signatureRuulValide,
} from "./ruul_api.ts";
import { estEmailRefuse } from "./ruul_connect.ts";

Deno.test("onboarding : le même ordre que Ruul", () => {
  assertEquals(onboardingDe("NOT_REGISTERED", null, false), "NOT_REGISTERED");
  assertEquals(onboardingDe(null, "APPROVED", true), "NOT_REGISTERED");
  assertEquals(onboardingDe("ACTIVE", "PENDING", true), "PENDING_KYC");
  assertEquals(onboardingDe("ACTIVE", "DECLINED", true), "PENDING_KYC");
  assertEquals(onboardingDe("ACTIVE", "APPROVED", false), "PENDING_COLLECTION_ACCOUNT");
  assertEquals(onboardingDe("ACTIVE", "approved", true), "READY");
});

async function signer(secret: string, t: number, corps: string): Promise<string> {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(`${t}.${corps}`)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.test("webhook : signature juste, fausse, trop vieille, corps modifié", async () => {
  const corps = JSON.stringify({ id: "evt_1", type: "payout.paid" });
  const t = 1_800_000_000;
  const v1 = await signer("whsec_test", t, corps);
  assertEquals(await signatureRuulValide(corps, `t=${t},v1=${v1}`, "whsec_test", t + 10), true);
  assertEquals(await signatureRuulValide(corps, `t=${t},v1=${v1}`, "autre", t + 10), false);
  assertEquals(await signatureRuulValide(corps, `t=${t},v1=${v1}`, "whsec_test", t + 301), false);
  assertEquals(await signatureRuulValide(corps + " ", `t=${t},v1=${v1}`, "whsec_test", t + 10), false);
  assertEquals(await signatureRuulValide(corps, null, "whsec_test", t), false);
});

Deno.test("libellés de paie : Vik Studios, jamais d'autre nom", () => {
  assertEquals(descriptionLot("2026-11-16"), "Vik Studios — week of Nov 16");
  assertEquals(descriptionLigne("2026-11-16", 14, 0), "Vik Studios — week of Nov 16 : 14 posts");
  assertEquals(descriptionLigne("2026-11-16", 1, 10), "Vik Studios — week of Nov 16 : 1 post + 10 $ bonus");
  for (const s of [descriptionLot("2026-11-16"), descriptionLigne("2026-11-16", 3, 10)]) {
    assertEquals(/bot|sophia|\bai\b/i.test(s), false);
  }
});

Deno.test("workmates : sans total (pas de pagination chez Ruul), une seule réponse = toute la liste", () => {
  assertEquals(pageSuivanteWorkmates(null, 243, 243, 1), false);
});

Deno.test("workmates : page pleine et total pas atteint → page suivante ; sinon on s'arrête", () => {
  assertEquals(pageSuivanteWorkmates(513, 100, 100, 1), true);
  assertEquals(pageSuivanteWorkmates(513, 100, 500, 5), true);
  assertEquals(pageSuivanteWorkmates(513, 13, 513, 6), false);
  assertEquals(pageSuivanteWorkmates(500, 100, 500, 5), false);
  assertEquals(pageSuivanteWorkmates(513, 0, 500, 6), false);
});

Deno.test("workmates : garde-fou du nombre de pages", () => {
  assertEquals(pageSuivanteWorkmates(1_000_000, 100, 5000, PAGES_WORKMATES_MAX), false);
});

Deno.test("connect : 409 email_not_a_contractor = email refusé (compte business), rien d'autre", () => {
  assertEquals(estEmailRefuse({ http: 409, code: "email_not_a_contractor" }), true);
  assertEquals(estEmailRefuse({ http: 409, code: "autre" }), false);
  assertEquals(estEmailRefuse({ http: 500, code: "email_not_a_contractor" }), false);
});

// 30/11 : le lot part en paquets (le pare-feu de Ruul refusait 85 lignes, 15 Ko, d'un coup).
const ligneTest = (i: number) => ({ email: `poster${i}@example.com`, amount: 14, payoutCurrency: "USD", firstName: "Prénom", lastName: "Nom", description: `Vik Studios — week of Nov 23 : ${i} posts` });
const corpsTest = (p: ReturnType<typeof ligneTest>[]) => ({ companyId: 1, currencyCode: "EUR", description: "Vik Studios — week of Nov 23", serviceFeePayer: "business", items: p });

Deno.test("paquets : un petit lot reste un seul paiement", () => {
  const lignes = Array.from({ length: 10 }, (_, i) => ligneTest(i));
  const p = decouperPaquets(lignes, corpsTest, 8000, 50);
  assertEquals(p.length, 1);
  assertEquals(p[0]!.length, 10);
});

Deno.test("paquets : 85 lignes → paquets sous la limite, à parts égales, ordre et lignes gardés", () => {
  const lignes = Array.from({ length: 85 }, (_, i) => ligneTest(i));
  assertEquals(octetsJson(corpsTest(lignes)) > 8000, true);
  const p = decouperPaquets(lignes, corpsTest, 8000, 50);
  assertEquals(p.length >= 2, true);
  for (const x of p) assertEquals(octetsJson(corpsTest(x)) <= 8000 && x.length <= 50, true);
  assertEquals(p.flat(), lignes);
  const tailles = p.map((x) => x.length);
  assertEquals(Math.max(...tailles) - Math.min(...tailles) <= 1, true);
});

Deno.test("paquets : la limite de lignes compte aussi, et 1 000 lignes passent", () => {
  const lignes = Array.from({ length: 1000 }, (_, i) => ligneTest(i));
  const p = decouperPaquets(lignes, corpsTest, 1_000_000, 50);
  assertEquals(p.length, 20);
  assertEquals(p.flat().length, 1000);
  const q = decouperPaquets(lignes, corpsTest, 8000, 50);
  for (const x of q) assertEquals(octetsJson(corpsTest(x)) <= 8000, true);
  assertEquals(q.flat(), lignes);
});

Deno.test("paquets : une ligne trop grosse seule forme son paquet ; lot vide → aucun paquet", () => {
  const grosse = { ...ligneTest(1), description: "x".repeat(9000) };
  const p = decouperPaquets([ligneTest(0), grosse, ligneTest(2)], corpsTest, 8000, 50);
  assertEquals(p.flat().length, 3);
  assertEquals(p.some((x) => x.length === 1 && x[0] === grosse), true);
  assertEquals(decouperPaquets([], corpsTest), []);
});
