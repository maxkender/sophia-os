/**
 * 08/12 (Max) : la paie d'un posteur Mellow en une phrase, en haut de son dashboard : « You earn $10 a week
 * (≈ 3,300 HUF) when you post 2 slideshows a day. Paid every Monday on Mellow, for the week before. »
 *
 * Les sources, celles de la paie elle-même (rien n'est deviné) :
 * - le tarif d'une semaine pour UN compte : mon_tarif_semaine() (0867), la même règle (posteur_tarif_semaine) que
 *   paie_calculer_v3, d'où viennent les lignes de la paie Mellow (mellow_taches, source « semaine ») ;
 * - la paie compte chaque compte perso qui a posté : le montant d'une semaine = tarif × ses comptes perso actifs ;
 * - les posts demandés par jour : la somme des posts_par_jour de ces comptes ;
 * - le pays où il vit : mon_pays_paie() (1025, hub_posteurs.pays_code), pour la monnaie.
 * Une valeur manquante (ou un compte vidéo, qui ne poste pas de slideshows) : la phrase sans cette partie, jamais un
 * chiffre faux.
 */
import { useQuery } from "@tanstack/react-query";

import { monTarifSemaine } from "@/features/messagesPosteurs/api";
import { supabase } from "@/lib/supabase/client";

/**
 * Taux APPROCHÉS (unités de la monnaie pour 1 USD), relevés début décembre 2026 : un ordre de grandeur pour le
 * « ≈ », à mettre à jour de temps en temps. Les monnaies qui bougent trop vite pour une table fixe (livre turque,
 * peso argentin, bolivar, naira, livre égyptienne) n'y sont pas : la phrase reste en dollars pour elles.
 */
export const TAUX_PAR_USD: Record<string, number> = {
  EUR: 0.86,
  HUF: 330,
  RSD: 101,
  PLN: 3.65,
  CZK: 21,
  RON: 4.4,
  BAM: 1.68,
  MKD: 53,
  ALL: 83,
  GBP: 0.75,
  SEK: 9.4,
  NOK: 10.1,
  DKK: 6.4,
  ISK: 125,
  CHF: 0.8,
  UAH: 42,
  MDL: 17,
  GEL: 2.7,
  KZT: 520,
  BRL: 5.4,
  MXN: 18.5,
  COP: 3900,
  CLP: 940,
  PEN: 3.4,
  PHP: 58,
  IDR: 16600,
  MYR: 4.2,
  THB: 32.5,
  VND: 26300,
  INR: 88,
  AED: 3.67,
  ILS: 3.3,
  MAD: 9.2,
  ZAR: 17.5,
  JPY: 155,
  KRW: 1450,
  AUD: 1.52,
  NZD: 1.75,
  CAD: 1.38,
};

const ZONE_EURO = ["AT", "BE", "BG", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK", "ME", "XK", "AD", "MC", "SM", "VA"];

/** La monnaie d'un pays (ISO 2 lettres). USD pour les pays au dollar ; null si inconnue. */
export const MONNAIE_PAR_PAYS: Record<string, string> = {
  ...Object.fromEntries(ZONE_EURO.map((p) => [p, "EUR"])),
  HU: "HUF", RS: "RSD", PL: "PLN", CZ: "CZK", RO: "RON", BA: "BAM", MK: "MKD", AL: "ALL",
  GB: "GBP", UK: "GBP", SE: "SEK", NO: "NOK", DK: "DKK", IS: "ISK", CH: "CHF", LI: "CHF",
  UA: "UAH", MD: "MDL", GE: "GEL", KZ: "KZT", TR: "TRY", AR: "ARS", VE: "VES", NG: "NGN", EG: "EGP",
  BR: "BRL", MX: "MXN", CO: "COP", CL: "CLP", PE: "PEN",
  PH: "PHP", ID: "IDR", MY: "MYR", TH: "THB", VN: "VND", IN: "INR", AE: "AED", IL: "ILS", MA: "MAD", ZA: "ZAR",
  JP: "JPY", KR: "KRW", AU: "AUD", NZ: "NZD", CA: "CAD",
  US: "USD", EC: "USD", SV: "USD", PA: "USD", PR: "USD",
};

/** Un montant local lisible : à la centaine au-delà de 1 000, à la dizaine au-delà de 100, sinon à l'unité. */
export function arrondiLocal(x: number): number {
  if (x >= 1000) return Math.round(x / 100) * 100;
  if (x >= 100) return Math.round(x / 10) * 10;
  return Math.round(x);
}

/** Le montant approché dans la monnaie du pays ; null pour le dollar, une monnaie inconnue ou hors table. */
export function montantLocal(usd: number, pays: string | null | undefined): { montant: number; devise: string } | null {
  const devise = pays ? MONNAIE_PAR_PAYS[pays.toUpperCase()] : undefined;
  const taux = devise ? TAUX_PAR_USD[devise] : undefined;
  if (!devise || devise === "USD" || !taux || !(usd > 0)) return null;
  return { montant: arrondiLocal(usd * taux), devise };
}

export interface CompteDePaie {
  type_compte: string | null;
  posts_par_jour: number | null;
  videos_uniquement?: boolean | null;
}

export interface DonneesPaieMellow {
  /** Le tarif d'une semaine pour un compte (mon_tarif_semaine), null si inconnu. */
  tarif: number | null;
  /** Ses comptes actifs (null : pas lus). */
  comptes: CompteDePaie[] | null;
  pays: string | null;
}

export interface PhrasePaie {
  /** Le montant d'une semaine en dollars, null si inconnu. */
  montant: number | null;
  /** Les slideshows à poster par jour, null si inconnu. */
  postsParJour: number | null;
  local: { montant: number; devise: string } | null;
}

/** Les chiffres de la phrase (voir l'en-tête). */
export function calculerPhrasePaie(d: DonneesPaieMellow): PhrasePaie {
  const perso = (d.comptes ?? []).filter((c) => (c.type_compte ?? "perso") === "perso");
  const tarif = d.tarif !== null && Number.isFinite(d.tarif) && d.tarif > 0 ? d.tarif : null;
  // Comptes pas lus : leur nombre est inconnu, pas de montant. Aucun compte perso encore : celui d'un compte.
  const montant = tarif === null || d.comptes === null ? null : Math.round(tarif * Math.max(1, perso.length) * 100) / 100;
  const parJour = perso.map((c) => Number(c.posts_par_jour));
  const postsParJour =
    perso.length > 0 && !perso.some((c) => c.videos_uniquement) && parJour.every((n) => Number.isFinite(n) && n > 0)
      ? parJour.reduce((a, b) => a + b, 0)
      : null;
  return { montant, postsParJour, local: montant === null ? null : montantLocal(montant, d.pays) };
}

async function lireMesComptesDePaie(): Promise<CompteDePaie[] | null> {
  const { data, error } = await supabase
    .from("comptes")
    .select("type_compte, posts_par_jour, videos_uniquement")
    .eq("is_active", true);
  if (error) return null;
  return (data ?? []) as CompteDePaie[];
}

/** 1025 : son pays (null si la fonction n'est pas encore là ou ne répond pas). */
async function lireMonPaysPaie(): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("mon_pays_paie");
    if (error || typeof data !== "string" || !data.trim()) return null;
    return data.trim().toUpperCase();
  } catch {
    return null;
  }
}

export async function lireDonneesPaieMellow(): Promise<DonneesPaieMellow> {
  const [tarif, comptes, pays] = await Promise.all([monTarifSemaine().catch(() => null), lireMesComptesDePaie(), lireMonPaysPaie()]);
  return { tarif, comptes, pays };
}

export function useDonneesPaieMellow(actif: boolean) {
  return useQuery({ queryKey: ["mellow-phrase-paie"], queryFn: lireDonneesPaieMellow, enabled: actif, staleTime: 5 * 60_000 });
}
