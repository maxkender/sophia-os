/**
 * 09/12 (Max) : pixel Meta « Sophia Recrutement » (chargé dans index.html). « Lead » = un vrai candidat : il part
 * seulement quand le code reçu par email est vérifié, pour un pays ouvert (le serveur le dit dans la réponse de
 * `verifier`), pour que les pubs Meta apprennent à trouver des candidats et pas seulement des clics. Le serveur
 * envoie le même Lead par l'API Conversions avec le même event_id (l'id de la candidature) : Meta dédoublonne.
 * Aucune donnée personnelle envoyée par le navigateur : seulement le pays. Sans pixel (bloqueur), rien ne se passe.
 */
type Fbq = (commande: string, evenement: string, donnees?: Record<string, unknown>, options?: { eventID?: string }) => void;

export function pixelLead(pays: string, eventId: string) {
  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    if (typeof fbq === "function") fbq("track", "Lead", { content_category: "candidature", pays }, { eventID: eventId });
  } catch {
    // le pixel ne doit jamais bloquer la candidature
  }
}

/** Les cookies du pixel (_fbp, _fbc) et la page, envoyés avec la vérification du code pour le Lead serveur. */
export function contextePixel(): { fbp?: string; fbc?: string; page: string } {
  const lire = (nom: string) => {
    try {
      return document.cookie.split("; ").find((c) => c.startsWith(`${nom}=`))?.slice(nom.length + 1) || undefined;
    } catch {
      return undefined;
    }
  };
  return { fbp: lire("_fbp"), fbc: lire("_fbc"), page: location.href };
}
