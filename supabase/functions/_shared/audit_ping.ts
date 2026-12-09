/**
 * 08/12 (Max : « le récap des problèmes tous les jours, je l'ai toujours pas sur Slack »). Le récap de l'audit du matin
 * est bien posté dans #os-audit, mais avec le compte Slack de Max (connecteur de la session d'audit) : Slack ne notifie
 * jamais quelqu'un de ses propres messages, le salon ne passe même pas en non lu. Le bot (Sophia OS) envoie donc à Max un
 * DM court avec le lien du récap : ça, il le voit. La partie sans réseau (testée dans audit_ping_test.ts).
 */

/** #os-audit (privé, Max). */
export const CANAL_AUDIT = "C0CNV4RMZEY";
const ESPACE_SLACK = "https://vik-studio-system.slack.com";

export interface PingAudit {
  /** « 08/12 » */
  date: string;
  /** Nombre de points du récap. */
  points: number;
  /** ts du message du récap dans #os-audit. */
  ts: string | null;
  canal?: string | null;
  /** Les titres courts des points (5 au plus affichés). */
  resume?: string[];
}

/** Le lien d'un message Slack (archives/<canal>/p<ts sans le point>) ; null si le ts n'en est pas un. */
export function lienMessageSlack(canal: string, ts: string | null | undefined): string | null {
  if (!ts || !/^\d{9,11}\.\d{6}$/.test(ts) || !/^[CGD][A-Z0-9]{6,}$/.test(canal)) return null;
  return `${ESPACE_SLACK}/archives/${canal}/p${ts.replace(".", "")}`;
}

export function lirePingAudit(body: Record<string, unknown>): PingAudit | { erreur: string } {
  const date = String(body.date ?? "").trim();
  if (!/^\d{2}\/\d{2}$/.test(date)) return { erreur: "date : « JJ/MM »" };
  const points = Number(body.points);
  if (!Number.isInteger(points) || points < 0 || points > 99) return { erreur: "points : un entier de 0 à 99" };
  const resume = Array.isArray(body.resume)
    ? body.resume.map((x) => String(x ?? "").replace(/\s+/g, " ").trim()).filter(Boolean).map((x) => x.slice(0, 140))
    : [];
  return {
    date, points, resume,
    ts: typeof body.ts === "string" && body.ts ? body.ts : null,
    canal: typeof body.canal === "string" && body.canal ? body.canal : CANAL_AUDIT,
  };
}

/** Le DM à Max : le compte, 5 points au plus, le lien vers le fil où il répond. */
export function texteAuditPing(p: PingAudit): string {
  const lien = lienMessageSlack(p.canal ?? CANAL_AUDIT, p.ts);
  const titre = p.points === 0
    ? `📋 *Audit du ${p.date}* : rien à trancher aujourd'hui.`
    : `📋 *Audit du ${p.date}* : ${p.points} point${p.points > 1 ? "s" : ""} à trancher.`;
  const lignes = (p.resume ?? []).slice(0, 5).map((r) => `• ${r}`);
  if ((p.resume ?? []).length > 5) lignes.push(`• … et ${(p.resume ?? []).length - 5} autres`);
  const fin = lien
    ? `Le récap et ton fil de réponse : <${lien}|#os-audit>`
    : "Le récap et ton fil de réponse : #os-audit";
  return [titre, ...lignes, fin].join("\n");
}
