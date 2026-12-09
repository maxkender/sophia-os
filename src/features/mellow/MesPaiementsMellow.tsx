/**
 * 03/12 (Max) : sur la page « Payments » du posteur, ce qui lui a été payé par Mellow (semaines, reste Ruul, bonus),
 * lu dans mellow_taches (RLS : le posteur ne lit que ses lignes). Rien ne s'affiche tant qu'aucune ligne n'est payée,
 * à côté de l'historique Ruul. Autonome : à poser aussi dans la page Payments Mellow (PaiementsMellow, PR 2401).
 */
import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/lib/supabase/client";
import { localeDate } from "@/locales/localeDate";

export interface PaieMellow {
  cle: string;
  montant: number;
  devise: string | null;
  semaine: string | null;
  source: string | null;
  payee_at: string | null;
}

export async function lireMesPaiementsMellow(): Promise<PaieMellow[]> {
  const { data: auth } = await supabase.auth.getUser();
  const moi = auth?.user?.id;
  if (!moi) return [];
  const { data, error } = await supabase
    .from("mellow_taches")
    .select("cle, montant, devise, semaine, source, payee_at")
    .eq("poster_id", moi)
    .eq("statut", "payee")
    .order("payee_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return ((data ?? []) as PaieMellow[]).map((l) => ({ ...l, montant: Number(l.montant) }));
}

function formaterDate(iso: string, langue: string): string {
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  // 08/12 : l'anglais tel qu'avant ; les langues des posteurs Mellow par localeDate (serbe latin, pt-BR, bokmål).
  const locale = !langue || langue.startsWith("en") ? langue || "en" : localeDate(langue);
  return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function MesPaiementsMellow() {
  const { t, i18n } = useTranslation();
  const q = useQuery({ queryKey: ["mellow-mes-paiements"], queryFn: lireMesPaiementsMellow });
  const lignes = q.data ?? [];
  if (lignes.length === 0) return null;
  const langue = i18n.language;
  return (
    <Card data-testid="mes-paiements-mellow">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Wallet className="size-4 text-primary" />
          {t("paiementsMellow.titre")}
        </CardTitle>
        <CardDescription>{t("paiementsMellow.intro")}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {lignes.map((l) => (
            <li key={l.cle} className="flex flex-wrap items-baseline justify-between gap-2 py-2" data-testid="paie-mellow">
              <div>
                <div className="font-medium">
                  {l.source === "bonus"
                    ? t("paiementsMellow.bonus")
                    : l.semaine
                      ? t(l.source === "reste_ruul" ? "paiementsMellow.semaineRuul" : "paiementsMellow.semaine", { date: formaterDate(l.semaine, langue) })
                      : t("paiementsMellow.paiement")}
                </div>
                {l.payee_at && <div className="text-xs text-muted-foreground">{t("paiementsMellow.payeLe", { date: formaterDate(l.payee_at, langue) })}</div>}
              </div>
              <div className="text-right">
                <div className="font-semibold tabular-nums">
                  {l.montant.toFixed(2)} {l.devise && l.devise !== "USD" ? l.devise : "$"}
                </div>
                <div className="text-xs text-success">{t("paiementsMellow.paye")}</div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
