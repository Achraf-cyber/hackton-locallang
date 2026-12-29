import { getEnv } from "./env";
import { safeEqual } from "./safeEqual";

/**
 * Protège les routes /api/admin/* : exige `Authorization: Bearer <ADMIN_API_KEY>`.
 * Renvoie la réponse d'erreur à retourner, ou null si l'accès est autorisé.
 * Sans ADMIN_API_KEY configurée, l'accès est REFUSÉ (jamais ouvert par défaut).
 */
export function requireAdmin(request: Request): Response | null {
  const expected = getEnv().ADMIN_API_KEY;
  if (!expected) {
    return Response.json({ error: "Administration désactivée." }, { status: 503 });
  }

  const header = request.headers.get("authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (!provided || !safeEqual(provided, expected)) {
    return Response.json({ error: "Non autorisé." }, { status: 401 });
  }
  return null;
}
