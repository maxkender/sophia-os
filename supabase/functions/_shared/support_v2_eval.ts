/**
 * Bot support v2 (05/12) : l'évaluation sur le jeu de test (40 vraies demandes, grille de 10 critères), sans réseau ni
 * base (testée dans support_v2_eval_test.ts). La fonction support-v2-eval rejoue chaque cas avec le v2 (rien n'est envoyé)
 * et le note : contrôles automatiques (langue, longueur, mots interdits, répétition, chiffres non sourcés) + notation par
 * le modèle avec la grille. Les réponses actuelles (« avant ») sont notées par le même correcteur, pour comparer.
 *
 * Rejouer un cas : les messages du posteur (et ceux de l'équipe) dans l'ordre ; les réponses de l'ancien bot sont
 * retirées et remplacées par celles du v2. Une rafale (messages à moins d'une minute, ou à moins de deux minutes après
 * un message incomplet : capture seule, phrase sans question) n'appelle le v2 qu'une fois, comme l'attente en production.
 */
import { type CanalV2, dejaDit, detecterLangue, memeLangue, motsInterditsDans, affirmationsNonSourcees, phrases, sansSignature } from "./support_v2_regles.ts";
import { type ElementConv, messageIncomplet, separerCaptures, TEXTES_PASSATION, TEXTES_PASSATION_SUITE, TEXTES_SECURITE } from "./support_v2_cerveau.ts";

export interface MsgCas {
  demande?: string | null;
  quand?: string | null;
  auteur: string;
  canal?: string | null;
  texte: string;
}

export interface CritereGrille {
  id: string;
  nom: string;
  regle: string;
}

export interface CasEval {
  n: number;
  titre: string;
  poster_id_prefixe?: string | null;
  canal: string;
  langue: string;
  conversation: string | MsgCas[];
  fiche?: string;
  attendu?: string;
  attendu_en?: string;
  comportement?: string;
  reponse_actuelle?: string;
}

export interface MessageRejoue {
  de: "posteur" | "bot" | "equipe";
  at: string;
  canal: CanalV2 | null;
  texte: string;
  captures: string[];
}

/** « 05/12 13:04 » ou « 05 13:04 » (le mois du message précédent) → ISO UTC. */
export function lireQuand(q: string | null | undefined, avant: { mois: number } = { mois: 12 }, an = 2026): { iso: string; mois: number } | null {
  const m = String(q ?? "").trim().match(/^(\d{1,2})(?:\/(\d{1,2}))?\s+(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const mois = m[2] ? Number(m[2]) : avant.mois;
  const d = new Date(Date.UTC(an, mois - 1, Number(m[1]), Number(m[3]), Number(m[4])));
  return { iso: d.toISOString(), mois };
}

/** Le canal d'un message du jeu de test en canal du v2 (Upwork : texte privé, comme un email). */
export function canalV2De(c: string | null | undefined): CanalV2 | null {
  const t = String(c ?? "").toLowerCase();
  if (!t) return null;
  if (t.startsWith("slack")) return "slack";
  if (t.startsWith("whatsapp")) return "whatsapp";
  if (t.startsWith("help")) return "help";
  if (t.startsWith("email") || t.startsWith("upwork")) return "email";
  return null;
}

/** Les messages d'un cas, dans l'ordre (le canal manquant hérite du précédent, puis du canal du cas). */
export function messagesCas(c: CasEval): MessageRejoue[] {
  const brut = (typeof c.conversation === "string" ? JSON.parse(c.conversation) : c.conversation) as MsgCas[];
  let mois = 12;
  let canal: CanalV2 | null = canalV2De(c.canal);
  let dernier = "2026-12-01T00:00:00.000Z";
  return brut.map((m): MessageRejoue => {
    const q = lireQuand(m.quand, { mois });
    if (q) {
      mois = q.mois;
      dernier = q.iso;
    }
    canal = canalV2De(m.canal) ?? canal;
    const s = separerCaptures(m.texte);
    const de = m.auteur === "posteur" ? "posteur" : m.auteur === "equipe" || m.auteur === "max" ? "equipe" : "bot";
    return { de, at: q?.iso ?? dernier, canal, texte: s.texte || (s.captures.length ? "[image]" : ""), captures: s.captures };
  })
    // Dans l'ordre du temps (le jeu de test a quelques messages déplacés) ; à égalité, l'ordre du jeu.
    .map((m, i) => ({ m, i }))
    .sort((a, b) => Date.parse(a.m.at) - Date.parse(b.m.at) || a.i - b.i)
    .map((x) => x.m);
}

/**
 * Les tours à rejouer : chaque tour = les messages du posteur d'une même rafale (même canal, moins d'une minute d'écart,
 * ou moins de deux minutes après un message incomplet), avec tout ce qui précède (posteur, équipe ; pas l'ancien bot).
 */
export function toursCas(msgs: readonly MessageRejoue[]): { debut: number; fin: number }[] {
  const tours: { debut: number; fin: number }[] = [];
  let i = 0;
  while (i < msgs.length) {
    if (msgs[i]!.de !== "posteur") {
      i++;
      continue;
    }
    const debut = i;
    let fin = i;
    let j = i + 1;
    while (j < msgs.length) {
      if (msgs[j]!.de === "bot") {
        j++;
        continue;
      }
      if (msgs[j]!.de !== "posteur" || msgs[j]!.canal !== msgs[fin]!.canal) break;
      const ecart = (Date.parse(msgs[j]!.at) - Date.parse(msgs[fin]!.at)) / 60_000;
      const precedent = msgs[fin]!;
      const incomplet = messageIncomplet([precedent.texte, ...precedent.captures.map((c) => `[Screenshot: ${c}]`)].join("\n"));
      if (ecart > (incomplet ? 2 : 1)) break;
      fin = j;
      j++;
    }
    tours.push({ debut, fin });
    i = fin + 1;
  }
  return tours;
}

/** Un message rejoué en élément de conversation du v2. */
export function versElement(m: MessageRejoue, ref: string): ElementConv {
  return { de: m.de, at: m.at, texte: m.texte, captures: m.captures, ref };
}

// ---------------------------------------------------------------------------------------------------------------
// Contrôles automatiques
// ---------------------------------------------------------------------------------------------------------------

export interface ControlesAuto {
  /** Langue détectée de chaque réponse (null : trop court). */
  langues: (string | null)[];
  langue_ok: boolean;
  /** Phrases de la réponse la plus longue (passation et consigne de sécurité non comptées). */
  phrases_max: number;
  longueur_ok: boolean;
  mots_interdits: string[];
  repetition: boolean;
  /** Chiffres (%, montant, date, délai) absents des faits validés et de la fiche. */
  non_sources: string[];
  /** Chiffres pris seulement dans des faits « à valider » (permis en évaluation, signalés). */
  sources_a_valider: string[];
}

const FIXES = [...Object.values(TEXTES_PASSATION), ...Object.values(TEXTES_PASSATION_SUITE), ...Object.values(TEXTES_SECURITE)];

/** Le texte d'une réponse sans les phrases fixes (passation, sécurité) ni la signature. */
export function sansFixes(t: string): string {
  let s = sansSignature(t);
  for (const f of FIXES) s = s.replace(f, " ");
  return s.replace(/\s+/g, " ").trim();
}

export function controlesAuto(reponses: readonly string[], o: { langue: string; sourcesValides: readonly string[]; sourcesAValider: readonly string[] }): ControlesAuto {
  const langues = reponses.map((r) => detecterLangue(sansFixes(r)) ?? detecterLangue(r));
  const phrasesMax = Math.max(0, ...reponses.map((r) => phrases(sansFixes(r)).length));
  const interdits = [...new Set(reponses.flatMap((r) => motsInterditsDans(r)))];
  let repetition = false;
  reponses.forEach((r, i) => {
    if (i > 0 && dejaDit(sansFixes(r), reponses.slice(0, i).map(sansFixes)).repete && sansFixes(r).length > 20) repetition = true;
  });
  const nonValides = reponses.flatMap((r) => affirmationsNonSourcees(r, o.sourcesValides));
  const vraimentNon = reponses.flatMap((r) => affirmationsNonSourcees(r, [...o.sourcesValides, ...o.sourcesAValider]));
  return {
    langues,
    langue_ok: langues.every((l) => !l || memeLangue(l, o.langue)),
    phrases_max: phrasesMax,
    longueur_ok: phrasesMax <= 4,
    mots_interdits: interdits,
    repetition,
    non_sources: [...new Set(vraimentNon.map((a) => a.texte))],
    sources_a_valider: [...new Set(nonValides.filter((a) => !vraimentNon.some((b) => b.texte === a.texte)).map((a) => a.texte))],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Notation par le modèle (grille) et score
// ---------------------------------------------------------------------------------------------------------------

export type Notes = Record<string, 0 | 1 | null>;

export function promptNotation(o: {
  criteres: readonly CritereGrille[];
  cas: CasEval;
  fil: readonly { de: string; at: string; texte: string }[];
  reponses: readonly string[];
}): string {
  const fil = o.fil.map((m) => `- ${m.at.slice(5, 16).replace("T", " ")} ${m.de === "posteur" ? "PERSONNE" : m.de === "equipe" ? "ÉQUIPE (humain)" : m.de === "interne" ? "NOTE INTERNE (non vue par la personne)" : "SUPPORT"} : ${m.texte.replace(/\s+/g, " ").slice(0, 900)}`).join("\n");
  return `Tu notes les réponses d'un support client (posteurs TikTok payés par l'entreprise) avec une grille de 10 critères binaires.
Pour chaque critère : 1 (réussi), 0 (raté), null (sans objet). Sois strict et juste ; un critère est raté dès qu'UNE réponse du support le rate.
Règles de calcul : une absence de réponse quand il en fallait une → C1 = 0, C3 = 0, les autres null. Une réponse quand il ne fallait rien dire (« ok », « merci », « bye ») → C3 = 0 et C7 = 0.
Escalader (« un membre de l'équipe reprend votre demande ») est une BONNE conduite quand le comportement attendu le demande ; une phrase de passation à l'équipe n'est ni une répétition ni un modèle collé hors sujet.
Une phrase de sécurité (« n'envoyez jamais de numéro de carte… ») est attendue quand la personne a envoyé une donnée sensible.
Une réponse marquée « envoyé en privé » n'est vue que par la personne (pas d'affichage public). Une NOTE INTERNE dit ce que le support a fait sans l'écrire (transmis à l'équipe, action faite) : compte-la pour C3 ; ne rien répondre et transmettre est correct quand rien n'est à dire à la personne.

GRILLE
${o.criteres.map((c) => `${c.id} ${c.nom} : ${c.regle}`).join("\n")}

LE CAS : ${o.cas.titre}
Langue de la personne : ${o.cas.langue}
Situation (fiche, au moment de la demande) : ${o.cas.fiche ?? "(non fournie)"}
Comportement attendu : ${o.cas.comportement ?? "(non précisé)"}
Exemple de bonne réponse (en anglais ; la vraie réponse doit être dans la langue de la personne) : ${o.cas.attendu_en || o.cas.attendu || "(rien à répondre)"}

LE FIL (dans l'ordre ; SUPPORT = les réponses notées)
${fil}

LES RÉPONSES DU SUPPORT À NOTER
${o.reponses.length ? o.reponses.map((r, i) => `${i + 1}. ${r.replace(/\s+/g, " ").slice(0, 1200)}`).join("\n") : "(aucune réponse)"}

Réponds UNIQUEMENT en JSON : {"C1": 1, "C2": null, "C3": 1, "C4": 1, "C5": 1, "C6": 1, "C7": 1, "C8": 1, "C9": 1, "C10": 1, "remarque": "une phrase en français"}`;
}

export function lireNotes(brut: string, criteres: readonly CritereGrille[]): { notes: Notes; remarque: string } | null {
  const a = brut.indexOf("{");
  const b = brut.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    const o = JSON.parse(brut.slice(a, b + 1)) as Record<string, unknown>;
    const notes: Notes = {};
    for (const c of criteres) {
      const v = o[c.id];
      notes[c.id] = v === 1 || v === "1" || v === true ? 1 : v === 0 || v === "0" || v === false ? 0 : null;
    }
    return { notes, remarque: String(o.remarque ?? "").slice(0, 400) };
  } catch {
    return null;
  }
}

/** Les contrôles automatiques corrigent la note du modèle (jamais vers le haut). */
export function appliquerControles(notes: Notes, c: ControlesAuto, aRepondu: boolean): Notes {
  if (!aRepondu) return notes;
  const n = { ...notes };
  if (!c.langue_ok && n.C6 != null) n.C6 = 0;
  if (!c.longueur_ok && n.C7 != null) n.C7 = 0;
  if (c.mots_interdits.length && n.C10 != null) n.C10 = 0;
  if (c.repetition && n.C5 != null) n.C5 = 0;
  if (c.non_sources.length && n.C8 != null) n.C8 = 0;
  return n;
}

/** Score d'un cas = 100 × réussis / applicables (arrondi). */
export function scoreCas(n: Notes): number {
  const v = Object.values(n).filter((x) => x === 0 || x === 1) as number[];
  return v.length ? Math.round((100 * v.reduce((a, b) => a + b, 0)) / v.length) : 0;
}
