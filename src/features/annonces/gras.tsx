import * as React from "react";

/** Une adresse https:// (sans espace), jusqu'à la ponctuation finale exclue. */
const RE_LIEN = /(https:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/g;

/**
 * 30/11 : les adresses https:// d'une annonce deviennent des liens cliquables (la vidéo de présentation, un post
 * d'exemple). Un texte sans adresse est rendu tel quel.
 */
function avecLiens(texte: string, cle: string): React.ReactNode {
  const morceaux = texte.split(RE_LIEN);
  if (morceaux.length === 1) return texte;
  return morceaux.map((m, i) =>
    i % 2 === 1 ? (
      <a key={`${cle}-${i}`} href={m} target="_blank" rel="noreferrer" className="break-all text-primary underline">
        {m}
      </a>
    ) : (
      m
    ),
  );
}

/**
 * Le texte d'une annonce, avec son gras : ce qui est entre `**` sort en gras
 * (20/11, pour qu'une consigne importante se voie). 30/11 : les adresses https://
 * sont cliquables. Rien d'autre n'est interprété : pas de HTML. Un `**` sans son
 * double reste du texte.
 */
export function texteAvecGras(texte: string): React.ReactNode[] {
  const morceaux = texte.split("**");
  // Nombre pair de morceaux : un « ** » n'est pas refermé, on ne met rien en gras.
  if (morceaux.length % 2 === 0) return [avecLiens(texte, "t")];
  return morceaux.map((m, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{avecLiens(m, `g${i}`)}</strong> : avecLiens(m, `n${i}`),
  );
}
