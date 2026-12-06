import * as React from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FolderClock, FolderOpen, LifeBuoy, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Replie } from "@/components/ui/replie";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/features/auth/AuthContext";
import { cn } from "@/lib/utils";

import {
  changerVieuxImports,
  clorePlanB,
  lancerPlanB,
  lireTenueBleo,
  type DecisionPlanB,
  type EtatTenue,
  type LabelTenue,
  type TenueBleo,
} from "./api";
import { formaterJour, formaterNombre, formaterPart, formaterQuand, messageErreur } from "./format";
import { BarreTranches } from "./GraphesTableau";
import {
  debutPlanB,
  ecartJours,
  HORIZONS,
  joursAvantPlanB,
  lireResultat,
  murs,
  optionsSecours,
  partA,
  planBEnCours,
  proposerVieuxImports,
  secoursParDefaut,
  separer,
  type Mur,
} from "./tenue";
import { EnteteTableau, EtatRequete, Ligne, TD, TD_NUM, TH, TH_NUM, Tableau, TitreCarte, selectClass } from "./ui";

const P = "bleo.tableau.tenue";
const nombre = (n: number | null | undefined) => formaterNombre(n, 0);

const BADGES: Record<EtatTenue, "success" | "warning" | "error"> = { vert: "success", orange: "warning", rouge: "error" };
const PASTILLES: Record<EtatTenue, string> = { vert: "bg-success", orange: "bg-warning", rouge: "bg-destructive" };

/** La couleur d'une part de créneaux encore remplie par un 10 k neuf. */
function tonPart(p: number | null): string {
  if (p == null) return "text-muted-foreground";
  if (p < 0.25) return "font-medium text-destructive";
  if (p < 0.5) return "font-medium text-warning-foreground";
  return "";
}

function useInvalider() {
  const qc = useQueryClient();
  return async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ["bleo", "tenue"] }), qc.invalidateQueries({ queryKey: ["bleo", "tableau"] })]);
  };
}

// ---------------------------------------------------------------------------------------
// Le bouton « ouvrir les vieux imports » (et « refermer »).

function DialogueVieuxImports({ l, d, ouvrir, onClose }: { l: LabelTenue; d: TenueBleo; ouvrir: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const invalider = useInvalider();
  const m = useMutation({
    mutationFn: () => changerVieuxImports(l.label_id, ouvrir),
    onSuccess: async () => {
      await invalider();
      onClose();
    },
  });
  const cle = ouvrir ? "ouvrir" : "fermer";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{t(`${P}.vieux.${cle}.titre`, { label: l.label })}</DialogTitle>
          <DialogDescription>
            {t(`${P}.vieux.${cle}.effet`, { label: l.label, jours: d.vieux_imports_jours, age: l.age_max_import ?? 30, n: nombre(l.imports_vieux) })}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-2 text-sm">
          <p className="text-muted-foreground">{t(`${P}.vieux.quand`)}</p>
          {m.error && <p className="text-destructive">{messageErreur(m.error)}</p>}
        </DialogPanel>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="button" disabled={m.isPending} onClick={() => m.mutate()}>
            {t(`${P}.vieux.${cle}.confirmer`)}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------------------
// Le bouton « plan B » : l'admin choisit le secours (aucun n'est imposé).

function DialoguePlanB({ l, d, onClose }: { l: LabelTenue; d: TenueBleo; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const invalider = useInvalider();
  const options = React.useMemo(() => optionsSecours(l, d.autres_labels, d.seuils.r14_vert ?? 0.5), [l, d]);
  const [secours, setSecours] = React.useState(() => secoursParDefaut(l, options));
  const [note, setNote] = React.useState("");
  const debut = React.useMemo(() => debutPlanB(new Date()), []);
  const choisi = options.find((o) => o.label_id === secours);
  const m = useMutation({
    mutationFn: () => lancerPlanB(l.label_id, secours, note.trim() || undefined),
    onSuccess: async () => {
      await invalider();
      onClose();
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{t(`${P}.planB.titre`, { label: l.label })}</DialogTitle>
          <DialogDescription>
            {t(`${P}.planB.effet`, {
              label: l.label,
              jours: l.jours_etat,
              debut: formaterJour(debut, i18n.language),
              duree: d.duree_plan_b_jours,
            })}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3 text-sm">
          <label className="grid gap-1">
            <span className="font-medium">{t(`${P}.planB.secours`)}</span>
            <select className={cn(selectClass, "h-9")} value={secours} onChange={(e) => setSecours(e.target.value)}>
              <option value="">{t(`${P}.planB.choisir`)}</option>
              {options.map((o) => (
                <option key={o.label_id} value={o.label_id}>
                  {t(o.dansRegle ? `${P}.planB.option` : `${P}.planB.optionHorsRegle`, {
                    label: o.label,
                    r14: formaterPart(o.r14),
                    creneaux: nombre(o.creneaux),
                  })}
                </option>
              ))}
            </select>
            <span className="text-xs text-muted-foreground">
              {l.secours_propose ? t(`${P}.planB.propose`, { label: l.secours_propose.label }) : t(`${P}.planB.sansProposition`)}
            </span>
          </label>
          {choisi && !choisi.dansRegle && <p className="text-warning-foreground">{t(`${P}.planB.horsRegle`, { label: choisi.label })}</p>}
          <label className="grid gap-1">
            <span className="font-medium">{t(`${P}.planB.note`)}</span>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <p className="text-muted-foreground">{t(`${P}.planB.trace`)}</p>
          {m.error && <p className="text-destructive">{messageErreur(m.error)}</p>}
        </DialogPanel>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="button" disabled={!secours || m.isPending} onClick={() => m.mutate()}>
            {t(`${P}.planB.confirmer`, { label: choisi?.label ?? "…" })}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------------------
// Clore un plan B : garder, étendre, retirer ou déplacer. Décision de l'admin, quand il veut.

const DECISIONS: DecisionPlanB[] = ["garder", "etendre", "retirer", "deplacer"];

function DialogueClore({ l, onClose }: { l: LabelTenue; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const invalider = useInvalider();
  const pb = l.plan_b!;
  const lu = lireResultat(pb.resultat);
  const [decision, setDecision] = React.useState<DecisionPlanB | "">("");
  const m = useMutation({
    mutationFn: () => clorePlanB(pb.id, decision as DecisionPlanB),
    onSuccess: async () => {
      await invalider();
      onClose();
    },
  });
  const r = pb.resultat;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{t(`${P}.clore.titre`, { label: l.label, secours: pb.secours })}</DialogTitle>
          <DialogDescription>
            {t(`${P}.clore.periode`, {
              debut: formaterJour(pb.debut, i18n.language),
              fin: formaterJour(pb.fin_prevue, i18n.language),
              avec: pb.n_avec,
              temoins: pb.n_temoins,
            })}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3 text-sm">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-muted-foreground">{t(`${P}.clore.avec`, { secours: pb.secours })}</dt>
            <dd>{t(`${P}.clore.mesure`, { posts: nombre(r?.avec_posts), dixk: nombre(r?.avec_10k), part: formaterPart(lu.partAvec) })}</dd>
            <dt className="text-muted-foreground">{t(`${P}.clore.temoins`)}</dt>
            <dd>{t(`${P}.clore.mesure`, { posts: nombre(r?.temoins_posts), dixk: nombre(r?.temoins_10k), part: formaterPart(lu.partTemoins) })}</dd>
          </dl>
          <p className={cn(lu.lisible ? "" : "text-muted-foreground")}>
            {lu.lisible ? t(lu.repereEtendre ? `${P}.clore.repereOui` : `${P}.clore.repereNon`) : t(`${P}.clore.tropTot`)}
          </p>
          <fieldset className="grid gap-2">
            <legend className="mb-1 font-medium">{t(`${P}.clore.decision`)}</legend>
            {DECISIONS.map((dc) => (
              <label key={dc} className="flex items-start gap-2">
                <input type="radio" name="decision" className="mt-1" checked={decision === dc} onChange={() => setDecision(dc)} />
                <span>
                  <span className="font-medium">{t(`${P}.clore.decisions.${dc}.titre`)}</span>
                  <span className="block text-muted-foreground">
                    {t(`${P}.clore.decisions.${dc}.effet`, { label: l.label, secours: pb.secours })}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          {m.error && <p className="text-destructive">{messageErreur(m.error)}</p>}
        </DialogPanel>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant={decision === "deplacer" || decision === "retirer" ? "destructive" : "default"}
            disabled={!decision || m.isPending}
            onClick={() => m.mutate()}
          >
            {t(`${P}.clore.confirmer`)}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------------------
// Une ligne par label.

type Dialogue = { sorte: "vieux"; ouvrir: boolean; l: LabelTenue } | { sorte: "planB"; l: LabelTenue } | { sorte: "clore"; l: LabelTenue };

function texteMur(m: Mur, l: LabelTenue, t: ReturnType<typeof useTranslation>["t"], langue: string): string {
  const jour = formaterJour(m.jour, langue);
  if (m.cle === "perdants") return t(`${P}.murs.perdants`, { jour, n: l.perdants, total: l.creneaux });
  if (m.cle === "recolte") return t(`${P}.murs.recolte`, { jour, part: formaterPart(m.part) });
  return t(`${P}.murs.${m.cle}`, { jour });
}

function LigneTenue({ l, d, admin, ouvrir }: { l: LabelTenue; d: TenueBleo; admin: boolean; ouvrir: (x: Dialogue) => void }) {
  const { t, i18n } = useTranslation();
  const jour = d.jour!;
  const liste = murs(l, jour, d.seuils.f_vert ?? 0.5);
  const avantPlanB = joursAvantPlanB(l, d.jours_rouges_plan_b);
  const enCours = planBEnCours(l);
  const pb = l.plan_b;
  const lu = lireResultat(pb?.resultat ?? null);
  const nPlanB = pb ? Math.min(d.duree_plan_b_jours, Math.max(0, ecartJours(pb.debut, jour) + 1)) : 0;

  return (
    <Ligne>
      <td className={TD}>
        <div className="font-medium">{l.label}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Badge variant={BADGES[l.etat]}>{t(`${P}.etats.${l.etat}`)}</Badge>
          <span className="text-muted-foreground">{t(`${P}.depuis`, { count: l.jours_etat })}</span>
        </div>
        {l.historique && l.historique.length > 1 && (
          <div className="mt-1 flex gap-0.5" aria-label={t(`${P}.historique`)}>
            {l.historique.map((h) => (
              <span key={h.jour} className={cn("size-1.5 rounded-[1px]", PASTILLES[h.etat])} title={`${formaterJour(h.jour, i18n.language)} : ${t(`${P}.etats.${h.etat}`)}`} />
            ))}
          </div>
        )}
      </td>
      {HORIZONS.map((h) => (
        <td key={h} className={cn(TD_NUM, tonPart(partA(l, h)))}>
          {formaterPart(partA(l, h))}
        </td>
      ))}
      <td className={TD_NUM} title={t(`${P}.testsAide`, { imports: l.imports_testables, podz: l.podz_testables, cap: l.capacite_test ?? 0 })}>
        {l.t_jours == null ? "—" : formaterNombre(l.t_jours, 1)}
      </td>
      <td className={TD}>
        <div className="tabular-nums">{t(`${P}.imports`, { sept: nombre(l.imp7), quatorze: nombre(l.imp14) })}</div>
        <div className="text-muted-foreground">
          {t(`${P}.besoin`, { n: nombre(l.besoin_sem) })}
          {l.dernier_import && ` · ${t(`${P}.dernier`, { jour: formaterJour(l.dernier_import, i18n.language) })}`}
        </div>
      </td>
      <td className={cn(TD, "min-w-28")}>
        <BarreTranches
          titre={t(`${P}.demainAide`, { tests: l.tests, g10k: l.g10k, gsans: l.gsans, perdants: l.perdants })}
          tranches={[
            { cle: "tests", valeur: l.tests, classe: "bg-info" },
            { cle: "g10k", valeur: l.g10k, classe: "bg-success" },
            { cle: "gsans", valeur: l.gsans, classe: "bg-muted-foreground/40" },
            { cle: "perdants", valeur: l.perdants, classe: "bg-destructive" },
          ]}
        />
        <div className="mt-1 text-muted-foreground tabular-nums">
          {t(`${P}.demain`, { tests: l.tests, g10k: l.g10k, gsans: l.gsans, perdants: l.perdants })}
        </div>
      </td>
      <td className={cn(TD, "max-w-64")}>
        {liste.length === 0 ? (
          <span className="text-muted-foreground">{t(`${P}.murs.aucun`)}</span>
        ) : (
          <ul className="space-y-0.5">
            {liste.map((m, i) => (
              <li key={m.cle} className={cn(i > 0 && "text-muted-foreground")}>
                {texteMur(m, l, t, i18n.language)}
              </li>
            ))}
          </ul>
        )}
      </td>
      <td className={cn(TD, "max-w-72 space-y-1.5")}>
        {l.candidats > 0 && (
          <div>
            <Link to="/admin/bible" className="underline underline-offset-2">
              {t(`${P}.candidats`, { count: l.candidats })}
            </Link>
          </div>
        )}
        {l.etat === "rouge" && !enCours && (
          <div className="text-muted-foreground">
            {l.secours_propose ? t(`${P}.secoursPropose`, { label: l.secours_propose.label }) : t(`${P}.secoursAucun`)}
          </div>
        )}
        {l.vieux_imports_ouverts && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="info">{t(`${P}.vieux.ouverts`, { jours: l.age_max_import ?? d.vieux_imports_jours })}</Badge>
            {admin && (
              <Button size="xs" variant="ghost" onClick={() => ouvrir({ sorte: "vieux", ouvrir: false, l })}>
                <FolderClock aria-hidden />
                {t(`${P}.vieux.fermer.bouton`)}
              </Button>
            )}
          </div>
        )}
        {admin && proposerVieuxImports(l) && (
          <Button size="xs" variant="outline" onClick={() => ouvrir({ sorte: "vieux", ouvrir: true, l })}>
            <FolderOpen aria-hidden />
            {t(`${P}.vieux.ouvrir.bouton`, { n: nombre(l.imports_vieux) })}
          </Button>
        )}
        {pb && (
          <div className="space-y-1 rounded-md border p-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={enCours ? "info" : "neutral"}>
                {enCours
                  ? t(`${P}.planB.enCours`, { secours: pb.secours, n: nPlanB, total: d.duree_plan_b_jours })
                  : t(`${P}.planB.clos.${pb.statut}`, { secours: pb.secours })}
              </Badge>
            </div>
            <div className="text-muted-foreground tabular-nums">
              {t(`${P}.planB.resultat`, {
                avec: formaterPart(lu.partAvec),
                nAvec: nombre(pb.resultat?.avec_posts),
                temoins: formaterPart(lu.partTemoins),
                nTemoins: nombre(pb.resultat?.temoins_posts),
              })}
            </div>
            {admin && enCours && (
              <Button size="xs" variant="outline" onClick={() => ouvrir({ sorte: "clore", l })}>
                {t(`${P}.clore.bouton`)}
              </Button>
            )}
          </div>
        )}
        {admin && !enCours && avantPlanB != null && (
          <Button
            size="xs"
            variant={avantPlanB === 0 ? "destructive-outline" : "ghost"}
            disabled={avantPlanB > 0}
            title={avantPlanB > 0 ? t(`${P}.planB.attendre`, { count: avantPlanB, min: d.jours_rouges_plan_b }) : undefined}
            onClick={() => ouvrir({ sorte: "planB", l })}
          >
            <LifeBuoy aria-hidden />
            {avantPlanB > 0 ? t(`${P}.planB.boutonDans`, { count: avantPlanB }) : t(`${P}.planB.bouton`)}
          </Button>
        )}
      </td>
    </Ligne>
  );
}

function TableauTenue({ labels, d, admin, ouvrir }: { labels: LabelTenue[]; d: TenueBleo; admin: boolean; ouvrir: (x: Dialogue) => void }) {
  const { t } = useTranslation();
  return (
    <Tableau minWidth="68rem">
      <EnteteTableau>
        <th className={TH}>{t(`${P}.colonnes.label`)}</th>
        {HORIZONS.map((h) => (
          <th key={h} className={TH_NUM} title={t(`${P}.colonnes.horizonAide`, { d: h })}>
            {t(`${P}.colonnes.horizon`, { d: h })}
          </th>
        ))}
        <th className={TH_NUM}>{t(`${P}.colonnes.tests`)}</th>
        <th className={TH}>{t(`${P}.colonnes.imports`)}</th>
        <th className={TH}>{t(`${P}.colonnes.demain`)}</th>
        <th className={TH}>{t(`${P}.colonnes.mur`)}</th>
        <th className={TH}>{t(`${P}.colonnes.actions`)}</th>
      </EnteteTableau>
      <tbody>
        {labels.map((l) => (
          <LigneTenue key={l.label_id} l={l} d={d} admin={admin} ouvrir={ouvrir} />
        ))}
      </tbody>
    </Tableau>
  );
}

/**
 * BLEO, tenue des labels (0981, rapport 2026-12-06-v2-labels-anciens §8) : chaque label mixte ou d'import,
 * vu après le tirage de 14 h. Ce qui reste de 10 k neufs à J+3 … J+21, les tests en stock, les imports, le plan
 * de demain et le prochain mur. Rien ne part seul : « ouvrir les vieux imports » et « plan B » sont des boutons
 * de l'admin, avec confirmation.
 */
export function CarteTenue() {
  const { t, i18n } = useTranslation();
  const { role } = useAuth();
  const admin = role === "admin";
  const tenue = useQuery({ queryKey: ["bleo", "tenue"], queryFn: () => lireTenueBleo(14), staleTime: 60_000 });
  const [dialogue, setDialogue] = React.useState<Dialogue | null>(null);
  const d = tenue.data;
  const groupes = React.useMemo(() => (d ? separer(d) : null), [d]);

  return (
    <Card data-testid="carte-tenue">
      <CardHeader>
        <TitreCarte icone={ShieldCheck}>{t(`${P}.titre`)}</TitreCarte>
        <CardDescription>
          {d?.jour
            ? t(`${P}.description`, { jour: formaterJour(d.jour, i18n.language), quand: formaterQuand(d.calcule_le, i18n.language) })
            : t(`${P}.descriptionCourte`)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <EtatRequete erreur={tenue.error} chargement={tenue.isLoading} />
        {d && !d.jour && <p className="text-sm text-muted-foreground">{t(`${P}.jamais`)}</p>}
        {d?.jour && groupes && (
          <>
            <p className="text-xs text-muted-foreground">{t(`${P}.regle`, { min: d.jours_rouges_plan_b })}</p>
            {groupes.aRegarder.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t(`${P}.toutVert`)}</p>
            ) : (
              <TableauTenue labels={groupes.aRegarder} d={d} admin={admin} ouvrir={setDialogue} />
            )}
            {groupes.tiennent.length > 0 && (
              <Replie titre={t(`${P}.tiennent`, { count: groupes.tiennent.length })}>
                <TableauTenue labels={groupes.tiennent} d={d} admin={admin} ouvrir={setDialogue} />
              </Replie>
            )}
          </>
        )}
      </CardContent>
      {d && dialogue?.sorte === "vieux" && <DialogueVieuxImports l={dialogue.l} d={d} ouvrir={dialogue.ouvrir} onClose={() => setDialogue(null)} />}
      {d && dialogue?.sorte === "planB" && <DialoguePlanB l={dialogue.l} d={d} onClose={() => setDialogue(null)} />}
      {d && dialogue?.sorte === "clore" && dialogue.l.plan_b && <DialogueClore l={dialogue.l} onClose={() => setDialogue(null)} />}
    </Card>
  );
}
