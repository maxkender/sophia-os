/**
 * 2/12 (Max) : pour un nouveau posteur payé par Ruul, à l'étape Ruul de son onboarding : « Paid through Ruul: every
 * {X} weeks with 1 account (minimum 50 € per payment). Estimated first payment: {date}. » Rien si l'estimation
 * est inconnue ou si la lecture échoue.
 */
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { lireRythmeRuulEstime, type RythmeRuulEstime } from "./api";
import { jourLong } from "./logique";

export function EncadreRythmeRuul() {
  const q = useQuery({ queryKey: ["ruul-rythme-estime", 1], queryFn: () => lireRythmeRuulEstime(1), staleTime: 30 * 60_000 });
  if (q.isError || !q.data) return null;
  return <VueEncadreRythmeRuul e={q.data} />;
}

export function VueEncadreRythmeRuul({ e }: { e: RythmeRuulEstime }) {
  const { t, i18n } = useTranslation();
  const rythme = Number(e.rythme);
  if (!Number.isFinite(rythme) || rythme < 1) return null;
  return (
    <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs leading-relaxed" data-testid="encadre-rythme-ruul">
      {t("rythmeRuul.encadre", { count: rythme, minimum: e.minimum_eur ?? 50 })}
      {e.premier_paiement_estime ? ` ${t("rythmeRuul.premierEstime", { date: jourLong(e.premier_paiement_estime, i18n.language) })}` : ""}
    </p>
  );
}
