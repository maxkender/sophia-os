import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/AuthContext";
import { RelancesRuul } from "@/features/ruul/RelancesRuul";

import { ANCIENNES_PAGES, cheminAuto } from "./pages";

/**
 * 12/11 (OS clair) : « Réglages ». Les relances Ruul et toutes les pages sorties du
 * menu, rangées ici avec leur phrase (les interrupteurs sont dans Vue d'ensemble).
 */
export function PageReglagesAuto() {
  const { t } = useTranslation();
  const { role } = useAuth();
  // « Règles des bots » : admin seulement (hors de PAGES_AUTO, ouvertes au Head of Ops).
  const extras = role === "admin"
    ? [{ to: "/admin/auto/regles-bots", titre: t("auto.pages.regles_bots.titre"), phrase: t("auto.phrases.regles_bots") }]
    : [];
  const pages = [
    ...ANCIENNES_PAGES.map((c) => ({ to: cheminAuto(c), titre: t(`auto.pages.${c}.titre`), phrase: t(`auto.phrases.${c}`) })),
    ...extras,
  ];
  return (
    <div className="space-y-3" data-testid="page-reglages-auto">
      <RelancesRuul />
      <h2 className="text-sm font-semibold text-muted-foreground">{t("auto.reglages.pagesRangees")}</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {pages.map((p) => (
          <Link key={p.to} to={p.to} className="block" data-testid="page-rangee">
            <Card className="h-full transition-colors hover:bg-muted/40">
              <CardContent className="space-y-1 p-4">
                <p className="font-medium">{p.titre}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{p.phrase}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
