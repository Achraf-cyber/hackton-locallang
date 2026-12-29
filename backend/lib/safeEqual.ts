import { createHash, timingSafeEqual } from "crypto";

/**
 * Compare deux secrets en temps constant. Le hachage préalable donne des
 * tampons de même taille (exigé par timingSafeEqual) sans révéler la longueur
 * du secret attendu.
 */
export function safeEqual(a: string, b: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
