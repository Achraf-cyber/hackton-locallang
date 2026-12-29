import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const env = vi.hoisted(() => ({ ADMIN_API_KEY: undefined as string | undefined }));

vi.mock("../lib/env", () => ({ getEnv: () => env }));
vi.mock("../lib/db", () => ({
  prisma: {
    organization: {
      create: vi.fn(async () => ({ id: "org-1" })),
      findMany: vi.fn(async () => []),
    },
  },
}));

import { GET, POST } from "../app/api/admin/organizations/route";
import { prisma } from "../lib/db";

const KEY = "test-admin-key-0123456789abcdef";

function makeRequest(method: "GET" | "POST", authorization?: string): NextRequest {
  return new NextRequest("http://localhost/api/admin/organizations", {
    method,
    headers: authorization ? { authorization } : {},
    body: method === "POST" ? JSON.stringify({ name: "Mairie", contactEmail: "a@mairie.test" }) : undefined,
  });
}

describe("/api/admin/organizations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    env.ADMIN_API_KEY = KEY;
  });

  it("503 quand ADMIN_API_KEY n'est pas configurée", async () => {
    env.ADMIN_API_KEY = undefined;
    expect((await GET(makeRequest("GET", `Bearer ${KEY}`))).status).toBe(503);
    expect(prisma.organization.findMany).not.toHaveBeenCalled();
  });

  it.each([undefined, "Bearer ", "Bearer wrong", KEY])("401 avec l'en-tête %s", async (header) => {
    expect((await GET(makeRequest("GET", header))).status).toBe(401);
    expect((await POST(makeRequest("POST", header))).status).toBe(401);
    expect(prisma.organization.findMany).not.toHaveBeenCalled();
    expect(prisma.organization.create).not.toHaveBeenCalled();
  });

  it("200 avec la bonne clé", async () => {
    expect((await GET(makeRequest("GET", `Bearer ${KEY}`))).status).toBe(200);
    const res = await POST(makeRequest("POST", `Bearer ${KEY}`));
    expect(await res.json()).toEqual({ id: "org-1" });
  });
});
