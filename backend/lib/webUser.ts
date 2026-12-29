import type { NextRequest } from "next/server";
import type { User } from "@prisma/client";
import { prisma } from "./db";
import { SESSION_COOKIE_NAME, verifySession } from "./session";

/**
 * Résout l'utilisateur web courant à partir du cookie de session. Partagé par
 * /api/text, /api/voice et /api/photo.
 *
 * Si le cookie est absent ou invalide, on traite la requête comme anonyme :
 * un pseudo-utilisateur "free" non persisté est renvoyé et AUCUN suivi de
 * quota n'est effectué. Limite connue acceptée pour le hackathon : un
 * utilisateur anonyme contourne totalement le quota. À corriger avant un
 * vrai lancement en exigeant l'enregistrement par email.
 */
export async function resolveWebUser(
  request: NextRequest,
): Promise<{ user: User; anonymous: boolean }> {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const userId = cookie ? verifySession(cookie) : null;

  if (userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) return { user, anonymous: false };
  }

  const anonymousUser: User = {
    id: "anonymous",
    organizationId: null,
    preferredLang: null,
    tier: "free",
    requestsToday: 0,
    quotaResetAt: new Date(),
    paidCreditsLeft: 0,
    createdAt: new Date(),
  };
  return { user: anonymousUser, anonymous: true };
}
