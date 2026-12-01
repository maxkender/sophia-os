import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Replie } from "@/components/ui/replie";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FlaskConical, Bot, CalendarDays, CircleAlert, CircleCheck } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { localeDate } from "@/locales/localeDate";
import { ConversationPosteur } from "@/features/support/Conversation";

import { lireModeProblemes, lireProblemes, passerMaintenant, type Probleme } from "./api";
import { BlocBots } from "./BlocBots";
import { CarteUnique } from "./CarteUnique";
import { actionProposee, depuis, sections } from "./claire";
import { StatsBots } from "./FeedbackBot";

const BOTS: Record<string, string> = { new_cohort_bot: "new_cohort_bot", control_bot: "control_bot", pay_bot: "pay_bot" };

async function lirePassages(): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc("problemes_passages");
  if (error) throw new Error(error.message);
  return (data ?? {}) as Record<string, number>;
}

/**
 * 13/11 (Max) : UNE page « Problèmes » dans le menu. 🔴 Urgent (pour Max), 🤖 Chez les bots (passage n/2),
 * 📅 Samedi (regroupé par type). Une ligne = posteur, problème en une phrase, depuis quand, action proposée,
 * « Régler » ; le clic ouvre la conversation complète et les gestes de la carte.
 *
 * 30/11 (nettoyage, étape 2) : l'ancienne vue des cartes (/admin/auto/problemes-cartes) redirige ici.
 * Ce qu'elle seule avait est sur cette page : le bandeau du mode test, « Relire maintenant », le lien
 * vers Décisions, la ligne surlignée par ?carte=<id>, et deux sections repliées : « Bots : autonomie,
 * annulations, stats » et « Problèmes fermés ».
 */
export function PageProblemesClaire() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const carte = params.get("carte");
  const q = useQuery({ queryKey: ["problemes", "ouverts"], queryFn: () => lireProblemes("ouverts"), refetchInterval: 60_000 });
  const mode = useQuery({ queryKey: ["problemes", "mode"], queryFn: lireModeProblemes });
  const passages = useQuery({ queryKey: ["problemes", "passages"], queryFn: lirePassages, refetchInterval: 120_000 });
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return <Chargement />;
  const s = sections(q.data.filter((p) => p.statut === "ouvert"));
  const m = mode.data ?? "test";
  const aDecider = q.data.filter((p) => p.rituel).length;
  return (
    <div className="space-y-4" data-testid="page-problemes-claire">
      {m === "test" && (
        <Alert variant="warning" data-testid="mode-test">
          <FlaskConical />
          <AlertDescription className="text-foreground">{t("problemes.modeTest")}</AlertDescription>
        </Alert>
      )}
      <BarreOutils aDecider={aDecider} />
      <Section icone={<CircleAlert className="size-4 text-destructive" aria-hidden />} titre="Urgent (pour Max)" sous="Paie urgente, STOP, hors plateforme, demande de 2e compte, questions bloquantes urgentes." n={s.urgent.length} testid="section-urgent">
        {s.urgent.map((p) => <Ligne key={p.id} p={p} mode={m} cible={p.id === carte} />)}
      </Section>
      <Section icone={<Bot className="size-4 text-info" aria-hidden />} titre="Chez les bots" sous="Ce que chaque bot est en train de régler. Après 2 passages sans action, ça remonte chez toi." n={s.bots.length} testid="section-bots">
        {s.bots.map((p) => <Ligne key={p.id} p={p} mode={m} passages={passages.data?.[p.id] ?? 0} cible={p.id === carte} />)}
      </Section>
      <Section icone={<CalendarDays className="size-4 text-muted-foreground" aria-hidden />} titre="Samedi" sous="Le reste, regroupé par type." n={s.samedi.reduce((t, g) => t + g.liste.length, 0)} testid="section-samedi">
        {s.samedi.map((g) => <GroupeSamedi key={g.categorie} categorie={g.categorie} liste={g.liste} mode={m} carte={carte} />)}
      </Section>
      <Replie titre={t("problemes.claire.bots")} aide={t("problemes.claire.botsAide")} paresseux testId="replie-bots">
        <StatsBots />
        <BlocBots />
      </Replie>
      <Replie titre={t("problemes.claire.fermes")} aide={t("problemes.claire.fermesAide")} paresseux testId="replie-fermes">
        <ProblemesFermes />
      </Replie>
    </div>
  );
}

/** « Relire maintenant » (relit Upwork, recalcule) et le lien vers ce qui se décide dans Décisions. */
function BarreOutils({ aDecider }: { aDecider: number }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const passer = useMutation({ mutationFn: passerMaintenant, onSuccess: () => qc.invalidateQueries({ queryKey: ["problemes"] }) });
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Button size="sm" variant="outline" onClick={() => passer.mutate()} disabled={passer.isPending} title={t("problemes.claire.relireAide")} data-testid="relire-maintenant">
        {t("problemes.relire")}
      </Button>
      {passer.isPending && <span className="text-xs text-muted-foreground">{t("problemes.resync")}</span>}
      {passer.isSuccess && <span className="text-xs text-muted-foreground" role="status">{t("problemes.claire.relu")}</span>}
      {passer.error && <span className="text-xs text-destructive">{(passer.error as Error).message}</span>}
      <Link to="/admin/auto/decisions" className="ml-auto rounded-md border px-3 py-1.5 font-medium hover:bg-muted" data-testid="vers-decisions">
        {t("problemes.claire.decisions", { n: aDecider })} →
      </Link>
    </div>
  );
}

/** Les problèmes fermés ces 7 jours (lus seulement quand la section est ouverte). */
function ProblemesFermes() {
  const { t } = useTranslation();
  const lu = useQuery({ queryKey: ["problemes", "fermes"], queryFn: () => lireProblemes("fermes") });
  const quand = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleString(localeDate(), { dateStyle: "short", timeStyle: "short" }) : "—";
  if (lu.error) return <ErreurChargement erreur={lu.error} />;
  if (!lu.data) return <p className="text-sm text-muted-foreground">{t("problemes.chargement")}</p>;
  if (lu.data.length === 0) return <p className="text-sm text-muted-foreground">{t("problemes.claire.aucunFerme")}</p>;
  return (
    <ul className="space-y-1 text-sm" data-testid="liste-fermes">
      {lu.data.map((p) => (
        <li key={p.id} className="flex flex-wrap gap-2 border-b py-1">
          <span className="font-medium">{p.nom ?? p.hm_nom ?? p.contrat_id ?? "—"}</span>
          <span className="text-muted-foreground">{t(`problemes.categories.${p.categorie}`, { defaultValue: p.categorie })}</span>
          <span>{p.resume}</span>
          <span className="text-muted-foreground">→ {p.ferme_raison ?? p.statut} · {quand(p.ferme_at)}</span>
        </li>
      ))}
    </ul>
  );
}

function Section({ icone, titre, sous, n, testid, children }: { icone: React.ReactNode; titre: string; sous: string; n: number; testid: string; children: React.ReactNode }) {
  return (
    <Card data-testid={testid}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">{icone}{titre} <span className="text-muted-foreground">({n})</span></CardTitle>
        <p className="text-muted-foreground text-xs">{sous}</p>
      </CardHeader>
      <CardContent className="space-y-1">
        {n === 0 ? <p className="flex items-center gap-1.5 text-sm text-muted-foreground">Rien <CircleCheck className="size-4 text-success" aria-hidden /></p> : children}
      </CardContent>

    </Card>
  );
}

function GroupeSamedi({ categorie, liste, mode, carte }: { categorie: string; liste: Probleme[]; mode: "test" | "on"; carte: string | null }) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = React.useState(() => liste.some((p) => p.id === carte));
  return (
    <div className="rounded-md border" data-testid="groupe-samedi">
      <button type="button" className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted/40" onClick={() => setOuvert(!ouvert)}>
        <span className="font-medium">{t(`problemes.categories.${categorie}`, { defaultValue: categorie })}</span>
        <Badge variant="outline">{liste.length}</Badge>
      </button>
      {ouvert && <div className="space-y-1 border-t p-2">{liste.map((p) => <Ligne key={p.id} p={p} mode={mode} cible={p.id === carte} />)}</div>}
    </div>
  );
}

/** `cible` : la ligne de ?carte=<id> (un badge ou un lien d'ailleurs) est ouverte, surlignée et amenée à l'écran. */
function Ligne({ p, mode, passages, cible = false }: { p: Probleme; mode: "test" | "on"; passages?: number; cible?: boolean }) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = React.useState(cible);
  const action = actionProposee(p);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (cible) ref.current?.scrollIntoView?.({ block: "center" });
  }, [cible]);
  return (
    <div ref={ref} className="rounded-md border" data-testid="ligne-probleme" data-cible={cible || undefined}>
      <div className="flex cursor-pointer flex-wrap items-center gap-2 px-3 py-2 text-sm hover:bg-muted/40" onClick={() => setOuvert(!ouvert)}>
        <b className="min-w-[8rem]">{p.nom ?? p.hm_nom ?? "?"}</b>
        <Badge variant="outline">{t(`problemes.categories.${p.categorie}`, { defaultValue: p.categorie })}</Badge>
        <span className="min-w-0 flex-1 truncate">{p.resume}</span>
        <span className="text-muted-foreground text-xs">{depuis(p.created_at)}</span>
        {passages !== undefined && (
          <Badge variant="info" className="rounded-full" data-testid="passages">
            {BOTS[p.proprietaire] ?? p.proprietaire} · passage {Math.min(passages, 2)}/2
          </Badge>

        )}
        <Button size="sm" variant={ouvert ? "default" : "outline"} onClick={(e) => { e.stopPropagation(); setOuvert(!ouvert); }} data-testid="regler">Régler</Button>
      </div>
      {action && !ouvert && <p className="truncate px-3 pb-2 text-muted-foreground text-xs">→ {action}</p>}
      {ouvert && (
        <div className="space-y-3 border-t bg-muted/10 p-3">
          <CarteUnique p={p} mode={mode} surlignee={cible} />
          {p.poster_id && <ConversationPosteur posterId={p.poster_id} source={p.canal_reponse ?? null} />}
        </div>
      )}
    </div>
  );
}
