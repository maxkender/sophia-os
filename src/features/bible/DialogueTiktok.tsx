/**
 * 14/12 (Max) : « mettre le TikTok dans l'OS directement, pour éviter d'ouvrir TikTok puis faire le captcha ». Un clic
 * sur un post d'une proposition le lit ici, dans le lecteur officiel de TikTok (le même que les pages de relecture, qui
 * lit nos slideshows) : ni appli, ni connexion, ni captcha. La page tiktok.com elle-même ne se met pas dans une autre
 * page : TikTok l'interdit. Un seul lecteur à la fois (TikTok bloque un visiteur qui en monte une quinzaine d'un coup).
 * La décision se prend sans fermer : les boutons du pied sont ceux de la carte.
 * 14/12 (Max, « essaye ») : « Le profil » montre le module profil de TikTok (l'en-tête du compte et ses dernières
 * vidéos), à l'adresse que son embed.js charge, sans le script de TikTok dans l'OS. Pas pu être essayé d'ici
 * (TikTok fermé depuis l'environnement de dev) : vérifié en ligne.
 */
import * as React from "react";
import { ExternalLink, ImageOff } from "lucide-react";

import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { vuesCourtes } from "@/features/moteur/candidatsSources";
import { TikTokEmbed } from "@/features/reviews/TikTokEmbed";
import { cn } from "@/lib/utils";

import type { Proposition } from "./propositions";

/** Le module profil de TikTok pour un compte (en-tête et dernières vidéos). */
const urlProfilTiktok = (handle: string) => `https://www.tiktok.com/embed/@${encodeURIComponent(handle.replace(/^@/, ""))}`;

export function DialogueTiktok({ p, indexInitial, chiffres, onFermer, pied }: {
  p: Proposition;
  /** Le post cliqué sur la carte, ou « profil ». */
  indexInitial: number | "profil";
  /** La ligne de chiffres de la carte. */
  chiffres?: string;
  onFermer: () => void;
  /** Les décisions de la carte (À importer, Plus tard, Refuser…). */
  pied?: React.ReactNode;
}) {
  const posts = p.exemples;
  const [vue, setVue] = React.useState<number | "profil">(
    indexInitial === "profil" || posts.length === 0 ? "profil" : Math.min(Math.max(indexInitial, 0), posts.length - 1),
  );
  const index = vue === "profil" ? -1 : vue;
  const post = vue === "profil" ? undefined : posts[vue];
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
              {vue === "profil" ? (
                <div className="flex min-h-0 flex-1 flex-col gap-2">
                  <p className="text-sm font-medium">Le profil</p>
                  <iframe
                    key="profil"
                    title={`Profil de @${p.handle} sur TikTok`}
                    src={urlProfilTiktok(p.handle)}
                    className="mx-auto min-h-0 w-full max-w-[480px] flex-1 rounded-xl border bg-muted"
                    allow="encrypted-media; fullscreen; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : post ? (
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
              <ul className="space-y-1.5" aria-label="Le profil et ses posts">
                <li>
                  <button
                    type="button"
                    aria-pressed={vue === "profil"}
                    onClick={() => setVue("profil")}
                    className={cn(
                      "w-full rounded-lg border p-1.5 text-left text-xs font-semibold transition",
                      vue === "profil" ? "border-stone-900 bg-stone-50 dark:border-white dark:bg-stone-800" : "border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800",
                    )}
                  >
                    Le profil
                    <span className="block text-[11px] font-normal text-stone-500">l'en-tête du compte et ses dernières vidéos</span>
                  </button>
                </li>
                {posts.map((e, i) => (
                  <li key={e.url}>
                    <button
                      type="button"
                      aria-pressed={i === index}
                      onClick={() => setVue(i)}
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
