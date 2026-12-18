/**
 * 03/12 (Max) : la checklist « Before you start » d'un posteur payé par MELLOW (le pendant de ChecklistRuul, qui reste
 * pour les posteurs Ruul, les US). Mêmes étapes (nom légal, TikTok, warm-up, Slack), sans l'étape « email Ruul », et
 * l'étape de paie lue dans mellow_posteurs. Les données d'onboarding viennent de ruul_mon_onboarding, calculées quel
 * que soit le canal (seul son champ `ruul` en dépend, ignoré ici). Disparaît une fois tout fait (Slack recommandé).
 */
import { useQuery } from "@tanstack/react-query";
import type * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BoutonDeclarer } from "@/features/onboarding/BoutonDeclarer";
import { prochaineVerification } from "@/features/onboarding/cinqEtapes";
import { lireMesDeclarations } from "@/features/onboarding/cinqEtapesApi";
import { useNicheComptePrincipal } from "@/features/onboarding/maNiche";
import { useRegles } from "@/features/regles/api";
import { lireMonOnboardingRuul, type MonOnboardingRuul } from "@/features/ruul/api";
import { FormIdentite, Pastille } from "@/features/ruul/ChecklistRuul";
import { cn } from "@/lib/utils";

import {
  checklistMellowFinie,
  type EtapeChecklistMellow,
  etapesChecklistMellow,
  etatMellow,
  jourMoisMellow,
  lienInscriptionMellow,
  type MonMellow,
  useMonMellow,
  useMonAttente,
} from "./setup";

export function ChecklistMellow() {
  const mellow = useMonMellow();
  const estMellow = mellow.data?.canal === "mellow";
  const q = useQuery({ queryKey: ["ruul-mon-onboarding"], queryFn: lireMonOnboardingRuul, staleTime: 60_000, enabled: estMellow });
  const o = q.data;
  const niche = useNicheComptePrincipal(estMellow && o ? !checklistMellowFinie(o, mellow.data) : false);
  if (!estMellow || !o || checklistMellowFinie(o, mellow.data)) return null;
  return <VueChecklistMellow o={o} m={mellow.data ?? null} niche={niche} />;
}

/** La vue seule (pour les tests). */
export function VueChecklistMellow({ o, m, niche }: { o: MonOnboardingRuul; m: MonMellow | null; niche?: string | null }) {
  const { t, i18n } = useTranslation();
  const declarations = useQuery({ queryKey: ["mes-declarations"], queryFn: lireMesDeclarations, staleTime: 60_000 });
  const regles = useRegles();
  const f = etapesChecklistMellow(o, m);
  const attente = useMonAttente().data === true;
  const date = o.cohorte_lundi ? jourMoisMellow(o.cohorte_lundi, i18n.language ?? "en") : null;
  // Comme Ruul : la limite est dimanche minuit (heure de Paris), la veille du lundi de départ.
  const dimanche = o.cohorte_lundi
    ? jourMoisMellow(new Date(new Date(`${o.cohorte_lundi}T12:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10), i18n.language ?? "en")
    : null;
  const warmupDeclare = (declarations.data ?? []).some((d) => d.etape === "warmup" && d.statut === "en_attente");
  const etat = etatMellow(m);
  const email = m?.email ?? o.email_candidature ?? "your email";
  const handle = o.handle ? `@${o.handle.replace(/^@/, "")}` : null;

  const lignes: { cle: EtapeChecklistMellow; titre: string; detail?: React.ReactNode }[] = [
    { cle: "identite", titre: t("ruulOnboarding.identite"), detail: !f.identite && <FormIdentite o={o} /> },
    {
      cle: "tiktok",
      titre: handle ? t("ruulOnboarding.tiktok", { handle }) : t("ruulOnboarding.tiktokSansHandle"),
      detail: !f.tiktok && <BoutonDeclarer etape="tiktok" libelle={t("calendrier.cinq.declarer.fait")} />,
    },
    {
      cle: "warmup",
      titre: t("ruulOnboarding.warmup"),
      detail: !f.warmup && (
        <div className="space-y-1">
          <p className="text-muted-foreground text-xs">{t("ruulOnboarding.warmupDetail", { n: o.abonnements })}</p>
          {niche && <p className="font-medium text-xs">{t("calendrier.cinq.warmupNiche", { niche })}</p>}
          {warmupDeclare ? (
            <p className="text-success text-xs">{t("calendrier.cinq.declarer.merci", { heure: prochaineVerification("warmup") })}</p>
          ) : (
            <BoutonDeclarer etape="warmup" libelle={t("ruulOnboarding.warmupDeclarer")} />
          )}
        </div>
      ),
    },
    {
      cle: "slack",
      titre: t("ruulOnboarding.slack"),
      detail: !f.slack && (
        <span className="mt-1 inline-flex flex-wrap items-center gap-2">
          {regles.slack && (
            <a className="text-primary text-sm underline" href={regles.slack} target="_blank" rel="noreferrer">{t("ruulOnboarding.rejoindreSlack")}</a>
          )}
          <BoutonDeclarer etape="slack" libelle={t("calendrier.cinq.declarer.slack")} />
        </span>
      ),
    },
    {
      cle: "mellow",
      titre: t(etat === "pret" ? "mellow.checklist.pretTitre" : etat === "invite" ? "mellow.checklist.inviteTitre" : "mellow.checklist.attenteTitre"),
      detail: (
        <div className="space-y-1" data-testid="mellow-statut" data-etat={etat}>
          <p className="text-muted-foreground text-xs">
            {etat === "attente" && <span aria-hidden className="mr-1">⏳</span>}
            {t(etat === "pret" ? "mellow.checklist.pretTexte" : etat === "invite" ? "mellow.checklist.inviteTexte" : "mellow.checklist.attenteTexte", { email })}
          </p>
          {etat !== "pret" && (
            <Button asChild size="sm" className="h-8">
              <a href={lienInscriptionMellow(m?.companyId, m?.suivi?.freelancer_uuid)} target="_blank" rel="noreferrer">{t("mellow.bloc.ouvrir")}</a>
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Card data-testid="checklist-mellow" className="border-primary/40">
      <CardHeader>
        <CardTitle>{t("ruulOnboarding.titre")}</CardTitle>
        {attente ? <CardDescription>{t("ruulOnboarding.attente")}</CardDescription>
          : date && <CardDescription>{t("ruulOnboarding.avant", { date, dimanche })}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {lignes.map((l, i) => (
            <li key={l.cle} className="flex gap-3" data-testid={`mellow-checklist-${l.cle}`} data-fait={f[l.cle] ? "oui" : "non"}>
              <Pastille numero={i + 1} fait={f[l.cle]} recommande={l.cle === "slack"} />
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm font-medium", f[l.cle] && "text-muted-foreground")}>
                  {l.titre}
                  {l.cle === "slack" && <span className="ml-2 text-muted-foreground text-xs">{t("ruulOnboarding.recommande")}</span>}
                </p>
                {l.detail}
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
