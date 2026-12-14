/**
 * 14/12 (Max) : « mettre le TikTok dans l'OS directement, pour éviter d'ouvrir TikTok puis faire le captcha ». Un clic
 * sur un post d'une proposition le lit ici, dans le lecteur officiel de TikTok (le même que les pages de relecture, qui
 * lit nos slideshows) : ni appli, ni connexion, ni captcha. La page tiktok.com elle-même ne se met pas dans une autre
 * page : TikTok l'interdit. Un seul lecteur à la fois (TikTok bloque un visiteur qui en monte une quinzaine d'un coup).
 * La décision se prend sans fermer : les boutons du pied sont ceux de la carte.
 */
import * as React from "react";
import { ExternalLink, ImageOff } from "lucide-react";

import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { vuesCourtes } from "@/features/moteur/candidatsSources";
import { TikTokEmbed } from "@/features/reviews/TikTokEmbed";
import { cn } from "@/lib/utils";

import type { Proposition } from "./propositions";

export function DialogueTiktok({ p, indexInitial, chiffres, onFermer, pied }: {
  p: Proposition;
  /** Le post cliqué sur la carte. */
  indexInitial: number;
  /** La ligne de chiffres de la carte. */
  chiffres?: string;
  onFermer: () => void;
  /** Les décisions de la carte (À importer, Plus tard, Refuser…). */
  pied?: React.ReactNode;
}) {
  const posts = p.exemples;
  const [index, setIndex] = React.useState(Math.min(Math.max(indexInitial, 0), Math.max(posts.length - 1, 0)));
  const post = posts[index];
  const titre = post ? `Post ${index + 1}${post.vues != null ? ` · ${vuesCourtes(post.vues)} vues` : ""}` : "Post";

  return (
    <Dialog open onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-3xl" data-testid={`tiktok-${p.handle}`}>
        <DialogHeader>
          <DialogTitle className="text-base">@{p.handle} sur TikTok</DialogTitle>
          <DialogDescription>Le lecteur officiel de TikTok, sans ouvrir l'appli ni passer de captcha.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="pb-5">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
            <div className="flex h-[min(720px,70vh)] flex-col">
              {post ? (
                <TikTokEmbed
                  key={post.url}
                  url={post.url}
                  titre={titre}
                  videLabel="Pas de lien vers ce post."
                  chargementLabel="Chargement du lecteur…"
                  pleineHauteur
                />
              ) : (
                <p className="text-sm text-stone-500">Aucun post d'exemple pour ce compte.</p>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              {posts.length > 1 && (
                <ul className="space-y-1.5" aria-label="Ses posts">
                  {posts.map((e, i) => (
                    <li key={e.url}>
                      <button
                        type="button"
                        aria-pressed={i === index}
                        onClick={() => setIndex(i)}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-lg border p-1.5 text-left transition",
                          i === index ? "border-stone-900 bg-stone-50 dark:border-white dark:bg-stone-800" : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800",
                        )}
                      >
                        {e.miniature ? (
                          <img src={e.miniature} alt="" loading="lazy" className="aspect-[9/16] w-10 shrink-0 rounded object-cover" />
                        ) : (
                          <span className="flex aspect-[9/16] w-10 shrink-0 items-center justify-center rounded bg-stone-100 text-stone-400 dark:bg-stone-800">
                            <ImageOff className="size-3" aria-hidden />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                            Post {i + 1}{e.vues != null && <> · {vuesCourtes(e.vues)} vues</>}
                          </span>
                          {e.accroche && <span className="line-clamp-2 text-[11px] leading-snug text-stone-600 dark:text-stone-300">{e.accroche}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {chiffres && <p className="text-[11px] leading-snug tabular-nums text-stone-600 dark:text-stone-300">{chiffres}</p>}
              {pied && <div className="flex flex-wrap gap-1">{pied}</div>}
              <a
                href={`https://www.tiktok.com/@${p.handle}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-stone-500 underline-offset-2 hover:underline"
              >
                <ExternalLink className="size-3" aria-hidden />
                Le compte sur tiktok.com
              </a>
            </div>
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
