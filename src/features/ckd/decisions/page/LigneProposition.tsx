import * as React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, ExternalLink } from "lucide-react";

import { LogoApplication } from "@/components/brand/LogoApplication";
import { MICRO_LABEL } from "@/components/ui/micro-label";
import type {
  ActionCkd,
  ArretCkd,
  LabelCkd,
  PersonneCkd,
  PropositionCkd,
  TypeControle,
} from "@/features/ckd/api";
import { formaterValeur, lienTiktok, REGLAGES, donneesSures } from "@/features/ckd/logique";
import { DiagnosticCompte } from "@/features/ckd/DiagnosticCompte";
import { drapeauPays, nomPaysIso } from "@/features/moteur/pays";
import { cn } from "@/lib/utils";
import { HandleTiktok } from "@/features/ckd/cohorte/liens";

import { nomPersonne } from "./outils";
import { useDate } from "./useDate";
import { BlocDecision } from "./BlocDecision";

/** La pastille de chaque action. La couleur dit le sens (kill, doubler…), le texte reste neutre. */
const POINT_ACTION: Record<ActionCkd, string> = {
  ne_pas_renouveler: "bg-destructive",
  recreer: "bg-warning",
  doubler: "bg-success",
  nudge: "bg-info",
};

function LienPost({ post }: { post: { vues: number; url: string; jour: string } | null }) {
  const date = useDate();
  if (!post) return <span className="text-muted-foreground">—</span>;
  return (
    <a href={post.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
      <span className="tabular-nums">{post.vues.toLocaleString()}</span>
      <span className="font-normal text-muted-foreground">({date(post.jour)})</span>
      <ExternalLink className="size-3 text-muted-foreground" />
    </a>
  );
}

function PastilleAction({ action }: { action: ActionCkd }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium">
      <span className={cn("size-1.5 rounded-full", POINT_ACTION[action])} aria-hidden />
      {t(`ckd.actions.${action}`)}
    </span>
  );
}

/** Un chiffre de la proposition : intitulé en petites capitales, la valeur, une ligne de détail. */
function Mesure({
  label,
  children,
  detail,
  ton,
}: {
  label: string;
  children: React.ReactNode;
  detail?: React.ReactNode;
  ton?: "alerte" | "attention";
}) {
  return (
    <div className="min-w-0">
      <dt className={MICRO_LABEL}>{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-sm font-medium tabular-nums",
          ton === "alerte" && "text-destructive",
          ton === "attention" && "text-warning-foreground",
        )}
      >
        {children}
      </dd>
      {detail ? <dd className="text-xs text-muted-foreground">{detail}</dd> : null}
    </div>
  );
}

/**
 * La médiane du compte face à celle de référence (le trait). En rouge quand
 * c'est elle qui fait proposer le compte : un compte ancien sous la part de la
 * médiane du pays.
 */
function BarreMediane({ valeur, reference, alerte }: { valeur: number; reference: number; alerte: boolean }) {
  const max = Math.max(reference * 1.25, valeur, 1);
  return (
    <div className="relative mt-1.5 h-1.5 w-full max-w-36 rounded-[3px] bg-muted" aria-hidden>
      <div
        className={cn("h-full rounded-r-[4px]", alerte ? "bg-destructive" : "bg-foreground/70")}
        style={{ width: `${(100 * valeur) / max}%` }}
      />
      <div className="absolute -top-0.5 h-[calc(100%+0.25rem)] w-px bg-foreground/60" style={{ left: `${(100 * reference) / max}%` }} />
    </div>
  );
}

export function LigneProposition({
  p,
  type,
  poster,
  label,
  decideur,
  arret,
  nouveauHandle,
  slackPosteur,
}: {
  p: PropositionCkd;
  type: TypeControle;
  poster?: PersonneCkd;
  label?: LabelCkd;
  decideur?: PersonneCkd;
  arret?: ArretCkd;
  nouveauHandle: string | null;
  slackPosteur?: string | null;
}) {
  const { t } = useTranslation();
  const date = useDate();
  // 6/11 : une décision posée à la main n'a pas de période : données complétées (plus de page blanche).
  const d = donneesSures(p.donnees);
  const per = d.periode;
  const tiktok = lienTiktok(d.handle);
  const manques = per.attendus - per.publies;
  const reference = d.mediane_ref.valeur ?? 0;
  const mediane = typeof per.mediane === "number" ? per.mediane : null;
  const part = d.reglages.part_mediane_pays?.v;
  const sousLaPart = p.regle === "anciens" && typeof part === "number" && mediane !== null && mediane < reference * part;

  // Qui poste, où, pour quelle appli, sur quel label : une ligne, l'appli par son logo.
  const contexte: React.ReactNode[] = [];
  if (nomPersonne(poster)) contexte.push(nomPersonne(poster));
  if (p.pays) contexte.push(nomPaysIso(p.pays));
  if (p.application) contexte.push(<LogoApplication key="app" slug={p.application} taille="xs" />);
  if (label) contexte.push(<span key="label" className="font-mono">{label.nom}</span>);

  return (
    <div className="space-y-3 py-4 first:pt-0 last:pb-0" data-testid={`proposition-${d.handle}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <PastilleAction action={p.action} />
        <Link
          to={`/admin/createurs/${p.compte_id}`}
          title={t("ckd.ficheCompte")}
          className="font-medium underline-offset-2 hover:underline"
        >
          {drapeauPays(p.pays)} @{d.handle}
        </Link>
        {tiktok && (
          <a
            href={tiktok}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            TikTok <ExternalLink className="size-3" />
          </a>
        )}
        <span className="inline-flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          {contexte.map((c, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span aria-hidden>·</span>}
              {c}
            </React.Fragment>
          ))}
        </span>
        {d.abonnes !== null && d.abonnes !== undefined && (
          <span className="text-xs tabular-nums text-muted-foreground">{t("ckd.abonnes", { n: d.abonnes.toLocaleString() })}</span>
        )}
      </div>

      <DiagnosticCompte diagnostic={p.diagnostic} />

      <p className="text-sm">
        {t(`ckd.regles.${p.regle}`)}
        {d.motifs.length > 0 && (
          <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
            {d.motifs.map((m) => (
              <span key={m} className="rounded-full border px-1.5 py-px text-xs text-muted-foreground">
                {t(`ckd.motifs.${m}`)}
              </span>
            ))}
          </span>
        )}
      </p>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
        <Mesure label={t("ckd.mesures.periode")}>{t("ckd.periodeValeur", { du: date(per.du), au: date(per.au) })}</Mesure>
        <Mesure
          label={t("ckd.mesures.publies")}
          ton={manques > 0 ? "attention" : undefined}
          detail={[
            t("ckd.mesures.releves", { n: per.mesures }),
            per.liens_manquants.length > 0
              ? t("ckd.liensManquants", { jours: per.liens_manquants.map((l) => date(l.jour)).join(", ") })
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          {per.publies}/{per.attendus}
        </Mesure>
        <Mesure
          label={t("ckd.mesures.mediane")}
          ton={sousLaPart ? "alerte" : undefined}
          detail={t("ckd.medianeRef", {
            valeur: reference.toLocaleString(),
            source: t(`ckd.sourcesMediane.${d.mediane_ref.source}`),
            n: d.mediane_ref.n_comptes,
          })}
        >
          {mediane !== null ? mediane.toLocaleString() : "—"}
          {mediane !== null && reference > 0 && <BarreMediane valeur={mediane} reference={reference} alerte={sousLaPart} />}
        </Mesure>
        <Mesure
          label={t("ckd.mesures.meilleur")}
          detail={
            <span className="inline-flex flex-wrap items-center gap-1">
              {t("ckd.mesures.plusBas")} <LienPost post={per.bas} />
            </span>
          }
        >
          <LienPost post={per.haut} />
        </Mesure>
        <Mesure
          label={t("ckd.mesures.bonsMorts")}
          detail={t("ckd.mesures.seuil", {
            n: d.seuil_bon_post.valeur.toLocaleString(),
            source: t(`ckd.sources.${d.seuil_bon_post.source}`),
          })}
        >
          {per.bons} / {per.morts}
        </Mesure>
      </dl>

      <details className="group text-xs text-muted-foreground">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 select-none hover:text-foreground [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" aria-hidden />
          {t("ckd.details")}
        </summary>
        <div className="mt-2 space-y-2 pl-4.5">
          <p>
            {t("ckd.mesures.moyenne", { n: (per.moyenne ?? 0).toLocaleString() })} · {t("ckd.recreations", { n: d.recreations })}
          </p>
          {d.autres_comptes.length > 0 && (
            <p>
              {t("ckd.autresComptes")}{" "}
              {d.autres_comptes.map((c, i) => (
                <React.Fragment key={c.id}>
                  {i > 0 && ", "}
                  {c.handle ? (
                    <HandleTiktok handle={c.handle} className={cn("font-normal", !c.actif && "line-through")} />
                  ) : (
                    <Link to={`/admin/createurs/${c.id}`} className={cn("underline-offset-2 hover:underline", !c.actif && "line-through")}>
                      @?
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </p>
          )}
          <div>
            <p className="font-medium text-foreground/80">{t("ckd.seuilsAppliques")}</p>
            <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
              {REGLAGES.filter((r) => d.reglages[r.cle]).map((r) => (
                <li key={r.cle}>
                  {t(`ckd.reglages.${r.cle}`)} : {formaterValeur(r, d.reglages[r.cle].v, t("ckd.oui"), t("ckd.non"))}{" "}
                  <span>({t(`ckd.sources.${d.reglages[r.cle].s}`)})</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>

      <BlocDecision
        p={p}
        type={type}
        decideur={decideur}
        arret={arret}
        nouveauHandle={nouveauHandle}
        slackPosteur={slackPosteur}
      />
    </div>
  );
}
