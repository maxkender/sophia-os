import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { lireCompteursUpwork } from "./api";
import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";

/**
 * Décisions finales 4 : dans Health, les messages partis sur Upwork par jour
 * et par type (7 jours), ceux confiés aux HM (à la main), et ce qui attend.
 */
export function CompteursUpwork() {
  const { t } = useTranslation();
  const lu = useQuery({ queryKey: ["auto", "compteurs-upwork"], queryFn: lireCompteursUpwork, refetchInterval: 5 * 60_000 });
  const d = lu.data;
  const jours = [...new Set((d?.jours ?? []).map((x) => x.jour))];
  const types = [...new Set((d?.jours ?? []).map((x) => x.type))].sort();
  const cellule = (jour: string, type: string) => d?.jours.find((x) => x.jour === jour && x.type === type);
  const libelle = (type: string) => t(`autoOnglets.attente.types.${type}`, { defaultValue: type });
  return (
    <div className="space-y-1" data-testid="compteurs-upwork">
      <p className="font-medium">{t("auto.sante.compteurs.titre")}</p>
      <ErreurChargement erreur={lu.error} />
      {d && jours.length === 0 && <p className="text-muted-foreground">{t("auto.sante.compteurs.vide")}</p>}
      {jours.length > 0 && (
          <Table className="text-xs">
            <THead>
              <TRow>
                <TH>{t("auto.sante.compteurs.jour")}</TH>
                {types.map((ty) => <TH align="droite" key={ty}>{libelle(ty)}</TH>)}
              </TRow>
            </THead>
            <TBody>
              {jours.map((j) => (
                <TRow key={j} data-jour={j}>
                  <TCell className="tabular-nums">{j.slice(8, 10)}/{j.slice(5, 7)}</TCell>
                  {types.map((ty) => {
                    const c = cellule(j, ty);
                    return (
                      <TCell key={ty} className="text-right tabular-nums">
                        {c ? t("auto.sante.compteurs.cellule", { upwork: c.upwork, hm: c.hm }) : "—"}
                      </TCell>
                    );
                  })}
                </TRow>
              ))}
            </TBody>
          </Table>
      )}
      {d && d.attente.length > 0 && (
        <p className="text-xs text-muted-foreground" data-testid="compteurs-attente">
          {t("auto.sante.compteurs.attente")}{" "}
          {d.attente.map((a) => t("auto.sante.compteurs.attenteType", { type: libelle(a.type), n: a.n, main: a.main })).join(" · ")}
        </p>
      )}
    </div>
  );
}
