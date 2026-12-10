import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  corpsLead,
  envoyerLeadCapi,
  fbcDe,
  fbpDe,
  leadDu,
  normaliserEmail,
  normaliserNom,
  normaliserTelephone,
  sha256,
  URL_CAPI,
  urlSource,
} from "./meta_capi.ts";

const JOIN = "https://join.vikstudios.com";
const CAND = {
  id: "11111111-2222-3333-4444-555555555555",
  email: "  Lea.Martin@Gmail.com ",
  whatsapp_e164: "+33 6 12 34 56 78",
  prenom: "Léa",
  nom: "Martin-Dupont",
  pays: "FR",
  source: { fbclid: "IwAR0abc", at: "2026-12-09T10:00:00.000Z" },
};
const MAINTENANT = new Date("2026-12-09T12:00:00.000Z");

Deno.test("meta_capi : normalisation (email, téléphone, nom)", () => {
  assertEquals(normaliserEmail("  Lea.Martin@Gmail.com "), "lea.martin@gmail.com");
  assertEquals(normaliserTelephone("+33 6 12 34 56 78"), "33612345678");
  assertEquals(normaliserTelephone("0033612345678"), "33612345678");
  assertEquals(normaliserNom(" Martin-Dupont "), "martindupont");
  assertEquals(normaliserNom("Léa"), "léa");
});

Deno.test("meta_capi : fbc du navigateur, sinon reconstruit depuis le fbclid de la candidature", () => {
  assertEquals(fbcDe("fb.1.1700000000000.abc", CAND.source), "fb.1.1700000000000.abc");
  assertEquals(fbcDe(undefined, CAND.source), `fb.1.${Date.parse("2026-12-09T10:00:00.000Z")}.IwAR0abc`);
  assertEquals(fbcDe("n'importe quoi", { fbclid: "X" }, MAINTENANT), `fb.1.${MAINTENANT.getTime()}.X`);
  assertEquals(fbcDe(null, {}), null);
  assertEquals(fbpDe("fb.1.1700000000000.123456789"), "fb.1.1700000000000.123456789");
  assertEquals(fbpDe("abc"), null);
});

Deno.test("meta_capi : l'adresse de la page reste sur le domaine de Join", () => {
  assertEquals(urlSource("https://join.vikstudios.com/?fbclid=x#a", JOIN), "https://join.vikstudios.com/");
  assertEquals(urlSource("https://evil.example/x", JOIN), JOIN);
  assertEquals(urlSource(undefined, JOIN), JOIN);
});

Deno.test("meta_capi : le corps du Lead (event_id = candidature, données hachées, rien en clair)", async () => {
  const corps = await corpsLead(CAND, {
    ip: "1.2.3.4", userAgent: "Mozilla/5.0", fbp: "fb.1.1700000000000.42", page: `${JOIN}/`, joinUrl: JOIN, maintenant: MAINTENANT,
  });
  const ev = (corps.data as Record<string, unknown>[])[0];
  assertEquals(ev.event_name, "Lead");
  assertEquals(ev.event_id, CAND.id);
  assertEquals(ev.action_source, "website");
  assertEquals(ev.event_time, Math.floor(MAINTENANT.getTime() / 1000));
  assertEquals(ev.event_source_url, `${JOIN}/`);
  assertEquals(ev.custom_data, { content_category: "candidature", pays: "FR" });
  const u = ev.user_data as Record<string, unknown>;
  assertEquals(u.em, [await sha256("lea.martin@gmail.com")]);
  assertEquals(u.ph, [await sha256("33612345678")]);
  assertEquals(u.fn, [await sha256("léa")]);
  assertEquals(u.country, [await sha256("fr")]);
  assertEquals(u.external_id, [await sha256(CAND.id)]);
  assertEquals(u.client_ip_address, "1.2.3.4");
  assertEquals(u.client_user_agent, "Mozilla/5.0");
  assertEquals(u.fbc, `fb.1.${Date.parse(CAND.source.at)}.IwAR0abc`);
  assertEquals(u.fbp, "fb.1.1700000000000.42");
  assert(!JSON.stringify(corps).toLowerCase().includes("lea.martin"));
  assert(!("test_event_code" in corps));
  // Champs absents : omis (pas de clé vide).
  const nu = await corpsLead({ id: "x", email: "a@b.co" }, { joinUrl: JOIN, testEventCode: "TEST123" });
  assertEquals(Object.keys((nu.data as { user_data: object }[])[0].user_data).sort(), ["em", "external_id"]);
  assertEquals(nu.test_event_code, "TEST123");
});

Deno.test("meta_capi : sans jeton, rien ne part", async () => {
  let appels = 0;
  const f = (() => { appels++; return Promise.resolve(new Response("{}")); }) as typeof fetch;
  assertEquals(await envoyerLeadCapi(CAND, { joinUrl: JOIN }, { token: null, fetchFn: f }), "sans_jeton");
  assertEquals(appels, 0);
});

Deno.test("meta_capi : envoi (jeton dans le corps, pas dans l'adresse), erreurs absorbées", async () => {
  let url = "";
  let corps: Record<string, unknown> = {};
  const ok = ((u: string, init: RequestInit) => {
    url = u;
    corps = JSON.parse(String(init.body));
    return Promise.resolve(new Response('{"events_received":1}'));
  }) as unknown as typeof fetch;
  assertEquals(await envoyerLeadCapi(CAND, { joinUrl: JOIN }, { token: "JETON", fetchFn: ok }), "envoye");
  assertEquals(url, URL_CAPI);
  assertEquals(URL_CAPI, "https://graph.facebook.com/v21.0/1755822698850602/events");
  assertEquals(corps.access_token, "JETON");

  const refuse = (() => Promise.resolve(new Response("bad", { status: 400 }))) as typeof fetch;
  assertEquals(await envoyerLeadCapi(CAND, { joinUrl: JOIN }, { token: "JETON", fetchFn: refuse }), "erreur");
  const plante = (() => Promise.reject(new Error("réseau"))) as typeof fetch;
  assertEquals(await envoyerLeadCapi(CAND, { joinUrl: JOIN }, { token: "JETON", fetchFn: plante }), "erreur");
  const lent = ((_u: string, init: RequestInit) =>
    new Promise((_r, rej) => init.signal?.addEventListener("abort", () => rej(new DOMException("timeout", "TimeoutError"))))) as unknown as typeof fetch;
  assertEquals(await envoyerLeadCapi(CAND, { joinUrl: JOIN }, { token: "JETON", fetchFn: lent, delaiMs: 10 }), "erreur");
});

Deno.test("meta_capi : Lead dû seulement au code email vérifié, vraie candidature, pays ouvert", () => {
  assert(leadDu({ test: false, manques: [] }, "email", "ok"));
  assert(!leadDu({ test: false, manques: [] }, "whatsapp", "ok"));
  assert(!leadDu({ test: false, manques: [] }, "email", "deja"));
  assert(!leadDu({ test: false, manques: [] }, "email", "faux"));
  assert(!leadDu({ test: true, manques: [] }, "email", "ok"));
  assert(!leadDu({ test: false, manques: ["pays fermé (BR)"] }, "email", "ok"));
});
