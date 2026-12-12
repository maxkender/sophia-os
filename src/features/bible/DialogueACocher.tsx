/**
 * 10/12 (Max) : « À cocher ». Les posts importés d'un label dont la slide de fin est allumée attendent ici avant le
 * pipeline. 1079 : on décide par compte. Pour chaque compte, 3 posts d'exemple (leurs slides, la dernière encadrée) :
 * on choisit pour les 3 ; si c'est le même choix, un bouton l'applique à tous les posts à cocher du compte et en fait
 * sa règle (ses prochains posts se cochent seuls). Si les 3 diffèrent, tous les posts du compte s'affichent et on
 * choisit post par post, puis on valide d'un coup. Les règles se retirent en bas. Voir `finApp.ts`.
 * 1080 : la vision propose la fin de chaque post ; sa proposition est pré-sélectionnée (et sa raison écrite sous le
 * post), un clic la change. « Voir les N posts » montre tout le compte ; « Valider les N posts choisis » coche
 * chacun selon son choix.
 * 1084 : un 5e choix, « Remplacer la slide pub », et le type de photo qui remplace les images d'appli du compte.
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { nomLangue } from "@/features/moteur/langues";
import { cn } from "@/lib/utils";

import {
  CHOIX_FIN, type ChoixFin, choixEffectifs, choixPourPost, CLE_A_COCHER, CLE_REGLES_FIN, cocherCompte, cocherLot,
  type CompteACocher, exemplesDuCompte, grouperParCompte, libelleChoix, libellePhoto, lireACocher, lireReglesFin,
  oublierRegleFin, type PostACocher, remplacementPossible, resumeVision, type TypePhoto, TYPES_PHOTO, verdictExemples,
} from "./finApp";
import { vuesCourtes } from "./moodboard";

/** Une seule grille : tous les posts à cocher (la base en rend 300 au plus). */
const LIMITE = 300;

const STYLE_CHOISI: Record<ChoixFin, string> = {
  remplacer: "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900",
  remplacer_pub: "border-amber-600 bg-amber-600 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-stone-900",
  ajouter: "border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-stone-900",
  rien: "border-stone-500 bg-stone-500 text-white",
  ecarter: "border-rose-600 bg-rose-600 text-white",
};

export function DialogueACocher({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const qc = useQueryClient();
  const liste = useQuery({ queryKey: [...CLE_A_COCHER, "tout"], queryFn: () => lireACocher(LIMITE), enabled: ouvert });
  const regles = useQuery({ queryKey: CLE_REGLES_FIN, queryFn: lireReglesFin, enabled: ouvert, retry: false });
  /** Ce qui a été coché pendant cette visite (une ligne par compte ou par lot). */
  const [journal, setJournal] = React.useState<{ ok: boolean; texte: string }[]>([]);

  React.useEffect(() => {
    if (!ouvert) setJournal([]);
  }, [ouvert]);

  const relire = React.useCallback(async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: CLE_A_COCHER }),
      qc.invalidateQueries({ queryKey: CLE_REGLES_FIN }),
    ]);
  }, [qc]);

  const noter = React.useCallback((ok: boolean, texte: string) => {
    setJournal((j) => [...j, { ok, texte }]);
    void relire();
  }, [relire]);

  const comptes = grouperParCompte(liste.data?.contenus ?? []);
  const total = liste.data?.total ?? 0;
  const montres = liste.data?.contenus.length ?? 0;

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-5xl">
        <DialogHeader>
          <DialogTitle className="text-base">À cocher {total > 0 && <span className="ml-1 tabular-nums text-stone-400">{total}</span>}</DialogTitle>
          <DialogDescription>
            Compte par compte : choisis la fin de 3 de ses posts. Si les 3 choix sont les mêmes, il vaut pour tous les posts
            du compte, et pour ceux qui arriveront. Le choix vaut pour tous les comptes posteurs et toutes les langues.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-5 pb-5">
          {journal.length > 0 && (
            <ul role="status" className="space-y-1 text-sm">
              {journal.map((l, i) => (
                <li key={i} className={l.ok ? "text-teal-700 dark:text-teal-400" : "text-rose-600"}>{l.texte}</li>
              ))}
            </ul>
          )}

          {liste.isLoading ? (
            <p className="text-sm text-stone-500">Chargement…</p>
          ) : liste.isError ? (
            <p className="text-sm text-rose-600">{(liste.error as Error).message}</p>
          ) : comptes.length === 0 ? (
            <p className="text-sm text-stone-500">Rien à cocher.</p>
          ) : (
            comptes.map((c) => <CarteCompte key={c.cle} compte={c} onFait={noter} />)
          )}
          {total > montres && (
            <p className="text-xs text-stone-500">Les {montres} plus anciens sont montrés ; les autres viendront ensuite.</p>
          )}

          {(regles.data ?? []).length > 0 && (
            <section className="space-y-2 border-t border-stone-200 pt-4 dark:border-stone-800">
              <h3 className="text-sm font-medium">Règles des comptes</h3>
              <ul className="space-y-1">
                {regles.data!.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 text-sm">
                    <span>
                      @{r.handle_tiktok ?? "?"} → <span className="font-medium">{libelleChoix(r.fin_app_choix)}</span>
                      {r.fin_app_photo && r.fin_app_photo !== "label" && (
                        <span className="text-stone-500"> · photos : {libellePhoto(r.fin_app_photo).toLowerCase()}</span>
                      )}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      title="Les prochains posts de ce compte redeviennent à cocher. Ceux déjà cochés ne bougent pas."
                      onClick={async () => {
                        try {
                          await oublierRegleFin(r.id);
                          noter(true, `@${r.handle_tiktok ?? "?"} : règle retirée, ses prochains posts seront à cocher.`);
                        } catch (e) {
                          noter(false, (e as Error).message);
                        }
                      }}
                    >
                      Oublier
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

function CarteCompte({ compte, onFait }: { compte: CompteACocher; onFait: (ok: boolean, texte: string) => void }) {
  const exemples = React.useMemo(() => exemplesDuCompte(compte.posts), [compte.posts]);
  /** Les clics de Max ; sans clic, le choix d'un post est celui de la vision. */
  const [choix, setChoix] = React.useState<Record<string, ChoixFin>>({});
  const [tout, setTout] = React.useState(false);
  const [occupe, setOccupe] = React.useState(false);
  /** 1084 : le type de photo qui remplace les images d'appli, posé avec la règle du compte. */
  const [photo, setPhoto] = React.useState<TypePhoto>(compte.photo ?? "label");
  const effectifs = choixEffectifs(compte.posts, choix);
  const verdict = verdictExemples(exemples, effectifs);
  const nom = compte.handle ? `@${compte.handle}` : "Sans compte";
  const n = compte.posts.length;
  const choisir = (id: string, c: ChoixFin) => setChoix((x) => ({ ...x, [id]: c }));
  const vision = resumeVision(compte.posts);
  const sansVision = compte.posts.filter((p) => !p.suggestion).length;

  // Les exemples diffèrent, ou Max veut tout voir : tous les posts du compte, chacun son choix.
  const parPost = verdict.etat === "partage" || tout;
  const autres = parPost ? compte.posts.filter((p) => !exemples.includes(p)) : [];
  const choisis = compte.posts.filter((p) => effectifs[p.id]);
  // Le même choix sur les exemples, mais d'autres posts du compte en ont un autre (la vision, ou un clic).
  const divergents = verdict.etat === "unanime" ? choisis.filter((p) => effectifs[p.id] !== verdict.choix).length : 0;

  const appliquer = async (c: ChoixFin) => {
    setOccupe(true);
    try {
      const r = compte.compte_id
        ? await cocherCompte(compte.compte_id, c, photo)
        : await cocherLot(compte.posts.map((p) => ({ id: p.id, choix: choixPourPost(p, c) })));
      const repli = r.replis ? ` (${r.replis} trop courts : slide ajoutée)` : "";
      const echec = r.echecs ? `, ${r.echecs} en échec` : "";
      const suite = compte.compte_id ? " Ses prochains posts aussi." : "";
      onFait(r.echecs === 0, `${nom} : ${r.faits} posts cochés « ${libelleChoix(c)} »${repli}${echec}.${suite}`);
    } catch (e) {
      onFait(false, `${nom} : ${(e as Error).message}`);
    } finally {
      setOccupe(false);
    }
  };

  const validerChoisis = async () => {
    setOccupe(true);
    try {
      const r = await cocherLot(choisis.map((p) => ({ id: p.id, choix: choixPourPost(p, effectifs[p.id]!) })));
      const echec = r.echecs ? `, ${r.echecs} en échec` : "";
      onFait(r.echecs === 0, `${nom} : ${r.faits} posts cochés, chacun son choix${echec}.`);
      setChoix({});
    } catch (e) {
      onFait(false, `${nom} : ${(e as Error).message}`);
    } finally {
      setOccupe(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-stone-200 p-4 dark:border-stone-800" aria-label={`Compte ${nom}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-medium">
          {nom} <span className="font-normal tabular-nums text-stone-500">· {n} post{n > 1 ? "s" : ""} à cocher</span>
        </h3>
        {compte.regle && (
          <span className="text-xs text-stone-500">
            Règle « {libelleChoix(compte.regle)} »{compte.photo && compte.photo !== "label" ? `, photos : ${libellePhoto(compte.photo).toLowerCase()}` : ""} : appliquée dans la minute.
          </span>
        )}
      </header>

      <p className="text-xs text-stone-500">
        {vision.length > 0 && (
          <span className="font-medium text-stone-700 dark:text-stone-200">
            Vision : {vision.map((v) => `${v.nombre} ${libelleChoix(v.choix)}`).join(" · ")}
            {sansVision > 0 ? ` · ${sansVision} pas encore vus` : ""}.{" "}
          </span>
        )}
        {verdict.etat === "partage"
          ? "Les exemples ne vont pas dans le même sens : vérifie post par post."
          : parPost
            ? "Tous les posts du compte."
            : exemples.length < 3
              ? `Choisis pour ${exemples.length > 1 ? `ses ${exemples.length} posts` : "son post"}.`
              : "3 exemples de ce compte."}
      </p>

      <div className="space-y-3">
        {[...exemples, ...autres].map((p) => (
          <LignePost key={p.id} post={p} choix={effectifs[p.id] ?? null} onChoisir={(c) => choisir(p.id, c)} occupe={occupe} />
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-3">
        {compte.compte_id && (
          <label className="mr-auto flex items-center gap-2 text-xs text-stone-500" title="Remplace l'image des slides qui montrent une appli (et des slides promo).">
            Photos de remplacement
            <select
              value={photo}
              disabled={occupe}
              onChange={(e) => setPhoto(e.target.value as TypePhoto)}
              className="h-8 rounded-lg border border-stone-300 bg-white px-2 text-xs text-stone-800 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
            >
              {TYPES_PHOTO.map((t) => <option key={t.cle} value={t.cle}>{t.libelle}</option>)}
            </select>
          </label>
        )}
        {verdict.etat === "incomplet" && (
          <span className="text-xs text-stone-500">Encore {verdict.restants} à choisir.</span>
        )}
        {divergents > 0 && (
          <span className="text-xs text-amber-700 dark:text-amber-400">
            {divergents} autre{divergents > 1 ? "s" : ""} post{divergents > 1 ? "s" : ""} du compte : un autre choix.
          </span>
        )}
        {n > exemples.length && verdict.etat !== "partage" && (
          <Button variant="outline" disabled={occupe} onClick={() => setTout((t) => !t)}>
            {tout ? "Masquer les autres posts" : `Voir les ${n} posts`}
          </Button>
        )}
        {verdict.etat === "unanime" && (
          <Button variant={divergents > 0 || parPost ? "outline" : "default"} disabled={occupe} onClick={() => void appliquer(verdict.choix)}>
            Appliquer « {libelleChoix(verdict.choix)} » {n > 1 ? `aux ${n} posts` : "au post"} de {nom}
          </Button>
        )}
        {(parPost || divergents > 0) && (
          <Button disabled={occupe || choisis.length === 0} onClick={() => void validerChoisis()}>
            Valider les {choisis.length} posts choisis
          </Button>
        )}
      </footer>
    </section>
  );
}

function LignePost({ post, choix, onChoisir, occupe }: {
  post: PostACocher;
  choix: ChoixFin | null;
  onChoisir: (c: ChoixFin) => void;
  occupe: boolean;
}) {
  const vues = vuesCourtes(post.vues_source);
  const details = [
    post.langue_source ? nomLangue(post.langue_source) : null, vues ? `${vues} vues` : null, `${post.slides.length} slides`,
  ].filter(Boolean).join(" · ");
  const derniere = post.slides[post.slides.length - 1]?.position;
  return (
    <div className="space-y-2" data-testid="post-a-cocher">
      <div className="flex items-center justify-between gap-3 text-xs">
        <p className="min-w-0 truncate text-stone-600 dark:text-stone-300">
          {post.titre ?? "Sans légende"} <span className="text-stone-400">· {details}</span>
        </p>
        {post.source_url && (
          <a href={post.source_url} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-stone-500 hover:text-stone-900 hover:underline">
            TikTok <ExternalLink className="size-3" />
          </a>
        )}
      </div>
      <div className="flex items-end gap-1.5 overflow-x-auto pb-1">
        {post.slides.map((s) => {
          const estDerniere = s.position === derniere;
          return (
            <figure key={s.position} className={cn("relative shrink-0", estDerniere ? "w-32" : "w-20")}>
              <Image
                url={s.url}
                alt={estDerniere ? `Dernière slide (${s.position})` : `Slide ${s.position}`}
                className={cn("aspect-[9/16] w-full rounded-lg", estDerniere && "ring-2 ring-amber-400")}
              />
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] font-medium text-white">{s.position}</span>
            </figure>
          );
        })}
      </div>
      {post.suggestion && (
        <p className="text-xs text-stone-500">
          <span className="font-medium">Vision : {libelleChoix(post.suggestion)}</span>
          {post.suggestion_raison ? ` — ${post.suggestion_raison}` : ""}
          {choix && choix !== post.suggestion ? " (tu as changé)" : ""}
        </p>
      )}
      <div className="grid gap-1.5 sm:grid-cols-5" role="group" aria-label="Slide de fin">
        {CHOIX_FIN.map((c) => {
          const impossible = c.cle === "remplacer" && !remplacementPossible(post.slides.length);
          const choisi = choix === c.cle;
          return (
            <button
              key={c.cle}
              type="button"
              aria-pressed={choisi}
              disabled={occupe || impossible}
              title={impossible ? "Trop peu de slides pour en retirer une." : c.aide}
              onClick={() => onChoisir(c.cle)}
              className={cn(
                "h-9 rounded-lg border px-3 text-sm font-medium transition disabled:opacity-40",
                choisi ? STYLE_CHOISI[c.cle] : "border-stone-300 bg-white text-stone-800 hover:border-stone-500 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100",
              )}
            >
              {c.libelle}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Image({ url, alt, className }: { url: string | null; alt: string; className?: string }) {
  if (!url) return <div className={cn("bg-stone-200 dark:bg-stone-800", className)} aria-label={alt} />;
  return <img src={url} alt={alt} loading="lazy" className={cn("bg-stone-100 object-cover dark:bg-stone-800", className)} />;
}
