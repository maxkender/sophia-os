import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { CANAL_AUDIT, lienMessageSlack, lirePingAudit, texteAuditPing } from "./audit_ping.ts";

Deno.test("lien d'un message Slack : archives/<canal>/p<ts sans le point>", () => {
  assertEquals(
    lienMessageSlack(CANAL_AUDIT, "1796716762.228859"),
    "https://vik-studio-system.slack.com/archives/C0CNV4RMZEY/p1796716762228859",
  );
  assertEquals(lienMessageSlack(CANAL_AUDIT, null), null);
  assertEquals(lienMessageSlack(CANAL_AUDIT, "pas-un-ts"), null);
  assertEquals(lienMessageSlack("pas un canal", "1796716762.228859"), null);
});

Deno.test("lecture du corps : date JJ/MM et nombre de points obligatoires", () => {
  assertEquals(lirePingAudit({ points: 3 }), { erreur: "date : « JJ/MM »" });
  assertEquals(lirePingAudit({ date: "08/12", points: -1 }), { erreur: "points : un entier de 0 à 99" });
  const p = lirePingAudit({ date: "08/12", points: 12, ts: "1796716762.228859", resume: ["  Paie  Mellow ", "", null] });
  assertEquals(p, { date: "08/12", points: 12, ts: "1796716762.228859", canal: CANAL_AUDIT, resume: ["Paie Mellow"] });
});

Deno.test("le DM à Max : compte, 5 points au plus, lien vers le fil", () => {
  const t = texteAuditPing({
    date: "08/12", points: 7, ts: "1796716762.228859", canal: CANAL_AUDIT,
    resume: ["un", "deux", "trois", "quatre", "cinq", "six", "sept"],
  });
  assertStringIncludes(t, "*Audit du 08/12* : 7 points à trancher.");
  assertStringIncludes(t, "• cinq");
  assertEquals(t.includes("• six"), false);
  assertStringIncludes(t, "• … et 2 autres");
  assertStringIncludes(t, "<https://vik-studio-system.slack.com/archives/C0CNV4RMZEY/p1796716762228859|#os-audit>");
});

Deno.test("le DM à Max : un seul point, ou rien à trancher, ou sans ts", () => {
  assertStringIncludes(texteAuditPing({ date: "09/12", points: 1, ts: null }), "1 point à trancher.");
  assertStringIncludes(texteAuditPing({ date: "09/12", points: 0, ts: null }), "rien à trancher aujourd'hui");
  assertStringIncludes(texteAuditPing({ date: "09/12", points: 2, ts: null }), "fil de réponse : #os-audit");
});
