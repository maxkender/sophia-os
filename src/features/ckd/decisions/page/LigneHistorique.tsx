import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { TCell, TRow } from "@/components/ui/tableau";
import type { ChiffresCkd, HistoriqueCkd, PersonneCkd } from "@/features/ckd/api";
import { tendanceDecision } from "@/features/ckd/logique";
import { cn } from "@/lib/utils";
import { HandleTiktok } from "@/features/ckd/cohorte/liens";

import { LIGNE } from "./constantes";
import { nomPersonne } from "./outils";
import { useDate } from "./useDate";

function Chiffres({ c }: { c: ChiffresCkd }) {
  const { t } = useTranslation();
  return (
    <span className="tabular-nums">
      {c.mediane !== null && c.mediane !== undefined ? t("ckd.historique.mediane", { n: c.mediane.toLocaleString() }) : "—"}
      {" · "}
      {t("ckd.historique.publies", { publies: c.publies ?? 0, attendus: c.attendus ?? 0 })}
      {c.bons ? ` · ${t("ckd.historique.bons", { n: c.bons })}` : ""}
    </span>
  );
}

export function LigneHistorique({ h, poster, decideur }: { h: HistoriqueCkd; poster?: PersonneCkd; decideur?: PersonneCkd }) {
  const { t } = useTranslation();
  const date = useDate();
  const tend = tendanceDecision(h);
  const pasCommence = !h.apres && !h.apres_nouveau && !h.arrete_at;
  return (
    <TRow className={cn(LIGNE, "text-xs")} data-testid={`historique-${h.handle}`}>
      <TCell className="align-top">
        <span className="text-sm font-medium">{t(`ckd.decisions.${h.decision}`)}</span>
        <div className="mt-0.5 whitespace-nowrap text-muted-foreground">
          {t("ckd.historique.decide", { date: date(h.decision_at ?? h.jour), nom: nomPersonne(decideur) || "?" })}
        </div>
        {h.note && <div className="text-muted-foreground italic">{h.note}</div>}
      </TCell>
      <TCell className="align-top">
        <HandleTiktok handle={h.handle} pays={h.pays} className="whitespace-nowrap text-sm font-normal" />
        <Link to={`/admin/createurs/${h.compte_id}`} title={t("ckd.ficheCompte")} className="ml-1 text-xs text-muted-foreground underline-offset-2 hover:underline">
          OS
        </Link>
        <div className="text-muted-foreground">
          {[nomPersonne(poster), t(`ckd.reglesCourtes.${h.regle}`)].filter(Boolean).join(" · ")}
        </div>
      </TCell>
      <TCell className="align-top">
        <Chiffres c={h.avant} />
        {h.mediane_ref !== null && (
          <div className="text-muted-foreground">{t("ckd.historique.reference", { n: h.mediane_ref.toLocaleString() })}</div>
        )}
      </TCell>
      <TCell className="align-top">
        {h.arrete_at ? (
          <span className="text-muted-foreground">{t("ckd.historique.arrete", { date: date(h.arrete_at) })}</span>
        ) : pasCommence ? (
          <span className="text-muted-foreground">{t("ckd.historique.commence", { date: date(h.du) })}</span>
        ) : (
          h.apres && <Chiffres c={h.apres} />
        )}
        {!pasCommence && !h.complet && (
          <div className="text-muted-foreground">{t("ckd.historique.enCours", { date: date(h.au) })}</div>
        )}
      </TCell>
      <TCell className="align-top">
        {h.nouveau_compte_id ? (
          <>
            <Link to={`/admin/createurs/${h.nouveau_compte_id}`} className="underline-offset-2 hover:underline">
              @{h.nouveau_handle ?? "…"}
            </Link>
            {h.apres_nouveau && (
              <div>
                <Chiffres c={h.apres_nouveau} />
              </div>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TCell>
      <TCell className="align-top">
        {tend ? (
          <span
            className={cn(
              "whitespace-nowrap text-sm font-medium",
              tend === "hausse" && "text-success-foreground",
              tend === "baisse" && "text-destructive",
              tend === "stable" && "text-muted-foreground",
            )}
          >
            {t(`ckd.historique.tendances.${tend}`)}
            {!h.complet && " *"}
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TCell>
    </TRow>
  );
}
