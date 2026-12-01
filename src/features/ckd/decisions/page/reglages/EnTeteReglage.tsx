import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Aide } from "@/features/moteur/repartition/graphes";

/** Le titre d'une carte de réglages : le nom, son « i » pour le détail, une ligne pour l'essentiel. */
export function EnTeteReglage({ titre, aide, resume }: { titre: string; aide?: string; resume?: string }) {
  return (
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        {titre}
        {aide && <Aide libelle={titre}>{aide}</Aide>}
      </CardTitle>
      {resume && <CardDescription>{resume}</CardDescription>}
    </CardHeader>
  );
}
