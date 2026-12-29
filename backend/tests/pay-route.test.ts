import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("../lib/db", () => ({
  prisma: {
    payment: { create: vi.fn(async () => ({ id: "payment-1" })) },
    user: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => ({ id: where.id })),
      update: vi.fn(async () => ({ id: "user-1", paidCreditsLeft: 10 })),
    },
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
  },
}));

vi.mock("../lib/session", () => ({
  SESSION_COOKIE_NAME: "lldp_session",
  verifySession: (token: string) => (token === "valid-token" ? "user-1" : null),
}));

import { POST } from "../app/api/pay/route";
import { prisma } from "../lib/db";

function makeRequest(cookie?: string, body?: unknown): NextRequest {
  return new NextRequest("http://localhost/api/pay", {
    method: "POST",
    headers: cookie ? { cookie: `lldp_session=${cookie}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("POST /api/pay", () => {
  beforeEach(() => vi.clearAllMocks());

  it("crédite l'utilisateur de la session avec le pack standard", async () => {
    const res = await POST(makeRequest("valid-token"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "confirmed", paidCreditsLeft: 10 });
    expect(prisma.payment.create).toHaveBeenCalledWith({
      data: { userId: "user-1", provider: "mock", amountFcfa: 100, creditsGranted: 10, status: "confirmed" },
    });
  });

  it("ignore l'utilisateur et le montant envoyés par le client", async () => {
    await POST(makeRequest("valid-token", { userId: "victim", amountFcfa: 1, creditsRequested: 999999 }));

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { paidCreditsLeft: { increment: 10 } },
    });
  });

  it.each([undefined, "forged-token"])("401 sans session valide (cookie %s)", async (cookie) => {
    const res = await POST(makeRequest(cookie, { userId: "user-1", amountFcfa: 100, creditsRequested: 10 }));

    expect(res.status).toBe(401);
    expect(prisma.payment.create).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
