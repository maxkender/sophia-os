import { useTranslation } from "react-i18next";

import { Table, TBody, TH, THead, TRow } from "@/components/ui/tableau";
import type { EtatPaiementApi } from "@/features/paie/api-upwork/api";

import type { LigneListePaie, TarifPaie } from "./api";
import { LignePaie } from "./LignePaie";

export function Tableau({
  lignes,
  semaine,
  simulation,
  etatsApi,
  admin,
  tarifs,
  sources,
}: {
  sources?: Map<string, string>;
  lignes: LigneListePaie[];
  semaine: string;
  simulation: boolean;
  etatsApi: Map<string, EtatPaiementApi>;
  admin: boolean;
  tarifs: Map<string, TarifPaie>;
}) {
  const { t } = useTranslation();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <Table className="min-w-[1100px]">
        <THead className="bg-muted/40">
          <TRow>
            {(["posteur", "compteUpwork", "comptes", "posts", "tarif", "tarifZone", "tarifContrat", "montant", "action", "paye", "suivante"] as const).map(
              (c) => (
                <TH key={c} className="whitespace-nowrap">
                  {t(`paie.liste.cols.${c}`)}
                </TH>
              ),
            )}
            <TH className="whitespace-nowrap">{t("paie.api.colonne")}</TH>
            <TH className="whitespace-nowrap" />
          </TRow>
        </THead>
        <TBody className="divide-y">
          {lignes.map((l) => (
            <LignePaie key={l.id} l={l} semaine={semaine} simulation={simulation} etatApi={etatsApi.get(l.id)} admin={admin} tarif={tarifs.get(l.poster_id)} source={sources?.get(l.poster_id)} />
          ))}
        </TBody>
      </Table>
    </div>
  );
}
