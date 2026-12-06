/**
 * 05/12 (Max, refonte du support, partie « qualité ») : le suivi quotidien du support envoyé à Max sur WhatsApp.
 * La partie sans réseau ni base (testée dans support_metriques_test.ts) : réglage, jour, lecture des chiffres de
 * support_metriques_jour (migration 0975) et texte du message. L'envoi : action max_metriques (whatsapp/max.ts).
 *
 * Derrière le réglage support_metriques_max ({ mode: "on" | "off", heure?: 9 }), inséré éteint.
 */

export interface ReglageMetriques {
  actif: boolean;
  /** L'heure de Paris de l'envoi (défaut : 9 h). */
  heure: number;
}

/** Le réglage support_metriques_max lu prudemment : tout ce qui n'est pas { mode: "on" } est éteint. */
export function lireReglageMetriques(v: unknown): ReglageMetriques {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const h = Number(r.heure);
  return { actif: r.mode === "on", heure: Number.isInteger(h) && h >= 0 && h <= 23 ? h : 9 };
}

/** Un message de métriques par jour mesuré. */
export const signatureMetriques = (jour: string) => `metriques:${jour}`;

export const estJour = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`)) &&
  new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;

/** Le jour d'avant (AAAA-MM-JJ). */
export function veille(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Les chiffres d'un jour, tels que support_metriques_jour les renvoie. */
export interface MetriquesJour {
  jour: string;
  total: number;
  resolues_sans_humain: number;
  taux_resolution_bot: number | null;
  bot_seul: number;
  taux_bot_seul: number | null;
  escaladees: number;
  encore_ouvertes: number;
  sans_reponse: number;
  rouvertes: number;
  reponses_bot: number;
  reponses_repetees: number;
  personnes_repetees: number;
  captures: number;
  captures_illisibles: number;
  taux_captures_illisibles: number | null;
}

const ENTIERS = [
  "total", "resolues_sans_humain", "bot_seul", "escaladees", "encore_ouvertes", "sans_reponse", "rouvertes", "reponses_bot",
  "reponses_repetees", "personnes_repetees", "captures", "captures_illisibles",
] as const;
const TAUX = ["taux_resolution_bot", "taux_bot_seul", "taux_captures_illisibles"] as const;

/** La sortie de support_metriques_jour lue prudemment ; null si elle n'a pas la forme attendue. */
export function lireMetriques(v: unknown): MetriquesJour | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const r = v as Record<string, unknown>;
  if (!estJour(r.jour)) return null;
  const m: Record<string, unknown> = { jour: r.jour };
  for (const k of ENTIERS) {
    const n = Number(r[k] ?? 0);
    if (!Number.isFinite(n) || n < 0) return null;
    m[k] = Math.round(n);
  }
  for (const k of TAUX) {
    const n = r[k] === null || r[k] === undefined ? null : Number(r[k]);
    m[k] = n === null || !Number.isFinite(n) ? null : n;
  }
  return m as unknown as MetriquesJour;
}

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « vendredi 4 décembre ». */
export function jourEnClair(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`);
  return `${JOURS[d.getUTCDay()]} ${d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`;
}

/** 45.8 → « 45,8 % » ; null → « — ». */
export const pct = (x: number | null | undefined) => (x === null || x === undefined ? "—" : `${String(x).replace(".", ",")} %`);

/** L'écart en points avec la veille : « (veille 45,8 %, −20,8 pts) ». */
function ecart(x: number | null, avant: number | null | undefined): string {
  if (x === null || avant === null || avant === undefined) return "";
  const d = Math.round((x - avant) * 10) / 10;
  const s = d === 0 ? "=" : `${d > 0 ? "+" : "−"}${String(Math.abs(d)).replace(".", ",")} pts`;
  return ` (veille ${pct(avant)}, ${s})`;
}

/**
 * Le message à Max (français) : les chiffres de la veille, comparés à l'avant-veille quand ils sont là.
 * Jamais plus de 3 900 caractères (limite WhatsApp à 4 096).
 */
export function texteMetriques(code: string, m: MetriquesJour, avant: MetriquesJour | null = null, lien: string | null = null): string {
  const lignes = [
    `📊 ${code} · Support du ${jourEnClair(m.jour)}`,
    "",
    `${m.total} demande(s)${avant ? ` (veille : ${avant.total})` : ""}`,
    `✅ Réglées sans humain : ${m.resolues_sans_humain} (${pct(m.taux_resolution_bot)})${ecart(m.taux_resolution_bot, avant?.taux_resolution_bot)}`,
    `💬 Bot seul (sans escalade ni équipe) : ${m.bot_seul} (${pct(m.taux_bot_seul)})`,
    `🆘 Escaladées : ${m.escaladees} · encore ouvertes : ${m.encore_ouvertes} · sans réponse : ${m.sans_reponse}`,
    `🔁 Rouvertes : ${m.rouvertes}`,
    `♻️ Réponses répétées : ${m.reponses_repetees} sur ${m.reponses_bot}${m.personnes_repetees ? ` (${m.personnes_repetees} personne(s))` : ""}${
      avant ? ` (veille : ${avant.reponses_repetees})` : ""
    }`,
    `🖼️ Captures illisibles : ${m.captures_illisibles} sur ${m.captures}${m.captures ? ` (${pct(m.taux_captures_illisibles)})` : ""}`,
  ];
  if (lien) lignes.push("", lien);
  lignes.push("", "« grok ? » en citant ce message pour une analyse.");
  return lignes.join("\n").slice(0, 3900);
}
