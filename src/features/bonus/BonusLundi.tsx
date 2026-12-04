import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { Badge } from "@/components/ui/badge";

import { DonnerBonus } from "./DonnerBonus";
import { envoyerBonus, lireCarteBonus, payerBonusRuul, retirerBonus, type LigneBonusLundi } from "./api";
import { canalBonus, delaiCm, jourMois, LIBELLE_TYPE, totaux } from "./lundi";

const dollars = (n: number) => `${Number(n).toFixed(2)} $`;

/**
 * 0564 : la carte « Bonus de lundi » (page Bonus ; 30/11 : plus dans Décisions, qui a un lien). Comment Masters,
 * parrainages et bonus donnés en une phrase ; total + 10 % de frais Upwork.
 * Rien ne part sans « Tout envoyer » (bonus Upwork, compte de Max).
 */
export function BonusLundi({ avecDonner = true }: { avecDonner?: boolean }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["bonus-lundi"], queryFn: lireCarteBonus });
  const [occupe, setOccupe] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const agir = async (cle: string, f: () => Promise<string | null>) => {
    setOccupe(cle);
    setMessage(null);
    try {
      setMessage(await f());
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setOccupe(null);
      await qc.invalidateQueries({ queryKey: ["bonus-lundi"] });
    }
  };

  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;
  const c = q.data;
  const t = totaux(c.lignes);

  const toutEnvoyer = () => {
    if (!window.confirm(`Envoyer ${t.n} bonus sur Upwork : ${dollars(t.total)} + 10 % de frais = ${dollars(t.totalFrais)} ?`)) return;
    void agir("envoyer", async () => {
      const r = await envoyerBonus(c.lundi);
      if (!r.ok) return r.error ?? "Envoi impossible.";
      return `${r.payes ?? 0} bonus payé(s), ${r.echecs ?? 0} échec(s) (détail sur chaque ligne).`;
    });
  };

  return (
    <Card data-testid="bonus-lundi">
      <CardHeader>
        <CardTitle>Bonus de lundi {jourMois(c.lundi)}</CardTitle>
        <CardDescription>
          {t.n} ligne{t.n > 1 ? "s" : ""} à envoyer · {dollars(t.total)} + 10 % de frais Upwork ({dollars(t.frais)}) ={" "}
          <b>{dollars(t.totalFrais)}</b>
          {c.paye > 0 ? ` · déjà payé ${dollars(c.paye)}` : ""}. Rien ne part sans « Tout envoyer ».
          {t.nRuul > 0 ? <span className="block" data-testid="bonus-ruul-total">+ {t.nRuul} à payer via Ruul : {dollars(t.totalRuul)} (ajoutés automatiquement au paiement Ruul de la semaine, sans validation)</span> : null}
          {t.nMellow > 0 ? <span className="block" data-testid="bonus-mellow-total">+ {t.nMellow} à payer via Mellow : {dollars(t.totalMellow)} (dans le lot Mellow du lundi, page Mellow)</span> : null}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!c.test_valide ? <p className="text-sm text-destructive">Le test du bonus Upwork n'est pas validé : l'envoi est bloqué.</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={occupe !== null || t.n === 0 || !c.test_valide} onClick={toutEnvoyer}>
            {occupe === "envoyer" ? "Envoi…" : `Tout envoyer (${dollars(t.totalFrais)})`}
          </Button>
        </div>
        {message ? <p className="text-sm" role="status">{message}</p> : null}
        {c.lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun bonus pour ce lundi.</p>
        ) : (
            <Table>
              <THead>
                <TRow>
                  {["Type", "Nom", "Détail", "Tarif", "Montant", "", ""].map((h, i) => <TH key={i}>{h}</TH>)}
                </TRow>
              </THead>
              <TBody>
                {c.lignes.map((l) => (
                  <Ligne key={l.id} l={l} occupe={occupe} retirer={(r) => agir(`r:${l.id}`, async () => {
                    await retirerBonus(l.id, r);
                    return r ? `${l.nom} : ligne retirée.` : `${l.nom} : ligne remise.`;
                  })} payerRuul={() => agir(`p:${l.id}`, async () => {
                    await payerBonusRuul(l.id);
                    return `${l.nom} : payé via Ruul.`;
                  })} />
                ))}
              </TBody>
            </Table>
        )}
        {c.parrainages_a_confirmer > 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="bonus-a-confirmer">
            {c.parrainages_a_confirmer} parrainage(s) à confirmer dans « À décider maintenant »
          </p>
        ) : null}
        {avecDonner ? <DonnerBonus annee={Number(c.lundi.slice(0, 4))} /> : null}
      </CardContent>
    </Card>
  );
}

function Ligne({ l, occupe, retirer, payerRuul }: {
  l: LigneBonusLundi; occupe: string | null; retirer: (r: boolean) => void; payerRuul: () => void;
}) {
  const delai = delaiCm(l);
  const retiree = l.statut === "retire";
  const envoyee = Boolean(l.envoi_at) || l.statut === "paye";
  const canal = canalBonus(l);
  const ruul = canal === "ruul";
  const mellow = canal === "mellow";
  return (
    <TRow className={`border-b border-border/40 align-top ${retiree ? "opacity-50" : ""}`} data-testid="bonus-ligne">
      <TCell className="text-xs">{LIBELLE_TYPE[l.type]}</TCell>
      <TCell className="font-medium">
        {l.nom}
        {ruul ? <Badge variant="info" className="ml-1" data-testid="badge-ruul">à payer via Ruul</Badge> : null}
        {mellow ? <Badge variant="warning" className="ml-1" data-testid="badge-mellow">à payer via Mellow</Badge> : null}
        {!l.contrat_ok ? <span className="block text-xs text-destructive">pas de contrat VIk relié</span> : null}
      </TCell>
      <TCell className="text-xs">
        {l.detail}
        {delai ? <span className="block text-muted-foreground">{delai}</span> : null}
        {l.erreur ? <span className="block text-destructive">{l.erreur}</span> : null}
      </TCell>
      <TCell className="text-xs">{l.tarif !== null ? `${l.tarif} $${l.zone ? ` (zone ${l.zone})` : ""}` : "—"}</TCell>
      <TCell>{dollars(l.montant)}</TCell>
      <TCell className="text-xs">{l.statut === "paye" ? (ruul ? "Payé via Ruul" : mellow ? "Payé via Mellow" : "Payé") : retiree ? "Retirée" : envoyee ? "Envoi en cours / échec" : ruul ? "À payer via Ruul" : mellow ? "À payer via Mellow (lot du lundi)" : "À valider"}</TCell>
      <TCell className="text-right">
        {ruul && !envoyee && !retiree ? (
          <Button size="xs" variant="outline" disabled={occupe !== null} onClick={payerRuul}>Payé via Ruul</Button>
        ) : null}
        {!envoyee ? (
          <Button size="xs" variant="ghost" disabled={occupe !== null} onClick={() => retirer(!retiree)}>{retiree ? "Remettre" : "Retirer"}</Button>
        ) : null}
      </TCell>
    </TRow>
  );
}
