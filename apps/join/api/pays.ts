// 09/12 (Max) : le pays du visiteur, lu par Vercel sur son adresse IP (en-tête x-vercel-ip-country), pour afficher Join
// dans la langue de son pays et sa paie par semaine (src/paysConnu.ts). Rien n'est gardé ni journalisé : le code pays seul.
export const config = { runtime: "edge" };

export default function handler(request: Request): Response {
  const brut = (request.headers.get("x-vercel-ip-country") ?? "").trim().toUpperCase();
  return new Response(JSON.stringify({ pays: /^[A-Z]{2}$/.test(brut) ? brut : "" }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, no-store" },
  });
}
