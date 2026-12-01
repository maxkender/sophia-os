import { useTranslation } from "react-i18next";
import { ExternalLink, Link2Off } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { TCell, TRow } from "@/components/ui/tableau";
import { BadgePosteur } from "@/features/ruul/BadgePlateforme";
import { marquerPayee, marquerSemaineSuivante } from "@/features/paie/api";
import { dollars } from "@/features/paie/logique";
import { Case } from "@/features/paie/TableauPaie";
import { cn } from "@/lib/utils";
import { BoutonPayer, EtatPaiementLigne } from "@/features/paie/api-upwork/DialogPaiement";
import type { EtatPaiementApi } from "@/features/paie/api-upwork/api";

import type { LigneListePaie, TarifPaie } from "./api";
import {
  actionAffichee,
  besoinPaye,
  besoinSuivante,
  consigne,
  differentDeZone,
  noteJalon,
  postsParCompte,
  raisonsLigne,
  TEXTES_NOTE_JALON,
  type ActionAffichee,
} from "./logique";
import { MenuLigne } from "./MenuLigne";
import { useTexteAction } from "./useTexteAction";

const VARIANTE_ACTION: Record<ActionAffichee, "success" | "warning" | "error" | "info" | "secondary" | "outline"> = {
  a_verifier: "warning",
  payer: "success",
  payer_moins: "warning",
  kill: "error",
  modifier: "info",
  annuler: "error",
  rien: "secondary",
  legacy: "info",
};

/** Le lien du contrat : une icône ; manquant, une petite icône rouge (à compléter plus haut). */
function IconeContrat({ lien }: { lien: string | null }) {
  const { t } = useTranslation();
  if (lien) {
    return (
      <a
        href={lien}
        target="_blank"
        rel="noreferrer"
        className="inline-flex text-primary hover:opacity-80"
        title={t("paie.contrat")}
        aria-label={t("paie.contrat")}
      >
        <ExternalLink className="size-3.5" />
      </a>
    );
  }
  return (
    <span className="inline-flex text-destructive" title={t("paie.lienManquant")} aria-label={t("paie.lienManquant")} data-contrat-manquant>
      <Link2Off className="size-3.5" />
    </span>
  );
}

/** Prompt 21, S : le tarif du contrat (hebdo par compte, Legacy, ou à vérifier). */
function CelluleTarifContrat({ tarif }: { tarif?: TarifPaie }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  if (!tarif?.rythme) return <span className="text-muted-foreground">—</span>;
  const different = differentDeZone(tarif);
  if (tarif.rythme === "legacy") {
    return (
      <span className="text-xs font-medium text-info-foreground" title={tarif.raison ?? ""}>
        {t("paie.liste.tarifs.legacy", { montant: dollars(tarif.montant ?? 0, langue), jours: tarif.periode_jours ?? "?" })}
      </span>
    );
  }
  if (tarif.rythme === "a_verifier") {
    return (
      <span className="text-xs font-medium text-destructive" title={tarif.raison ?? ""} data-tarif-a-verifier>
        {t("paie.liste.tarifs.aVerifier")}
      </span>
    );
  }
  return (
    <span className={cn("tabular-nums", different && "font-semibold text-warning-foreground")} title={tarif.raison ?? ""}>
      {tarif.tarif_contrat === null ? "—" : dollars(tarif.tarif_contrat, langue)}
      {tarif.force && <span className="ml-1 text-xs text-muted-foreground">{t("paie.liste.tarifs.force")}</span>}
    </span>
  );
}

export function LignePaie({
  l,
  semaine,
  simulation,
  etatApi,
  admin,
  tarif,
  source,
}: {
  l: LigneListePaie;
  semaine: string;
  simulation: boolean;
  etatApi?: EtatPaiementApi;
  admin: boolean;
  tarif?: TarifPaie;
  /** 0530 : la décision qui touche cette ligne et d'où elle vient. */
  source?: string;
}) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  const texteAction = useTexteAction();
  const action = actionAffichee(l);
  const texte = consigne(l, semaine);
  const note = noteJalon(l, semaine);
  const raisons = raisonsLigne(l);
  return (
    <TRow data-paie={l.poster_nom ?? l.id} className={cn(l.exclu && "opacity-60", l.paye_at && "bg-success/5")}>
      <TCell className={cn("align-top", "font-medium")}>
        <span className="inline-flex items-center gap-1.5">
          {l.poster_nom}
          <BadgePosteur posterId={l.poster_id} />
          <IconeContrat lien={l.contrat_url} />
        </span>
        {l.exclu && (
          <p className="text-xs font-normal text-destructive-foreground">{t("paie.liste.retire", { raison: l.exclu_raison })}</p>
        )}
        {source && <p className="text-xs font-normal text-destructive-foreground" data-testid="source-decision">{source}</p>}
        {raisons
          .filter((r) => r === "tarif_manquant")
          .map((r) => (
            <p key={r} className="text-xs font-normal text-warning-foreground">
              {t(`paie.liste.raisons.${r}`)}
            </p>
          ))}
        {l.premiere_semaine && l.bonus > 0 && (
          <p className="text-xs font-normal text-muted-foreground">
            {t("paie.liste.premiereSemaine", { bonus: dollars(l.bonus, langue) })}
          </p>
        )}
      </TCell>
      <TCell className={cn("align-top", "text-xs text-muted-foreground")}>{l.upwork_compte ?? "—"}</TCell>
      <TCell className={cn("align-top", "tabular-nums")}>{l.nb_comptes}</TCell>
      <TCell className={cn("align-top", "text-xs tabular-nums")}>{postsParCompte(l) || "—"}</TCell>
      <TCell className={cn("align-top", "tabular-nums")}>{l.tarif === null ? "—" : dollars(l.tarif, langue)}</TCell>
      <TCell className={cn("align-top", "tabular-nums text-muted-foreground")}>
        {tarif?.tarif_zone === null || tarif?.tarif_zone === undefined ? "—" : dollars(tarif.tarif_zone, langue)}
      </TCell>
      <TCell className="align-top">
        <CelluleTarifContrat tarif={tarif} />
      </TCell>
      <TCell className={cn("align-top", "tabular-nums")}>
        <span className="font-semibold">{action === "a_verifier" ? "—" : dollars(l.montant, langue)}</span>
        {l.montant_corrige !== null && (
          <p className="text-xs text-muted-foreground">
            {t("paie.liste.corrige", { raison: l.raison_correction, calcule: dollars(l.montant_calcule, langue) })}
          </p>
        )}
      </TCell>
      <TCell className="align-top">
        <Badge variant={VARIANTE_ACTION[action]}>{texteAction(l)}</Badge>
        {texte && (
          <p className="mt-1 max-w-72 text-xs font-medium" data-consigne>
            {texte}
          </p>
        )}
        {note && (
          <p className="mt-0.5 text-xs text-warning-foreground" data-note-jalon={note}>
            {TEXTES_NOTE_JALON[note]}
          </p>
        )}
        {action === "rien" &&
          raisons
            .filter((r) => r !== "tarif_manquant")
            .map((r) => (
              <p key={r} className="mt-0.5 text-xs text-muted-foreground">
                {t(`paie.liste.raisons.${r}`)}
              </p>
            ))}
      </TCell>
      <TCell className="align-top">
        {!l.exclu && !simulation && besoinPaye(l) && (
          <Case
            coche={Boolean(l.paye_at)}
            libelle={t("paie.liste.cols.paye")}
            aideAnnuler={t("paie.liste.cols.paye")}
            basculer={(c) => marquerPayee(l.id, c)}
          />
        )}
      </TCell>
      <TCell className="align-top">
        {!l.exclu && !simulation && besoinSuivante(l) && (
          <Case
            coche={Boolean(l.semaine_suivante_faite_at)}
            libelle={t("paie.liste.cols.suivante")}
            aideAnnuler={t("paie.liste.cols.suivante")}
            basculer={(c) => marquerSemaineSuivante(l.id, c)}
          />
        )}
      </TCell>
      <TCell className="align-top">
        {etatApi ? (
          <EtatPaiementLigne etat={etatApi} admin={admin} />
        ) : (
          !simulation &&
          !l.exclu &&
          !l.paye_at &&
          besoinPaye(l) && (
            <BoutonPayer semaine={semaine} ids={[l.id]} titre={t("paie.api.titreLigne", { nom: l.poster_nom ?? "" })} libelle={t("paie.api.payer")} petit />
          )
        )}
      </TCell>
      <TCell className={cn("align-top", "w-8")}>{!simulation && <MenuLigne l={l} tarif={tarif} />}</TCell>
    </TRow>
  );
}
