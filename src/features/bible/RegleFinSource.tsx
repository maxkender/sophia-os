/**
 * 11/12 (Max, 1084) : la règle de pub d'une source, sur sa tuile. Max : « il faudrait une part d'automatisation : si
 * cet import est à l'essai, une fois que le gros de l'import commence ça peut poser problème ». Ce qu'on corrigeait
 * à la main sur les posts d'essai (la slide pub d'un concurrent, les écrans de son appli) se décide ici une fois pour
 * la source : tous ses posts à venir, l'essai comme la suite du catalogue, se cochent seuls selon la règle.
 *
 * Montrée pour une source dont un label sert une application qui a une banque de fin (`fin_app_sources_possibles`).
 * Même règle que l'écran À cocher (`compte_fin_cocher`), avec le type de photo qui remplace les images d'appli.
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import {
  CHOIX_FIN, type ChoixFin, CLE_REGLES_FIN, CLE_SOURCES_FIN, cocherCompte, libelleChoix, libellePhoto,
  lireReglesFin, lireSourcesFinPossibles, oublierRegleFin, type TypePhoto, TYPES_PHOTO,
} from "./finApp";

export function RegleFinSource({ compteId, handle }: { compteId: string; handle: string }) {
  const possibles = useQuery({ queryKey: CLE_SOURCES_FIN, queryFn: lireSourcesFinPossibles, retry: false, staleTime: 5 * 60_000 });
  const regles = useQuery({ queryKey: CLE_REGLES_FIN, queryFn: lireReglesFin, retry: false, staleTime: 60_000 });
  const [ouvert, setOuvert] = React.useState(false);
  const application = possibles.data?.get(compteId);
  if (!application) return null;
  const regle = (regles.data ?? []).find((r) => r.id === compteId) ?? null;
  const resume = regle
    ? `Pub : ${libelleChoix(regle.fin_app_choix)}${regle.fin_app_photo && regle.fin_app_photo !== "label" ? ` · ${libellePhoto(regle.fin_app_photo).toLowerCase()}` : ""}`
    : "Règle de pub";
  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        title={regle ? `Tous les posts de @${handle} : ${libelleChoix(regle.fin_app_choix)}` : `Décider une fois la slide ${application} de tous les posts de @${handle}`}
        className={cn(
          "mt-1 inline-flex h-6 max-w-full items-center truncate rounded-full border px-2 text-[11px] font-medium transition",
          regle
            ? "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200"
            : "border-dashed border-stone-300 bg-white text-stone-600 hover:border-stone-500 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300",
        )}
      >
        {resume}
      </button>
      {ouvert && (
        <DialogueRegle
          compteId={compteId}
          handle={handle}
          application={application}
          choix={regle?.fin_app_choix ?? null}
          photo={regle?.fin_app_photo ?? null}
          onFermer={() => setOuvert(false)}
        />
      )}
    </>
  );
}

function DialogueRegle({ compteId, handle, application, choix: choixInitial, photo: photoInitiale, onFermer }: {
  compteId: string;
  handle: string;
  application: string;
  choix: ChoixFin | null;
  photo: TypePhoto | null;
  onFermer: () => void;
}) {
  const qc = useQueryClient();
  const [choix, setChoix] = React.useState<ChoixFin | null>(choixInitial);
  const [photo, setPhoto] = React.useState<TypePhoto>(photoInitiale ?? "label");
  const [occupe, setOccupe] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; texte: string } | null>(null);

  const relire = () => qc.invalidateQueries({ queryKey: ["bible"] });

  const enregistrer = async () => {
    if (!choix) return;
    setOccupe(true);
    try {
      const r = await cocherCompte(compteId, choix, photo);
      await relire();
      const deja = r.faits > 0 ? ` ${r.faits} post${r.faits > 1 ? "s" : ""} en attente cochés.` : "";
      setMessage({ ok: r.echecs === 0, texte: `Règle enregistrée : « ${libelleChoix(choix)} ».${deja}${r.echecs ? ` ${r.echecs} en échec.` : ""}` });
    } catch (e) {
      setMessage({ ok: false, texte: (e as Error).message });
    } finally {
      setOccupe(false);
    }
  };

  const oublier = async () => {
    setOccupe(true);
    try {
      await oublierRegleFin(compteId);
      await relire();
      setChoix(null);
      setMessage({ ok: true, texte: "Règle retirée : ses prochains posts s'importeront sans slide de l'application décidée d'avance." });
    } catch (e) {
      setMessage({ ok: false, texte: (e as Error).message });
    } finally {
      setOccupe(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">Règle de pub de @{handle}</DialogTitle>
          <DialogDescription>
            Vaut pour tous ses posts à venir (l'essai comme le reste du catalogue) et ceux qui attendent d'être cochés.
            Les posts déjà importés ne bougent pas.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-4">
          <fieldset className="space-y-1.5">
            <legend className="mb-1 text-sm font-medium">La slide {application}</legend>
            {CHOIX_FIN.map((c) => (
              <label
                key={c.cle}
                className={cn(
                  "flex cursor-pointer gap-2 rounded-lg border p-2 text-sm transition",
                  choix === c.cle ? "border-stone-900 bg-stone-50 dark:border-white dark:bg-stone-800" : "border-stone-200 dark:border-stone-700",
                )}
              >
                <input type="radio" name="regle-pub" className="mt-0.5" checked={choix === c.cle} disabled={occupe} onChange={() => setChoix(c.cle)} />
                <span>
                  <span className="font-medium">{c.libelle}</span>
                  <span className="block text-xs text-stone-500">{c.aide}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">Photos de remplacement</span>
            <select
              value={photo}
              disabled={occupe}
              onChange={(e) => setPhoto(e.target.value as TypePhoto)}
              className="h-8 rounded-lg border border-stone-300 bg-white px-2 text-sm dark:border-stone-600 dark:bg-stone-900"
            >
              {TYPES_PHOTO.map((t) => <option key={t.cle} value={t.cle}>{t.libelle}</option>)}
            </select>
            <span className="w-full text-xs text-stone-500">
              Remplacent l'image des slides qui montrent une appli (écran, icône, notification) et des slides promo.
            </span>
          </label>
          {message && (
            <p role="status" className={cn("text-sm", message.ok ? "text-teal-700 dark:text-teal-400" : "text-rose-600")}>{message.texte}</p>
          )}
        </DialogPanel>
        <DialogFooter>
          {choixInitial && (
            <Button variant="outline" className="sm:mr-auto" disabled={occupe} onClick={() => void oublier()}>
              Oublier la règle
            </Button>
          )}
          <Button variant="outline" disabled={occupe} onClick={onFermer}>Fermer</Button>
          <Button disabled={occupe || !choix} onClick={() => void enregistrer()}>Enregistrer</Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
