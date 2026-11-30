import { useTranslation } from "react-i18next";

import { StatGroup, StatTile } from "@/components/ui/stat";
import type { ControleCkd, PropositionCkd, TypeControle } from "@/features/ckd/api";
import { aEnvoyer, compterActions, creeUnCompte, enRetard, ORDRE_ACTIONS } from "@/features/ckd/logique";

import { useDate } from "./useDate";

/**
 * Où en est le contrôle, en quatre chiffres : ce qui est proposé, ce qui
 * attend une décision (en rouge une fois le dimanche midi passé), ce qui est
 * prêt à partir aux HMs, et ce qui est déjà parti.
 */
export function ChiffresControle({ type, controle, liste }: { type: TypeControle; controle: ControleCkd; liste: PropositionCkd[] }) {
  const { t } = useTranslation();
  const date = useDate();
  const compte = compterActions(liste);
  const sansDecision = liste.filter((p) => !p.decision).length;
  const retards = liste.filter((p) => enRetard(p, type)).length;
  const prets = liste.filter(aEnvoyer).length;
  const envoyees = liste.filter((p) => p.envoye_at).length;
  const attenteCompte = liste.filter(
    (p) => p.decision && creeUnCompte(p.decision) && !p.nouveau_compte_id && !p.envoye_at,
  ).length;

  // Le samedi, les propositions par action ; le jeudi, tout est nudge : on compte les motifs.
  let repartition: string;
  if (type === "jeudi") {
    const motifs = new Map<string, number>();
    for (const p of liste) for (const m of p.donnees?.motifs ?? []) motifs.set(m, (motifs.get(m) ?? 0) + 1);
    repartition = [...motifs.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([m, n]) => `${n} ${t(`ckd.motifs.${m}`)}`)
      .join(" · ");
  } else {
    repartition = ORDRE_ACTIONS.filter((a) => compte[a] > 0)
      .map((a) => `${compte[a]} ${t(`ckd.actionsCourtes.${a}`)}`)
      .join(" · ");
  }

  const heure = { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" } as const;
  return (
    <div data-testid="chiffres-ckd">
      <StatGroup>
        <StatTile
          label={t(type === "jeudi" ? "ckd.chiffres.nudges" : "ckd.chiffres.propositions")}
          value={liste.length}
          detail={repartition || undefined}
        />
        <StatTile
          label={t("ckd.chiffres.sansDecision")}
          value={sansDecision}
          tone={retards > 0 ? "alerte" : "neutre"}
          detail={
            retards > 0
              ? t("ckd.enRetard", { n: retards })
              : sansDecision === 0
                ? undefined
                : type === "samedi"
                  ? t("ckd.chiffres.avantDimanche")
                  : t("ckd.chiffres.nudgesDUnCoup")
          }
        />
        <StatTile
          label={t("ckd.chiffres.aEnvoyer")}
          value={prets}
          detail={
            attenteCompte > 0
              ? t("ckd.chiffres.attenteCompte", { n: attenteCompte })
              : prets === 0
                ? undefined
                : type === "samedi"
                  ? t("ckd.chiffres.partentSeules")
                  : t("ckd.chiffres.auClic")
          }
        />
        <StatTile
          label={t("ckd.chiffres.envoyees")}
          value={envoyees}
          detail={
            controle.rappel_at
              ? t("ckd.rappelEnvoye", { date: date(controle.rappel_at, heure) })
              : controle.slack_ts
                ? t("ckd.recapPoste")
                : envoyees === 0
                  ? t("ckd.chiffres.rien")
                  : undefined
          }
        />
      </StatGroup>
    </div>
  );
}
