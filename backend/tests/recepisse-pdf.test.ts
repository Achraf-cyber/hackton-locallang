import { PDFDocument, StandardFonts } from "pdf-lib";
import { beforeAll, describe, expect, it } from "vitest";
import { generateRecepissePdf, toPrintable } from "../lib/demo/pdf";
import { EMPTY_FORM_STATE } from "../lib/demo/types";

describe("récépissé PDF", () => {
  let supported: Set<number>;

  beforeAll(async () => {
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
    supported = new Set(font.getCharacterSet());
  });

  it.each([
    ["Hélène Çà — N° 3", "Hélène Çà — N° 3"],
    ["Tɩɛndrebeogo", "Tiendrebeogo"],
    ["Zʋʋngo", "Zuungo"],
    ["Mɔɔrẽ", "Moore"],
    ["ɲɛ\u0303", "nye"],
    ["Ŋa", "Nga"],
    ["a\n\tb", "a b"],
    ["中", "?"],
  ])("rend %j imprimable", (input, expected) => {
    expect(toPrintable(input, supported)).toBe(expected);
  });

  it("génère un PDF pour un nom mooré", async () => {
    const pdf = await generateRecepissePdf({
      referenceCode: "DEMO-2026-000001",
      submittedAt: "2026-12-29T12:00:00.000Z",
      payload: {
        ...EMPTY_FORM_STATE,
        demandeur: { ...EMPTY_FORM_STATE.demandeur, nom: "Tɩɛndrebeogo", prenoms: "Kõnɛ" },
      },
    });
    expect(Buffer.from(pdf.subarray(0, 5)).toString()).toBe("%PDF-");
  });
});
