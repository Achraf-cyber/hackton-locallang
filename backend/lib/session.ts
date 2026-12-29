/**
 * Session web minimaliste — cookie signé contenant l'id utilisateur.
 *
 * Le cookie est signé avec SESSION_SECRET. À défaut, GEMINI_API_KEY sert de
 * secret pour ne pas casser les déploiements existants. Aucun secret en dur :
 * sans configuration valide, getEnv() lève une erreur plutôt que d'accepter
 * des cookies que n'importe qui pourrait forger à partir du code public.
 *
 * Changer de secret déconnecte tous les utilisateurs.
 */

import { createHmac } from "crypto";
import { getEnv } from "./env";
import { safeEqual } from "./safeEqual";

export const SESSION_COOKIE_NAME = "lldp_session";

function getSecret(): string {
  const env = getEnv();
  return env.SESSION_SECRET ?? env.GEMINI_API_KEY;
}

function hmac(userId: string): string {
  return createHmac("sha256", getSecret()).update(userId).digest("hex");
}

/** Construit un jeton de session `${userId}.${hmac}` pour un utilisateur donné. */
export function signSession(userId: string): string {
  return `${userId}.${hmac(userId)}`;
}

/** Vérifie un jeton de session et renvoie l'userId s'il est valide, sinon null. */
export function verifySession(token: string): string | null {
  const sepIndex = token.lastIndexOf(".");
  if (sepIndex === -1) return null;

  const userId = token.slice(0, sepIndex);
  const signature = token.slice(sepIndex + 1);
  if (!userId || !signature) return null;

  return safeEqual(hmac(userId), signature) ? userId : null;
}
