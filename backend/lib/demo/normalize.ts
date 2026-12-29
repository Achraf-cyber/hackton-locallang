import { z } from "zod";
import type { DemandeurState, DemoFormState, FiliationState } from "./types";

/**
 * Complète une demande DEMO reçue par POST /api/demo/submit.
 *
 * Choix assumé pour la démo : une demande incomplète n'est jamais refusée,
 * chaque valeur absente, vide ou du mauvais type est remplacée par une valeur
 * fictive. Le résultat respecte donc toujours DemoFormState, ce dont dépend
 * la génération du récépissé PDF.
 */
const DEFAULT_DEMANDEUR: DemandeurState = {
  nom: "Inconnu",
  prenoms: "Inconnu",
  genre: "M",
  dateNaissance: "1990-01-01",
  lieuNaissance: "Inconnu",
  domicile: "Inconnu",
  situationMatrimoniale: "celibataire",
  profession: "Sans",
  telephone: "00000000",
  paysNaissance: "BF",
  nationalite: "burkina_faso",
  regionNaissance: "centre",
  provinceNaissance: "kadiogo",
  communeNaissance: "ouagadougou",
  arrondissementNaissance: "",
  typePiece: "cnib",
  numeroPiece: "00000000",
};

const DEFAULT_FILIATION: FiliationState = {
  nomPere: "Inconnu",
  prenomsPere: "Inconnu",
  nomMere: "Inconnu",
  prenomsMere: "Inconnu",
};

const documentSchema = z.object({
  type: z.enum(["acte_naissance", "piece_identite"]).catch("acte_naissance"),
  fileName: z.string().min(1).catch("document.pdf"),
  sizeBytes: z.number().nonnegative().catch(1000),
});

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

/** Garde les clés de `defaults`, avec la valeur reçue si c'est un texte non vide. */
function withDefaults<K extends string>(defaults: Record<K, string>, raw: unknown): Record<K, string> {
  const received = asRecord(raw);
  const result = { ...defaults };
  for (const key of Object.keys(defaults) as K[]) {
    const value = received[key];
    if (typeof value === "string" && value.trim() !== "") result[key] = value;
  }
  return result;
}

export function normalizeDemoForm(raw: unknown): DemoFormState {
  const form = asRecord(raw);
  const documents = Array.isArray(form.documents) ? form.documents : [];
  return {
    demandeur: withDefaults<keyof DemandeurState>({ ...DEFAULT_DEMANDEUR }, form.demandeur),
    filiation: withDefaults<keyof FiliationState>({ ...DEFAULT_FILIATION }, form.filiation),
    documents: documents.map((document) => documentSchema.parse(asRecord(document))),
    paid: true,
    paymentReference:
      typeof form.paymentReference === "string" && form.paymentReference
        ? form.paymentReference
        : "REF-DEMO-PAY",
  };
}
