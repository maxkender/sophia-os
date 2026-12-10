/**
 * 10/12 (Max) : « À cocher ». Les posts importés d'un label dont la slide de fin est allumée attendent ici, un par un,
 * avant le pipeline : on regarde leurs slides (la dernière en grand) et on choisit, au clic ou au clavier
 * (R, A, N, X) : remplacer la dernière slide par la slide de fin de l'application, l'ajouter à la fin, rien, ou ne
 * pas importer. « Annuler » (Z) défait le dernier choix tant que le pipeline ne l'a pas pris. Voir `finApp.ts`.
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { nomLangue } from "@/features/moteur/langues";
import { cn } from "@/lib/utils";

import {
  CHOIX_FIN, type ChoixFin, choixDeTouche, CLE_A_COCHER, cocherFin, decocherFin, lireACocher, type PostACocher, postsRestants,
  remplacementPossible,
} from "./finApp";
import { vuesCourtes } from "./moodboard";

const STYLE_CHOIX: Record<ChoixFin, string> = {
  remplacer: "border-stone-900 bg-stone-900 text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900",
  ajouter: "border-stone-300 bg-white text-stone-900 hover:border-stone-500 dark:border-stone-600 dark:bg-stone-900 dark:text-white",
  rien: "border-stone-300 bg-white text-stone-700 hover:border-stone-500 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-200",
  ecarter: "border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-400 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300",
};

export function DialogueACocher({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const qc = useQueryClient();
  const liste = useQuery({ queryKey: CLE_A_COCHER, queryFn: () => lireACocher(), enabled: ouvert });
  /** Les posts cochés pendant cette visite, dans l'ordre (le dernier se défait). */
  const [faits, setFaits] = React.useState<{ id: string; choix: ChoixFin; handle: string | null }[]>([]);
  const [occupe, setOccupe] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; texte: string } | null>(null);

  React.useEffect(() => {
    if (!ouvert) { setFaits([]); setMessage(null); }
  }, [ouvert]);

  const idsFaits = React.useMemo(() => new Set(faits.map((f) => f.id)), [faits]);
  const restants = postsRestants(liste.data?.contenus ?? [], idsFaits);
  const post = restants[0] ?? null;
  // Le total vient de la dernière lecture : on retire les posts cochés depuis (encore dans la liste lue).
  const reste = Math.max(0, (liste.data?.total ?? 0) - (liste.data?.contenus ?? []).filter((p) => idsFaits.has(p.id)).length);

  const relire = () => qc.invalidateQueries({ queryKey: CLE_A_COCHER });

  const choisir = React.useCallback(async (choix: ChoixFin) => {
    if (!post || occupe) return;
    if (choix === "remplacer" && !remplacementPossible(post.slides.length)) {
      setMessage({ ok: false, texte: "Trop peu de slides pour en retirer une : ajoute la slide de fin, ou rien." });
      return;
    }
    setOccupe(true);
    setMessage(null);
    try {
      const r = await cocherFin(post.id, choix);
      if (r.ok) {
        setFaits((f) => [...f, { id: post.id, choix, handle: post.handle }]);
      } else {
        setMessage({ ok: false, texte: r.raison === "déjà coché" ? "Ce post était déjà coché (ailleurs) : on passe au suivant." : r.raison });
        if (r.raison === "déjà coché") setFaits((f) => [...f, { id: post.id, choix, handle: post.handle }]);
      }
    } catch (e) {
      setMessage({ ok: false, texte: (e as Error).message });
    } finally {
      setOccupe(false);
      // La liste ne montre que les 40 plus anciens : on la relit à chaque choix (les cochés en sortent).
      void relire();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post, occupe]);

  const annuler = React.useCallback(async () => {
    const dernier = faits[faits.length - 1];
    if (!dernier || occupe) return;
    setOccupe(true);
    setMessage(null);
    try {
      const r = await decocherFin(dernier.id);
      if (r.ok) {
        setFaits((f) => f.slice(0, -1));
        await relire();
        setMessage({ ok: true, texte: `Choix défait : @${dernier.handle ?? "?"} revient à cocher.` });
      } else {
        setMessage({ ok: false, texte: `Impossible de défaire : ${r.raison}.` });
      }
    } catch (e) {
      setMessage({ ok: false, texte: (e as Error).message });
    } finally {
      setOccupe(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faits, occupe]);

  React.useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const cible = e.target as HTMLElement | null;
      if (cible && (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA" || cible.isContentEditable)) return;
      if (e.key.toUpperCase() === "Z") { e.preventDefault(); void annuler(); return; }
      const choix = choixDeTouche(e.key);
      if (choix) { e.preventDefault(); void choisir(choix); }
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert, choisir, annuler]);

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-base">À cocher {reste > 0 && <span className="ml-1 tabular-nums text-stone-400">{reste}</span>}</DialogTitle>
          <DialogDescription>
            La slide de fin de l'application, post par post, avant l'import. Le choix vaut pour tous les comptes et toutes les langues.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-4 pb-5">
          {liste.isLoading ? (
            <p className="text-sm text-stone-500">Chargement…</p>
          ) : liste.isError ? (
            <p className="text-sm text-rose-600">{(liste.error as Error).message}</p>
          ) : !post ? (
            <p className="text-sm text-stone-500">{faits.length ? `Tout est coché (${faits.length} ce coup-ci).` : "Rien à cocher."}</p>
          ) : (
            <VuePost post={post} />
          )}

          {post && (
            <div className="grid gap-2 sm:grid-cols-4" role="group" aria-label="Slide de fin">
              {CHOIX_FIN.map((c) => {
                const impossible = c.cle === "remplacer" && !remplacementPossible(post.slides.length);
                return (
                  <button
                    key={c.cle}
                    type="button"
                    disabled={occupe || impossible}
                    title={impossible ? "Trop peu de slides pour en retirer une." : c.aide}
                    onClick={() => void choisir(c.cle)}
                    className={cn("flex h-11 items-center justify-between gap-2 rounded-xl border px-3 text-sm font-medium transition disabled:opacity-40", STYLE_CHOIX[c.cle])}
                  >
                    {c.libelle}
                    <Kbd className="bg-black/10 text-current dark:bg-white/15">{c.touche}</Kbd>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex min-h-8 items-center justify-between gap-3">
            <p role="status" className={cn("text-sm", message?.ok ? "text-teal-700 dark:text-teal-400" : "text-rose-600")}>{message?.texte}</p>
            {faits.length > 0 && (
              <Button variant="outline" size="sm" disabled={occupe} onClick={() => void annuler()}>
                <Undo2 className="size-4" /> Annuler @{faits[faits.length - 1]!.handle ?? "?"} <Kbd>Z</Kbd>
              </Button>
            )}
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

function VuePost({ post }: { post: PostACocher }) {
  const derniere = post.slides[post.slides.length - 1] ?? null;
  const autres = post.slides.slice(0, -1);
  const vues = vuesCourtes(post.vues_source);
  const details = [
    post.application?.nom, post.labels.join(", "), post.langue_source ? nomLangue(post.langue_source) : null,
    vues ? `${vues} vues` : null, `${post.slides.length} slides`,
  ].filter(Boolean).join(" · ");
  return (
    <div className="space-y-3" data-testid="post-a-cocher">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">@{post.handle ?? "?"} {post.titre && <span className="font-normal text-stone-500">— {post.titre}</span>}</p>
          <p className="text-xs text-stone-500">{details}</p>
        </div>
        {post.source_url && (
          <a href={post.source_url} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs text-stone-500 hover:text-stone-900 hover:underline">
            TikTok <ExternalLink className="size-3" />
          </a>
        )}
      </div>
      <div className="flex gap-4">
        <div className="grid min-w-0 flex-1 grid-cols-4 content-start gap-1.5 sm:grid-cols-5">
          {autres.map((s) => <Miniature key={s.position} slide={s} />)}
        </div>
        {derniere && (
          <figure className="w-56 shrink-0 space-y-1">
            <Image url={derniere.url} alt={`Dernière slide (${derniere.position})`} className="aspect-[9/16] w-full rounded-xl ring-2 ring-amber-400" />
            <figcaption className="text-center text-xs font-medium text-amber-700 dark:text-amber-400">Dernière slide ({derniere.position})</figcaption>
          </figure>
        )}
      </div>
    </div>
  );
}

function Miniature({ slide }: { slide: { position: number; url: string | null } }) {
  return (
    <figure className="relative">
      <Image url={slide.url} alt={`Slide ${slide.position}`} className="aspect-[9/16] w-full rounded-lg" />
      <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] font-medium text-white">{slide.position}</span>
    </figure>
  );
}

function Image({ url, alt, className }: { url: string | null; alt: string; className?: string }) {
  if (!url) return <div className={cn("bg-stone-200 dark:bg-stone-800", className)} aria-label={alt} />;
  return <img src={url} alt={alt} loading="lazy" className={cn("bg-stone-100 object-cover dark:bg-stone-800", className)} />;
}
