/**
 * 08/12 (Max) : un posteur payé par MELLOW voit ses écrans dans SA langue (celle de sa candidature Join), avec un bouton
 * « English / <sa langue> ». Tous les autres posteurs (Upwork, Ruul, Mellow sans langue traduite) restent en anglais,
 * comme avant (prompt 15, point 6d). L'admin qui ouvre un post n'est jamais touché.
 *
 * Sa langue : ma_langue_join() (migration 1023, sa dernière ligne de join_candidatures). Tant que la fonction n'est pas
 * en base ou ne répond pas : l'anglais.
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
  const [memoire, setMemoire] = React.useState<Memoire>(() => lireMemoire(id));
  React.useEffect(() => setMemoire(lireMemoire(id)), [id]);

  // Tant que le canal ou la langue se lisent : la dernière langue connue de CE posteur (pas d'aller-retour par
  // l'anglais à chaque visite). Une lecture ratée du canal : pas Mellow, l'anglais comme avant.
  const canalLu = mellow.isSuccess || mellow.isError;
  const langueLue = langueJoin.isSuccess || langueJoin.isError;
  const natif: LangueNative | null = !estPoster
    ? null
    : !canalLu
      ? (memoire.natif ?? null)
      : !estMellow
        ? null
        : langueLue
          ? langueEcransPosteur(langueJoin.data)
          : (memoire.natif ?? null);
  const mellowAffiche = canalLu ? estMellow : Boolean(memoire.natif);

  React.useEffect(() => {
    if (!estPoster || !canalLu || (estMellow && !langueLue)) return;
    if ((memoire.natif ?? null) !== natif) {
      const m = { ...memoire, natif };
      setMemoire(m);
      ecrireMemoire(id, m);
    }
  }, [estPoster, canalLu, estMellow, langueLue, natif, memoire, id]);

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
