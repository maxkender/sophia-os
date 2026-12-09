/**
 * 08/12 (Max, veille 2b) : la section « Twitter » de l'onglet « Propositions ». Les tweets utiles trouvés par les
 * éclaireurs (1019) : en gros, ce que le tweet apprend ; dessous, pourquoi il compte, le tweet, ses images, ses liens
 * et les comptes TikTok cités. « Garder » le marque, « Écarter » le sort de la liste.
 */
import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Heart, X } from "lucide-react";

import { vuesCourtes } from "@/features/moteur/candidatsSources";
import { cn } from "@/lib/utils";

import { dateTweet, deciderTweet, lienCourt, type TweetVeille } from "./tweets";

export const CLE_TWEETS = ["eclaireurs", "tweets"] as const;

const BOUTON = "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition disabled:opacity-50";

function Images({ images, auteur }: { images: string[]; auteur: string }) {
  const [cassees, setCassees] = React.useState<Set<string>>(() => new Set());
  const visibles = images.filter((u) => !cassees.has(u));
  if (visibles.length === 0) return null;
  return (
    <div className="grid grid-cols-3 gap-1" data-testid="images-tweet">
      {visibles.slice(0, 6).map((u, i) => (
        <a key={u} href={u} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-md bg-stone-100 dark:bg-stone-800">
          <img
            src={u}
            alt={`Image ${i + 1} du tweet de @${auteur}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setCassees((s) => new Set(s).add(u))}
            className="size-full object-cover"
          />
        </a>
      ))}
    </div>
  );
}

function CarteTweet({ t, occupe, onDecider }: { t: TweetVeille; occupe: boolean; onDecider: (statut: "garde" | "ecarte") => void }) {
  const [deplie, setDeplie] = React.useState(false);
  const date = dateTweet(t);
  const long = t.texte.length > 180;
  return (
    <article
      className={cn("flex w-[340px] shrink-0 flex-col gap-2 rounded-xl border border-stone-200/80 bg-white p-3 dark:border-stone-800 dark:bg-stone-900", occupe && "opacity-60")}
      data-tweet={t.id}
    >
      <div className="flex items-baseline justify-between gap-2">
        <a href={t.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-[13px] font-semibold text-stone-900 hover:underline dark:text-stone-100" title={t.url}>
          @{t.auteur}
        </a>
        <span className="flex shrink-0 items-baseline gap-2 text-[11px] tabular-nums text-stone-500">
          {date && <span>{date}</span>}
          {t.likes != null && <span className="inline-flex items-center gap-0.5" title={`${t.likes} likes`}><Heart className="size-3 self-center" aria-hidden />{vuesCourtes(t.likes)}</span>}
        </span>
      </div>
      {t.statut === "garde" && (
        <span className="w-fit rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200">gardé</span>
      )}

      {t.technique && <p className="text-sm font-semibold leading-snug text-stone-900 dark:text-white" data-testid="technique">{t.technique}</p>}
      {t.pourquoi && <p className="text-[11px] leading-snug text-stone-600 dark:text-stone-300">{t.pourquoi}</p>}

      {t.texte && (
        <div className="rounded-md bg-stone-50 px-2 py-1.5 dark:bg-stone-950/50">
          <p className={cn("whitespace-pre-line text-[11px] leading-snug text-stone-500", !deplie && "line-clamp-3")}>{t.texte}</p>
          {long && (
            <button type="button" className="mt-0.5 text-[11px] text-stone-500 underline-offset-2 hover:underline" onClick={() => setDeplie((d) => !d)}>
              {deplie ? "Replier" : "Lire le tweet"}
            </button>
          )}
        </div>
      )}

      <Images images={t.images} auteur={t.auteur} />

      {t.liens.length > 0 && (
        <ul className="space-y-0.5">
          {t.liens.map((l) => (
            <li key={l} className="truncate text-[11px]">
              <a href={l} target="_blank" rel="noreferrer" className="text-sky-700 underline-offset-2 hover:underline dark:text-sky-400" title={l}>{lienCourt(l)}</a>
            </li>
          ))}
        </ul>
      )}

      {t.pseudos.length > 0 && (
        <div className="flex flex-wrap gap-1" aria-label="Comptes TikTok cités">
          {t.pseudos.map((p) => (
            <a key={p} href={`https://www.tiktok.com/@${p}`} target="_blank" rel="noreferrer"
              className="rounded-full bg-stone-100 px-1.5 py-px text-[10px] font-medium text-stone-700 ring-1 ring-stone-200 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-200 dark:ring-stone-700">
              @{p}
            </a>
          ))}
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-1 pt-1">
        {t.statut !== "garde" && (
          <button type="button" disabled={occupe} onClick={() => onDecider("garde")}
            className={cn(BOUTON, "border-stone-900 bg-stone-900 text-white hover:bg-stone-800 dark:border-white dark:bg-white dark:text-stone-900")}>
            <Check className="size-3.5" aria-hidden />Garder
          </button>
        )}
        <button type="button" disabled={occupe} onClick={() => onDecider("ecarte")}
          className={cn(BOUTON, "border-stone-200 bg-white text-red-600 hover:border-red-300 hover:bg-red-50 dark:border-stone-700 dark:bg-stone-900")}>
          <X className="size-3.5" aria-hidden />Écarter
        </button>
      </div>
    </article>
  );
}

export function SectionTweets({ tweets, chargement, erreur }: { tweets: TweetVeille[] | undefined; chargement: boolean; erreur: Error | null }) {
  const qc = useQueryClient();
  const [occupes, setOccupes] = React.useState<Set<string>>(() => new Set());
  const decider = useMutation({
    mutationFn: ({ id, statut }: { id: string; statut: "garde" | "ecarte" }) => deciderTweet(id, statut),
    onMutate: ({ id }) => setOccupes((s) => new Set(s).add(id)),
    onSettled: async (_r, _e, { id }) => {
      await qc.invalidateQueries({ queryKey: CLE_TWEETS });
      setOccupes((s) => { const n = new Set(s); n.delete(id); return n; });
    },
  });
  const liste = tweets ?? [];
  const gardes = liste.filter((t) => t.statut === "garde").length;

  return (
    <section className="space-y-3" data-testid="section-twitter">
      <h2 className="flex items-baseline gap-2.5">
        <span className="text-base font-semibold tracking-tight text-stone-900 dark:text-white">Twitter</span>
        <span className="text-xs tabular-nums text-stone-400" data-testid="compte-tweets">
          · {liste.length} tweet{liste.length > 1 ? "s" : ""}{gardes > 0 ? `, dont ${gardes} gardé${gardes > 1 ? "s" : ""}` : ""}
        </span>
      </h2>
      <p className="text-[11px] leading-snug text-stone-500">Ce que les éclaireurs trouvent sur X : techniques de slideshows, croissance d'applis, comptes cités.</p>
      {chargement && <p className="text-sm text-stone-500">Chargement…</p>}
      {erreur && <p className="text-sm text-destructive">Les tweets n'ont pas pu être lus : {erreur.message}</p>}
      {decider.error && <p className="text-sm text-destructive" role="alert">{(decider.error as Error).message}</p>}
      {tweets && liste.length === 0 && <p className="py-10 text-center text-sm text-stone-500">Aucun tweet pour l'instant.</p>}
      {liste.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {liste.map((t) => (
            <CarteTweet key={t.id} t={t} occupe={occupes.has(t.id)} onDecider={(statut) => decider.mutate({ id: t.id, statut })} />
          ))}
        </div>
      )}
    </section>
  );
}
