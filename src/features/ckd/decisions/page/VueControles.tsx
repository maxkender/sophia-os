import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ui/card";
import { Chargement } from "@/components/ui/etats";
import {
  type ControleCkd,
  envoyerNudgesCkd,
  lancerControle,
  listerArrets,
  listerHandles,
  listerSlackRecreations,
  listerManques,
  listerControles,
  listerLabels,
  listerPersonnes,
  listerPropositions,
  type TypeControle,
} from "@/features/ckd/api";
import { grouperParHm } from "@/features/ckd/logique";

import { CLE, selectClass } from "./constantes";
import { type FiltreCohorte, messageErreur, nomPersonne } from "./outils";
import { useDate } from "./useDate";
import { ChiffresControle } from "./ChiffresControle";
import { CarteManques } from "./CarteManques";
import { LigneProposition } from "./LigneProposition";

/**
 * Les propositions d'un contrôle. Avec `cohorte` (vue cohorte, 0356) : le
 * contrôle de ce jour-là seulement, réduit aux comptes de la cohorte, sans les
 * boutons qui agissent sur tout le contrôle (recalcul, envois aux HM).
 */
export function VueControles({ type, cohorte }: { type: TypeControle; cohorte?: FiltreCohorte }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const date = useDate();

  const controles = useQuery({ queryKey: [...CLE, "controles"], queryFn: listerControles });
  const duType = React.useMemo(
    () => (controles.data ?? []).filter((c) => c.type === type),
    [controles.data, type],
  );
  const [choisi, setChoisi] = React.useState<string | null>(null);
  const controle: ControleCkd | undefined = cohorte
    ? duType.find((c) => c.jour === cohorte.jour)
    : (duType.find((c) => c.id === choisi) ?? duType[0]);

  const propositions = useQuery({
    queryKey: [...CLE, "propositions", controle?.id],
    queryFn: () => listerPropositions(controle!.id),
    enabled: Boolean(controle),
  });
  // Le samedi, les posts manqués de la semaine (pour info, sous les propositions).
  const manquesBruts = useQuery({
    queryKey: [...CLE, "manques", controle?.jour],
    queryFn: () => listerManques(controle!.jour),
    enabled: type === "samedi" && Boolean(controle),
  });
  const manques = {
    data: cohorte ? manquesBruts.data?.filter((m) => cohorte.comptes.has(m.compte_id)) : manquesBruts.data,
  };
  const ids = React.useMemo(() => {
    const s = new Set<string>();
    for (const p of [...(propositions.data ?? []), ...(manques.data ?? [])]) {
      s.add(p.poster_id);
      if (p.hm_id) s.add(p.hm_id);
    }
    for (const p of propositions.data ?? []) if (p.decision_par) s.add(p.decision_par);
    return [...s].sort();
  }, [propositions.data, manques.data]);
  const comptesIds = React.useMemo(
    () => [...new Set((propositions.data ?? []).map((p) => p.compte_id))].sort(),
    [propositions.data],
  );
  const nouveauxIds = React.useMemo(
    () => (propositions.data ?? []).map((p) => p.nouveau_compte_id).filter(Boolean).sort() as string[],
    [propositions.data],
  );
  const arrets = useQuery({
    queryKey: [...CLE, "arrets", comptesIds],
    queryFn: () => listerArrets(comptesIds),
    enabled: comptesIds.length > 0,
  });
  const nouveaux = useQuery({
    queryKey: [...CLE, "nouveaux", nouveauxIds],
    queryFn: () => listerHandles(nouveauxIds),
    enabled: nouveauxIds.length > 0,
  });
  // Recréations : le message Slack au posteur est-il parti ? (0368)
  const recreesIds = React.useMemo(
    () => (propositions.data ?? []).filter((p) => p.decision === "recreer" && p.nouveau_compte_id).map((p) => p.id).sort(),
    [propositions.data],
  );
  const slackRecreations = useQuery({
    queryKey: [...CLE, "slack-recreations", recreesIds],
    queryFn: () => listerSlackRecreations(recreesIds),
    enabled: recreesIds.length > 0,
  });
  const personnes = useQuery({
    queryKey: [...CLE, "personnes", ids],
    queryFn: () => listerPersonnes(ids),
    enabled: ids.length > 0,
  });
  const labels = useQuery({ queryKey: [...CLE, "labels"], queryFn: listerLabels });

  const recalculer = useMutation({
    mutationFn: () => lancerControle(type, controle?.jour),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLE }),
  });
  const envoyerNudges = useMutation({
    mutationFn: () => envoyerNudgesCkd(controle!.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLE }),
  });

  const parId = React.useMemo(
    () => new Map((personnes.data ?? []).map((p) => [p.id, p] as const)),
    [personnes.data],
  );
  const labelParId = React.useMemo(
    () => new Map((labels.data ?? []).map((l) => [l.id, l] as const)),
    [labels.data],
  );
  const arretDe = React.useMemo(
    () => new Map((arrets.data ?? []).map((a) => [a.compte_id, a] as const)),
    [arrets.data],
  );
  const handleDe = React.useMemo(
    () => new Map((nouveaux.data ?? []).map((c) => [c.id, c.handle_tiktok] as const)),
    [nouveaux.data],
  );
  const toutes = propositions.data ?? [];
  const liste = cohorte ? toutes.filter((p) => cohorte.comptes.has(p.compte_id)) : toutes;
  const groupes = grouperParHm(liste);
  const nudgesEnAttente = liste.filter((p) => p.action === "nudge" && !p.decision).length;
  const erreur = controles.error ?? propositions.error ?? recalculer.error ?? envoyerNudges.error;

  return (
    <div className="space-y-5" data-testid={`vue-${type}`}>
      {cohorte ? (
        controle && (
          <p className="text-xs text-muted-foreground" data-testid="barre-cohorte">
            {t("ckd.calculeLe", { date: date(controle.lance_at, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) })}
            {" · "}
            {t("ckd.cohorte.focus.envoiGlobal")}
          </p>
        )
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2" data-testid="barre-envoi">
          {duType.length > 0 && (
            <select
              className={selectClass}
              aria-label={t("ckd.controle")}
              value={controle?.id ?? ""}
              onChange={(e) => setChoisi(e.target.value)}
            >
              {duType.map((c) => (
                <option key={c.id} value={c.id}>
                  {t("ckd.controleDu", { date: date(c.jour, { weekday: "long", day: "numeric", month: "long" }) })}
                </option>
              ))}
            </select>
          )}
          {controle && (
            <span className="text-xs text-muted-foreground">
              {t("ckd.calculeLe", { date: date(controle.lance_at, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) })}
            </span>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" loading={recalculer.isPending} onClick={() => recalculer.mutate()}>
              <RefreshCw />
              {controle ? t("ckd.recalculer") : t("ckd.calculer")}
            </Button>
            {controle && liste.length > 0 && type === "jeudi" && nudgesEnAttente > 0 && (
              <Button
                size="sm"
                variant="outline"
                loading={envoyerNudges.isPending}
                onClick={() => {
                  if (window.confirm(t("ckd.confirmNudges", { n: nudgesEnAttente }))) envoyerNudges.mutate();
                }}
              >
                {t("ckd.envoyerNudges", { n: nudgesEnAttente })}
              </Button>
            )}
            {/* « Envoyer aux HM » retiré (prompt 15, point 3) : ce qui est décidé part le dimanche à 12 h, en récap à Max. */}
          </div>
        </div>
      )}

      {erreur && (
        <p role="alert" className="text-sm text-destructive">
          {messageErreur(erreur)}
        </p>
      )}
      {controle?.slack_erreur && (
        <p role="alert" className="text-sm text-destructive">
          {t("ckd.erreurSlack", { erreur: controle.slack_erreur })}
        </p>
      )}

      {/* La grille « To recruit » est partie dans Recruiting (28 oct., partie D). */}

      {controles.isPending ? (
        <Chargement />
      ) : !controle ? (
        <EmptyState title={t(cohorte ? `ckd.cohorte.focus.pasDeControle.${type}` : `ckd.aucunControle.${type}`)} />
      ) : liste.length === 0 ? (
        propositions.isPending ? (
          <Chargement />
        ) : (
          <EmptyState title={t(cohorte ? `ckd.cohorte.focus.vide.${type}` : `ckd.vide.${type}`)} />
        )
      ) : (
        <>
          <ChiffresControle type={type} controle={controle} liste={liste} />
          {groupes.map((g) => {
            const hm = g.hmId ? parId.get(g.hmId) : undefined;
            return (
              <Card key={g.hmId ?? "sans-hm"} data-testid={`groupe-hm-${g.hmId ?? "aucun"}`}>
                <CardHeader>
                  <CardTitle>{hm ? nomPersonne(hm) : t("ckd.sansHm")}</CardTitle>
                  <CardDescription>
                    {[hm?.zone_recrutement, t("ckd.comptes", { count: g.propositions.length })].filter(Boolean).join(" · ")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-border/60">
                  {g.propositions.map((p) => (
                    <LigneProposition
                      key={p.id}
                      p={p}
                      type={type}
                      poster={parId.get(p.poster_id)}
                      label={p.label_id ? labelParId.get(p.label_id) : undefined}
                      decideur={p.decision_par ? parId.get(p.decision_par) : undefined}
                      arret={arretDe.get(p.compte_id)}
                      nouveauHandle={p.nouveau_compte_id ? handleDe.get(p.nouveau_compte_id) ?? null : null}
                      slackPosteur={slackRecreations.data?.get(p.id)}
                    />
                  ))}
                </CardContent>
              </Card>
            );
          })}
          {type === "samedi" && (
            <CarteManques manques={manques.data ?? []} propositions={liste} parId={parId} />
          )}
        </>
      )}
    </div>
  );
}
