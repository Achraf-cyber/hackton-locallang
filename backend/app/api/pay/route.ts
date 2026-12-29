import { NextRequest } from "next/server";
import { handleApiError } from "../../../lib/apiError";
import { buyCreditPack } from "../../../lib/payments";
import { resolveWebUser } from "../../../lib/webUser";

/**
 * Achète un pack de crédits (paiement simulé, voir lib/payments.ts) pour
 * l'utilisateur de la session. Le corps de la requête est ignoré : ni
 * l'utilisateur ni le montant ne sont choisis par le client.
 */
export async function POST(request: NextRequest) {
  try {
    const { user, anonymous } = await resolveWebUser(request);
    if (anonymous) {
      return Response.json({ error: "Connexion requise." }, { status: 401 });
    }

    const { paidCreditsLeft } = await buyCreditPack(user.id);
    return Response.json({ status: "confirmed", paidCreditsLeft });
  } catch (err) {
    return handleApiError("api/pay", err);
  }
}
