import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import { annonceVue, lireAnnonceReponse, repondreAnnonce } from "./api";
import { texteAvecGras } from "./gras";

/**
 * 04/12 (Max, 0947) : le pop-up du vendredi aux posteurs sans post de la semaine (« You haven't posted this week.
 * Maybe this is a mistake? »), avec une réponse libre. La réponse va sur la page du vendredi de Max ; « Close » ferme
 * sans répondre. Le texte vient de la base, déjà traduit dans la langue du posteur.
 */
export function AnnonceReponsePopup() {
  const qc = useQueryClient();
  const lu = useQuery({ queryKey: ["mon-annonce-reponse"], queryFn: lireAnnonceReponse, refetchInterval: 5 * 60_000, retry: false });
  const [texte, setTexte] = React.useState("");
  const fini = () => {
    setTexte("");
    void qc.invalidateQueries({ queryKey: ["mon-annonce-reponse"] });
  };
  const envoyer = useMutation({ mutationFn: (a: { id: string; texte: string }) => repondreAnnonce(a.id, a.texte), onSuccess: fini });
  const fermer = useMutation({ mutationFn: annonceVue, onSettled: fini });
  const a = lu.data;
  if (!a) return null;
  return (
    <Dialog open onOpenChange={(o) => !o && fermer.mutate(a.id)}>
      <DialogPopup data-testid="annonce-reponse-popup">
        <DialogHeader>
          <DialogTitle>Message from the team</DialogTitle>
        </DialogHeader>
        <DialogPanel className="space-y-3">
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{texteAvecGras(a.texte)}</p>
          <Textarea
            aria-label="Your response"
            placeholder="Enter your response here"
            value={texte}
            maxLength={2000}
            onChange={(e) => setTexte(e.target.value)}
          />
          {envoyer.isError && <p className="text-xs text-destructive">Something went wrong, please try again.</p>}
        </DialogPanel>
        <DialogFooter>
          <Button variant="ghost" onClick={() => fermer.mutate(a.id)} disabled={envoyer.isPending}>Close</Button>
          <Button loading={envoyer.isPending} disabled={!texte.trim()} onClick={() => envoyer.mutate({ id: a.id, texte: texte.trim() })}>
            Send
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
