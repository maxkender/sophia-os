/**
 * 23/11 : dans la ligne dépliée de la page Labels, la DA du label en petit (sa description de la Bible et une bande
 * de miniatures : la 1re slide des posts les plus vus de ses sources) et ses comptes de référence (les sources
 * TikTok qui portent ce label, avec leur étape). Lu depuis la Bible, mêmes données, même cache.
 *
 * 30/11 (0888) : un label sans source mais nourri par un podz (les « 100 % podz ») montre le contenu de ce podz :
 * la 1re slide de ses slideshows validés les plus vus chez nous, et ses comptes modèles à la place des sources.
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { lireCartes, VUES } from "@/features/bible/moodboard";
import { lireSources, type SourceBible } from "@/features/bible/sources";
import { abrege } from "@/components/charts/echelle";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { type ContenuPodz, lireApercuPodz } from "./apercuPodz";

/** Miniatures de la DA : assez pour voir le style, pas plus. */
const MAX_MINIATURES = 8;

const libelleEtape = (e: SourceBible["etape"]): string => VUES.find((v) => v.cle === e)?.libelle ?? e;

/** Les sources du label, les actives d'abord, puis les meilleures vues médianes. */
function sourcesDuLabel(sources: SourceBible[], labelId: string): SourceBible[] {
  return sources
    .filter((s) => s.labels.some((l) => l.id === labelId))
    .sort((a, b) => Number(b.actif) - Number(a.actif) || (b.perf?.vuesMediane ?? -1) - (a.perf?.vuesMediane ?? -1) || a.handle.localeCompare(b.handle));
}

/** La 1re slide de chaque source, puis les suivantes, jusqu'à `max` : une bande variée plutôt qu'un seul compte. */
function miniaturesDA(sources: SourceBible[], max = MAX_MINIATURES): { url: string; post: string | null; handle: string }[] {
  const out: { url: string; post: string | null; handle: string }[] = [];
  for (let i = 0; i < 3 && out.length < max; i++) {
    for (const s of sources) {
      const m = s.slides[i];
      if (m && out.length < max) out.push({ ...m, handle: s.handle });
    }
  }
  return out;
}

/**
 * 0889 : le slideshow entier d'un podz, au clic sur sa miniature. Toutes ses slides dans l'ordre, côte à côte
 * (défilement horizontal), avec son titre et ses vues chez nous.
 */
function SlideshowPodz({ contenu, onFermer }: { contenu: ContenuPodz | null; onFermer: () => void }) {
  const { t, i18n } = useTranslation();
  if (!contenu) return null;
  const titre = contenu.titre ?? t("labelsPage.podzSansTitre");
  const vues = contenu.vues === null ? t("labelsPage.podzPasMesure") : t("labelsPage.podzVues", { vues: abrege(contenu.vues, i18n.language), count: contenu.posts });
  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogPopup className="max-w-5xl" data-testid="slideshow-podz">
        <DialogHeader>
          <DialogTitle>{titre}</DialogTitle>
          <DialogDescription>{t("labelsPage.podzSlideshowDetail", { count: contenu.slides.length, vues })}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {contenu.slides.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noreferrer" className="block aspect-[9/16] w-56 shrink-0 overflow-hidden rounded-lg bg-muted">
                <img src={url} alt={t("labelsPage.podzSlide", { n: i + 1, total: contenu.slides.length })} loading="lazy" className="size-full object-cover" />
              </a>
            ))}
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

export function ReferencesLabel({ labelId }: { labelId: string }) {
  const { t, i18n } = useTranslation();
  const donnees = useQuery({ queryKey: ["bible", "sources"], queryFn: lireSources, staleTime: 5 * 60_000 });
  const cartes = useQuery({ queryKey: ["bible", "cartes"], queryFn: lireCartes, staleTime: 5 * 60_000 });
  const sources = React.useMemo(() => sourcesDuLabel(donnees.data?.sources ?? [], labelId), [donnees.data, labelId]);
  const da = cartes.data?.find((c) => c.label_id === labelId)?.description_da ?? null;
  const miniatures = miniaturesDA(sources);
  // Sans source : le contenu du podz du label, s'il en a un. Lecture à part, tolérante (un échec laisse l'ancien vide).
  const sansSource = donnees.isSuccess && sources.length === 0;
  // 7/12 (Max) : un compte modèle ajouté depuis la Bible n'apparaissait pas ici (cache de 5 min, jamais vidé par la
  // Bible). La clé est sous « pods », que la Bible et la page Podz vident à chaque changement, et la liste est relue
  // à chaque ouverture.
  const podz = useQuery({ queryKey: ["pods", "label-apercu", labelId], queryFn: () => lireApercuPodz(labelId), enabled: sansSource, staleTime: 0 });
  const apercu = sansSource ? podz.data : undefined;
  const duPodz = Boolean(apercu && apercu.podz.length > 0);
  const modeles = [...new Set((apercu?.podz ?? []).flatMap((p) => p.modeles))];
  const [ouvert, setOuvert] = React.useState<ContenuPodz | null>(null);

  if (donnees.isError) return <p className="text-xs text-destructive">{(donnees.error as Error).message}</p>;
  if (donnees.isPending) return <p className="text-xs text-muted-foreground">{t("common.loading")}</p>;

  return (
    <div className="space-y-3" data-testid="references-label">
      <div className="space-y-1.5" data-testid="apercu-da">
        {da && <p className="max-w-3xl text-xs text-muted-foreground">{da}</p>}
        {miniatures.length > 0 ? (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {miniatures.map((m, i) => {
              const image = <img src={m.url} alt={t("labelsPage.daMiniature", { handle: m.handle })} loading="lazy" className="size-full object-cover" />;
              const classe = "block aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-md bg-muted";
              return m.post ? (
                <a key={i} href={m.post} target="_blank" rel="noreferrer" className={classe}>{image}</a>
              ) : (
                <span key={i} className={classe}>{image}</span>
              );
            })}
          </div>
        ) : apercu && apercu.contenus.length > 0 ? (
          <div className="flex gap-1.5 overflow-x-auto pb-1" data-testid="apercu-podz">
            {apercu.contenus.map((c) => {
              const titre = c.titre ?? t("labelsPage.podzSansTitre");
              const vues = c.vues === null ? t("labelsPage.podzPasMesure") : t("labelsPage.podzVues", { vues: abrege(c.vues, i18n.language), count: c.posts });
              return (
                <button
                  key={c.id}
                  type="button"
                  title={`${titre} · ${vues}`}
                  aria-label={t("labelsPage.podzOuvrir", { titre })}
                  onClick={() => setOuvert(c)}
                  className="block aspect-[9/16] w-14 shrink-0 cursor-pointer overflow-hidden rounded-md bg-muted outline-none transition hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <img src={c.url} alt={t("labelsPage.podzMiniature", { titre })} loading="lazy" className="size-full object-cover" />
                </button>
              );
            })}
            <SlideshowPodz contenu={ouvert} onFermer={() => setOuvert(null)} />
          </div>
        ) : duPodz ? (
          <p className="text-xs text-muted-foreground">{t("labelsPage.podzAucunContenu")}</p>
        ) : (
          !da && <p className="text-xs text-muted-foreground">{t("labelsPage.daAucune")}</p>
        )}
      </div>
      {duPodz ? (
        <div className="space-y-1" data-testid="references-podz">
          <p className="text-[11px] font-medium text-muted-foreground">
            {t("labelsPage.podzTitre", { noms: apercu!.podz.map((p) => p.nom).join(", ") })}
            {apercu!.contenus.length > 0 && ` · ${t("labelsPage.podzPlusVus", { count: apercu!.contenus.length })}`}
          </p>
          {modeles.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("labelsPage.podzSansModele")}</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {modeles.map((h) => (
                <li key={h}>
                  <a
                    href={`https://www.tiktok.com/@${h}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2 py-0.5 text-xs hover:border-foreground/40"
                  >
                    @{h}
                    <span className="text-[10px] text-muted-foreground">{t("labelsPage.podzModele")}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
      <div className="space-y-1">
        <p className="text-[11px] font-medium text-muted-foreground">{t("labelsPage.referencesTitre", { count: sources.length })}</p>
        {sources.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("labelsPage.referencesAucune")}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {sources.map((s) => (
              <li key={s.id}>
                <a
                  href={`https://www.tiktok.com/@${s.handle}`}
                  target="_blank"
                  rel="noreferrer"
                  title={libelleEtape(s.etape)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border bg-background px-2 py-0.5 text-xs hover:border-foreground/40",
                    !s.actif && "opacity-60",
                  )}
                >
                  @{s.handle}
                  <span className="text-[10px] text-muted-foreground">{libelleEtape(s.etape)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      )}
    </div>
  );
}
