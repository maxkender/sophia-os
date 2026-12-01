import { useQuery } from "@tanstack/react-query";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";

import { lireHistoriqueBonus } from "./api";
import { BonusLundi } from "./BonusLundi";
import { DonnerBonus } from "./DonnerBonus";
import { LIBELLE_TYPE } from "./lundi";

/**
 * Recruitment automation → Bonus : « Donner un bonus » en haut, les bonus de
 * lundi prochain (Retirer, total + 10 % de frais, Tout envoyer), puis
 * l'historique des bonus envoyés.
 */
export function PageBonus() {
  return (
    <div className="space-y-6" data-testid="page-bonus">
      <Card>
        <CardContent className="p-4">
          <DonnerBonus annee={new Date().getFullYear()} />
        </CardContent>
      </Card>
      <BonusLundi avecDonner={false} />
      <HistoriqueBonus />
    </div>
  );
}

function HistoriqueBonus() {
  const q = useQuery({ queryKey: ["bonus-historique"], queryFn: lireHistoriqueBonus });
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;
  const paye = q.data.filter((b) => b.statut === "paye").reduce((s, b) => s + Number(b.montant), 0);
  return (
    <Card data-testid="historique-bonus">
      <CardHeader>
        <CardTitle>Historique des bonus envoyés</CardTitle>
        <CardDescription>{q.data.length} envoi(s) · {paye.toFixed(2)} $ payés (hors frais Upwork).</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {q.data.length === 0 ? <p className="text-sm text-muted-foreground">Aucun bonus envoyé pour l'instant.</p> : (
          <Table>
            <THead>
              <TRow>
                {["Date", "Type", "Nom", "Détail", "Montant", "Statut"].map((h) => <TH key={h}>{h}</TH>)}
              </TRow>
            </THead>
            <TBody>
              {q.data.map((b) => (
                <TRow key={b.id} className="align-top">
                  <TCell className="text-xs">{new Date(b.paye_at ?? b.envoi_at ?? b.lundi).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</TCell>
                  <TCell className="text-xs">{LIBELLE_TYPE[b.type] ?? b.type}</TCell>
                  <TCell className="font-medium">{b.nom}</TCell>
                  <TCell className="text-xs">{b.detail}{b.erreur ? <span className="block text-destructive">{b.erreur}</span> : null}</TCell>
                  <TCell>{Number(b.montant).toFixed(2)} $</TCell>
                  <TCell className="text-xs">{b.statut === "paye" ? "Payé" : "Échec"}</TCell>
                </TRow>
              ))}
            </TBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
