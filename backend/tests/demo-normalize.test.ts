import { describe, expect, it } from "vitest";
import { normalizeDemoForm } from "../lib/demo/normalize";
import { generateRecepissePdf } from "../lib/demo/pdf";
import { demoFormStateSchema } from "../lib/demo/types";

describe("normalizeDemoForm", () => {
  it.each([
    ["null", null],
    ["un texte", "bonjour"],
    ["un objet vide", {}],
    ["des sections nulles", { demandeur: null, filiation: 3, documents: "x" }],
    ["des champs du mauvais type", { demandeur: { nom: 42, prenoms: "", genre: null }, filiation: { nomPere: [] } }],
    ["des documents invalides", { documents: [null, { type: "autre", fileName: 1, sizeBytes: -5 }] }],
  ])("produit une demande valide et imprimable à partir de %s", async (_label, raw) => {
    const payload = normalizeDemoForm(raw);
    expect(demoFormStateSchema.safeParse(payload).success).toBe(true);
    await expect(
      generateRecepissePdf({ referenceCode: "DEMO-1", submittedAt: new Date().toISOString(), payload }),
    ).resolves.toBeInstanceOf(Uint8Array);
  });

  it("garde les valeurs reçues et ignore les clés inconnues", () => {
    const payload = normalizeDemoForm({
      demandeur: { nom: "Ouédraogo", role: "admin" },
      documents: [{ type: "piece_identite", fileName: "cnib.pdf", sizeBytes: 12 }],
      paymentReference: "PAY-1",
    });
    expect(payload.demandeur.nom).toBe("Ouédraogo");
    expect(payload.demandeur).not.toHaveProperty("role");
    expect(payload.documents).toEqual([{ type: "piece_identite", fileName: "cnib.pdf", sizeBytes: 12 }]);
    expect(payload.paymentReference).toBe("PAY-1");
  });
});
