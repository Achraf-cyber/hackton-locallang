import { createHmac } from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  env: null as null | { GEMINI_API_KEY: string; SESSION_SECRET?: string },
}));

vi.mock("../lib/env", () => ({
  getEnv: () => {
    if (!state.env) throw new Error("Variables d'environnement invalides");
    return state.env;
  },
}));

import { signSession, verifySession } from "../lib/session";

describe("session", () => {
  beforeEach(() => {
    state.env = { GEMINI_API_KEY: "gemini-key", SESSION_SECRET: "s".repeat(32) };
  });

  it("accepte un jeton qu'elle a signé", () => {
    expect(verifySession(signSession("user-1"))).toBe("user-1");
  });

  it("refuse un jeton modifié ou mal formé", () => {
    const signature = signSession("user-1").split(".")[1];
    for (const token of [`user-2.${signature}`, "user-1.", `.${signature}`, "user-1", "user-1.abc", ""]) {
      expect(verifySession(token)).toBeNull();
    }
  });

  it("signe avec SESSION_SECRET, pas avec GEMINI_API_KEY", () => {
    const forged = createHmac("sha256", "gemini-key").update("user-1").digest("hex");
    expect(verifySession(`user-1.${forged}`)).toBeNull();
  });

  it("retombe sur GEMINI_API_KEY sans SESSION_SECRET", () => {
    state.env = { GEMINI_API_KEY: "gemini-key" };
    const expected = createHmac("sha256", "gemini-key").update("user-1").digest("hex");
    expect(signSession("user-1")).toBe(`user-1.${expected}`);
  });

  it("échoue sans configuration au lieu d'utiliser un secret public", () => {
    state.env = null;
    expect(() => signSession("user-1")).toThrow();
    expect(() => verifySession("user-1.abc")).toThrow();
  });
});
