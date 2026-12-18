import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Clapperboard, Copy, Smartphone, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { AVENANT_TEXTE, deposer, donnerSpark, enregistrerQuestionnaire, lireGigs, lireQuestionnaire, signerAvenant, verifierVideo, type Gig, type Livraison, type Questionnaire, type Reponse3 } from "@/features/gigs/api";
import { localeDate } from "@/locales/localeDate";

/**
 * Gigs (1108, 1110) : les commandes de vidéos ouvertes à ce créateur invité. Il signe l'avenant une fois,
 * dépose plusieurs vidéos d'un coup, suit acceptées / refusées et, pour un gig « post », donne le lien de son
 * TikTok et son Spark code. Son code promo par app est en haut.
 */
export function PosterGigsPage() {
  const { t } = useTranslation();
  const etat = useQuery({ queryKey: ["gigs"], queryFn: lireGigs });
  const questionnaire = useQuery({ queryKey: ["gigs-questionnaire"], queryFn: lireQuestionnaire });
  const [modifier, setModifier] = React.useState(false);
  const repondu = Boolean(questionnaire.data) && !modifier;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clapperboard className="size-4 text-primary" />
            {t("gigs.titre")}
          </CardTitle>
          <CardDescription>{t("gigs.sousTitre")}</CardDescription>
        </CardHeader>
      </Card>

      {etat.isPending && <p className="text-sm text-muted-foreground">{t("common.loading")}</p>}
      {etat.isError && <p className="text-sm text-destructive">{(etat.error as Error).message}</p>}
      {etat.data && questionnaire.isSuccess && !repondu && <FormQuestionnaire initial={questionnaire.data} onFini={() => setModifier(false)} />}
      {etat.data && repondu && !etat.data.invite && <EmptyState title={t("gigs.pasInvite")} />}
      {etat.data && repondu && (
        <button type="button" onClick={() => setModifier(true)} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
          {t("gigs.q.modifier")}
        </button>
      )}
      {etat.data?.invite && repondu && !etat.data.signe && <Avenant />}
      {etat.data?.invite && repondu && etat.data.signe && (
        <>
          <Consignes />
          {etat.data.codes.length > 0 && <Codes codes={etat.data.codes} />}
          {etat.data.gigs.length === 0 && <EmptyState title={t("gigs.aucun")} />}
          <ul className="space-y-4">
            {etat.data.gigs.map((g) => (
              <li key={g.id}>
                <CarteGig gig={g} livraisons={etat.data.livraisons.filter((l) => l.gig_id === g.id)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Avenant() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [nom, setNom] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [envoi, setEnvoi] = React.useState(false);
  const signer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      await signerAvenant(nom);
      void queryClient.invalidateQueries({ queryKey: ["gigs"] });
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Card>
      <div className="space-y-4 p-4">
        <p className="font-medium">{t("gigs.avenantTitre")}</p>
        <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-md bg-muted p-3 font-sans text-sm">{AVENANT_TEXTE}</pre>
        <label className="block space-y-1 text-sm">
          <span>{t("gigs.nomLegal")}</span>
          <Input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" />
        </label>
        {erreur && <p className="text-sm text-destructive">{erreur}</p>}
        <Button disabled={envoi || nom.trim().length < 3} onClick={() => void signer()}>
          {t("gigs.signer")}
        </Button>
      </div>
    </Card>
  );
}

function Codes({ codes }: { codes: { code: string; application: string }[] }) {
  const { t } = useTranslation();
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 p-4 text-sm">
        <span className="text-muted-foreground">{t("gigs.codePromo")}</span>
        {codes.map((c) => (
          <button
            key={c.application}
            type="button"
            onClick={() => void navigator.clipboard?.writeText(c.code)}
            className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono"
            title={t("gigs.copier")}
          >
            {c.code} <span className="font-sans text-xs text-muted-foreground">{c.application}</span>
            <Copy className="size-3 text-muted-foreground" />
          </button>
        ))}
      </div>
    </Card>
  );
}

const VARIANTE = { deposee: "warning", acceptee: "success", refusee: "error" } as const;

function CarteGig({ gig, livraisons }: { gig: Gig; livraisons: Livraison[] }) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const input = React.useRef<HTMLInputElement>(null);
  const [envois, setEnvois] = React.useState<{ nom: string; pct: number; erreur?: string; alerte?: string }[]>([]);
  const enCours = envois.some((e) => e.pct < 100 && !e.erreur);
  // Quitter la page coupe l'envoi : le navigateur demande confirmation tant qu'une vidéo part.
  React.useEffect(() => {
    if (!enCours) return;
    const retenir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", retenir);
    return () => window.removeEventListener("beforeunload", retenir);
  }, [enCours]);

  const envoyer = async (files: FileList | null) => {
    const choisis = Array.from(files ?? []);
    const pasVideo = choisis.filter((f) => !(f.type.startsWith("video/") || /\.(mov|mp4|m4v|hevc)$/i.test(f.name)));
    const verdicts = await Promise.all(choisis.filter((f) => !pasVideo.includes(f)).map(async (f) => ({ f, v: await verifierVideo(f) })));
    const liste = verdicts.filter((x) => !x.v.bloque).map((x) => x.f);
    // Refusées tout de suite (pas des vidéos, horizontales) : affichées avec la raison, jamais envoyées.
    const refus = [
      ...pasVideo.map((f) => ({ nom: f.name, pct: 0, erreur: t("gigs.verif.pasVideo") })),
      ...verdicts.filter((x) => x.v.bloque).map((x) => ({ nom: x.f.name, pct: 0, erreur: t("gigs.verif.horizontale") })),
    ];
    const alertes = new Map(verdicts.map((x) => [x.f, x.v.alertes.map((a) => t(`gigs.verif.${a}`)).join(" · ")]));
    setEnvois([...liste.map((f) => ({ nom: f.name, pct: 0, alerte: alertes.get(f) || undefined })), ...refus]);
    if (!liste.length) return;
    // Deux envois à la fois : rapide sans saturer un téléphone.
    let i = 0;
    const suivant = async (): Promise<void> => {
      const k = i++;
      if (k >= liste.length) return;
      try {
        await deposer(gig.id, liste[k], (pct) => setEnvois((e) => e.map((x, j) => (j === k ? { ...x, pct } : x))));
        setEnvois((e) => e.map((x, j) => (j === k ? { ...x, pct: 100 } : x)));
      } catch (err) {
        setEnvois((e) => e.map((x, j) => (j === k ? { ...x, erreur: (err as Error).message } : x)));
      }
      return suivant();
    };
    await Promise.all([suivant(), suivant()]);
    void queryClient.invalidateQueries({ queryKey: ["gigs"] });
  };

  const acceptees = livraisons.filter((l) => l.statut === "acceptee").length;
  return (
    <Card>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="font-medium">{gig.titre}</p>
            <p className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {gig.application?.nom && <span>{gig.application.nom}</span>}
              <span>· {gig.langue.toUpperCase()}</span>
              <span>· {t("gigs.videos", { count: gig.nb_videos })}</span>
              {gig.date_limite && (
                <span>
                  · {t("gigs.avant", { date: new Date(`${gig.date_limite}T12:00:00`).toLocaleDateString(localeDate(i18n.language), { day: "numeric", month: "long" }) })}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={gig.type === "post" ? "info" : "neutral"}>{gig.type === "post" ? t("gigs.typePost") : t("gigs.typeBrut")}</Badge>
            <Badge variant="success">{t("gigs.parVideo", { prix: gig.tarif })}</Badge>
          </div>
        </div>
        {gig.consigne && <p className="whitespace-pre-wrap text-sm">{gig.consigne}</p>}
        {gig.exemple_url && (
          <a href={gig.exemple_url} target="_blank" rel="noreferrer" className="text-sm text-primary underline-offset-2 hover:underline">
            {t("gigs.exemple")}
          </a>
        )}
        {gig.type === "post" && <p className="rounded-md bg-muted p-2 text-xs text-muted-foreground">{t("gigs.aideSpark")}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <input ref={input} type="file" accept="video/*,.mov,.mp4,.m4v" multiple className="sr-only" onChange={(e) => { void envoyer(e.target.files); e.target.value = ""; }} />
          <Button disabled={enCours} onClick={() => input.current?.click()}>
            <Upload className="size-4" /> {t("gigs.deposer")}
          </Button>
          <span className="text-xs text-muted-foreground">{t("gigs.acceptees", { n: acceptees, total: gig.nb_videos })}</span>
          {enCours && <span className="text-xs text-warning-foreground">{t("gigs.resterPage")}</span>}
        </div>
        {envois.length > 0 && (
          <ul className="space-y-1.5">
            {envois.map((e, i) => (
              <li key={i} className="space-y-1 text-xs">
                <span className="flex justify-between gap-2">
                  <span className="truncate">{e.nom}</span>
                  <span className={e.erreur ? "text-destructive" : "text-muted-foreground"}>{e.erreur ?? `${e.pct} %`}</span>
                </span>
                {e.alerte && !e.erreur && <span className="block text-warning-foreground">{e.alerte}</span>}
                {!e.erreur && <Progress value={e.pct} />}
              </li>
            ))}
          </ul>
        )}

        {livraisons.length > 0 && (
          <ul className="divide-y rounded-md border">
            {livraisons.map((l) => (
              <li key={l.id} className="space-y-2 p-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate">{l.nom_fichier}</span>
                  <Badge variant={VARIANTE[l.statut]}>{t(`gigs.statut.${l.statut}`)}</Badge>
                </div>
                {l.statut === "refusee" && l.motif && <p className="text-xs text-destructive">{l.motif}</p>}
                {gig.type === "post" && l.statut !== "refusee" && <Spark livraison={l} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function Spark({ livraison }: { livraison: Livraison }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [url, setUrl] = React.useState(livraison.tiktok_url ?? "");
  const [code, setCode] = React.useState(livraison.spark_code ?? "");
  const [jours, setJours] = React.useState(livraison.spark_jours ?? 60);
  const [msg, setMsg] = React.useState<{ ok: boolean; texte: string } | null>(null);
  const valide = /^https:\/\/([a-z]+\.)?tiktok\.com\//.test(url.trim()) && code.replace(/\s/g, "").length >= 8;
  const enregistrer = async () => {
    try {
      await donnerSpark(livraison.id, url.trim(), code, jours);
      setMsg({ ok: true, texte: t("gigs.sparkMerci") });
      void queryClient.invalidateQueries({ queryKey: ["gigs"] });
    } catch (e) {
      setMsg({ ok: false, texte: (e as Error).message });
    }
  };
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
      <Input placeholder={t("gigs.lienTiktok")} value={url} onChange={(e) => setUrl(e.target.value)} />
      <Input placeholder={t("gigs.sparkCode")} value={code} onChange={(e) => setCode(e.target.value)} className="font-mono" />
      <select value={jours} onChange={(e) => setJours(Number(e.target.value))} className="h-9 rounded-md border bg-background px-2 text-sm" aria-label={t("gigs.duree")}>
        {[30, 60, 365].map((j) => (
          <option key={j} value={j}>
            {t("gigs.jours", { count: j })}
          </option>
        ))}
      </select>
      <Button variant="outline" disabled={!valide} onClick={() => void enregistrer()}>
        {t("gigs.envoyerSpark")}
      </Button>
      {msg && <p className={`text-xs sm:col-span-4 ${msg.ok ? "text-muted-foreground" : "text-destructive"}`}>{msg.texte}</p>}
    </div>
  );
}

/** Comment filmer : affiché en haut des gigs. */
function Consignes() {
  const { t } = useTranslation();
  const points = ["vertical", "reglage", "lumiere", "propre", "son", "fichier"] as const;
  return (
    <Card>
      <div className="space-y-2 p-4 text-sm">
        <p className="flex items-center gap-2 font-medium">
          <Smartphone className="size-4 text-primary" /> {t("gigs.consignes.titre")}
        </p>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          {points.map((p) => (
            <li key={p}>{t(`gigs.consignes.${p}`)}</li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

const LANGUES = ["en", "fr", "es", "de", "it", "pt", "nl", "pl", "sv"] as const;
const LIEUX = ["maison", "dehors", "musee", "cafe", "sport", "transport"] as const;

/** Questionnaire créateur : 1 minute, pour qu'on lui propose les bons gigs. */
function FormQuestionnaire({ initial, onFini }: { initial: Questionnaire | null | undefined; onFini: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [q, setQ] = React.useState<Questionnaire>(
    initial ?? { telephone: "", deux_telephones: false, visage: "oui", parler: "oui", langues: [], videos_semaine: 3, lieux: [], note: "" },
  );
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [envoi, setEnvoi] = React.useState(false);
  const basculer = (cle: "langues" | "lieux", v: string) =>
    setQ((x) => ({ ...x, [cle]: x[cle].includes(v) ? x[cle].filter((y) => y !== v) : [...x[cle], v] }));
  const valide = q.telephone.trim().length >= 3 && q.langues.length > 0;
  const enregistrer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      await enregistrerQuestionnaire(q);
      await queryClient.invalidateQueries({ queryKey: ["gigs-questionnaire"] });
      onFini();
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setEnvoi(false);
    }
  };
  const choix3 = (cle: "visage" | "parler") => (
    <div className="flex gap-1.5">
      {(["oui", "parfois", "non"] as Reponse3[]).map((v) => (
        <Button key={v} type="button" size="sm" variant={q[cle] === v ? "default" : "outline"} onClick={() => setQ((x) => ({ ...x, [cle]: v }))}>
          {t(`gigs.q.r.${v}`)}
        </Button>
      ))}
    </div>
  );
  const puce = (on: boolean) => `rounded-md border px-2.5 py-1 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : ""}`;
  return (
    <Card>
      <div className="space-y-5 p-4">
        <div>
          <p className="font-medium">{t("gigs.q.titre")}</p>
          <p className="text-sm text-muted-foreground">{t("gigs.q.intro")}</p>
        </div>
        <label className="block space-y-1 text-sm">
          <span>{t("gigs.q.telephone")}</span>
          <Input value={q.telephone} onChange={(e) => setQ({ ...q, telephone: e.target.value })} placeholder="iPhone 14" />
        </label>
        <div className="space-y-1 text-sm">
          <span>{t("gigs.q.deuxTelephones")}</span>
          <div className="flex gap-1.5">
            {[true, false].map((v) => (
              <Button key={String(v)} type="button" size="sm" variant={q.deux_telephones === v ? "default" : "outline"} onClick={() => setQ({ ...q, deux_telephones: v })}>
                {t(v ? "gigs.q.r.oui" : "gigs.q.r.non")}
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-1 text-sm">
          <span>{t("gigs.q.visage")}</span>
          {choix3("visage")}
        </div>
        <div className="space-y-1 text-sm">
          <span>{t("gigs.q.parler")}</span>
          {choix3("parler")}
        </div>
        <div className="space-y-1 text-sm">
          <span>{t("gigs.q.langues")}</span>
          <div className="flex flex-wrap gap-1.5">
            {LANGUES.map((l) => (
              <button key={l} type="button" className={puce(q.langues.includes(l))} onClick={() => basculer("langues", l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1 text-sm">
          <span>{t("gigs.q.lieux")}</span>
          <div className="flex flex-wrap gap-1.5">
            {LIEUX.map((l) => (
              <button key={l} type="button" className={puce(q.lieux.includes(l))} onClick={() => basculer("lieux", l)}>
                {t(`gigs.q.lieu.${l}`)}
              </button>
            ))}
          </div>
        </div>
        <label className="block space-y-1 text-sm">
          <span>{t("gigs.q.videosSemaine")}</span>
          <Input type="number" min={0} max={100} value={q.videos_semaine ?? ""} onChange={(e) => setQ({ ...q, videos_semaine: e.target.value === "" ? null : Math.max(0, Math.min(100, Number(e.target.value))) })} className="w-28" />
        </label>
        <label className="block space-y-1 text-sm">
          <span>{t("gigs.q.note")}</span>
          <Input value={q.note ?? ""} onChange={(e) => setQ({ ...q, note: e.target.value })} />
        </label>
        {erreur && <p className="text-sm text-destructive">{erreur}</p>}
        <Button disabled={!valide || envoi} onClick={() => void enregistrer()}>
          {t("gigs.q.envoyer")}
        </Button>
      </div>
    </Card>
  );
}
