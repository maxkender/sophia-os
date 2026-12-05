/**
 * Bot support v2 (05/12, Max : « le support est trop bête… il comprend tout le contexte, il voit les captures et il agit
 * au lieu de juste parler »). La partie SANS réseau ni base (testée dans support_v2_regles_test.ts) :
 *
 *   - le type d'un message (accusé « ok / bye / merci / emoji », média seul, réponse courte « Nincsen », vraie question) ;
 *   - le rattachement à une conversation (même fil Slack, WhatsApp dans les 30 min, demande encore ouverte) ;
 *   - la similarité de deux textes (le bot ne répète jamais une réponse déjà donnée, « même question 2 fois ») ;
 *   - les déclencheurs d'escalade immédiate (demande un humain, « je ne parle qu'à des bots », menace, données sensibles) ;
 *   - le masquage des données sensibles (numéro de carte, IBAN) : jamais recopiées, jamais envoyées au modèle ;
 *   - le non-posteur (client d'une appli : App Store / Google Play ; candidat Join : à Adrien) ;
 *   - la langue d'un texte (mots outils, sans réseau) ;
 *   - les contrôles après génération : longueur, mots interdits, annonce Mellow collée, renvoi Slack ↔ dashboard,
 *     affirmations chiffrées (%, montant, date, délai) qui doivent se retrouver dans les faits validés ou la fiche.
 */

// « \b » de JavaScript ne connaît que l'ASCII (même avec le drapeau u) : « şikayet », « ügyvéd », « țeapă » ne passaient
// pas. reU remplace chaque « \b » par une frontière de mot Unicode et chaque « \w » (hors classe) par une lettre Unicode.
const UB = "(?:(?<=[\\p{L}\\p{N}_])(?![\\p{L}\\p{N}_])|(?<![\\p{L}\\p{N}_])(?=[\\p{L}\\p{N}_]))";
export function reU(source: string, flags = "iu"): RegExp {
  return new RegExp(source.replaceAll("\\b", UB).replaceAll("\\w", "[\\p{L}\\p{N}_]"), flags);
}

// ---------------------------------------------------------------------------------------------------------------
// Texte : normalisation, phrases, similarité
// ---------------------------------------------------------------------------------------------------------------

/** Minuscules, sans accents, ponctuation en espaces. */
export function normaliser(t: string): string {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}@.'%$€ ]+/gu, " ").replace(/\s+/g, " ").trim();
}

/** La signature « — the Vik Studios team » (toutes langues) retirée. */
export function sansSignature(t: string): string {
  return t.replace(/\n*\s*[—–-]\s*[^\n]*vik studios[^\n]*$/i, "").replace(/\s*(the\s+)?vik studios team\.?\s*$/i, "").trim();
}

/** Les phrases d'un texte (une fin de phrase = . ! ? suivi d'un espace ; « 1.5 % », « e.g. » ou un lien ne coupent pas). */
export function phrases(t: string): string[] {
  const s = sansSignature(t).replace(/\s+/g, " ").trim();
  if (!s) return [];
  return s.split(/(?<=[.!?…])\s+(?=[\p{Lu}\p{N}"'(¿¡«])/u).map((p) => p.trim()).filter((p) => p.length > 1);
}

function trigrammes(t: string): Map<string, number> {
  const n = normaliser(sansSignature(t)).replace(/[.']/g, " ").replace(/\s+/g, " ");
  const m = new Map<string, number>();
  const s = ` ${n} `;
  for (let i = 0; i + 3 <= s.length; i++) {
    const g = s.slice(i, i + 3);
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

/** Similarité cosinus des trigrammes de caractères (0 à 1), indépendante de la langue. */
export function similarite(a: string, b: string): number {
  const x = trigrammes(a);
  const y = trigrammes(b);
  if (!x.size || !y.size) return 0;
  let dot = 0;
  let nx = 0;
  let ny = 0;
  for (const [g, v] of x) {
    nx += v * v;
    const w = y.get(g);
    if (w) dot += v * w;
  }
  for (const v of y.values()) ny += v * v;
  return dot / Math.sqrt(nx * ny);
}

export const SEUIL_REPETITION = 0.72;

/** La réponse a-t-elle déjà été donnée (à cette personne) ? Rend la plus proche. */
export function dejaDit(reponse: string, precedentes: readonly string[], seuil = SEUIL_REPETITION): { repete: boolean; score: number; avec: string | null } {
  let meilleur = 0;
  let avec: string | null = null;
  for (const p of precedentes) {
    if (!p?.trim()) continue;
    const s = similarite(reponse, p);
    if (s > meilleur) {
      meilleur = s;
      avec = p;
    }
  }
  return { repete: meilleur >= seuil, score: Math.round(meilleur * 100) / 100, avec };
}

// ---------------------------------------------------------------------------------------------------------------
// Type d'un message et rattachement à une conversation
// ---------------------------------------------------------------------------------------------------------------

export type TypeMessage = "vide" | "accuse" | "salutation" | "media_seul" | "reponse_courte" | "question";

/** Un bonjour seul (sans question) : on attend la question qui suit, on n'y répond pas. */
const SALUTATION = new RegExp(
  "^(" + [
    "h(i|ello|ey|ola|allo|ej)+( there)?", "hiya", "good (morning|afternoon|evening|day)", "greetings", "yo",
    "bonjour", "bonsoir", "salut", "coucou", "buenos d[ií]as", "buenas( tardes| noches)?", "ol[aá]", "oi", "bom dia", "boa (tarde|noite)",
    "buongiorno", "buonasera", "salve", "guten (tag|morgen|abend)", "servus", "moin", "hoi", "goedemorgen", "goedemiddag",
    "szia(sztok)?", "sziasztok", "hell[oó]", "j[óo] napot( kívánok| kivanok)?", "j[óo] reggelt", "cze[śs][ćc]", "dzie[ńn] dobry", "witam",
    "merhaba", "selam", "iyi g[üu]nler", "g[üu]nayd[ıi]n", "bun[ăa] ziua", "bun[ăa]", "salutare", "dobr[ýy] den", "dobr[ée] r[áa]no", "ahoj", "čau", "cau",
    "zdravo", "dobar dan", "pozdrav", "bok", "dober dan", "γεια( σας| σου)?", "καλημέρα", "здравствуйте", "привет", "добрый день", "добрий день", "вітаю",
    "مرحبا", "السلام عليكم", "hej", "hallo", "god morgen", "labdien", "laba diena", "tere",
  ].join("|") + ")(\\s+(team|everyone|all|guys|again|sir|madam|ladies|there|tout le monde|à tous|a todos|a tutti|everybody))?$",
  "iu",
);

const ACCUSE = new RegExp(
  "^(" + [
    "ok(ay|e|i)?", "k+", "kk", "oki", "okey", "dak", "d'?accord", "dacord", "vale", "va bene", "tamam(dır)?", "rendben", "jo", "jó", "oké", "dobre", "dobrze", "fine",
    "thanks?( you)?( so much| a lot| very much)?", "thank u", "thx", "ty", "tysm", "merci( beaucoup)?", "gracias", "muchas gracias", "obrigad[oa]", "grazie( mille)?",
    "danke( schön| sehr)?", "dzięki", "dziekuje", "dziękuję", "köszönöm", "koszonom", "köszi", "koszi", "teşekkür(ler| ederim)", "tesekkurler", "sağol", "sagol",
    "mulțumesc", "multumesc", "mersi", "hvala", "děkuji", "dekuji", "díky", "ďakujem", "dakujem", "hvala lepa", "bedankt", "dank je", "tack", "takk", "kiitos",
    "ευχαριστώ", "спасибо", "благодаря", "дякую", "شكرا",
    "bye( bye)?", "goodbye", "good bye", "see you", "ciao", "au revoir", "adios", "adiós", "tchau", "viszlát", "szia", "pa pa", "do widzenia", "görüşürüz", "la revedere", "doviđenja", "dovidjenja",
    "no,? thank you,? bye", "no thanks?", "nope", "great", "perfect", "parfait", "perfecto", "perfetto", "super", "cool", "nice", "noted", "got it", "understood", "alright", "all right",
    "good", "very good", "excellent", "👍", "🙏", "❤️", "✅", "👌", "😊", "🙂",
  ].join("|") + ")(\\s+(thanks?|thank you|merci|gracias|danke|köszönöm|bye|you|a lot|so much|team|again|x+|xo+|:\\)|:d|😊|🙂|❤️|🙏|👍))*$",
  "iu",
);

/** Les messages WhatsApp sans texte arrivent comme « [image] », « [video] », « [reaction] »… */
const PLACEHOLDER_MEDIA = /^\[(image|video|document|sticker|audio|voice|media|file|photo)\]$/i;
const PLACEHOLDER_REACTION = /^\[(reaction|reaction_removed|unsupported|unknown|system|button)\]$/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

/**
 * Le type d'un message : accusé (pas de réponse), média seul (on attend la question qui suit), réponse courte (elle se lit
 * avec la conversation : « Nincsen », « no », une adresse email), ou vraie question.
 */
export function typeMessage(texte: string | null | undefined, o: { media?: boolean } = {}): TypeMessage {
  const t = (texte ?? "").trim();
  if (!t) return o.media ? "media_seul" : "vide";
  if (PLACEHOLDER_MEDIA.test(t)) return "media_seul";
  if (PLACEHOLDER_REACTION.test(t)) return "accuse";
  // Seulement des emojis, des points d'exclamation, des « :+1: » : un accusé.
  if (/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\s‍️!.?]+$/u.test(t) && !/^\?+$/.test(t)) return "accuse";
  if (/^(:[a-z0-9_+-]+:\s*)+$/i.test(t)) return "accuse";
  const n = t.toLowerCase().replace(/[!.,;:\s]+$/u, "").replace(/^[!.,;:\s]+/u, "").replace(/\s+/g, " ");
  if (n.length < 2 && !/\?/.test(t)) return "accuse";
  if (ACCUSE.test(n)) return "accuse";
  if (SALUTATION.test(n)) return "salutation";
  const mots = n.split(" ").filter(Boolean);
  if (EMAIL.test(t) && mots.length <= 4) return "reponse_courte";
  if (mots.length <= 3 && !/\?/.test(t)) return "reponse_courte";
  return "question";
}

/** Fenêtre WhatsApp : un message dans les 30 min du précédent (entrant ou sortant) continue la conversation. */
export const FENETRE_WHATSAPP_MIN = 30;
/** Une demande « encore ouverte » : pas résolue ni fermée, et active il y a moins de 48 h. */
export const DEMANDE_OUVERTE_H = 48;
const STATUTS_FERMES = new Set(["resolu", "ferme", "annule", "doublon", "spam"]);

export type CanalV2 = "whatsapp" | "slack" | "help" | "email";

export interface DerniereActivite {
  demande_id: string;
  statut: string | null;
  /** La dernière activité (message du posteur, réponse du bot ou de l'équipe). */
  at: string;
  /** Slack : le fil (ts du message parent) de cette demande. */
  fil?: string | null;
  canal: CanalV2;
}

/**
 * Le message rejoint-il une conversation existante ? Même fil Slack ; WhatsApp dans les 30 min de la dernière activité ;
 * même posteur sur le même canal tant que la demande est ouverte. Rend l'id de la demande, ou null (nouvelle conversation).
 */
export function rattacherConversation(
  m: { canal: CanalV2; at: string; fil?: string | null },
  dernieres: readonly DerniereActivite[],
): { demande_id: string; pourquoi: "fil_slack" | "fenetre_whatsapp" | "demande_ouverte" } | null {
  const t = Date.parse(m.at);
  if (m.canal === "slack" && m.fil) {
    const f = dernieres.find((d) => d.canal === "slack" && d.fil === m.fil);
    if (f) return { demande_id: f.demande_id, pourquoi: "fil_slack" };
  }
  const memeCanal = dernieres.filter((d) => d.canal === m.canal).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const derniere = memeCanal[0];
  if (!derniere) return null;
  const ecartMin = (t - Date.parse(derniere.at)) / 60_000;
  if (m.canal === "whatsapp" && ecartMin >= 0 && ecartMin <= FENETRE_WHATSAPP_MIN) return { demande_id: derniere.demande_id, pourquoi: "fenetre_whatsapp" };
  const ouverte = memeCanal.find((d) => !STATUTS_FERMES.has(String(d.statut ?? "")) && (t - Date.parse(d.at)) / 3_600_000 <= DEMANDE_OUVERTE_H);
  // Slack : un nouveau message hors fil rejoint la demande ouverte du même posteur dans le même salon.
  if (ouverte) return { demande_id: ouverte.demande_id, pourquoi: "demande_ouverte" };
  return null;
}

/** Les messages d'une conversation regroupés en tours (WhatsApp : messages à moins de 30 min l'un de l'autre). */
export function decouperFenetres<T extends { at: string }>(messages: readonly T[], minutes = FENETRE_WHATSAPP_MIN): T[][] {
  const tries = [...messages].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const groupes: T[][] = [];
  for (const m of tries) {
    const g = groupes[groupes.length - 1];
    if (g && (Date.parse(m.at) - Date.parse(g[g.length - 1]!.at)) / 60_000 <= minutes) g.push(m);
    else groupes.push([m]);
  }
  return groupes;
}

// ---------------------------------------------------------------------------------------------------------------
// Déclencheurs d'escalade immédiate
// ---------------------------------------------------------------------------------------------------------------

/** Il demande à parler à une personne (toutes langues courantes). */
const DEMANDE_HUMAIN = reU([
  "\\b(real|actual|live)\\s+(person|human|people|agent|someone)\\b", "\\b(talk|speak|chat)\\s+(to|with)\\s+(a\\s+)?(human|person|someone|somebody|agent|manager|max|adrien|the team|your team|a real)",
  "\\bhuman\\s+(being|support|agent|please)\\b", "\\b(i want|i need|can i have|give me|connect me)\\s+(to\\s+)?(a\\s+)?(human|person|agent|manager|real person)",
  "\\bune?\\s+(vraie\\s+personne|humain|personne r[ée]elle)\\b", "\\bparler\\s+(à|a|avec)\\s+(un|une|quelqu)", "\\bpersona\\s+real\\b", "\\bhablar\\s+con\\s+(una\\s+persona|alguien|un\\s+humano|un\\s+agente)",
  "\\bpessoa\\s+real\\b", "\\bfalar\\s+com\\s+(uma\\s+pessoa|algu[ée]m|um\\s+humano)", "\\bpersona\\s+vera\\b", "\\bparlare\\s+con\\s+(una\\s+persona|qualcuno|un\\s+operatore)",
  "\\b(echte[nr]?\\s+(person|mensch(en)?)|mit\\s+(einem\\s+)?menschen)\\b", "\\b(igazi|val[óo]di|[ée]l[őo])\\s+(ember|szem[ée]ly|emberrel)", "\\bemberrel\\s+(szeretn[ée]k|besz[ée]l)",
  "\\b(prawdziw[aąy]|żyw[aąy])\\s+(osob|człowiek)", "\\b(z\\s+)?człowiekiem\\b", "\\bger[çc]ek\\s+(bir\\s+)?(insan|ki[şs]i)", "\\byetkili(\\s+biri)?(yle|ile)\\b", "\\bpersoan[ăa]\\s+real[ăa]\\b",
  "\\b(stvarn|živ)[aou]m?\\s+(osob|čovjek|covjek|človek)", "\\bskutečn[ýy]m?\\s+(člověk|clovek)", "\\bre[aá]ln[aey]\\s+osob",
].join("|"), "iu");

/** Il dit qu'il ne parle qu'à des bots / à une machine / que les réponses sont automatiques. */
const PARLE_A_UN_BOT = reU([
  "\\b(only|just|always)\\s+(talking|speaking|chatting)?\\s*(to|with)\\s+(a\\s+)?(bots?|robots?|machines?|ai)\\b", "\\bare\\s+you\\s+(a\\s+)?(bot|robot|machine|ai|human|real)\\b",
  "\\b(is\\s+this|this\\s+is)\\s+(a\\s+)?(bot|robot|automated|automatic|ai)\\b", "\\b(automatic|automated|copy[-\\s]?paste[d]?|same)\\s+(answers?|replies|responses|messages?)\\b",
  "\\b(stop|no more)\\s+(bot|automatic)", "\\bque\\s+des\\s+(bots?|robots?|r[ée]ponses\\s+automatiques)", "\\b(t'es|tu es|vous [êe]tes|c'est)\\s+un\\s+(bot|robot)\\b",
  "\\b(eres|es)\\s+un\\s+(bot|robot)\\b", "\\bsolo\\s+(bots?|robots?|respuestas\\s+autom[áa]ticas)", "\\b(sei|è)\\s+un\\s+(bot|robot)\\b", "\\b(bist du|ist das)\\s+ein\\s+(bot|roboter)\\b",
  "\\b(robot|bot|g[ée]p)(pal|pel|tal|tel)\\b", "\\bautomata\\s+v[áa]lasz", "\\b(z\\s+)?(botem|robotem)\\b", "\\b(bot|robot)(la|le)\\s+(konu[şs]|yaz[ıi][şs])", "\\b(ești|esti)\\s+un\\s+(bot|robot)\\b",
  "\\bsamo\\s+(bot|robot)", "\\bjen\\s+(bot|robot)",
].join("|"), "iu");

/** Menace : plainte, remboursement exigé, avocat, rétrofacturation, police, tribunal, signalement public. */
const MENACE = reU([
  "\\b(complain(t)?|lawsuit|sue\\s+you|lawyer|attorney|legal\\s+action|chargeback|charge\\s+back|dispute\\s+the\\s+(charge|payment)|police|court|consumer\\s+protection|report\\s+you|scam(mer|mers)?)\\b",
  "\\b(plainte|porter\\s+plainte|avocat|tribunal|rembourse(z|ment)\\s+(sinon|ou)|arnaque|escroc)\\b", "\\b(denuncia(r|ré)?|demanda(r|ré)|abogad[oa]|reclamaci[óo]n|estafa|polic[íi]a)\\b",
  "\\b(den[úu]ncia|advogad[oa]|processar|golpe)\\b", "\\b(denuncia|avvocat[oa]|truffa)\\b", "\\b(anzeige\\s+(erstatten|machen)|anwalt|klage|betrug|polizei)\\b",
  "\\b(feljelent\\w*|panasz\\w*|[üu]gyv[ée]d\\w*|rend[őo]rs[ée]g\\w*|csal[áa]s|bírós[áa]g\\w*|birosag\\w*)\\b", "\\b(skarg\\w*|prawnik\\w*|oszust\\w*|policj\\w*|sąd\\w*)\\b",
  "\\b([şs]ikayet\\w*|avukat\\w*|doland[ıi]r\\w*|mahkeme\\w*|tüketici\\s+hakem)\\b", "\\b(plângere|plangere|avocat|țeapă|teapa|poliți[ae]|politia)\\b",
  "\\b(tužb\\w*|tuzb\\w*|advokat\\w*|prevar\\w*|policij\\w*)\\b", "\\b(stížnost|stiznost|právník|pravnik|podvod)\\b",
].join("|"), "iu");

/** Un remboursement demandé (pas forcément une menace : le client d'une appli, par exemple). */
const REMBOURSEMENT = reU(/\b(refund|money\s+back|rembours\w*|reembols\w*|rimbors\w*|r[üu]ckerstatt\w*|erstattung|visszat[ée]r[íi]t\w*|zwrot\w*|iade\w*|para\s+iadesi|ramburs\w*|povrat\s+novca|vr[áa]cen[íi]\s+pen[ěe]z)\b/iu.source);

export function demandeHumain(t: string): boolean {
  return DEMANDE_HUMAIN.test(t.replace(/[’‘]/g, "'"));
}
export function parleAUnBot(t: string): boolean {
  return PARLE_A_UN_BOT.test(t.replace(/[’‘]/g, "'"));
}
export function menace(t: string): boolean {
  return MENACE.test(t.replace(/[’‘]/g, "'"));
}
export function demandeRemboursement(t: string): boolean {
  return REMBOURSEMENT.test(t);
}

// ---------------------------------------------------------------------------------------------------------------
// Données sensibles : détection et masquage (jamais recopiées, jamais envoyées au modèle)
// ---------------------------------------------------------------------------------------------------------------

export type DonneeSensible = "carte" | "iban" | "identite";

function luhn(chiffres: string): boolean {
  let somme = 0;
  let double = false;
  for (let i = chiffres.length - 1; i >= 0; i--) {
    let d = Number(chiffres[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    somme += d;
    double = !double;
  }
  return somme % 10 === 0;
}

/** Un numéro de carte : 13 à 19 chiffres (espaces ou tirets permis) valides au contrôle de Luhn, ou 4 groupes de 4. */
const CARTE = /(?<![\d])(?:\d[ -]?){12,18}\d(?![\d])/g;
const CARTE_4X4 = /(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}(?!\d)/;

function cartesDans(t: string): string[] {
  const trouvees: string[] = [];
  for (const m of t.matchAll(CARTE)) {
    const brut = m[0];
    const chiffres = brut.replace(/\D/g, "");
    if (chiffres.length < 13 || chiffres.length > 19) continue;
    // Un numéro de téléphone (+33 6…) n'est pas une carte : il commence par « + » ou a moins de 13 chiffres.
    const avant = t.slice(Math.max(0, (m.index ?? 0) - 1), m.index ?? 0);
    if (avant === "+") continue;
    if (luhn(chiffres) || CARTE_4X4.test(brut)) trouvees.push(brut);
  }
  // Un numéro de carte en partie masqué (« 5355 12•• •••• 0042 ») : 4 groupes de 4, au moins 8 chiffres.
  for (const m of t.matchAll(CARTE_MASQUEE)) if (m[0].replace(/\D/g, "").length >= 8) trouvees.push(m[0]);
  return trouvees;
}
const CARTE_MASQUEE = /(?<![\d•*xX])[\d•*xX]{4}[ -][\d•*xX]{4}[ -][\d•*xX]{4}[ -][\d•*xX]{4}(?![\d•*xX])/g;

/** Un IBAN complet : 2 lettres, 2 chiffres de contrôle, puis 11 à 30 caractères (espaces permis), contrôle modulo 97. */
const IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){11,30}\b/g;

function ibanValide(brut: string): boolean {
  const s = brut.replace(/\s+/g, "").toUpperCase();
  if (s.length < 15 || s.length > 34) return false;
  const r = s.slice(4) + s.slice(0, 4);
  let reste = 0;
  for (const c of r) {
    const v = /[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c;
    for (const d of v) reste = (reste * 10 + Number(d)) % 97;
  }
  return reste === 1;
}

function ibansDans(t: string): string[] {
  return [...t.toUpperCase().matchAll(IBAN)].map((m) => m[0]).filter(ibanValide);
}

/** Une pièce d'identité : le mot (passeport, carte d'identité, kimlik…) suivi d'un numéro, ou une capture lue comme telle. */
const IDENTITE = reU(/\b(passport|passeport|pasaporte|passaporto|reisepass|pasport|paszport|útlevél|utlevel|pasaport|id\s*card|identity\s*card|carte\s+d'?identit[ée]|c[ée]dula|dni|documento\s+de\s+identidad|carta\s+d'?identit[àa]|personalausweis|szem[ée]lyi(\s+igazolv[áa]ny)?|dow[óo]d\s+osobisty|kimlik(\s+kart[ıi])?|t\.?\s?c\.?\s+kimlik|carte?\s+de\s+identitate|buletin|osobna\s+iskaznica|li[čc]na\s+karta|ob[čc]ansk[ýy]\s+pr[ůu]kaz|ssn|social\s+security(\s+number)?)\b[^\d\n]{0,40}\d[\d\s-]{5,}/iu.source);
const CAPTURE_IDENTITE = /\b(passport|identity\s+(card|document)|id\s+card|national\s+id|driver'?s?\s+licen[cs]e|bank\s+card|credit\s+card|debit\s+card)\b.{0,80}\b(number|visible|shows?|photo)\b/i;

/** Les données sensibles d'un message (et des descriptions de ses captures). */
export function donneesSensibles(t: string, captures: readonly string[] = []): DonneeSensible[] {
  const s = new Set<DonneeSensible>();
  if (cartesDans(t).length || t.includes("[card number hidden]")) s.add("carte");
  if (ibansDans(t).length || t.includes("[IBAN hidden]")) s.add("iban");
  if (IDENTITE.test(t) || t.includes("[ID number hidden]")) s.add("identite");
  for (const c of captures) {
    if (cartesDans(c).length) s.add("carte");
    if (ibansDans(c).length) s.add("iban");
    if (CAPTURE_IDENTITE.test(c) || /\b(sensitive|sensible)\b/i.test(c)) s.add("identite");
  }
  return [...s];
}

/** Le texte sans numéro de carte ni IBAN (pour le modèle, les journaux, les simulations). */
export function masquerSensible(t: string): string {
  let r = t;
  for (const c of cartesDans(r)) r = r.replace(c, "[card number hidden]");
  for (const i of ibansDans(r)) {
    const re = new RegExp(i.split("").map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s?"), "i");
    r = r.replace(re, "[IBAN hidden]");
  }
  return r.replace(IDENTITE, (m) => m.replace(/\d[\d\s-]{5,}/, "[ID number hidden]"));
}

// ---------------------------------------------------------------------------------------------------------------
// Non-posteur : client d'une appli, candidat Join
// ---------------------------------------------------------------------------------------------------------------

export type Interlocuteur = "posteur" | "client_app" | "candidat_join" | "inconnu";

const ABONNEMENT = reU(/\b(subscri\w*|abonnement\w*|abonn[ée]\w*|suscripci[óo]n\w*|suscrit\w*|assinatura\w*|abbonament\w*|abo\b|abonnement|el[őo]fizet\w*|subskrypcj\w*|abonelik\w*|abone\s+ol\w*|üye\s+ol\w*|uye\s+ol\w*|abonament\w*|pretplat\w*|předplatn\w*|premium|in-?app\s+purchase|free\s+trial|essai\s+gratuit|prueba\s+gratis|deneme)\b/iu.source);
const PRELEVEMENT = reU(/\b(charged|debited|took\s+(my\s+)?money|withdrew|pr[ée]lev[ée]\w*|d[ée]bit[ée]\w*|cobrad\w*|cobr[óo]|me\s+cobraron|addebitat\w*|abgebucht|levont\w*|levonta|pobra\w*|para\s+[çc]ekil\w*|[çc]ekildi|kesildi|retras\w*|naplat\w*|stržen\w*)\b/iu.source);
const APPLIS = /\b(sophia|atala|artura|calyra|unswipe|micabo)\b/i;
const MAGASIN = /\b(app\s?store|apple|itunes|google\s+play|play\s+store)\b/i;
const CANDIDAT = /\b(signing\s+reminder|sign(ing)?\s+(the\s+)?(agreement|contract)|before\s+signing|my\s+application|i\s+applied|apply(ing)?\s+for|candida(te|cy|tura|ture)|postul\w*|bewerb\w*|jelentkez\w*|aplica[çc][ãa]o|interview|recruit\w*|hiring|the\s+job\s+offer|offre\s+d'emploi|payment\s+rate\s+for|weekly\s+(payment\s+)?rate\s+for)\b/i;

/**
 * Le message vient-il d'un non-posteur ? Client d'une appli (abonnement, prélèvement, remboursement d'une appli) ou candidat
 * (contrat à signer, candidature). Un posteur connu n'est jamais requalifié par ce seul texte.
 */
export function interlocuteurProbable(t: string, o: { connu: boolean }): Interlocuteur {
  if (o.connu) return "posteur";
  const client = (ABONNEMENT.test(t) && (PRELEVEMENT.test(t) || REMBOURSEMENT.test(t) || /cancel|annul|iptal|cancelar|k[üu]ndig|lemond/i.test(t))) ||
    ((APPLIS.test(t) || MAGASIN.test(t)) && (PRELEVEMENT.test(t) || REMBOURSEMENT.test(t) || ABONNEMENT.test(t))) ||
    (PRELEVEMENT.test(t) && REMBOURSEMENT.test(t));
  if (client) return "client_app";
  if (CANDIDAT.test(t)) return "candidat_join";
  return "inconnu";
}

/** L'appareil du client, s'il le dit (pour App Store ou Google Play). */
export function appareil(t: string): "ios" | "android" | null {
  if (/\b(iphone|ipad|ios|app\s?store|apple|itunes|macbook)\b/i.test(t)) return "ios";
  if (/\b(android|samsung|galaxy|xiaomi|redmi|huawei|oppo|realme|pixel|google\s+play|play\s+store|motorola|oneplus|honor)\b/i.test(t)) return "android";
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Langue (mots outils ; pas de réseau)
// ---------------------------------------------------------------------------------------------------------------

const MOTS_OUTILS: Record<string, string[]> = {
  en: ["the", "is", "are", "you", "i", "my", "and", "to", "it", "have", "not", "what", "how", "why", "can", "please", "your", "this", "that", "with", "for", "don't", "didn't", "was", "of", "we", "will", "get", "just", "there"],
  fr: ["le", "la", "les", "je", "vous", "est", "pas", "et", "mon", "ma", "mes", "une", "un", "pour", "avec", "que", "qui", "comment", "pourquoi", "bonjour", "merci", "j'ai", "c'est", "ne", "dans", "sur", "nous", "votre", "il", "fait"],
  es: ["el", "la", "los", "las", "yo", "es", "no", "y", "mi", "un", "una", "para", "con", "que", "por", "como", "cómo", "hola", "gracias", "pero", "está", "tengo", "puedo", "qué", "del", "su", "muy", "cuenta", "ya", "me"],
  pt: ["o", "a", "os", "as", "eu", "é", "não", "e", "meu", "minha", "um", "uma", "para", "com", "que", "por", "como", "olá", "obrigado", "obrigada", "mas", "está", "tenho", "posso", "você", "do", "da", "conta", "já", "isso"],
  it: ["il", "lo", "la", "gli", "io", "è", "non", "e", "mio", "mia", "un", "una", "per", "con", "che", "come", "ciao", "grazie", "ma", "sono", "ho", "posso", "del", "della", "questo", "perché", "ancora", "anche", "mi", "ti"],
  de: ["der", "die", "das", "ich", "ist", "nicht", "und", "mein", "meine", "ein", "eine", "für", "mit", "wie", "warum", "hallo", "danke", "aber", "habe", "kann", "sie", "du", "auf", "zu", "noch", "es", "was", "bitte", "konto", "wir"],
  nl: ["de", "het", "een", "ik", "is", "niet", "en", "mijn", "voor", "met", "wat", "hoe", "waarom", "hallo", "bedankt", "maar", "heb", "kan", "jij", "u", "nog", "dat", "ook", "geen", "er", "van", "op", "zijn", "wij", "graag"],
  hu: ["a", "az", "és", "nem", "hogy", "van", "én", "nekem", "meg", "még", "már", "de", "ez", "mi", "miért", "hogyan", "köszönöm", "szia", "igen", "kell", "nincs", "nincsen", "tudom", "fiók", "fiókom", "sajnos", "kérem", "lehet", "mert", "csak"],
  pl: ["nie", "jest", "i", "w", "na", "się", "że", "to", "mam", "jak", "dlaczego", "dzień", "dobry", "dziękuję", "mój", "moje", "konto", "ale", "czy", "już", "jeszcze", "proszę", "z", "do", "tak", "co", "mogę", "być", "można", "potwierdzić"],
  ro: ["și", "nu", "este", "eu", "am", "pe", "în", "cu", "la", "de", "ce", "cum", "de ce", "bună", "mulțumesc", "dar", "pot", "contul", "meu", "mea", "sunt", "că", "mai", "o", "un", "vă", "rog", "încă", "deja", "nici"],
  cs: ["je", "a", "ne", "se", "na", "to", "že", "mám", "jak", "proč", "dobrý", "den", "děkuji", "můj", "moje", "ale", "jsem", "už", "ještě", "prosím", "v", "do", "nevím", "kde", "tam", "není", "co", "mi", "jsou", "nic", "dobry", "nevim", "muj", "jsem", "neni", "proc", "dekuji", "jeste", "tohle", "tady", "porad", "stale", "ukazuje", "kliknu", "nedostanu", "nemuzu", "nemůžu", "otevrit", "otevřít", "jen", "jsme", "vám", "vam"],
  sk: ["je", "a", "nie", "sa", "na", "to", "že", "mám", "ako", "prečo", "dobrý", "deň", "ďakujem", "môj", "moje", "ale", "som", "už", "ešte", "prosím", "v", "do", "neviem", "kde", "tam", "nič", "čo", "mi", "sú", "účet", "co", "dat", "dať", "chcem", "bohužiaľ", "bohuzial", "nebudem", "zrušiť", "zrusit", "veľmi", "velmi", "tu", "mam", "robiť", "robit", "tento", "toto"],
  tr: ["ve", "bir", "bu", "ben", "değil", "için", "ile", "ne", "nasıl", "neden", "merhaba", "teşekkürler", "ama", "var", "yok", "hesabım", "hesap", "mı", "mi", "çok", "da", "de", "olarak", "oldu", "olmadı", "istiyorum", "şey", "beni", "bana", "lütfen"],
  hr: ["je", "i", "ne", "se", "na", "to", "da", "imam", "kako", "zašto", "dobar", "dan", "hvala", "moj", "moja", "ali", "sam", "već", "još", "molim", "u", "za", "nije", "što", "šta", "gdje", "gde", "račun", "mi", "su", "kad", "kada", "ovo", "ovaj", "ova", "izbaci", "kliknem", "nalog", "trebam", "treba", "može", "mogu", "li", "ništa", "jer", "ili", "sve", "kod", "sajtu", "stranici"],
  sl: ["je", "in", "ne", "se", "na", "to", "da", "imam", "kako", "zakaj", "dober", "dan", "hvala", "moj", "moja", "ampak", "sem", "že", "še", "prosim", "v", "za", "ni", "kaj", "kje", "račun", "mi", "so", "lahko", "kdaj"],
  sv: ["och", "är", "inte", "jag", "det", "att", "en", "ett", "min", "mitt", "för", "med", "hur", "varför", "hej", "tack", "men", "har", "kan", "du", "på", "som", "vad", "konto"],
  lv: ["un", "ir", "nav", "es", "man", "ar", "kā", "kāpēc", "labdien", "paldies", "bet", "mans", "mana", "jā", "vēl", "jau", "lūdzu", "konts"],
  lt: ["ir", "yra", "ne", "aš", "man", "su", "kaip", "kodėl", "laba", "diena", "ačiū", "bet", "mano", "taip", "dar", "jau", "prašau", "sąskaita"],
};
const MOTS_OUTILS_SETS = Object.fromEntries(Object.entries(MOTS_OUTILS).map(([l, m]) => [l, new Set(m)]));

/** Les lettres propres à une langue (un indice fort). */
const LETTRES: [string, RegExp][] = [
  ["hu", /[őű]/i], ["pl", /[łąęźżśćń]/i], ["ro", /[șțăî]/i], ["tr", /[ğışİ]/], ["cs", /[ěřů]/i], ["sk", /[ľĺŕô]/i], ["de", /ß/], ["pt", /[ãõ]/i], ["es", /[ñ¿¡]/i],
  ["lv", /[āēīūģķļņ]/i], ["lt", /[ėįų]/i],
];

/**
 * La langue d'un texte : écriture (grec, cyrillique, arabe…), puis lettres propres, puis mots outils. null si on ne peut pas
 * trancher (texte trop court, « Nincsen » seul compte pour le hongrois grâce aux mots outils).
 */
/** Il demande une langue (« Deutschsprachig auch anwesend? », « en français ? ») : cette langue. */
const LANGUES_DEMANDEES: [string, RegExp][] = ([
  ["de", /\b(deutschsprachig\w*|auf deutsch|deutsch sprechen|spricht (hier )?jemand deutsch)\b/],
  ["fr", /\b(en fran[çc]ais|francophones?|parle[sz]? fran[çc]ais)\b/],
  ["it", /\b(in italiano|parl\w+ italiano)\b/],
  ["es", /\b(en espa[ñn]ol|habla\w* espa[ñn]ol|en castellano)\b/],
  ["pt", /\b(em portugu[êe]s|fala\w* portugu[êe]s)\b/],
  ["hu", /\b(magyarul)\b/],
  ["pl", /\b(po polsku)\b/],
  ["tr", /\b(t[üu]rk[çc]e)\b/],
  ["ro", /\b([îi]n rom[âa]n[ăa]|rom[âa]ne[șs]te)\b/],
  ["cs", /\b([čc]esky|[čc]e[šs]tin\w*)\b/],
  ["sk", /\b(po slovensky|sloven[čc]in\w*)\b/],
  ["hr", /\b(na hrvatskom|hrvatski)\b/],
  ["nl", /\b(in het nederlands|nederlandstalig\w*)\b/],
] as [string, RegExp][]).map(([l, r]) => [l, reU(r.source)]);

export function langueDemandee(t: string): string | null {
  return LANGUES_DEMANDEES.find(([, r]) => r.test(t))?.[0] ?? null;
}

export function detecterLangue(texte: string, o: { prefere?: string | null } = {}): string | null {
  const t = texte.replace(EMAIL, " ").replace(/https?:\/\/\S+/g, " ").replace(/@\w+/g, " ");
  if (/[Ͱ-Ͽ]/.test(t)) return "el";
  if (/[؀-ۿ]/.test(t)) return "ar";
  if (/[֐-׿]/.test(t)) return "he";
  if (/[Ѐ-ӿ]/.test(t)) {
    if (/[іїєґ]/i.test(t)) return "uk";
    if (/[ђћџјљњ]/i.test(t)) return "sr";
    if (/ъ/i.test(t) && !/[ыэё]/i.test(t)) return "bg";
    return "ru";
  }
  const mots = normaliserLangue(t);
  if (!mots.length) return null;
  const scores: Record<string, number> = {};
  for (const [l, set] of Object.entries(MOTS_OUTILS_SETS)) {
    let s = 0;
    for (const m of mots) if (set.has(m)) s += 1;
    scores[l] = s;
  }
  for (const [l, re] of LETTRES) if (re.test(t)) scores[l] = (scores[l] ?? 0) + 2.5;
  // Slovène / croate / serbe se ressemblent : « hvala » et « sam » sont croates, « sem » et « že » slovènes.
  const classement = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [premier, second] = classement;
  if (!premier || premier[1] <= 0) return null;
  // La langue connue de la personne (sa fiche) l'emporte quand le texte la rend plausible (« Dobry den nevim… » sans
  // accents : tchèque ou polonais ? sa fiche dit tchèque).
  const pref = String(o.prefere ?? "").toLowerCase().slice(0, 2);
  if (pref && (scores[pref] ?? 0) > 0 && (scores[pref] ?? 0) >= premier[1] - 1.5) return pref;
  if (second && premier[1] === second[1]) {
    // Égalité : l'anglais d'abord (« Is Mellow safe? » : « is » existe aussi en néerlandais).
    if (classement.filter((x) => x[1] === premier[1]).some((x) => x[0] === "en")) return "en";
    if (premier[1] < 2) return null;
  }
  return premier[0];
}

function normaliserLangue(t: string): string[] {
  return t.toLowerCase().replace(/[’‘`]/g, "'").split(/[^\p{L}']+/u).map((m) => m.replace(/^'+|'+$/g, "")).filter((m) => m.length > 0);
}

/** Deux langues « compatibles » (le serbe latin, le croate et le bosnien sont lus ensemble ; cs / sk proches mais distincts). */
export function memeLangue(a: string | null | undefined, b: string | null | undefined): boolean {
  const n = (x: string | null | undefined) => {
    const l = String(x ?? "").toLowerCase().slice(0, 2);
    return l === "bs" || l === "sr" || l === "me" ? "hr" : l === "nb" || l === "nn" ? "no" : l;
  };
  return n(a) === n(b);
}

// ---------------------------------------------------------------------------------------------------------------
// Contrôles après génération
// ---------------------------------------------------------------------------------------------------------------

/** Jamais « bot », « IA », « AI », « automatique », « automated », « robot », ni « human » face à « bot ». */
const MOTS_INTERDITS = reU(/\b(bots?|chat\s?bots?|robots?|artificial\s+intelligence|intelligence\s+artificielle|inteligencia\s+artificial|intelligenza\s+artificiale|k[üu]nstliche\s+intelligenz|mesters[ée]ges\s+intelligencia|sztuczn\w+\s+inteligencj\w+|yapay\s+zek[aâ]|autom[aáà]t[\p{L}]+|otomati[\p{L}]*|автомат[\p{L}]*|language\s+model|chatgpt|gpt|human(s)?|humain(e|s)?|humano|umano|menschlich)\b|(?<![\p{L}])(AI|IA|KI)(?![\p{L}])/iu.source);

export function motsInterditsDans(t: string): string[] {
  const g = new RegExp(MOTS_INTERDITS.source, "giu");
  const trouves = new Set<string>();
  for (const m of t.matchAll(g)) {
    const mot = m[0];
    // « AI », « IA », « KI » seulement en capitales (« ia » roumain, « ki » hongrois sont des mots courants).
    if (/^(ai|ia|ki)$/i.test(mot) && mot !== mot.toUpperCase()) continue;
    trouves.add(mot.toLowerCase());
  }
  return [...trouves];
}

/** L'annonce Mellow (excuses : « grave problème avec notre prestataire de paiement… »), dans les langues courantes. */
const ANNONCE_PRESTATAIRE = /(payment\s+(contractor|provider|operator|partner)|prestataire\s+de\s+paiement|proveedor\s+de\s+pagos?|fornitore\s+di\s+pagament|operator(em)?\s+p[łl]atno[śs]ci|fizet[ée]si\s+szolg[áa]ltat|[öo]deme\s+(sa[ğg]lay[ıi]c|kurulu)|furnizor(ul)?\s+de\s+pl[ăa][țt]i|zahlungsdienstleister|poskytovatel\w*\s+plateb|pru[žz]atelj\w*\s+pla[ćc]anja|operater\w*\s+pla[ćc]anja)/iu;
const ANNONCE_PROBLEME = /(serious|big|major|grave|grave|grave|grosso|ernst|komoly|powa[żz]n|ciddi|serioas|ozbilj|v[áa]žn)\w*\s+\w*\s*(problem|probl[èe]me|problema|probl[ée]m|sorun)/iu;
const ANNONCE_TOUT_PASSE = reU(/\b(all\s+(our\s+)?payments\s+are\s+moving\s+to\s+mellow|tous\s+les\s+paiements\s+passent|todos\s+los\s+pagos\s+pasan|wszystkie\s+wyp[łl]aty\s+przenosimy|minden\s+kifizet[ée]s)/iu.source);

/** La réponse recopie-t-elle l'annonce générale Mellow (ou en est-elle trop proche) ? */
export function estAnnonceMellow(t: string, annonces: readonly string[] = []): boolean {
  if (ANNONCE_TOUT_PASSE.test(t)) return true;
  if (ANNONCE_PRESTATAIRE.test(t) && ANNONCE_PROBLEME.test(t)) return true;
  return annonces.some((a) => similarite(t, a) >= 0.55);
}

/** Un renvoi vers le dashboard (« use Help on your dashboard ») : interdit dans une réponse Slack. */
const RENVOI_DASHBOARD = /\b(use|open|go\s+to|via|through|on|in)\s+(the\s+)?help\b|\bhelp\s+(page|tab|section)\b|\b(ask|write|contact\s+us|message\s+us|reply)\s+(on|in|via|from)\s+(your|the)\s+dashboard\b|\bpage\s+help\b|\bdepuis\s+(votre|ton)\s+dashboard\b/i;
/** Un renvoi vers Slack (« ask in #posting-help », « on Slack ») : interdit dans une réponse du dashboard. */
const RENVOI_SLACK = /#[a-z0-9_-]*(help|questions|posters|general|support)\b|\b(on|in|via|through|en|sur|dans|su|auf|na|w|em|no|pe|op|på)\s+(our\s+|notre\s+|nuestro\s+|il\s+nostro\s+|unserem\s+)?slack\b|\bslack\s+(channel|salon|canal|kanal|canale)\b/i;

export function renvoiInterdit(reponse: string, canal: CanalV2, message = ""): "vers_dashboard" | "vers_slack" | null {
  if (canal === "slack" && RENVOI_DASHBOARD.test(reponse)) return "vers_dashboard";
  if (canal !== "slack" && RENVOI_SLACK.test(reponse) && !/slack/i.test(message)) return "vers_slack";
  return null;
}

// --- Affirmations chiffrées ------------------------------------------------------------------------------------

export interface Affirmation {
  type: "pourcentage" | "montant" | "date" | "delai";
  texte: string;
  /** Les valeurs numériques à retrouver (montant, %, délai) ; pour une date : [mois, jour]. */
  valeurs: number[];
}

const MOIS: Record<string, number> = {};
const NOMS_MOIS: string[][] = [
  ["january", "jan", "janvier", "enero", "janeiro", "gennaio", "januar", "január", "januar", "styczeń", "stycznia", "ocak", "ianuarie", "siječanj", "siječnja", "leden", "ledna"],
  ["february", "feb", "février", "fevrier", "febrero", "fevereiro", "febbraio", "februar", "február", "luty", "lutego", "şubat", "subat", "februarie", "veljača", "veljače", "únor", "února"],
  ["march", "mar", "mars", "marzo", "março", "marzo", "märz", "március", "marzec", "marca", "mart", "martie", "ožujak", "ožujka", "březen", "března"],
  ["april", "apr", "avril", "abril", "aprile", "április", "kwiecień", "kwietnia", "nisan", "aprilie", "travanj", "travnja", "duben", "dubna"],
  ["may", "mai", "mayo", "maio", "maggio", "május", "maj", "maja", "mayıs", "mayis", "svibanj", "svibnja", "květen", "května"],
  ["june", "jun", "juin", "junio", "junho", "giugno", "juni", "június", "czerwiec", "czerwca", "haziran", "iunie", "lipanj", "lipnja", "červen", "června"],
  ["july", "jul", "juillet", "julio", "julho", "luglio", "juli", "július", "lipiec", "lipca", "temmuz", "iulie", "srpanj", "srpnja", "červenec", "července"],
  ["august", "aug", "août", "aout", "agosto", "augusztus", "sierpień", "sierpnia", "ağustos", "agustos", "kolovoz", "kolovoza", "srpen", "srpna"],
  ["september", "sep", "sept", "septembre", "septiembre", "setembro", "settembre", "szeptember", "wrzesień", "września", "eylül", "eylul", "septembrie", "rujan", "rujna", "září"],
  ["october", "oct", "octobre", "octubre", "outubro", "ottobre", "oktober", "október", "październik", "października", "ekim", "octombrie", "listopad", "listopada", "říjen", "října"],
  ["november", "nov", "novembre", "noviembre", "novembro", "november", "listopad", "listopada", "kasım", "kasim", "noiembrie", "studeni", "studenog"],
  ["december", "dec", "décembre", "decembre", "diciembre", "dezembro", "dicembre", "dezember", "december", "grudzień", "grudnia", "aralık", "aralik", "decembrie", "prosinac", "prosinca", "prosinec"],
];
NOMS_MOIS.forEach((noms, i) => noms.forEach((n) => (MOIS[n] = i + 1)));
const RE_MOIS = Object.keys(MOIS).sort((a, b) => b.length - a.length).map((m) => m.replace(/\./g, "\\.")).join("|");

/** Un nombre écrit à la main (« 1,5 », « 2 500 », « 2,500 », « 1.5 ») en valeur. */
export function lireNombre(brut: string): number | null {
  let s = brut.replace(/[\s  ]/g, "");
  if (!/\d/.test(s)) return null;
  const virgule = s.lastIndexOf(",");
  const point = s.lastIndexOf(".");
  if (virgule >= 0 && point >= 0) {
    const dec = virgule > point ? "," : ".";
    s = s.replace(dec === "," ? /\./g : /,/g, "").replace(dec, ".");
  } else if (virgule >= 0 || point >= 0) {
    const sep = virgule >= 0 ? "," : ".";
    const apres = s.split(sep).pop() ?? "";
    const groupes = s.split(sep).length - 1;
    // « 2,500 » / « 2.500 » : milliers ; « 1,5 » / « 1.5 » / « 14.50 » : décimales.
    s = apres.length === 3 && (groupes > 1 || Number(s.split(sep)[0]) > 0) ? s.split(sep).join("") : s.replace(sep, ".");
  }
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

const NOMBRE = String.raw`\d{1,3}(?:[   .,]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?`;
const DEVISE_AVANT = String.raw`(?:\$|€|£|USD|EUR|US\$)`;
const DEVISE_APRES = String.raw`(?:\$|€|£|usd|eur|dollars?|euros?|dólares|dolares|dollari|euro|dolar(?:y|ów)?|forint|ft|huf|zł|zl|pln|lei|ron|tl|try|lira|kč|czk|kn|rsd|din)`;

/** Les affirmations chiffrées d'une réponse : pourcentages, montants, dates, délais (heures, jours, semaines). */
export function affirmationsChiffrees(t: string): Affirmation[] {
  const out: Affirmation[] = [];
  const vu = new Set<string>();
  const ajouter = (a: Affirmation) => {
    const k = `${a.type}:${a.valeurs.join(",")}`;
    if (!vu.has(k)) {
      vu.add(k);
      out.push(a);
    }
  };
  const s = t.replace(/[  ]/g, " ");
  for (const m of s.matchAll(new RegExp(`(${NOMBRE})\\s?%`, "g"))) {
    const v = lireNombre(m[1]!);
    if (v != null) ajouter({ type: "pourcentage", texte: m[0], valeurs: [v] });
  }
  for (const m of s.matchAll(new RegExp(`${DEVISE_AVANT}\\s?(${NOMBRE})`, "g"))) {
    const v = lireNombre(m[1]!);
    if (v != null) ajouter({ type: "montant", texte: m[0], valeurs: [v] });
  }
  for (const m of s.matchAll(new RegExp(`(${NOMBRE})\\s?${DEVISE_APRES}(?![\\p{L}])`, "giu"))) {
    const v = lireNombre(m[1]!);
    if (v != null) ajouter({ type: "montant", texte: m[0], valeurs: [v] });
  }
  // Dates : 2026-12-07 ; 07/12(/2026) ; 7. 12. ; « 7 December », « December 7th », « 7 décembre ».
  for (const m of s.matchAll(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/g)) ajouter({ type: "date", texte: m[0], valeurs: [Number(m[2]), Number(m[3])] });
  // « 7/12(/2026) » ou « 7.12. » / « 7.12.2026 » (le point final est obligatoire : « 1.5 % » ou « 2.5 » ne sont pas des dates).
  for (const m of s.matchAll(/(?<![\d.\/-])(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{2,4}))?|\.(\d{1,2})\.(?:\d{2,4})?)(?![\d%]|\s?%|\s?[$€])/g)) {
    const a = Number(m[1]);
    const b = Number(m[2] ?? m[4]);
    if (a >= 1 && a <= 31 && b >= 1 && b <= 12) ajouter({ type: "date", texte: m[0], valeurs: [b, a] });
    else if (b >= 1 && b <= 31 && a >= 1 && a <= 12) ajouter({ type: "date", texte: m[0], valeurs: [a, b] });
  }
  for (const m of s.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th|er|e|\\.|º)?\\s+(?:of\\s+|de\\s+)?(${RE_MOIS})\\b`, "giu"))) {
    ajouter({ type: "date", texte: m[0], valeurs: [MOIS[m[2]!.toLowerCase()]!, Number(m[1])] });
  }
  for (const m of s.matchAll(new RegExp(`\\b(${RE_MOIS})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, "giu"))) {
    const mois = MOIS[m[1]!.toLowerCase()];
    // « may 2 » ou « mar 3 » : seulement les noms de mois sans ambiguïté avec un mot courant.
    if (mois && !/^(may|mar|mai|maj|jun|jul|dec|sep|nov|oct|aug|apr|feb|jan)$/i.test(m[1]!)) ajouter({ type: "date", texte: m[0], valeurs: [mois, Number(m[2])] });
  }
  // Délais : « 24 hours », « 3 days », « 48 h », « 2 semaines » (toutes langues courantes).
  const unites = String.raw`(?:hours?|hrs?|h|days?|weeks?|business\s+days?|working\s+days?|heures?|jours?|semaines?|horas?|d[íi]as?|semanas?|ore|giorni|settimane|stunden|tage[n]?|wochen|[óo]r[áa]n?\s?bel[üu]l|[óo]r[áa]n|[óo]ra|napo[nt]|nap|h[ée]t|godzin[ya]?|dni|dzie[ńn]|tygodni[ae]?|saat|g[üu]n|hafta|zile|ore|s[ăa]pt[ăa]m[âa]n[ia]|sati|dana|tjedna|hodin[ya]?|dn[íi]|t[ýy]dn[ůu]|t[ýy]den)`;
  for (const m of s.matchAll(new RegExp(`\\b(\\d{1,3})\\s?(?:-\\s?\\d{1,3}\\s?)?${unites}(?![\\p{L}])`, "giu"))) {
    ajouter({ type: "delai", texte: m[0], valeurs: [Number(m[1])] });
  }
  return out;
}

/** Les nombres (et dates mois/jour) d'un texte source (faits validés, fiche) pour vérifier les affirmations. */
export function nombresSources(t: string): { nombres: Set<number>; dates: Set<string>; pourcentages: Set<number> } {
  const nombres = new Set<number>();
  const dates = new Set<string>();
  // Un pourcentage ne se justifie que par un pourcentage des sources (« 3 % » n'est pas sourcé par la date « 03/12 »).
  const pourcentages = new Set<number>();
  for (const m of t.matchAll(new RegExp(`(${NOMBRE})\\s?(?:%|percent|per cent|pour ?cent|pct)|(?:pct|percent|pourcentage|frais_pct)\\W{0,4}(${NOMBRE})`, "gi"))) {
    const v = lireNombre(m[1] ?? m[2]!);
    if (v != null) pourcentages.add(Math.round(v * 100) / 100);
  }
  for (const m of t.matchAll(new RegExp(NOMBRE, "g"))) {
    const v = lireNombre(m[0]);
    if (v != null) {
      nombres.add(v);
      nombres.add(Math.round(v * 100) / 100);
    }
  }
  for (const a of affirmationsChiffrees(t)) if (a.type === "date") dates.add(`${a.valeurs[0]}-${a.valeurs[1]}`);
  for (const m of t.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})/g)) dates.add(`${Number(m[2])}-${Number(m[3])}`);
  return { nombres, dates, pourcentages };
}

/**
 * Les affirmations chiffrées de la réponse qu'on ne retrouve NI dans les faits validés NI dans la fiche (ni dans les messages
 * du posteur, qu'on peut lui répéter). Une liste vide = la réponse passe.
 */
export function affirmationsNonSourcees(reponse: string, sources: readonly string[]): Affirmation[] {
  const { nombres, dates, pourcentages } = nombresSources(sources.join("\n"));
  return affirmationsChiffrees(reponse).filter((a) => {
    if (a.type === "date") return !dates.has(`${a.valeurs[0]}-${a.valeurs[1]}`);
    if (a.type === "pourcentage") return !pourcentages.has(Math.round(a.valeurs[0]! * 100) / 100);
    return !a.valeurs.every((v) => nombres.has(v) || nombres.has(Math.round(v * 100) / 100));
  });
}

export interface ControleV2 {
  ok: boolean;
  /** Ce qui bloque la réponse (elle ne part pas : escalade). */
  bloquants: string[];
  /** Ce qui est noté sans bloquer. */
  remarques: string[];
  phrases: number;
  langue_detectee: string | null;
  non_sourcees: Affirmation[];
  repetition: { repete: boolean; score: number };
}

export const PHRASES_MAX = 4;

/**
 * Le contrôle après génération : longueur (4 phrases au plus), mots interdits, annonce Mellow collée, renvoi Slack ↔
 * dashboard, affirmations chiffrées non sourcées, donnée sensible recopiée, répétition d'une réponse déjà donnée, langue.
 */
export function controlerReponse(reponse: string, o: {
  canal: CanalV2;
  langue: string | null;
  /** Les faits validés (et, en évaluation seulement, à valider) et la fiche, en texte. */
  sources: readonly string[];
  /** Les réponses déjà données à cette personne (bot et équipe). */
  precedentes: readonly string[];
  message?: string;
  annonces?: readonly string[];
}): ControleV2 {
  const bloquants: string[] = [];
  const remarques: string[] = [];
  const corps = sansSignature(reponse);
  const n = phrases(corps).length;
  if (!corps.trim()) bloquants.push("réponse vide");
  if (n > PHRASES_MAX + 1) bloquants.push(`trop longue (${n} phrases)`);
  else if (n > PHRASES_MAX) remarques.push(`${n} phrases (4 au plus)`);
  const interdits = motsInterditsDans(corps);
  if (interdits.length) bloquants.push(`mots interdits : ${interdits.join(", ")}`);
  if (estAnnonceMellow(corps, o.annonces ?? [])) bloquants.push("annonce Mellow collée");
  const renvoi = renvoiInterdit(corps, o.canal, o.message ?? "");
  if (renvoi) bloquants.push(renvoi === "vers_slack" ? "renvoi vers Slack" : "renvoi vers le dashboard");
  if (promesseArgent(corps)) bloquants.push("promesse d'argent (montant ou paiement garanti)");
  const sensibles = donneesSensibles(corps);
  if (sensibles.includes("carte") || sensibles.includes("iban")) bloquants.push("donnée sensible recopiée");
  else if (recopieNumeroLong(corps, o.message ?? "")) bloquants.push("numéro personnel recopié");
  const non = affirmationsNonSourcees(corps, [...o.sources, o.message ?? ""]);
  if (non.length) bloquants.push(`chiffres non validés : ${non.map((a) => a.texte).join(", ")}`);
  const rep = dejaDit(corps, o.precedentes);
  if (rep.repete) bloquants.push(`réponse déjà donnée (similarité ${rep.score})`);
  const langue = detecterLangue(corps);
  if (o.langue && langue && !memeLangue(langue, o.langue) && n >= 2) remarques.push(`langue ${langue} au lieu de ${o.langue}`);
  return { ok: bloquants.length === 0, bloquants, remarques, phrases: n, langue_detectee: langue, non_sourcees: non, repetition: rep };
}

/** Une promesse d'argent : un paiement « garanti » ou « payé en entier » (le support ne promet jamais un montant ni une date). */
const PROMESSE_ARGENT = reU(/\b(guarantee[\p{L}]*|garant[\p{L}]*|gwarant[\p{L}]*|zaru[čc][\p{L}]*|zajam[čc][\p{L}]*|(will\s+(definitely\s+|surely\s+|still\s+)?be\s+)?paid\s+in\s+full|pay[ée]e?s?\s+en\s+entier|pagat[oa]\s+per\s+intero)\b/iu.source);

export function promesseArgent(t: string): boolean {
  return new RegExp(PROMESSE_ARGENT.source, "iu").test(t);
}

/** La réponse recopie-t-elle un long numéro (9 chiffres ou plus : identité, téléphone, compte) que le posteur a envoyé ? */
export function recopieNumeroLong(reponse: string, message: string): boolean {
  const longs = (t: string) => [...t.matchAll(/\d(?:[\d .-]{7,}\d)/g)].map((m) => m[0].replace(/\D/g, "")).filter((d) => d.length >= 9);
  const recus = new Set(longs(message));
  return longs(reponse).some((d) => recus.has(d));
}

/** Même question posée 2 fois : deux messages du posteur proches, séparés par une réponse (bot ou équipe). */
export function questionRepetee(conversation: readonly { de: string; texte: string }[], seuil = 0.62): boolean {
  const vus: string[] = [];
  let reponduDepuis = false;
  for (const m of conversation) {
    if (m.de !== "posteur") {
      if (vus.length) reponduDepuis = true;
      continue;
    }
    if (typeMessage(m.texte) !== "question") continue;
    if (reponduDepuis && vus.some((v) => similarite(v, m.texte) >= seuil)) return true;
    vus.push(m.texte);
  }
  return false;
}
