import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MICRO_LABEL } from "@/components/ui/micro-label";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import {
  enregistrerCanalSlack,
  enregistrerSlackHm,
  enregistrerTextesNudges,
  type HmCkd,
  lireCanalSlack,
  lireTextesNudges,
  MOTIFS_NUDGE,
  type TextesNudges,
  verifierSlackCkd,
  listerHms,
} from "@/features/ckd/api";
import { cn } from "@/lib/utils";
import { CLE, LIGNE } from "@/features/ckd/decisions/page/constantes";
import { messageErreur } from "@/features/ckd/decisions/page/outils";

import { EnTeteReglage } from "./EnTeteReglage";

function LigneSlack({ hm }: { hm: HmCkd }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [texte, setTexte] = React.useState(hm.slack_user_id ?? "");
  const enregistrer = useMutation({
    mutationFn: () => enregistrerSlackHm(hm.profile_id, texte.trim() || null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...CLE, "hms"] }),
  });
  const valide = texte.trim() === "" || /^[UW][A-Z0-9]{6,}$/.test(texte.trim());
  const change = texte.trim() !== (hm.slack_user_id ?? "");
  return (
    <TRow className={LIGNE}>
      <TCell className={cn("align-top", "whitespace-nowrap")}>{hm.nom}</TCell>
      <TCell className={cn("align-top", "text-muted-foreground")}>{hm.zone ?? "—"}</TCell>
      <TCell className={cn("align-top", "text-right tabular-nums")}>{hm.posters}</TCell>
      <TCell>
        <div className="flex items-center gap-2">
          <Input
            className={cn("h-7 w-36 font-mono text-xs", !valide && "border-destructive")}
            value={texte}
            placeholder="U0…"
            aria-label={t("ckd.slackDe", { nom: hm.nom })}
            onChange={(e) => setTexte(e.target.value.toUpperCase())}
          />
          {change && (
            <Button size="xs" disabled={!valide} loading={enregistrer.isPending} onClick={() => enregistrer.mutate()}>
              {t("common.save")}
            </Button>
          )}
          {!hm.slack_user_id && !change && <Badge variant="warning">{t("ckd.slackManquant")}</Badge>}
          {enregistrer.error && <span className="text-xs text-destructive">{messageErreur(enregistrer.error)}</span>}
        </div>
      </TCell>
    </TRow>
  );
}

/** Le canal des décisions (#managers-hq) et la vérification du bot, sans rien poster. */
export function CarteCanalSlack() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const canal = useQuery({ queryKey: [...CLE, "canal-slack"], queryFn: lireCanalSlack });
  const [saisie, setSaisie] = React.useState<string | null>(null);
  const enregistrer = useMutation({
    mutationFn: (v: string) => enregistrerCanalSlack(v),
    onSuccess: () => setSaisie(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...CLE, "canal-slack"] }),
  });
  const verifier = useMutation({ mutationFn: verifierSlackCkd });
  const valeur = saisie ?? canal.data ?? "";
  const valide = /^[CG][A-Z0-9]{6,}$/.test(valeur.trim());
  const v = verifier.data;
  return (
    <Card data-testid="carte-canal-slack">
      <EnTeteReglage titre={t("ckd.canalSlack")} aide={t("ckd.canalSlackAide")} resume={t("ckd.aidesCourtes.canalSlack")} />
      <CardContent className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="h-8 w-full font-mono text-xs sm:w-48"
            aria-label={t("ckd.canalSlack")}
            value={valeur}
            onChange={(e) => setSaisie(e.target.value.toUpperCase())}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={saisie === null || !valide}
            loading={enregistrer.isPending}
            onClick={() => enregistrer.mutate(valeur)}
          >
            {t("common.save")}
          </Button>
          <Button size="sm" variant="outline" loading={verifier.isPending} onClick={() => verifier.mutate()}>
            {t("ckd.verifierSlack")}
          </Button>
        </div>
        {v && (
          <p role="status" className={cn(v.ok ? "text-success-foreground" : "text-destructive")}>
            {v.ok
              ? t("ckd.slackOk", { bot: v.bot, nom: v.nom ?? v.canal })
              : v.membre === false
                ? t("ckd.slackPasMembre", { bot: v.bot, nom: v.nom ?? v.canal })
                : t("ckd.slackKo", { erreur: v.error })}
          </p>
        )}
        {(verifier.error || enregistrer.error) && (
          <p role="alert" className="text-destructive">{messageErreur(verifier.error ?? enregistrer.error)}</p>
        )}
      </CardContent>
    </Card>
  );
}

/** Les textes des nudges (en anglais, ce que lit le posteur). `{handle}` = son compte. */
export function CarteTextesNudges() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const textes = useQuery({ queryKey: [...CLE, "textes-nudges"], queryFn: lireTextesNudges });
  const [brouillon, setBrouillon] = React.useState<TextesNudges | null>(null);
  const enregistrer = useMutation({
    mutationFn: (v: TextesNudges) => enregistrerTextesNudges(v),
    onSuccess: () => setBrouillon(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...CLE, "textes-nudges"] }),
  });
  const courant = brouillon ?? textes.data ?? {};
  const changer = (m: (typeof MOTIFS_NUDGE)[number], champ: "titre" | "corps", v: string) =>
    setBrouillon({ ...courant, [m]: { titre: courant[m]?.titre ?? "", corps: courant[m]?.corps ?? "", [champ]: v } });
  return (
    <Card data-testid="carte-textes-nudges">
      <EnTeteReglage titre={t("ckd.textesNudges")} aide={t("ckd.textesNudgesAide")} resume={t("ckd.aidesCourtes.textesNudges")} />
      <CardContent className="space-y-4 text-xs">
        <div className="grid gap-4 lg:grid-cols-2">
          {MOTIFS_NUDGE.map((m) => (
            <div key={m} className="space-y-1.5">
              <p className={MICRO_LABEL}>{t(`ckd.motifsNudge.${m}`)}</p>
              <Input
                className="h-8 text-xs"
                aria-label={t("ckd.titreNudge", { motif: t(`ckd.motifsNudge.${m}`) })}
                value={courant[m]?.titre ?? ""}
                onChange={(e) => changer(m, "titre", e.target.value)}
              />
              <textarea
                className="min-h-20 w-full rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm"
                aria-label={t("ckd.corpsNudge", { motif: t(`ckd.motifsNudge.${m}`) })}
                value={courant[m]?.corps ?? ""}
                onChange={(e) => changer(m, "corps", e.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={!brouillon}
            loading={enregistrer.isPending}
            onClick={() => brouillon && enregistrer.mutate(brouillon)}
          >
            {t("common.save")}
          </Button>
          {brouillon && (
            <Button size="sm" variant="ghost" onClick={() => setBrouillon(null)}>
              {t("common.cancel")}
            </Button>
          )}
        </div>
        {(textes.error || enregistrer.error) && (
          <p role="alert" className="text-destructive">{messageErreur(textes.error ?? enregistrer.error)}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function CarteSlack() {
  const { t } = useTranslation();
  const hms = useQuery({ queryKey: [...CLE, "hms"], queryFn: listerHms });
  const lignes = [...(hms.data ?? [])].sort((a, b) => b.posters - a.posters);
  return (
    <Card>
      <EnTeteReglage titre={t("ckd.slackHms")} aide={t("ckd.slackHmsAide")} resume={t("ckd.aidesCourtes.slackHms")} />
      <CardContent className="relative overflow-x-auto">
        {hms.error && <p className="text-xs text-destructive">{messageErreur(hms.error)}</p>}
        <Table>
          <THead>
            <TRow>
              <TH>{t("ckd.hm")}</TH>
              <TH>{t("ckd.zone")}</TH>
              <TH className={cn("text-right")}>{t("ckd.posters")}</TH>
              <TH>{t("ckd.idSlack")}</TH>
            </TRow>
          </THead>
          <TBody>
            {lignes.map((h) => (
              <LigneSlack key={`${h.profile_id}-${h.slack_user_id ?? ""}`} hm={h} />
            ))}
          </TBody>
        </Table>
      </CardContent>
    </Card>
  );
}
