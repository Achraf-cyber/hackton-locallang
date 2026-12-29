import { beforeEach, describe, expect, it, vi } from "vitest";

const env = vi.hoisted(() => ({ TELEGRAM_WEBHOOK_SECRET: undefined as string | undefined }));
const handleUpdate = vi.hoisted(() => vi.fn(async (request: Request) => request.json()));

vi.mock("../lib/env", () => ({ getEnv: () => env }));
vi.mock("../lib/telegram/bot", () => ({ getBot: () => ({}) }));
vi.mock("grammy", () => ({ webhookCallback: () => handleUpdate }));
vi.mock("@vercel/functions", () => ({ waitUntil: vi.fn() }));

import { POST } from "../app/api/telegram/route";

const SECRET = "telegram-webhook-secret";

function makeRequest(token?: string): Request {
  return new Request("http://localhost/api/telegram", {
    method: "POST",
    headers: token ? { "x-telegram-bot-api-secret-token": token } : {},
    body: JSON.stringify({ update_id: 1 }),
  });
}

describe("POST /api/telegram", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    env.TELEGRAM_WEBHOOK_SECRET = SECRET;
  });

  it.each([undefined, "wrong"])("401 et aucun traitement avec le secret %s", async (token) => {
    expect((await POST(makeRequest(token))).status).toBe(401);
    expect(handleUpdate).not.toHaveBeenCalled();
  });

  it("traite la mise à jour avec le bon secret", async () => {
    expect((await POST(makeRequest(SECRET))).status).toBe(200);
    expect(await handleUpdate.mock.results[0].value).toEqual({ update_id: 1 });
  });

  it("reste ouvert quand aucun secret n'est configuré", async () => {
    env.TELEGRAM_WEBHOOK_SECRET = undefined;
    expect((await POST(makeRequest())).status).toBe(200);
    expect(handleUpdate).toHaveBeenCalledOnce();
  });
});
