/**
 * 6/12 (Max) : les comptes modèles des podz, tenus depuis la Bible (`pods.modeles`, 0985). « Comptes modèles » (en
 * haut de la page) : un podz actif par ligne, ses comptes modèles (✕ pour en retirer un), un champ pour en ajouter
 * un (@compte ou lien TikTok). « Compte modèle d'un podz… » (menu d'une tuile) : le compte de la tuile devient un
 * modèle du podz choisi.
 */
import * as React from "react";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";

import type { PodzModeles } from "./api";
import { filtrerPodzModeles, handleModele, useChangerModele } from "./modeles";
import type { CompteBible } from "./moodboard";

const CHAMP = "h-9 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm dark:border-stone-700 dark:bg-stone-900";

/** Un podz et ses comptes modèles : retirer (après confirmation), ajouter ; l'erreur de la base sous la ligne. */
function LignePodz({ podz }: { podz: PodzModeles }) {
  const changer = useChangerModele();
  const [saisie, setSaisie] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [occupe, setOccupe] = React.useState(false);
  const faire = async (compte: string, action: "ajouter" | "retirer") => {
    setOccupe(true);
    setErreur(null);
    try {
      await changer(podz.slug, compte, action);
      if (action === "ajouter") setSaisie("");
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };
  const retirer = (h: string) => {
    if (window.confirm(`Retirer @${h} de ${podz.nom} ? Ses posts ne compteront plus pour ce podz.`)) void faire(h, "retirer");
  };
  return (
    <li className="py-2.5" data-podz={podz.slug}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[13px] font-medium text-stone-900 dark:text-white">{podz.nom}</span>
        <code className="text-[11px] text-stone-400">{podz.slug}</code>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        {podz.modeles.map((h) => (
          <span key={h} className="inline-flex items-center gap-0.5 rounded-full bg-stone-100 py-0.5 pl-2 pr-0.5 text-[11px] font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-200">
            <a href={`https://www.tiktok.com/@${h}`} target="_blank" rel="noreferrer" className="hover:underline">@{h}</a>
            <button
              type="button"
              disabled={occupe}
              onClick={() => retirer(h)}
              aria-label={`Retirer @${h} de ${podz.nom}`}
              title={`Retirer @${h}`}
              className="inline-flex size-4 items-center justify-center rounded-full text-stone-400 hover:bg-stone-200 hover:text-stone-900 disabled:opacity-50 dark:hover:bg-stone-700 dark:hover:text-white"
            >
              <X className="size-3" aria-hidden />
            </button>
          </span>
        ))}
        {podz.modeles.length === 0 && <span className="text-[11px] text-stone-400">Aucun compte modèle</span>}
        <form
          className="ml-auto flex items-center gap-1"
          onSubmit={(e) => { e.preventDefault(); if (saisie.trim()) void faire(saisie.trim(), "ajouter"); }}
        >
          <input
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder="@compte ou lien TikTok"
            aria-label={`Compte modèle à ajouter à ${podz.nom}`}
            className="h-7 w-48 rounded-md border border-stone-200 bg-white px-2 text-xs dark:border-stone-700 dark:bg-stone-900"
          />
          <Button type="submit" size="xs" variant="outline" disabled={occupe || !saisie.trim()}>Ajouter</Button>
        </form>
      </div>
      {erreur && <p className="mt-1 text-xs text-destructive" role="alert">{erreur}</p>}
    </li>
  );
}

/** « Comptes modèles des podz » : chercher un podz (ou un compte), puis ajouter ou retirer ses comptes modèles. */
export function DialogueModeles({ ouvert, podz, chargement, erreur, onFermer }: {
  ouvert: boolean;
  /** Les podz actifs et leurs comptes modèles. */
  podz: PodzModeles[];
  chargement?: boolean;
  /** La lecture des podz a échoué : pourquoi. */
  erreur?: string | null;
  onFermer: () => void;
}) {
  const [recherche, setRecherche] = React.useState("");
  const vus = filtrerPodzModeles(podz, recherche);
  const nComptes = new Set(podz.flatMap((p) => p.modeles.map(handleModele))).size;
  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-base">Comptes modèles des podz</DialogTitle>
          <DialogDescription>
            Les comptes TikTok dont chaque podz refait les posts qui ont marché. Leurs posts sont relevés chaque lundi et jeudi ; un compte ajouté est relevé en entier tout de suite (quelques minutes).
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-2 pb-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-stone-400" aria-hidden />
              <input
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Podz ou @compte"
                aria-label="Chercher un podz ou un compte"
                className="h-8 w-full rounded-full border border-stone-200 bg-white pl-8 pr-3 text-[13px] dark:border-stone-700 dark:bg-stone-900"
              />
            </div>
            {podz.length > 0 && (
              <span className="text-[11px] tabular-nums text-stone-500">
                {podz.length} podz actif{podz.length > 1 ? "s" : ""} · {nComptes} compte{nComptes > 1 ? "s" : ""} modèle{nComptes > 1 ? "s" : ""}
              </span>
            )}
          </div>
          {erreur && <p className="text-sm text-destructive">Les podz n'ont pas pu être lus : {erreur}</p>}
          {chargement && <p className="text-sm text-stone-500">Chargement…</p>}
          <ul className="divide-y divide-stone-200/80 dark:divide-stone-800" data-testid="modeles-podz">
            {vus.map((p) => <LignePodz key={p.slug} podz={p} />)}
          </ul>
          {!chargement && !erreur && vus.length === 0 && (
            <p className="py-4 text-center text-sm text-stone-500">{recherche.trim() ? "Aucun podz ne répond à cette recherche." : "Aucun podz actif."}</p>
          )}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

/** « Compte modèle d'un podz… » depuis une tuile : le compte devient un compte modèle du podz choisi. */
export function DialogueCompteModele({ compte, podz, onFermer, onFini }: {
  /** Le compte de la tuile (`null` : fenêtre fermée). */
  compte: CompteBible | null;
  podz: PodzModeles[];
  onFermer: () => void;
  /** Ce qui vient d'être fait, en une phrase. */
  onFini: (message: string) => void;
}) {
  const changer = useChangerModele();
  const [slug, setSlug] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [occupe, setOccupe] = React.useState(false);
  React.useEffect(() => { setSlug(""); setErreur(null); }, [compte]);
  const handle = compte ? handleModele(compte.handle) : "";
  const deja = podz.filter((p) => p.modeles.some((h) => handleModele(h) === handle));
  const choisi = podz.find((p) => p.slug === slug) ?? null;
  const ajouter = async () => {
    if (!compte || !choisi) return;
    setOccupe(true);
    setErreur(null);
    try {
      await changer(choisi.slug, compte.handle, "ajouter");
      onFini(`@${handle} est un compte modèle de ${choisi.nom} : ses posts sont relevés en entier, dans quelques minutes.`);
      onFermer();
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };
  return (
    <Dialog open={Boolean(compte)} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Compte modèle d'un podz</DialogTitle>
          <DialogDescription>Le podz choisi refera les posts de @{handle} qui ont marché.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-3 pb-5">
          <select className={CHAMP} value={slug} onChange={(e) => setSlug(e.target.value)} aria-label="Podz">
            <option value="">Choisir un podz…</option>
            {podz.map((p) => {
              const dejaLa = deja.includes(p);
              return <option key={p.slug} value={p.slug} disabled={dejaLa}>{p.nom}{dejaLa ? " · déjà modèle" : ""}</option>;
            })}
          </select>
          {deja.length > 0 && <p className="text-[11px] text-stone-500">Déjà compte modèle de {deja.map((p) => p.nom).join(", ")}.</p>}
          {erreur && <p className="text-sm text-destructive" role="alert">{erreur}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onFermer}>Annuler</Button>
            <Button onClick={() => void ajouter()} disabled={occupe || !choisi}>Ajouter</Button>
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
