import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const output = { result: { translated: "TRAD", audioUrl: "http://x/a.ogg" }, steps: [], timings: {} };

vi.mock("../lib/orchestrator", () => ({
  voiceToVoice: vi.fn(async () => output),
  explainPhoto: vi.fn(async () => output),
}));
vi.mock("../lib/webUser", () => ({
  resolveWebUser: vi.fn(async () => ({ user: { id: "user-1", preferredLang: "dyu" }, anonymous: false })),
}));
vi.mock("../lib/identity", () => ({ getChatContext: vi.fn(async () => []) }));
vi.mock("../lib/quota", () => ({
  QUOTA_REACHED_MESSAGES: { fr: "quota" },
  checkAndConsumeQuota: vi.fn(async () => ({ allowed: true })),
}));
vi.mock("../lib/db", () => ({
  prisma: { interaction: { create: vi.fn(async () => ({})) }, user: { update: vi.fn() } },
}));

import { POST as photo } from "../app/api/photo/route";
import { POST as voice } from "../app/api/voice/route";
import { checkAndConsumeQuota } from "../lib/quota";

const MB = 1024 * 1024;

function makeRequest(file?: File): NextRequest {
  const form = new FormData();
  if (file) form.append("file", file);
  return new NextRequest("http://localhost/api/upload", { method: "POST", body: form });
}

describe("envoi de fichiers", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["voix absente", voice, undefined],
    ["voix trop lourde", voice, new File([new Uint8Array(20 * MB + 1)], "a.ogg")],
    ["photo absente", photo, undefined],
    ["photo trop lourde", photo, new File([new Uint8Array(15 * MB + 1)], "a.png", { type: "image/png" })],
    ["photo d'un mauvais type", photo, new File(["x"], "a.txt", { type: "text/plain" })],
  ])("%s : 400 sans consommer le quota", async (_label, handler, file) => {
    expect((await handler(makeRequest(file))).status).toBe(400);
    expect(checkAndConsumeQuota).not.toHaveBeenCalled();
  });

  it.each([
    ["voix", voice, new File(["x"], "a.ogg", { type: "audio/ogg" })],
    ["photo", photo, new File(["x"], "a.png", { type: "image/png" })],
  ])("%s valide : 200 et une requête consommée", async (_label, handler, file) => {
    expect((await handler(makeRequest(file))).status).toBe(200);
    expect(checkAndConsumeQuota).toHaveBeenCalledOnce();
  });
});
