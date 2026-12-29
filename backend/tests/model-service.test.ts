import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/env", () => ({
  getEnv: () => ({ MODEL_SERVICE_URL: "http://models.test/", TTS_SERVICE_URL: "http://tts.test" }),
}));

import { localize, MODEL_SERVICE_TIMEOUT_MS, speak, toFrench, transcribe } from "../lib/modelService";

const fetchMock = vi.fn<typeof fetch>();

describe("client du service modèles", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("localize traduit puis synthétise, chacun sur son service", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ translated: "I ni ce" }))
      .mockResolvedValueOnce(Response.json({ audio_url: "/audio/a.ogg" }));

    expect(await localize("Merci", "dyu")).toEqual({
      translated: "I ni ce",
      audioUrl: "http://tts.test/audio/a.ogg",
    });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://models.test/translate",
      "http://tts.test/speak",
    ]);
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({ text_fr: "Merci", lang: "dyu" });
    expect(JSON.parse(fetchMock.mock.calls[1][1]?.body as string)).toEqual({ text: "I ni ce", lang: "dyu" });
  });

  it("toFrench et transcribe respectent le contrat d'API", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ text_fr: "Bonjour" }))
      .mockResolvedValueOnce(Response.json({ text: "ne y windiga" }));

    expect(await toFrench("ne y windiga", "mos")).toEqual({ textFr: "Bonjour" });
    expect(await transcribe(Buffer.from("audio"), "a.ogg", "mos")).toEqual({ text: "ne y windiga" });

    const form = fetchMock.mock.calls[1][1]?.body as FormData;
    expect(form.get("lang")).toBe("mos");
    expect((form.get("file") as File).name).toBe("a.ogg");
  });

  it("transmet le statut et le détail d'une erreur HTTP", async () => {
    fetchMock.mockResolvedValueOnce(new Response("modèle en chargement", { status: 503 }));
    await expect(speak("a", "dyu")).rejects.toMatchObject({
      name: "ModelServiceError",
      status: 503,
      message: expect.stringContaining("modèle en chargement"),
    });
  });

  it("signale un service injoignable", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(speak("a", "dyu")).rejects.toThrow("Impossible de joindre le service modèles (/speak): fetch failed");
  });

  it("abandonne un service qui ne répond pas", async () => {
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => realTimeout(10));
    fetchMock.mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );

    await expect(speak("a", "dyu")).rejects.toMatchObject({ name: "ModelServiceError", status: 504 });
    expect(timeout).toHaveBeenCalledWith(MODEL_SERVICE_TIMEOUT_MS);
  });
});
