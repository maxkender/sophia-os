import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Smartphone, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { lireMediasGuide, lirePostDeTest, lireSuiviGuide, televerserMediaGuide } from "./api";
import { GuidePremierPost } from "./GuidePremierPost";
import { ETAPES_GUIDE, LANGUES_GUIDE, modeGuide, POSTS_AVANT_REPLI, TEXTES_GUIDE } from "./logique";

const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm";

/** Les réglages du test, lus dans l'adresse : le même lien s'ouvre tel quel sur le téléphone. */
function useReglagesTest() {
  const [params, setParams] = useSearchParams();
  const handle = params.get("handle") ?? "";
  const langue = params.get("langue") ?? "en";
  const publies = Number(params.get("publies") ?? "0") || 0;
  const changer = (cle: string, valeur: string) =>
    setParams(
      (avant) => {
        const p = new URLSearchParams(avant);
        if (valeur) p.set(cle, valeur);
        else p.delete(cle);
        return p;
      },
      { replace: true },
    );
  return { handle, langue, publies, changer };
}

function ReglagesTest({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { handle, langue, publies, changer } = useReglagesTest();
  const [saisi, setSaisi] = React.useState(handle);
  return (
    <div className={compact ? "grid grid-cols-2 gap-2" : "grid gap-3 sm:grid-cols-3"}>
      <div className="col-span-2 space-y-1 sm:col-span-1">
        <Label htmlFor="guide-pp-handle">{t("guidePP.handle")}</Label>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            changer("handle", saisi.trim().replace(/^@+/, ""));
          }}
        >
          <Input id="guide-pp-handle" value={saisi} onChange={(e) => setSaisi(e.target.value)} placeholder="@handle" autoCapitalize="none" />
          <Button type="submit" size="sm" variant="outline">
            {t("guidePP.charger")}
          </Button>
        </form>
      </div>
      <div className="space-y-1">
        <Label htmlFor="guide-pp-langue">{t("guidePP.langue")}</Label>
        <select id="guide-pp-langue" className={`${selectClass} w-full`} value={langue} onChange={(e) => changer("langue", e.target.value)}>
          {LANGUES_GUIDE.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="guide-pp-publies">{t("guidePP.publies")}</Label>
        <select id="guide-pp-publies" className={`${selectClass} w-full`} value={String(publies)} onChange={(e) => changer("publies", e.target.value)}>
          <option value="0">{t("guidePP.publies0")}</option>
          <option value={String(POSTS_AVANT_REPLI)}>{t("guidePP.publies3", { n: POSTS_AVANT_REPLI })}</option>
        </select>
      </div>
    </div>
  );
}

/** L'aperçu du guide, tel qu'un posteur le verrait sur la page de son passage. */
function ApercuGuide() {
  const { t } = useTranslation();
  const { handle, langue, publies } = useReglagesTest();
  const post = useQuery({ queryKey: ["guide-pp-post-test", handle], queryFn: () => lirePostDeTest(handle), enabled: !!handle });
  // En test : le guide s'affiche même si le réglage est éteint (actif: true ici seulement).
  const mode = modeGuide({ actif: true, dejaVu: false, nbPublies: publies });
  if (mode === "aucun") return null;
  if (!handle) return <p className="text-sm text-muted-foreground">{t("guidePP.saisirHandle")}</p>;
  if (post.isLoading) return <Loader2 className="size-5 animate-spin text-muted-foreground" />;
  if (post.isError) return <p className="text-sm text-destructive">{(post.error as Error).message}</p>;
  if (!post.data) return <p className="text-sm text-muted-foreground">{t("guidePP.aucunPost", { handle })}</p>;
  return <GuidePremierPost key={`${langue}-${mode}-${post.data.postId}`} donnees={post.data} langue={langue} mode={mode} test />;
}

/** Admin : les vidéos de Max, par langue et par étape (0 = la vidéo complète), et leurs sous-titres. */
function VideosGuide() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [langue, setLangue] = React.useState("en");
  const medias = useQuery({ queryKey: ["guide-pp-medias"], queryFn: lireMediasGuide });
  const envoyer = useMutation({
    mutationFn: televerserMediaGuide,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["guide-pp-medias"] }),
  });
  const etapes = [0, ...ETAPES_GUIDE];
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Label htmlFor="guide-pp-langue-videos">{t("guidePP.langue")}</Label>
        <select id="guide-pp-langue-videos" className={selectClass} value={langue} onChange={(e) => setLangue(e.target.value)}>
          {LANGUES_GUIDE.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-foreground">{t("guidePP.repliAnglais")}</span>
      </div>
      <ul className="divide-y rounded-md border">
        {etapes.map((e) => {
          const m = (medias.data ?? []).find((x) => x.langue === langue && x.etape === e);
          const titre = e === 0 ? TEXTES_GUIDE.video_complete : `${e}. ${TEXTES_GUIDE[`etape${e}_titre` as keyof typeof TEXTES_GUIDE]}`;
          return (
            <li key={e} className="flex flex-wrap items-center gap-2 p-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{titre}</span>
              <span className={m?.video_url ? "text-xs text-success" : "text-xs text-muted-foreground"}>
                {m?.video_url ? t("guidePP.video") : t("guidePP.pasDeVideo")}
                {m?.sous_titres_url ? ` · ${t("guidePP.sousTitres")}` : ""}
              </span>
              <FichierBouton
                libelle={t("guidePP.video")}
                accept="video/*"
                disabled={envoyer.isPending}
                onFichier={(fichier) => envoyer.mutate({ langue, etape: e, fichier })}
              />
              <FichierBouton
                libelle={t("guidePP.sousTitres")}
                accept=".vtt,text/vtt"
                disabled={envoyer.isPending}
                onFichier={(fichier) => envoyer.mutate({ langue, etape: e, fichier, sousTitres: true })}
              />
            </li>
          );
        })}
      </ul>
      {envoyer.isPending ? <p className="text-xs text-muted-foreground">{t("guidePP.envoi")}</p> : null}
      {envoyer.isError ? <p className="text-xs text-destructive">{(envoyer.error as Error).message}</p> : null}
    </div>
  );
}

function FichierBouton({ libelle, accept, disabled, onFichier }: { libelle: string; accept: string; disabled: boolean; onFichier: (f: File) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFichier(f);
          e.target.value = "";
        }}
      />
      <Button size="sm" variant="outline" disabled={disabled} onClick={() => ref.current?.click()}>
        <Upload className="size-3.5" />
        {libelle}
      </Button>
    </>
  );
}

function SuiviGuide() {
  const { t } = useTranslation();
  const suivi = useQuery({ queryKey: ["guide-pp-suivi"], queryFn: lireSuiviGuide, refetchInterval: 15_000 });
  if (suivi.isLoading) return <Loader2 className="size-4 animate-spin text-muted-foreground" />;
  if (suivi.isError) return <p className="text-sm text-destructive">{(suivi.error as Error).message}</p>;
  if (!suivi.data?.length) return <p className="text-sm text-muted-foreground">{t("guidePP.suiviVide")}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="text-muted-foreground">
          <tr>
            <th className="p-1">{t("guidePP.colPosteur")}</th>
            <th className="p-1">{t("guidePP.colOuvert")}</th>
            <th className="p-1">{t("guidePP.colEtapes")}</th>
            <th className="p-1">{t("guidePP.colLiens")}</th>
            <th className="p-1">{t("guidePP.colTaux")}</th>
            <th className="p-1">{t("guidePP.colDernierRefus")}</th>
          </tr>
        </thead>
        <tbody>
          {suivi.data.map((s) => (
            <tr key={`${s.poster_id}-${s.test}`} className="border-t">
              <td className="p-1">
                {s.nom || "—"}
                {s.test ? <span className="ml-1 rounded bg-muted px-1">{t("guidePP.test")}</span> : null}
              </td>
              <td className="p-1 whitespace-nowrap">{new Date(s.ouvert_at).toLocaleString()}</td>
              <td className="p-1">{s.etapes.length ? `${s.etapes.join(", ")} (${s.etapes.length}/7)` : "0/7"}</td>
              <td className="p-1">
                {s.liens_refuses}/{s.liens_proposes}
              </td>
              <td className="p-1">{s.taux_refus == null ? "—" : `${s.taux_refus} %`}</td>
              <td className="p-1">{s.dernier_refus ?? (s.lien_accepte ? "✓" : "—")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** La carte de /admin/tests : réglages, lien pour le téléphone, aperçu, vidéos, suivi. */
export function GuidePremierPostTestCard() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const lienMobile = `/admin/tests/guide-premier-post?${params.toString()}`;
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t("guidePP.title")}</CardTitle>
          <CardDescription>{t("guidePP.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ReglagesTest />
          <Button asChild variant="outline" size="sm">
            <Link to={lienMobile}>
              <Smartphone className="size-4" />
              {t("guidePP.ouvrirMobile")}
            </Link>
          </Button>
          <div className="mx-auto max-w-md">
            <ApercuGuide />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("guidePP.videosTitre")}</CardTitle>
          <CardDescription>{t("guidePP.videosDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <VideosGuide />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("guidePP.suiviTitre")}</CardTitle>
          <CardDescription>{t("guidePP.suiviDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <SuiviGuide />
        </CardContent>
      </Card>
    </div>
  );
}

/** La page plein écran pour le téléphone : les réglages en haut, puis le guide seul. */
export function GuidePremierPostTestPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const retour = new URLSearchParams(params);
  retour.set("test", "guide-premier-post");
  return (
    <div className="mx-auto max-w-md space-y-3 px-1 pb-10">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning">{t("guidePP.bandeauTest")}</span>
        <Link to={`/admin/tests?${retour.toString()}`} className="text-xs text-primary underline">
          {t("guidePP.retour")}
        </Link>
      </div>
      <ReglagesTest compact />
      <ApercuGuide />
    </div>
  );
}
