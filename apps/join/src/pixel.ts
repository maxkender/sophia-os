/**
 * 09/12 (Max) : pixel Meta « Sophia Recrutement » (chargé dans index.html). Une candidature envoyée = « Lead »,
 * pour que les pubs Meta apprennent à trouver des candidats et pas seulement des clics. Aucune donnée personnelle
 * envoyée : seulement le pays choisi. Sans pixel (bloqueur), rien ne se passe.
 */
type Fbq = (commande: string, evenement: string, donnees?: Record<string, unknown>) => void;

export function pixelLead(pays: string) {
  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    if (typeof fbq === "function") fbq("track", "Lead", { content_category: "candidature", pays });
  } catch {
    // le pixel ne doit jamais bloquer la candidature
  }
}
