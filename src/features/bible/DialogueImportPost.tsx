/**
 * 08/12 (Max) : « Importer un post ». Un post TikTok seul, sa langue, son app, son label et une note ; il est lu dans
 * la minute (slides et texte) et se retrouve dans la liste des posts importés, sous le formulaire.
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { LANGUES_CIBLES, nomLangue } from "@/features/moteur/langues";
import { cn } from "@/lib/utils";

import { CLE_POSTS_IMPORTES, importerPost, libelleStatut, lirePostsImportes, type PostImporte } from "./importPost";
import { type LabelOs, lireApplications, vuesCourtes } from "./moodboard";

const CHAMP = "h-9 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm dark:border-stone-700 dark:bg-stone-900";

export function DialogueImportPost({ ouvert, labels, onFermer }: {
  ouvert: boolean; labels: LabelOs[]; onFermer: () => void;
}) {
  const qc = useQueryClient();
  const apps = useQuery({ queryKey: ["applications-de-la-bible"], queryFn: lireApplications, staleTime: 5 * 60_000, enabled: ouvert });
  const posts = useQuery({
    queryKey: CLE_POSTS_IMPORTES,
    queryFn: lirePostsImportes,
    enabled: ouvert,
    // Tant qu'un post se lit, la liste se relit seule.
    refetchInterval: (q) => (q.state.data?.some((p) => p.statut === "en_attente") ? 15_000 : false),
  });
  const [lien, setLien] = React.useState("");
  const [langue, setLangue] = React.useState("");
  const [app, setApp] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [note, setNote] = React.useState("");
  const [bilan, setBilan] = React.useState<{ ok: boolean; texte: string } | null>(null);
  const [occupe, setOccupe] = React.useState(false);

  const importer = async () => {
    setOccupe(true);
    setBilan(null);
    try {
      const r = await importerPost({ lien, langue, applicationId: app || null, labelId: label || null, note });
      if (r.ok) {
        setBilan({ ok: true, texte: "Post ajouté : ses slides sont lues dans la minute." });
        setLien("");
        setNote("");
        await qc.invalidateQueries({ queryKey: CLE_POSTS_IMPORTES });
      } else {
        setBilan({ ok: false, texte: r.raison });
      }
    } catch (e) {
      setBilan({ ok: false, texte: (e as Error).message });
    } finally {
      setOccupe(false);
    }
  };

  const nomApp = (id: string | null) => (id ? apps.data?.find((a) => a.id === id)?.nom ?? null : null);
  const nomLabel = (id: string | null) => (id ? labels.find((l) => l.id === id)?.nom ?? null : null);

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && onFermer()}>
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base">Importer un post</DialogTitle>
          <DialogDescription>Un post TikTok seul, avec une note. Ses slides et leur texte sont lus dans la minute et gardés ici.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="space-y-4 pb-5">
          <input
            value={lien}
            onChange={(e) => setLien(e.target.value)}
            placeholder="https://www.tiktok.com/@compte/photo/… ou vm.tiktok.com/…"
            aria-label="Lien du post"
            className={cn(CHAMP, "font-mono text-xs")}
          />
          <div className="grid gap-2 sm:grid-cols-3">
            <select value={langue} onChange={(e) => setLangue(e.target.value)} aria-label="Langue du post" className={CHAMP}>
              <option value="">Langue…</option>
              {LANGUES_CIBLES.map((l) => <option key={l} value={l}>{nomLangue(l)}</option>)}
            </select>
            <select value={app} onChange={(e) => setApp(e.target.value)} aria-label="App" className={CHAMP}>
              <option value="">Sans app</option>
              {(apps.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
            </select>
            <select value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Label" className={CHAMP}>
              <option value="">Sans label</option>
              {labels.map((l) => <option key={l.id} value={l.id}>{l.nom}</option>)}
            </select>
          </div>
          <Textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (facultatif) : ce qu'il faut garder de ce post, ce qu'il faut changer…"
            aria-label="Note"
            className="text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <p role="status" className={cn("text-sm", bilan?.ok ? "text-teal-700 dark:text-teal-400" : "text-rose-600")}>{bilan?.texte}</p>
            <Button onClick={() => void importer()} disabled={occupe || !lien.trim() || !langue}>
              {occupe ? "Import…" : "Importer"}
            </Button>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-stone-500">Posts importés</p>
            {posts.isLoading ? (
              <p className="text-sm text-stone-500">Chargement…</p>
            ) : posts.isError ? (
              <p className="text-sm text-rose-600">{(posts.error as Error).message}</p>
            ) : !posts.data?.length ? (
              <p className="text-sm text-stone-500">Aucun post importé pour l'instant.</p>
            ) : (
              <ul className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-1.5 dark:border-stone-800 dark:bg-stone-900/40" aria-label="Posts importés">
                {posts.data.map((p) => <LignePost key={p.id} post={p} app={nomApp(p.application_id)} label={nomLabel(p.label_id)} />)}
              </ul>
            )}
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

function LignePost({ post: p, app, label }: { post: PostImporte; app: string | null; label: string | null }) {
  const vues = vuesCourtes(p.vues);
  const details = [nomLangue(p.langue), app, label, vues ? `${vues} vues` : null].filter(Boolean).join(" · ");
  return (
    <li className="space-y-0.5 rounded-lg bg-white px-2.5 py-1.5 text-sm dark:bg-stone-900">
      <div className="flex items-center justify-between gap-2">
        <a href={p.source_url} target="_blank" rel="noreferrer" className="truncate font-medium hover:underline">@{p.handle ?? "?"}</a>
        <span className={cn("shrink-0 text-xs", p.statut === "pret" ? "text-teal-700 dark:text-teal-400" : p.statut === "erreur" ? "text-rose-600" : "text-amber-600")}>
          {libelleStatut(p)}
        </span>
      </div>
      <p className="text-xs text-stone-500">{details}</p>
      {p.note && <p className="text-xs text-stone-700 dark:text-stone-300">{p.note}</p>}
    </li>
  );
}
