/**
 * 08/12 (Max) : un posteur payé par MELLOW voit ses écrans dans SA langue (celle de sa candidature Join), avec un bouton
 * « English / <sa langue> ». Tous les autres posteurs (Upwork, Ruul, Mellow sans langue traduite) restent en anglais,
 * comme avant (prompt 15, point 6d). L'admin qui ouvre un post n'est jamais touché.
 *
 * Sa langue : ma_langue_join() (migration 1023, sa dernière ligne de join_candidatures). Tant que la fonction n'est pas
 * en base ou ne répond pas : l'anglais.
 *
 * 18/12 (Max) : les recrues Upwork de TAÏWAN voient aussi leurs écrans dans leur langue, le chinois traditionnel
 * (zh-TW), quel que soit leur canal : leur pays (mon_pays_paie(), migration 1025 : TW, HK ou MO) ou la langue de leur
 * navigateur (zh-TW, zh-Hant, zh-HK, zh-MO). Les autres posteurs pas Mellow restent en anglais, comme avant.
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { useAuth } from "@/features/auth/AuthContext";
import { useMonMellow } from "@/features/mellow/setup";
import { supabase } from "@/lib/supabase/client";
import { chargerLanguePosteur } from "@/locales";
import { langueEcransPosteur, type LanguePosteur } from "@/locales/posteur/langues";

export type LangueNative = LanguePosteur | "fr";

/** 18/12 : les pays dont les posteurs lisent le chinois traditionnel. */
const PAYS_CHINOIS_TRADITIONNEL = new Set(["TW", "HK", "MO"]);

/** Les langues du navigateur (vide hors navigateur). */
function languesNavigateur(): readonly string[] {
  try {
    if (typeof navigator === "undefined") return [];
    return navigator.languages?.length ? navigator.languages : navigator.language ? [navigator.language] : [];
  } catch {
    return [];
  }
}

/**
 * 18/12 : la langue d'un posteur pas Mellow : le chinois traditionnel s'il vit à Taïwan (Hong Kong, Macao) ou si son
 * navigateur est en chinois traditionnel ; sinon null (l'anglais, comme avant).
 */
export function natifHorsMellow(pays: string | null | undefined, navigateur: readonly string[]): LanguePosteur | null {
  if (PAYS_CHINOIS_TRADITIONNEL.has(String(pays ?? "").trim().toUpperCase())) return "zh-TW";
  return navigateur.some((l) => langueEcransPosteur(l) === "zh-TW") ? "zh-TW" : null;
}

/** 1025 : son pays (null si la fonction n'est pas là ou ne répond pas). */
export async function lireMonPays(): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("mon_pays_paie");
    if (error || typeof data !== "string" || !data.trim()) return null;
    return data.trim().toUpperCase();
  } catch {
    return null;
  }
}
export type ChoixLangue = "natif" | "en";

/** La langue de sa dernière candidature Join (null : aucune, ou la fonction ne répond pas). */
export async function lireMaLangueJoin(): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc("ma_langue_join");
    if (error) return null;
    return typeof data === "string" ? data : null;
  } catch {
    return null;
  }
}

/**
 * La langue à afficher. null : ne rien changer (pas un posteur). Un posteur pas Mellow (ou canal pas encore lu) :
 * l'anglais. Un posteur Mellow : sa langue, sauf s'il a choisi l'anglais.
 */
export function langueAffichee(p: { estPoster: boolean; estMellow: boolean; natif: LangueNative | null; choix: ChoixLangue | null }): string | null {
  if (!p.estPoster) return null;
  if (!p.estMellow || !p.natif || p.choix === "en") return "en";
  return p.natif;
}

// --- Le choix et la dernière langue connue, gardés dans le navigateur (par posteur) ---

interface Memoire {
  natif?: LangueNative | null;
  choix?: ChoixLangue;
}

const cleMemoire = (id: string) => `sophia.langue-posteur.${id}`;

export function lireMemoire(id: string | null | undefined): Memoire {
  if (!id) return {};
  try {
    const brut = window.localStorage.getItem(cleMemoire(id));
    const m = brut ? (JSON.parse(brut) as Memoire) : {};
    return {
      natif: m.natif ? langueEcransPosteur(m.natif) : null,
      choix: m.choix === "en" || m.choix === "natif" ? m.choix : undefined,
    };
  } catch {
    return {};
  }
}

function ecrireMemoire(id: string | null | undefined, m: Memoire): void {
  if (!id) return;
  try {
    window.localStorage.setItem(cleMemoire(id), JSON.stringify(m));
  } catch {
    // stockage bloqué (navigation privée) : le choix vaut pour cette visite seulement
  }
}

export interface LanguePosteurEtat {
  /** Sa langue (null : anglais seulement, pas de bouton). */
  natif: LangueNative | null;
  /** Ce qui est affiché. */
  choix: ChoixLangue;
  changer: (c: ChoixLangue) => void;
}

/** Applique la langue d'un posteur (monté une fois, dans le PosterLayout). */
export function useLanguePosteur(): LanguePosteurEtat {
  const { i18n } = useTranslation();
  const { roleReel, user } = useAuth();
  const id = user?.id ?? null;
  const estPoster = roleReel === "poster";
  const mellow = useMonMellow(estPoster);
  const estMellow = mellow.data?.canal === "mellow";
  const langueJoin = useQuery({
    queryKey: ["ma-langue-join", id],
    queryFn: lireMaLangueJoin,
    enabled: estPoster && estMellow,
    staleTime: Infinity,
  });
  const horsMellow = estPoster && (mellow.isSuccess || mellow.isError) && !estMellow;
  const monPays = useQuery({
    queryKey: ["mon-pays-langue", id],
    queryFn: lireMonPays,
    enabled: horsMellow,
    staleTime: Infinity,
  });
  const [memoire, setMemoire] = React.useState<Memoire>(() => lireMemoire(id));
  React.useEffect(() => setMemoire(lireMemoire(id)), [id]);

  // Tant que le canal ou la langue se lisent : la dernière langue connue de CE posteur (pas d'aller-retour par
  // l'anglais à chaque visite). Une lecture ratée du canal : pas Mellow, l'anglais comme avant.
  const canalLu = mellow.isSuccess || mellow.isError;
  const langueLue = langueJoin.isSuccess || langueJoin.isError;
  const paysLu = monPays.isSuccess || monPays.isError;
  const navigateur = languesNavigateur();
  const natif: LangueNative | null = !estPoster
    ? null
    : !canalLu
      ? (memoire.natif ?? null)
      : !estMellow
        ? paysLu
          ? natifHorsMellow(monPays.data, navigateur)
          : (natifHorsMellow(null, navigateur) ?? memoire.natif ?? null)
        : langueLue
          ? langueEcransPosteur(langueJoin.data)
          : (memoire.natif ?? null);
  // Une langue native s'affiche pour un posteur Mellow, ou (18/12) pour un posteur de Taïwan.
  const mellowAffiche = canalLu ? estMellow || natif === "zh-TW" : Boolean(memoire.natif);

  React.useEffect(() => {
    if (!estPoster || !canalLu || (estMellow && !langueLue) || (!estMellow && !paysLu)) return;
    if ((memoire.natif ?? null) !== natif) {
      const m = { ...memoire, natif };
      setMemoire(m);
      ecrireMemoire(id, m);
    }
  }, [estPoster, canalLu, estMellow, langueLue, paysLu, natif, memoire, id]);

  const cible = langueAffichee({ estPoster, estMellow: mellowAffiche, natif, choix: memoire.choix ?? null });
  const actuelle = i18n.language;
  React.useEffect(() => {
    if (!cible || actuelle === cible) return;
    let annule = false;
    void (async () => {
      if (cible !== "en" && cible !== "fr") await chargerLanguePosteur(cible as LanguePosteur);
      if (!annule) await i18n.changeLanguage(cible);
    })();
    return () => {
      annule = true;
    };
  }, [cible, actuelle, i18n]);

  const changer = React.useCallback(
    (c: ChoixLangue) => {
      const m = { ...memoire, choix: c };
      setMemoire(m);
      ecrireMemoire(id, m);
    },
    [memoire, id],
  );

  return { natif, choix: natif && memoire.choix !== "en" ? "natif" : "en", changer };
}
