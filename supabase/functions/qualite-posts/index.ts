import {
  construireEtats,
  decider,
  type DonneesQualite,
  lireReglageQualite,
  textePopup,
} from "../_shared/qualite_posts.ts";
import { normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import { assertAuthorised, json, messageErreur, serviceClient } from "../_shared/supabase.ts";

/**
 * Qualité des posts v2 (Max, 04/12 ; migrations 0956-0958) : le passage des pop-ups.
 *
 *   {}                    cron `qualite-posts` (6, 10, 14 et 18 h UTC) ; admin
 *   { simuler: true }     admin : rend ce qui partirait, sans rien écrire
 *
 * Réglage `qualite_v2` :
 *   mode « off » (défaut) : ne fait rien ;
 *   mode « observer »     : recalcule la série du son (liste du vendredi) et journalise les pop-ups qui partiraient
 *                           (qualite_popups_journal, décision « simule »), sans rien envoyer ;
 *   mode « on »           : envoie les pop-ups (posteur_annonces, traduits dans la langue du posteur).
 * Les cas viennent de relecture-auto (relectures_auto.qualite) et du son relevé au scrape. Les règles anti-relance
 * (2 cas, une fois par semaine et par type, jamais pour un post qui marche…) sont dans `_shared/qualite_posts.ts`.
 */

type Supabase = ReturnType<typeof serviceClient>;

const LOT = 200;

async function ecrireSeries(supabase: Supabase, series: ReturnType<typeof construireEtats>["series"]) {
  const maj_at = new Date().toISOString();
  for (let i = 0; i < series.length; i += LOT) {
    const { error } = await supabase
      .from("qualite_musique_series")
      .upsert(series.slice(i, i + LOT).map((s) => ({ ...s, maj_at })), { onConflict: "poster_id" });
    if (error) throw error;
  }
}

Deno.serve(async (request) => {
  const denied = await assertAuthorised(request);
  if (denied) return denied;

  let corps: { simuler?: unknown } = {};
  try {
    corps = (await request.json()) ?? {};
  } catch {
    // corps vide : un passage
  }
  const simuler = corps.simuler === true;
  const supabase = serviceClient();

  try {
    const { data: reglage } = await supabase.from("reglages").select("valeur").eq("cle", "qualite_v2").maybeSingle();
    const r = lireReglageQualite(reglage?.valeur);
    if (r.mode === "off" && !simuler) return json({ ok: true, mode: "off" });

    const { data, error } = await supabase.rpc("qualite_v2_donnees");
    if (error) throw error;
    const { etats, series } = construireEtats((data ?? {}) as DonneesQualite);
    const { envoyer, sauter } = decider(etats, new Date(), r.types);

    const sautsParRaison: Record<string, number> = {};
    for (const s of sauter) sautsParRaison[`${s.type} : ${s.raison}`] = (sautsParRaison[`${s.type} : ${s.raison}`] ?? 0) + 1;
    const signales = series.filter((s) => s.a_signaler).length;

    if (simuler) {
      return json({ ok: true, mode: r.mode, simulation: true, popups: envoyer, sauts: sautsParRaison, vendredi_musique: signales });
    }

    await ecrireSeries(supabase, series);

    const bilan = { envoyes: 0, simules: 0, erreurs: [] as string[] };
    const cache = new Map<string, string>();
    for (const d of envoyer) {
      if (r.mode !== "on") {
        const { error: eJ } = await supabase.from("qualite_popups_journal").upsert(
          { poster_id: d.poster_id, type: d.type, decision: "simule", cle: d.cle, passages: d.passages },
          { onConflict: "poster_id,cle,decision", ignoreDuplicates: true },
        );
        if (eJ) bilan.erreurs.push(eJ.message);
        else bilan.simules += 1;
        continue;
      }
      try {
        const [{ data: lg }, { data: profil }] = await Promise.all([
          supabase.rpc("email_langue_poster", { p_poster: d.poster_id }),
          supabase.from("profiles").select("prenom").eq("id", d.poster_id).maybeSingle(),
        ]);
        const langue = normaliserLangue((lg as string | null) ?? "en");
        const prenom = String(profil?.prenom ?? "").trim().split(/\s+/)[0] || null;
        // Le corps est traduit une fois par langue et par type ; le prénom n'est jamais envoyé au traducteur.
        const cleCache = `${langue}:${d.type}`;
        let corpsTraduit = cache.get(cleCache);
        if (!corpsTraduit) {
          corpsTraduit = (await traduireChamps(supabase, langue, { texte: textePopup(d.type, "{{prenom}}") }, ["{{prenom}}"]))
            .champs.texte ?? textePopup(d.type, "{{prenom}}");
          cache.set(cleCache, corpsTraduit);
        }
        const texte = corpsTraduit.replace("{{prenom}}", prenom ?? "there");
        const { data: insere, error: eA } = await supabase
          .from("posteur_annonces")
          .upsert({ poster_id: d.poster_id, cle: d.cle, texte }, { onConflict: "poster_id,cle", ignoreDuplicates: true })
          .select("id");
        if (eA) throw eA;
        if (insere?.length) bilan.envoyes += 1;
        await supabase.from("qualite_popups_journal").upsert(
          { poster_id: d.poster_id, type: d.type, decision: "envoye", cle: d.cle, passages: d.passages },
          { onConflict: "poster_id,cle,decision", ignoreDuplicates: true },
        );
      } catch (err) {
        bilan.erreurs.push(`${d.poster_id} ${d.type} : ${messageErreur(err)}`);
      }
    }

    console.log(`[qualite-posts] mode ${r.mode} · ${bilan.envoyes} envoyé(s) · ${bilan.simules} simulé(s) · ${signales} à signaler (son)`);
    for (const e of bilan.erreurs) console.log(`[qualite-posts] ERR ${e}`);
    return json({ ok: true, mode: r.mode, ...bilan, sauts: sautsParRaison, vendredi_musique: signales });
  } catch (error) {
    return json({ ok: false, error: messageErreur(error) }, 500);
  }
});
