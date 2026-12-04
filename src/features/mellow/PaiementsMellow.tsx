/**
 * 03/12 (Max) : la page « Payments » d'un posteur payé par MELLOW (la version Ruul reste pour les posteurs US) :
 * quand il est payé (chaque lundi), son compte Mellow en 3 étapes, la ligne du numéro fiscal de son pays, les
 * problèmes fréquents et à qui demander.
 */
import { CalendarCheck, ExternalLink, MessageCircle, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { finPremiereSemaineRuul, formaterJour, partiesParis, premierPaiementRuul } from "@/features/onboarding/datesRuul";

import { lienInscriptionMellow, type MonMellow, numeroFiscal } from "./setup";

const PROBLEMES = ["plus", "existe", "fiscal", "carte", "sms"] as const;

export function PaiementsMellow({ m, debutLe, slack }: { m: MonMellow; debutLe: string | null; slack: string | null }) {
  const { t, i18n } = useTranslation();
  // Le premier paiement : le lundi après la première semaine de posts (comme la frise du calendrier).
  const paiement = debutLe ? premierPaiementRuul(debutLe) : null;
  const premierPasse = paiement ? partiesParis(new Date()).date > paiement : false;
  const fiscal = numeroFiscal(m.pays);
  return (
    <div className="mx-auto max-w-2xl space-y-6" data-testid="paiements-mellow">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 font-semibold text-xl tracking-tight">
          <Wallet className="size-5 text-primary" />
          {t("paiementsRuul.titre")}
        </h1>
        <p className="text-muted-foreground text-sm">{t("mellow.paiements.intro")}</p>
        {m.ancienRuul && <p className="text-muted-foreground text-sm">{t("mellow.excuse")}</p>}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarCheck className="size-4 text-primary" />
            {t("paiementsRuul.quandTitre")}
          </CardTitle>
          <CardDescription>{t("mellow.paiements.quand")}</CardDescription>
        </CardHeader>
        {paiement && debutLe && !premierPasse && (
          <CardContent>
            <p className="rounded-md bg-success/10 p-3 font-medium text-sm">
              {t("mellow.paiements.premier", {
                paiement: formaterJour(paiement, i18n.language),
                lundi: formaterJour(debutLe, i18n.language),
                dimanche: formaterJour(finPremiereSemaineRuul(debutLe), i18n.language),
              })}
            </p>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("mellow.paiements.compteTitre")}</CardTitle>
          <CardDescription>{t("mellow.paiements.compteIntro")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm">
            <li>{m.email ? t("mellow.paiements.etape1Email", { email: m.email }) : t("mellow.paiements.etape1")}</li>
            <li>
              {t("mellow.paiements.etape2")}
              {fiscal && <span className="mt-1 block font-medium text-xs">{t("mellow.bloc.fiscalPays", { ligne: fiscal })}</span>}
            </li>
            <li>{t("mellow.paiements.etape3")}</li>
          </ol>
          <p className="rounded-md border border-warning/50 bg-warning/10 p-3 text-sm">
            <span className="font-semibold">{t("mellow.paiements.memeEmailTitre")}</span>{" "}
            {t("mellow.paiements.memeEmail")}
          </p>
          <Button asChild variant="outline">
            <a href={lienInscriptionMellow(m.companyId, m.suivi?.freelancer_uuid)} target="_blank" rel="noreferrer">
              <ExternalLink />
              {t("mellow.paiements.ouvrir")}
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("mellow.paiements.problemesTitre")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {PROBLEMES.map((p) => <li key={p}>{t(`mellow.paiements.problemes.${p}`)}</li>)}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="size-4 text-primary" />
            {t("paiementsRuul.questionsTitre")}
          </CardTitle>
          <CardDescription>{t("mellow.paiements.questions")}</CardDescription>
        </CardHeader>
        {slack && (
          <CardContent>
            <Button asChild variant="outline">
              <a href={slack} target="_blank" rel="noreferrer">
                <MessageCircle />
                {t("paiementsRuul.rejoindreSlack")}
              </a>
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
