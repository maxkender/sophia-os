/**
 * 08/12 (Max, veille 2b) : les tweets utiles que les éclaireurs trouvent sur X (`sources_tweets`, 1019) : techniques
 * de slideshows TikTok, croissance d'applis, comptes cités. Lus dans la Bible, onglet « Propositions », section
 * Twitter. L'admin garde ceux qui apprennent quelque chose et écarte les autres.
 */
import { supabase } from "@/lib/supabase/client";

export type StatutTweet = "propose" | "garde" | "ecarte";

export interface TweetVeille {
  id: string;
  jour: string;
  agent: string;
  sujetId: string | null;
  url: string;
  /** Sans « @ ». */
  auteur: string;
  publieLe: string | null;
  likes: number | null;
  vues: number | null;
  texte: string;
  /** Ce que le tweet apprend, en français. */
  technique: string | null;
  pourquoi: string | null;
  /** Images du tweet (pbs.twimg.com). */
  images: string[];
  liens: string[];
  /** Les comptes TikTok cités, sans « @ ». */
  pseudos: string[];
  requete: string | null;
  statut: StatutTweet;
  note: string | null;
  creeLe: string;
}

const nombre = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const texte = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const liste = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);
const sansArobase = (s: string): string => s.trim().replace(/^@+/, "");

/** Une ligne de `sources_tweets` telle que la Bible la lit. */
export function versTweet(l: Record<string, unknown>): TweetVeille {
  return {
    id: String(l.id),
    jour: String(l.jour ?? ""),
    agent: String(l.agent ?? ""),
    sujetId: texte(l.sujet_id),
    url: String(l.url ?? ""),
    auteur: sansArobase(String(l.auteur ?? "")),
    publieLe: texte(l.publie_at),
    likes: nombre(l.likes),
    vues: nombre(l.vues),
    texte: String(l.texte ?? ""),
    technique: texte(l.technique),
    pourquoi: texte(l.pourquoi),
    images: liste(l.images),
    liens: liste(l.liens),
    pseudos: [...new Set(liste(l.pseudos).map(sansArobase).filter(Boolean))],
    requete: texte(l.requete),
    statut: l.statut === "garde" || l.statut === "ecarte" ? l.statut : "propose",
    note: texte(l.note),
    creeLe: String(l.created_at ?? ""),
  };
}

export async function lireTweets(): Promise<TweetVeille[]> {
  const { data, error } = await supabase
    .from("sources_tweets")
    .select("id, jour, agent, sujet_id, url, auteur, publie_at, likes, vues, texte, technique, pourquoi, images, liens, pseudos, requete, statut, note, created_at")
    .in("statut", ["propose", "garde"])
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map(versTweet);
}

/** Garder le tweet (il reste dans la liste, marqué « gardé ») ou l'écarter (il en sort). */
export async function deciderTweet(id: string, statut: "garde" | "ecarte"): Promise<void> {
  const { error } = await supabase.from("sources_tweets").update({ statut }).eq("id", id);
  if (error) throw new Error(error.message);
}

const DATE_COURTE = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric" });

/** « 8 déc. 2026 » : la date du tweet, sinon le jour où l'éclaireur l'a trouvé. */
export function dateTweet(t: Pick<TweetVeille, "publieLe" | "jour">): string {
  const iso = t.publieLe ?? (t.jour ? `${t.jour}T12:00:00Z` : "");
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : DATE_COURTE.format(d);
}

/** « tiktok.com/@x/video/1 » : un lien lisible, sans le protocole ni le « www. ». */
export function lienCourt(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}
