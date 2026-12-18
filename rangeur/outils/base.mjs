// Le rangeur parle à la base par ses quatre fonctions (migration 1122), et rien d'autre.
//
//   NODE_USE_ENV_PROXY=1 node rangeur/outils/base.mjs commencer           > /tmp/…/cartes.json
//   NODE_USE_ENV_PROXY=1 node rangeur/outils/base.mjs lecons [jours]      > /tmp/…/lecons.json
//   NODE_USE_ENV_PROXY=1 node rangeur/outils/base.mjs ranger <rangements.json>
//   NODE_USE_ENV_PROXY=1 node rangeur/outils/base.mjs finir <rangement_id> <compte_rendu.txt>
//
// <rangements.json> : [{ "id": "…", "rangement": "a_importer" | "prochain_batch" | "plus_tard",
//                        "carte": "<id du bloc>" (facultatif pour une carte de label), "raison": "…" }, …]
//
// La clé de service est lue dans SECRET_KEY_SUPABASE_SOPHIA_OS : jamais écrite ni affichée.
import { readFileSync } from "node:fs";

const BASE = process.env.SUPABASE_URL ?? "https://mbikecieskoobeizixig.supabase.co";
const CLE = process.env.SECRET_KEY_SUPABASE_SOPHIA_OS;

if (process.env.HTTPS_PROXY && process.env.NODE_USE_ENV_PROXY !== "1") {
  console.error("Lance-le avec NODE_USE_ENV_PROXY=1 devant node : sans ça, fetch ignore le proxy de la session.");
  process.exit(2);
}
if (!CLE) {
  console.error("SECRET_KEY_SUPABASE_SOPHIA_OS manquante : le rangeur ne peut ni lire ni ranger.");
  process.exit(2);
}

async function rpc(fonction, corps) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${fonction}`, {
    method: "POST",
    headers: { apikey: CLE, authorization: `Bearer ${CLE}`, "content-type": "application/json" },
    body: JSON.stringify(corps ?? {}),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`base : ${fonction} → ${r.status} ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}

const RANGEMENTS = new Set(["a_importer", "prochain_batch", "plus_tard"]);

const k = (n) => (n == null || n === "" ? "?" : Number(n) >= 1000 ? `${Math.round(Number(n) / 100) / 10} k` : String(n));
const jour = (iso) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit" }) : "?");
const court = (s, n) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};
/** Les chiffres relevés par l'éclaireur (leurs noms varient d'une carte à l'autre) : « vues_mediane 12.4 k, posts_10k 5 ». */
const chiffres = (c) => Object.entries(c ?? {})
  .filter(([, v]) => v !== null && v !== "" && typeof v !== "object")
  .map(([n, v]) => `${n} ${typeof v === "number" ? k(v) : court(v, 24)}`).join(", ");
const destination = (x) => (x.decision === "plus_tard" || x.decision === "refuse" ? x.decision : `${x.decision}${x.bloc ? ` → ${x.bloc}` : ""}`);

/** Les leçons en lignes : par label, les corrections de mes rangements, puis les décisions une à une. */
function resumeLecons(d, jours) {
  const l = [];
  l.push(`# Décisions des humains, ${jours} derniers jours`);
  l.push("");
  l.push("## Par label (dans la Bible dont prochain batch · plus tard · refusé)");
  for (const p of d.par_label ?? []) {
    l.push(`- ${p.label} : ${p.dans_la_bible} dans la Bible (dont ${p.prochain_batch} en prochain batch) · ${p.plus_tard} plus tard · ${p.refuse} refusé`);
  }
  l.push("");
  l.push(`## Mes rangements corrigés par un humain (${(d.corrections ?? []).length}) ; laissés tels quels : ${d.ranges_sans_correction ?? 0}`);
  for (const c of d.corrections ?? []) {
    l.push(`- ${jour(c.range_le)} @${c.handle} (${c.sorte}, ${c.label ?? c.concept ?? "?"}, ${c.langue}, ${chiffres(c.chiffres)}) : rangé ${c.range_en}${c.range_bloc ? ` → ${c.range_bloc}` : ""} (« ${court(c.raison_du_rangeur, 120)} ») ; maintenant ${c.maintenant}${c.bloc_maintenant ? ` → ${c.bloc_maintenant}` : ""}${c.raison_refus ? ` (« ${c.raison_refus} »)` : ""}`);
  }
  l.push("");
  l.push("## Décisions une à une (les plus récentes d'abord)");
  for (const x of d.decisions ?? []) {
    const quoi = x.sorte === "concept" ? `concept « ${court(x.concept, 70)} »` : `label ${x.label ?? "?"}`;
    l.push(`- ${jour(x.le)} ${destination(x).toUpperCase()} · @${x.handle} · ${quoi} · ${x.langue} · score ${x.score ?? "?"} · ${chiffres(x.chiffres)} · ${court(x.pourquoi, 150)}${x.risques ? ` · risques : ${court(x.risques, 90)}` : ""}${x.note ? ` · note : ${court(x.note, 90)}` : ""}${x.raison_refus ? ` · refus : « ${x.raison_refus} »` : ""}`);
  }
  return l.join("\n");
}
const [commande, ...args] = process.argv.slice(2);

try {
  if (commande === "commencer") {
    console.log(JSON.stringify(await rpc("sources_rangement_commencer"), null, 1));
  } else if (commande === "lecons") {
    const jours = Number(args.find((a) => /^\d+$/.test(a)) ?? 30);
    const d = await rpc("sources_rangement_lecons", { p_jours: jours });
    if (args.includes("--json")) console.log(JSON.stringify(d, null, 1));
    else console.log(resumeLecons(d, jours));
  } else if (commande === "ranger") {
    if (!args[0]) throw new Error("donne le fichier des rangements");
    const liste = JSON.parse(readFileSync(args[0], "utf8"));
    if (!Array.isArray(liste)) throw new Error("le fichier doit contenir une liste");
    let ok = 0;
    for (const x of liste) {
      if (!x?.id || !RANGEMENTS.has(x.rangement) || !String(x.raison ?? "").trim()) {
        console.log(`✗ ${x?.id ?? "?"} : il faut id, rangement (a_importer, prochain_batch, plus_tard) et raison`);
        continue;
      }
      const r = await rpc("sources_candidats_ranger_auto", {
        p_id: x.id, p_rangement: x.rangement, p_raison: String(x.raison).trim(), p_carte: x.carte ?? null,
      });
      if (r?.ok) ok += 1;
      console.log(r?.ok ? `✓ @${r.handle} → ${r.rangement}` : `✗ ${x.id} : ${r?.erreur ?? "erreur"}`);
    }
    console.log(`${ok} rangée${ok > 1 ? "s" : ""} sur ${liste.length}.`);
  } else if (commande === "finir") {
    if (!args[0] || !args[1]) throw new Error("donne l'id du rangement et le fichier du compte rendu");
    const texte = readFileSync(args[1], "utf8");
    console.log(JSON.stringify(await rpc("sources_rangement_finir", { p_id: args[0], p_compte_rendu: texte })));
  } else {
    console.error("Commande : commencer, lecons [jours], ranger <fichier>, finir <id> <fichier>.");
    process.exit(2);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
