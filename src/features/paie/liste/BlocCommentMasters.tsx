import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { lireBonus, marquerBonusPaye } from "@/features/bonus/api";
import { dollars } from "@/features/paie/logique";
import { Case } from "@/features/paie/TableauPaie";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/** Le bloc Comment Masters, seulement le lundi bonus (0374, compteur de 0373). */
export function BlocCommentMasters({ lundi }: { lundi: string }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  const donnees = useQuery({
    queryKey: ["paie", "bonus-cm", lundi],
    queryFn: async () => {
      const lignes = (await lireBonus(lundi)).filter((b) => b.type === "comment_master");
      const ids = lignes.map((l) => l.poster_id);
      const [noms, mandats] = await Promise.all([
        ids.length
          ? supabase.from("profiles").select("id, prenom, nom").in("id", ids)
          : Promise.resolve({ data: [], error: null }),
        ids.length
          ? supabase.from("comment_master_mandats").select("profile_id, langue").in("profile_id", ids)
          : Promise.resolve({ data: [], error: null }),
      ]);
      const langues = new Map<string, string[]>();
      for (const m of mandats.data ?? []) {
        const id = m.profile_id as string;
        if (!langues.get(id)?.includes(m.langue as string)) langues.set(id, [...(langues.get(id) ?? []), m.langue as string]);
      }
      return {
        lignes,
        noms: new Map((noms.data ?? []).map((p) => [p.id as string, [p.prenom, p.nom].filter(Boolean).join(" ")])),
        langues: new Map([...langues].map(([id, ls]) => [id, ls.join(", ")])),
      };
    },
  });
  const fmt = new Intl.DateTimeFormat(langue, { day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <Card data-testid="paie-bloc-cm">
      <CardHeader>
        <CardTitle>{t("paie.liste.cm.titre", { date: fmt.format(new Date(`${lundi}T12:00:00Z`)) })}</CardTitle>
        <CardDescription>{t("paie.liste.cm.desc")}</CardDescription>
      </CardHeader>
      <CardContent>
        {donnees.data && donnees.data.lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("paie.liste.cm.aucun")}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table className="min-w-[720px]">
              <THead className="bg-muted/40">
                <TRow>
                  {(["nom", "pays", "contrat", "done", "montant", "action", "paye"] as const).map((c) => (
                    <TH key={c} className="whitespace-nowrap">
                      {t(`paie.liste.cm.cols.${c}`)}
                    </TH>
                  ))}
                </TRow>
              </THead>
              <TBody className="divide-y">
                {(donnees.data?.lignes ?? []).map((b) => (
                  <TRow key={b.id} data-cm={b.poster_id}>
                    <TCell className={cn("align-top", "font-medium")}>{donnees.data!.noms.get(b.poster_id) ?? "—"}</TCell>
                    <TCell className="align-top">{donnees.data!.langues.get(b.poster_id) ?? "—"}</TCell>
                    <TCell className="align-top">
                      {b.contrat_url ? (
                        <a
                          href={b.contrat_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline"
                        >
                          {t("paie.contrat")}
                          <ExternalLink className="size-3" aria-hidden />
                        </a>
                      ) : (
                        <span className="text-xs font-medium text-destructive">{t("paie.lienManquant")}</span>
                      )}
                    </TCell>
                    <TCell className={cn("align-top", "tabular-nums")}>
                      {b.quantite}
                      {b.verifies !== null && (
                        <p className="text-xs text-muted-foreground">{t("paie.liste.cm.verifies", { n: b.verifies })}</p>
                      )}
                    </TCell>
                    <TCell className={cn("align-top", "font-semibold tabular-nums")}>{dollars(b.montant, langue)}</TCell>
                    <TCell className="align-top">
                      <Badge variant="info">{t("paie.liste.cm.action")}</Badge>
                    </TCell>
                    <TCell className="align-top">
                      <Case
                        coche={b.statut === "paye"}
                        libelle={t("paie.liste.cols.paye")}
                        aideAnnuler={t("paie.liste.cols.paye")}
                        basculer={(c) => marquerBonusPaye(b.id, c)}
                      />
                    </TCell>
                  </TRow>
                ))}
              </TBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
