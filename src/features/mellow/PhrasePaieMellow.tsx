/**
 * 08/12 (Max) : la paie en une phrase, tout en haut du dashboard d'un posteur payé par MELLOW (rien pour les autres).
 * Les chiffres : phrasePaie.ts.
 */
import { useTranslation } from "react-i18next";

import { calculerPhrasePaie, type DonneesPaieMellow, useDonneesPaieMellow } from "./phrasePaie";
import { useMonMellow } from "./setup";

export function PhrasePaieMellow() {
  const mellow = useMonMellow();
  const estMellow = mellow.data?.canal === "mellow";
  const donnees = useDonneesPaieMellow(estMellow);
  if (!estMellow || !donnees.data) return null;
  return <VuePhrasePaie donnees={donnees.data} />;
}

/** La vue seule (pour les tests). */
export function VuePhrasePaie({ donnees }: { donnees: DonneesPaieMellow }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.language ?? "en";
  const p = calculerPhrasePaie(donnees);
  const nombre = (n: number, max = 0) => new Intl.NumberFormat(langue, { maximumFractionDigits: max }).format(n);
  const montant =
    p.montant === null
      ? null
      : new Intl.NumberFormat(langue, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 2, minimumFractionDigits: 0 })
        .format(p.montant);
  const local = p.local ? t("mellow.phrasePaie.environ", { montant: nombre(p.local.montant), devise: p.local.devise }) : null;

  let gain: string | null = null;
  if (montant) {
    if (p.postsParJour !== null) {
      gain = local
        ? t("mellow.phrasePaie.gainLocalPosts", { montant, local, count: p.postsParJour })
        : t("mellow.phrasePaie.gainPosts", { montant, count: p.postsParJour });
    } else {
      gain = local ? t("mellow.phrasePaie.gainLocal", { montant, local }) : t("mellow.phrasePaie.gain", { montant });
    }
  }
  return (
    <section className="rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-base" data-testid="phrase-paie-mellow">
      {gain && <span className="font-semibold">{gain} </span>}
      <span>{t("mellow.phrasePaie.quand")}</span>
    </section>
  );
}
