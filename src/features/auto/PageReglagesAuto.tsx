import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Interrupteurs } from "@/features/interrupteurs/Interrupteurs";
import { RelancesRuul } from "@/features/ruul/RelancesRuul";

import { FreinsEnvoi } from "./FreinsEnvoi";
import { GrandInterrupteur } from "./GrandInterrupteur";
import { ANCIENNES_PAGES, cheminAuto } from "./pages";

/** Les réglages qui restent dans leur page, à côté de ce qu'ils règlent (étape 2 : on n'y touche pas). */
const AUTRES_REGLAGES = [
  { cle: "decisions", to: "/admin/auto/decisions?onglet=reglages" },
  { cle: "paie", to: "/admin/auto/payroll?onglet=reglages" },
  { cle: "messages", to: "/admin/auto/sent?onglet=textes" },
] as const;

/**
 * 12/11 (OS clair) : « Réglages ». 30/11 (nettoyage, étape 2) : LA page des réglages
 * de l'automatisation. Le grand interrupteur (bouton rouge), les freins d'envoi,
 * tous les interrupteurs off / test / on (sortis de Vue d'ensemble), les relances
 * Ruul ; puis les liens vers les réglages qui vivent dans leur page (Décisions,
 * Paie, Messages envoyés) et, en bas, les pages sorties du menu. Changer un
 * réglage : admin seulement (vérifié en base) ; le Head of Ops lit.
 */
export function PageReglagesAuto() {
  const { t } = useTranslation();
  const pages = ANCIENNES_PAGES.map((c) => ({ to: cheminAuto(c), titre: t(`auto.pages.${c}.titre`), phrase: t(`auto.phrases.${c}`) }));
  return (
    <div className="space-y-4" data-testid="page-reglages-auto">
      <GrandInterrupteur />
      {/* Prompt 25 MAJ : un type de message en pause (frein) se voit tout de suite, avec « Reprendre ». */}
      <FreinsEnvoi />
      <Interrupteurs />
      <RelancesRuul />
      <Card data-testid="autres-reglages">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("auto.reglages.autres")}</CardTitle>
          <p className="text-xs text-muted-foreground">{t("auto.reglages.autresAide")}</p>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {AUTRES_REGLAGES.map((r) => (
              <li key={r.cle}>
                <Link to={r.to} className="text-primary underline-offset-2 hover:underline" data-testid={`autre-reglage-${r.cle}`}>
                  {t(`auto.reglages.liens.${r.cle}`)} →
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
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
