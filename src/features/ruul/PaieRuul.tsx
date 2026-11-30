import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { Check, Landmark, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatGroup, StatTile } from "@/components/ui/stat";

import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { telechargerCsv, versCsv } from "@/lib/csv";

import {
  creerPaiementRuul,
  deciderVerifRuul,
  importerHistoriqueRuul,
  lireVerifRuul,
  devisLotRuul,
  lireLotRuul,
  lireTableauRuul,
  payerLotRuul,
  preparerLotRuul,
  rapprocherLotRuul,
  relirePaiementRuul,
  saisirLotRuul,
  validerLigneRuul,
  type FundingRuul,
  type LigneLot,
} from "./api";
import { dollars, jourMois, LIBELLE_STATUT, lignesCsvRuul, lireExportRuul } from "./logique";

const CLES = [["ruul-tableau"], ["ruul-posteurs"], ["ruul-lot"], ["ruul-verif"]];

/**
 * Page Paie → Ruul (0574) : les posteurs du site payés par Ruul. Le tableau
 * de bord et le lot de la semaine (préparé → saisi → payé → rapproché), les
 * virements et le paiement. L'OS ne paie jamais : Max paie sur Ruul.
 * 30/11 (nettoyage, étape 2) : la carte « À ajouter sur Ruul » est sur la page
 * Ruul (/admin/auto/ruul), avec les autres listes à inviter : un seul endroit.
 */
export function PaieRuul() {
  return (
    <div className="space-y-4" data-testid="paie-ruul">
      <TableauRuulBloc />
      <LotRuulCarte />
      <VerifRuulCarte />
    </div>
  );
}

function useRafraichir() {
  const qc = useQueryClient();
  return () => Promise.all(CLES.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

function TableauRuulBloc() {
  const q = useQuery({ queryKey: ["ruul-tableau"], queryFn: lireTableauRuul });
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;
  const t = q.data;
  return (
    <Card data-testid="tableau-ruul">
      <CardHeader>
        <CardTitle>Ruul</CardTitle>
        <CardDescription>
          Posteurs du site, payés chaque semaine sur Ruul (mode {t.mode}). Lot de la semaine du {jourMois(t.semaine)} :{" "}
          {t.lot ? `${t.lot.statut}, ${t.lot.nb} ligne(s), ${dollars(t.lot.total)}` : "pas encore préparé"}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-4 text-sm">
        {(["a_ajouter", "invite", "pret", "paye_1x"] as const).map((s) => (
          <div key={s}>
            <div className="text-2xl font-semibold">{t.statuts[s] ?? 0}</div>
            <div className="text-xs text-muted-foreground">{LIBELLE_STATUT[s]}</div>
          </div>
        ))}
        <div>
          <div className="text-2xl font-semibold">{dollars(t.rattrapages.total)}</div>
          <div className="text-xs text-muted-foreground">Rattrapages en cours ({t.rattrapages.nb} semaine(s))</div>
        </div>
      </CardContent>
    </Card>
  );
}

const LIBELLE_ONBOARDING_COURT: Record<string, string> = {
  READY: "READY",
  PENDING_AGREEMENTS: "contrats à signer",
  PENDING_COLLECTION_ACCOUNT: "banque à ajouter",
  PENDING_KYC: "identité à faire",
  NOT_REGISTERED: "compte pas activé",
};

const somme = (l: LigneLot, f: (s: LigneLot["semaines"][number]) => number) => l.semaines.reduce((t, s) => t + f(s), 0);

function LotRuulCarte() {
  const q = useQuery({ queryKey: ["ruul-lot"], queryFn: () => lireLotRuul() });
  const rafraichir = useRafraichir();
  const [facture, setFacture] = React.useState("");
  const [message, setMessage] = React.useState<string | null>(null);
  const [occupe, setOccupe] = React.useState(false);
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;
  const d = q.data;
  const statut = d.lot?.statut ?? null;
  const total = d.lignes.reduce((s, l) => s + Number(l.total), 0);
  const alertes = d.lignes.flatMap((l) => l.alertes.map((a) => `${l.nom} : ${a}`));
  // 0705 : la liste « en attente » = les reportés avec un montant dû (les 0 $ de la semaine n'y sont pas).
  const enAttente = d.reportes.filter((r) => Number(r.montant) > 0);
  const attente = enAttente.reduce((s, r) => s + Number(r.montant), 0);
  const aValider = d.lignes.filter((l) => l.valide === false);
  const devis = d.devis ?? null;
  // 0884 : les paiements Ruul du lot (un par paquet) ; un paquet pas encore créé se reprend avec le même bouton.
  const envois = d.envois ?? [];
  const envoisCrees = envois.filter((e) => e.resultat === "cree");
  const aReprendre = envois.some((e) => e.resultat !== "cree");
  const nbPaquets = devis?.paquets?.length ?? 1;

  const agir = async (f: () => Promise<{ ok: boolean; erreur?: string; error?: string } & Record<string, unknown>>, ok: string) => {
    setOccupe(true);
    setMessage(null);
    try {
      const r = await f();
      setMessage(r.ok ? ok : `Impossible : ${r.erreur ?? r.error}`);
      await rafraichir();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };

  const importer = async (fichier: File) => {
    const lu = lireExportRuul(await fichier.text());
    if ("erreur" in lu) {
      setMessage(`Export Ruul : ${lu.erreur}`);
      return;
    }
    await agir(() => rapprocherLotRuul(d.semaine, lu), "Rapprochement fait (les écarts sont dans Problems).");
  };

  return (
    <Card data-testid="lot-ruul">
      <CardHeader>
        <CardTitle>À payer sur Ruul · semaine du {jourMois(d.semaine)}</CardTitle>
        <CardDescription>
          {statut ? `Lot ${statut}${d.lot?.facture ? ` · facture ${d.lot.facture}` : ""} · ` : "Lot pas encore préparé · "}
          {d.lignes.length} posteur(s) · <b>{dollars(total)}</b>. Même calcul que la paie Upwork. Seuls les posteurs READY chez Ruul
          y entrent ; les autres attendent et passent au lundi suivant dès qu'ils sont READY. Les lignes inhabituelles attendent ton OK.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <StatGroup grilleClassName="sm:grid-cols-3 lg:grid-cols-3" data-testid="totaux-ruul">
          <StatTile
            label="Payable"
            tone="succes"
            value={<span data-testid="total-payable">{dollars(d.totaux?.payable ?? total)}</span>}
            detail={
              <>
                Payable (READY) · {d.totaux?.nb_payable ?? d.lignes.length} posteur(s)
                {d.totaux?.pret !== undefined ? ` · prêt à envoyer ${dollars(d.totaux.pret)} (${d.totaux.nb_pret ?? 0})` : ""}
              </>
            }
          />
          <StatTile
            label="En attente"
            tone="attention"
            value={<span data-testid="total-attente">{dollars(d.totaux?.en_attente ?? attente)}</span>}
            detail={<>En attente (pas encore READY) · {d.totaux?.nb_en_attente ?? new Set(enAttente.map((r) => r.poster_id)).size} posteur(s)</>}
          />
          <div className="contents" data-testid="total-frais">
            <StatTile
              label="À virer"
              value={devis?.payment.total != null ? `${Number(devis.payment.total).toFixed(2)} ${devis.currency}` : "—"}
              detail={
                devis
                  ? `Total à virer, frais Ruul compris (${devis.lignes} ligne(s), ${dollars(devis.net_usd)} nets${nbPaquets > 1 ? `, en ${nbPaquets} paiements Ruul donc ${nbPaquets} virements` : ""})${devis.env === "sandbox" ? " · SANDBOX" : ""}`
                  : "Total avec les frais : clique « Calculer les frais »"
              }
            />
          </div>

        </StatGroup>
        {envois.length > 0 ? (
          <div className="space-y-3 text-sm" data-testid="paiements-ruul">
            {envois.map((e) => (
              <div key={e.id} className="space-y-2" data-testid="paiement-ruul">
                <p>
                  Paiement {e.numero}/{envois.length} · {e.lignes} posteur(s) · {dollars(e.net_usd)} nets
                  {e.resultat === "cree" ? (
                    <>
                      {" "}· Ruul n° <b>{e.batch_id}</b>{e.env === "sandbox" ? " (SANDBOX)" : ""} · statut <b>{e.statut_ruul ?? "?"}</b>
                      {e.resume?.byStatus ? ` · ${Object.entries(e.resume.byStatus).map(([k, n]) => `${n} ${k}`).join(", ")}` : ""}
                    </>
                  ) : e.resultat === "refuse" ? (
                    <span className="text-destructive"> · refusé par Ruul{e.erreur ? ` : ${e.erreur}` : ""} (reclique : il repart à neuf)</span>
                  ) : (
                    <span className="text-warning-foreground"> · pas encore de réponse claire de Ruul : reclique, le même envoi repart sans doublon</span>
                  )}
                </p>
                {e.resultat === "cree" && e.funding ? <VirementRuul funding={e.funding} /> : null}
              </div>
            ))}
          </div>
        ) : d.lot?.ruul_batch_id ? (
          <div className="space-y-2 text-sm" data-testid="paiement-ruul">
            <p>
              Paiement Ruul n° <b>{d.lot.ruul_batch_id}</b>{d.lot.ruul_env === "sandbox" ? " (SANDBOX)" : ""} · statut <b>{d.lot.ruul_statut ?? "?"}</b>
              {d.lot.ruul_resume?.byStatus
                ? ` · ${Object.entries(d.lot.ruul_resume.byStatus).map(([k, n]) => `${n} ${k}`).join(", ")}`
                : ""}
            </p>
            {d.lot.ruul_funding ? <VirementRuul funding={d.lot.ruul_funding} /> : null}
          </div>
        ) : d.lot?.ruul_envoi?.resultat === "inconnu" ? (
          <p className="text-sm text-warning-foreground" data-testid="envoi-inconnu">
            Le dernier envoi à Ruul n'a pas eu de réponse claire. Reclique « Créer le paiement Ruul » : le même envoi repart, sans doublon.
          </p>
        ) : null}
        {aValider.length > 0 ? (
          <Alert variant="warning" data-testid="a-valider-ruul">
            <TriangleAlert />
            <AlertTitle>À valider avant l'envoi ({aValider.length})</AlertTitle>
            <AlertDescription className="gap-1 text-foreground">
            {aValider.map((l) => (
              <div key={l.poster_id} className="flex flex-wrap items-center gap-2">
                <span>{l.nom} · {dollars(l.total)} · {(l.a_verifier ?? []).join(" · ")}</span>
                {statut === "prepare" ? (
                  <Button size="sm" variant="outline" disabled={occupe}
                    onClick={() => void agir(() => validerLigneRuul(l.poster_id, d.semaine, true), `${l.nom} : validé.`)}>
                    OK
                  </Button>
                ) : null}
              </div>
            ))}
            </AlertDescription>
          </Alert>
        ) : null}
        {alertes.length > 0 ? (
          <Alert variant="warning" data-testid="alertes-ruul">
            <TriangleAlert />
            <AlertDescription className="text-foreground">
              <ul className="space-y-0.5">
                {alertes.map((a) => <li key={a}>{a}</li>)}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {!statut || statut === "prepare" ? (
            <Button size="sm" variant="outline" disabled={occupe} onClick={() => void agir(() => preparerLotRuul(d.semaine), "Lot préparé.")}>
              {statut ? "Recalculer le lot" : "Préparer le lot"}
            </Button>
          ) : null}
          {statut === "prepare" && (d.totaux?.nb_pret ?? 0) > 0 ? (
            <Button size="sm" variant="outline" disabled={occupe}
              onClick={() => void agir(() => devisLotRuul(d.semaine), "Frais calculés par Ruul (rien n'est créé chez Ruul).")}>
              Calculer les frais
            </Button>
          ) : null}
          {!d.lot?.ruul_batch_id && (aReprendre || (statut === "prepare" && envois.length === 0 &&
              ((devis && (d.totaux?.nb_pret ?? 0) > 0) || d.lot?.ruul_envoi?.resultat === "inconnu"))) ? (
            <Button
              size="sm"
              disabled={occupe}
              data-testid="creer-paiement-ruul"
              onClick={() => {
                if (!aReprendre) {
                  const dus = devis?.payment.total != null ? Number(devis.payment.total).toFixed(2) : "?";
                  const enPaquets = nbPaquets > 1 ? ` Le lot part en ${nbPaquets} paiements Ruul : ${nbPaquets} virements à faire.` : "";
                  if (!window.confirm(`Créer le paiement Ruul : ${d.totaux?.nb_pret} posteur(s), ${dollars(d.totaux?.pret ?? 0)} nets, ${dus}${devis ? ` ${devis.currency}` : ""} à virer frais compris.${enPaquets} Ruul crée les factures ; l'argent part seulement quand tu fais le virement. Continuer ?`)) return;
                }
                void agir(() => creerPaiementRuul(d.semaine), "Paiement(s) créé(s) chez Ruul : fais le ou les virements ci-dessous depuis Qonto.");
              }}
            >
              {aReprendre ? "Reprendre l'envoi à Ruul" : "Créer le paiement Ruul"}
            </Button>
          ) : null}
          {d.lot?.ruul_batch_id || envoisCrees.length > 0 ? (
            <Button size="sm" variant="outline" disabled={occupe}
              onClick={() => void agir(() => relirePaiementRuul(d.semaine), "Statuts relus chez Ruul.")}>
              Relire chez Ruul
            </Button>
          ) : null}
          {d.lignes.length > 0 ? (
            <Button size="sm" variant="outline"
              onClick={() => telechargerCsv(`ruul-${d.semaine}.csv`, versCsv(["email", "description", "amount", "currency"], lignesCsvRuul(d.semaine, d.lignes)))}>
              Export CSV (format Ruul)
            </Button>
          ) : null}
          {statut === "prepare" && d.lignes.length > 0 ? (
            <>
              <Input className="h-8 w-full sm:w-48" placeholder="N° de facture Ruul" value={facture} onChange={(e) => setFacture(e.target.value)} aria-label="Numéro de facture Ruul" />
              <Button size="sm" disabled={occupe || !facture.trim()} onClick={() => void agir(() => saisirLotRuul(d.semaine, facture.trim()), "Lot saisi.")}>Saisi</Button>
            </>
          ) : null}
          {statut === "saisi" ? (
            <Button
              size="sm"
              disabled={occupe}
              onClick={() => {
                if (!window.confirm(`Tu as payé ${dollars(total)} sur Ruul pour ${d.lignes.length} posteur(s) ?`)) return;
                void agir(() => payerLotRuul(d.semaine), "Lot payé : les posteurs sont prévenus.");
              }}
            >
              Payé sur Ruul
            </Button>
          ) : null}
          {statut === "paye" || statut === "rapproche" ? (
            <label className="text-sm">
              <span className="mr-2">Importer l'export Ruul (CSV) :</span>
              <input type="file" accept=".csv,text/csv" aria-label="Export Ruul" onChange={(e) => e.target.files?.[0] && void importer(e.target.files[0])} />
            </label>
          ) : null}
        </div>
        {message ? <p className="text-sm" role="status">{message}</p> : null}
        {d.lignes.length > 0 ? (
            <Table data-testid="lignes-ruul">
              <THead>
                <TRow>
                  {["Nom", "Email Ruul", "Statut Ruul", "Comptes", "Posts faits / prévus", "Tarif", "Retenue", "Bonus", "Semaine(s)", "Pourquoi ce montant", "TOTAL net", "OK"].map((h) => (
                    <TH key={h}>{h}</TH>
                  ))}
                </TRow>
              </THead>
              <TBody>
                {d.lignes.map((l) => {
                  const bonus = l.semaines.flatMap((s) => s.bonus_detail ?? []);
                  const tarifs = [...new Set(l.semaines.map((s) => s.tarif).filter((t) => t != null))];
                  return (
                    <TRow key={l.poster_id} className="align-top">
                      <TCell className="font-medium">{l.nom}</TCell>
                      <TCell>{l.ruul_email ?? <span className="text-destructive">manquant</span>}</TCell>
                      <TCell>{l.ruul_onboarding ? LIBELLE_ONBOARDING_COURT[l.ruul_onboarding] ?? l.ruul_onboarding : "—"}</TCell>
                      <TCell className="tabular-nums">{Math.max(0, ...l.semaines.map((s) => Number(s.nb_comptes ?? 0)))}</TCell>
                      <TCell className="tabular-nums">{somme(l, (s) => Number(s.faits ?? 0))} / {somme(l, (s) => Number(s.prevus ?? 0))}</TCell>
                      <TCell className="tabular-nums">{tarifs.length ? tarifs.map((t) => `${t} $`).join(", ") : "—"}</TCell>
                      <TCell className="tabular-nums">{somme(l, (s) => Number(s.retenue ?? 0)) ? dollars(somme(l, (s) => Number(s.retenue ?? 0))) : "—"}</TCell>
                      <TCell className="text-xs">
                        {bonus.length ? bonus.map((b, i) => <div key={i}>{b.type} : {dollars(b.montant)}{b.detail ? ` (${b.detail})` : ""}</div>) : "—"}
                      </TCell>
                      <TCell className="text-xs">
                        {l.semaines.map((s) => (
                          <div key={s.id}>
                            {jourMois(s.semaine)} : {dollars(s.montant)}{s.rattrapage ? " · rattrapage" : ""}{s.paye_at ? " · payé" : ""}
                            {s.ecart ? <span className="text-destructive"> · {s.ecart}</span> : null}
                          </div>
                        ))}
                      </TCell>
                      <TCell className="max-w-72 text-xs text-muted-foreground" data-testid="pourquoi-montant">
                        {l.semaines.map((s) => s.pourquoi ? <div key={s.id}>{l.semaines.length > 1 ? `${jourMois(s.semaine)} : ` : ""}{s.pourquoi}</div> : null)}
                      </TCell>
                      <TCell className="font-semibold tabular-nums">{dollars(l.total)}</TCell>
                      <TCell className="text-xs">{l.valide === false ? <span className="text-warning-foreground">à valider</span> : <Check className="size-3.5 text-success" aria-label="validée" />}</TCell>
                    </TRow>
                  );
                })}
              </TBody>
            </Table>
        ) : null}
        {enAttente.length > 0 ? (
          <div className="text-sm" data-testid="reportes-ruul">
            <p className="font-medium">En attente : pas encore READY ({dollars(attente)})</p>
            <p className="text-xs text-muted-foreground">Ajoutés au paiement du lundi suivant dès qu'ils sont READY chez Ruul.</p>
            <ul className="mt-1 space-y-0.5 text-xs">
              {enAttente.map((r) => (
                <li key={`${r.poster_id}:${r.semaine}`}>
                  {r.nom} · semaine du {jourMois(r.semaine)} · <b>{dollars(r.montant)}</b> · {r.raison ?? LIBELLE_STATUT[r.ruul_statut ?? "aucun"]}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {d.rapprochement ? (
          <div className="text-sm" data-testid="rapprochement-ruul">
            <p className="font-medium">Rapprochement avec l'export Ruul</p>
            {d.rapprochement.map((r) => (
              <div key={r.email} className={r.resultat === "ok" ? "" : "text-destructive"}>
                {r.nom ?? r.email} : {r.resultat} (attendu {r.attendu ?? 0} $, Ruul {r.ruul ?? 0} $)
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

const LIBELLE_CHAMP: Record<string, string> = {
  beneficiaryName: "Bénéficiaire",
  bankName: "Banque",
  iban: "IBAN",
  ibanAccountNumber: "IBAN",
  bic: "BIC",
  swift: "SWIFT",
  swiftBicCode: "BIC / SWIFT",
  accountNumber: "N° de compte",
  routingNumber: "Routing",
  sortCode: "Sort code",
  bankAddress: "Adresse de la banque",
  beneficiaryAddress: "Adresse du bénéficiaire",
};

/** 0738 : le virement à faire depuis Qonto pour financer le paiement Ruul (montant, compte, référence). */
export function VirementRuul({ funding }: { funding: FundingRuul }) {
  const comptes = funding.accounts ?? [];
  return (
    <Alert variant="info" data-testid="virement-ruul">
      <Landmark />
      <AlertDescription className="gap-2 text-foreground">
      <p className="font-medium">
        À virer depuis Qonto : <b>{funding.dueAmount != null ? `${Number(funding.dueAmount).toFixed(2)} ${funding.currency ?? ""}` : "?"}</b>
        {funding.reference ? <> · référence à mettre sur le virement : <b className="font-mono">{funding.reference}</b></> : null}
      </p>
      {comptes.filter((c) => !funding.currency || !c.currency || c.currency === funding.currency).map((c, i) => (
        <dl key={i} className="grid grid-cols-[auto_1fr] gap-x-3 text-xs">
          {Object.entries(c.accountDetails ?? {}).filter(([, v]) => v).map(([k, v]) => (
            <React.Fragment key={k}>
              <dt className="text-muted-foreground">{LIBELLE_CHAMP[k] ?? k}</dt>
              <dd className="font-mono">{v}</dd>
            </React.Fragment>
          ))}
        </dl>
      ))}
      <p className="text-xs text-muted-foreground">Ruul paie chaque posteur dès que le virement arrive (et qu'il est READY).</p>
      </AlertDescription>
    </Alert>
  );
}

/** 0740 : les semaines « à vérifier » (pas payées d'office) face à l'historique des paiements Ruul. */
function VerifRuulCarte() {
  const q = useQuery({ queryKey: ["ruul-verif"], queryFn: lireVerifRuul });
  const rafraichir = useRafraichir();
  const [message, setMessage] = React.useState<string | null>(null);
  const [occupe, setOccupe] = React.useState(false);
  const lignes = (q.data ?? []).filter((p) => (p.du ?? []).some((d) => d.verif));
  if (q.error) return <ErreurChargement erreur={q.error} />;
  const agir = async (f: () => Promise<{ ok: boolean; erreur?: string; error?: string } & Record<string, unknown>>, ok: string) => {
    setOccupe(true);
    setMessage(null);
    try {
      const r = await f();
      setMessage(r.ok ? ok : `Impossible : ${r.erreur ?? r.error}`);
      await rafraichir();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };
  return (
    <Card data-testid="verif-ruul">
      <CardHeader>
        <CardTitle>À vérifier avant de payer ({lignes.length})</CardTitle>
        <CardDescription>
          Semaines sorties du paiement en attendant ta décision, avec ce que Ruul a déjà versé à chacun (historique Ruul).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <Button size="sm" variant="outline" disabled={occupe}
          onClick={() => void agir(() => importerHistoriqueRuul(), "Historique Ruul importé.")}>
          Importer l'historique Ruul
        </Button>
        {message ? <p role="status">{message}</p> : null}
        {lignes.length === 0 ? <p className="text-muted-foreground">Rien à vérifier.</p> : lignes.map((p) => (
          <div key={p.poster_id} className="space-y-1 rounded-lg border px-3 py-2" data-testid="verif-posteur">
            <p className="font-medium">{p.nom} <span className="text-xs text-muted-foreground">{p.ruul_email}</span></p>
            {(p.du ?? []).filter((d) => d.verif).map((d) => (
              <div key={d.semaine} className="flex flex-wrap items-center gap-2">
                <span>Semaine du {jourMois(d.semaine)} : <b>{dollars(d.montant)}</b> ({d.faits ?? 0} posts)</span>
                <Button size="sm" variant="outline" disabled={occupe}
                  onClick={() => void agir(() => deciderVerifRuul(p.poster_id, d.semaine, "payer"), `${p.nom} : semaine du ${jourMois(d.semaine)} au prochain lot.`)}>
                  À payer
                </Button>
                <Button size="sm" variant="outline" disabled={occupe}
                  onClick={() => void agir(() => deciderVerifRuul(p.poster_id, d.semaine, "deja_paye"), `${p.nom} : semaine du ${jourMois(d.semaine)} déjà payée.`)}>
                  Déjà payé
                </Button>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              Ruul a déjà versé : {(p.ruul ?? []).length === 0 ? "rien (ou historique pas importé)" : (p.ruul ?? []).map((t) =>
                `${t.date ? new Date(t.date).toLocaleDateString("fr-FR") : "?"} ${t.montant ?? "?"} ${t.devise ?? ""} ${t.statut ?? ""}${t.tno ? ` (#${t.tno})` : ""}`).join(" · ")}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
