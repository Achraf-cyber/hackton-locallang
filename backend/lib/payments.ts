/**
 * MOCK — à remplacer par une vraie intégration Orange Money / Wave / CinetPay
 * avant toute mise en production commerciale. Le schéma Payment et le flux de
 * crédit sont réels et prêts pour cette bascule.
 */
import { prisma } from "./db";

/** Seule offre en vente. Le prix est fixé ici, jamais par le client. */
export const CREDIT_PACK = { amountFcfa: 100, credits: 10 } as const;

/** Enregistre un achat (confirmé immédiatement) et crédite l'utilisateur. */
export async function buyCreditPack(userId: string): Promise<{ paidCreditsLeft: number }> {
  // Une transaction : jamais de paiement confirmé sans crédits, ni l'inverse.
  const [, user] = await prisma.$transaction([
    prisma.payment.create({
      data: {
        userId,
        provider: "mock",
        amountFcfa: CREDIT_PACK.amountFcfa,
        creditsGranted: CREDIT_PACK.credits,
        status: "confirmed",
      },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { paidCreditsLeft: { increment: CREDIT_PACK.credits } },
    }),
  ]);
  return { paidCreditsLeft: user.paidCreditsLeft };
}
