import { z } from "zod";

const envSchema = z.object({
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY manquant"),
  LLM_MODEL: z.string().min(1).default("google/gemini-2.5-flash"),
  MODEL_SERVICE_URL: z.string().url("MODEL_SERVICE_URL doit être une URL valide"),
  // Space HF dedie a l'ASR (voir model-service/Dockerfile.asr), separe du
  // Space traduction/TTS (MODEL_SERVICE_URL) pour tenir dans 16 Go de RAM
  // chacun. Optionnel : si absent, /transcribe reste sur MODEL_SERVICE_URL
  // (mode "un seul Space", ex. en local).
  ASR_SERVICE_URL: z.string().url("ASR_SERVICE_URL doit être une URL valide").optional(),
  // Space HF dedie a OmniVoice (voir model-service/Dockerfile.omnivoice),
  // separe du Space traduction (NLLB-200-3.3B) : les deux ensemble depassaient
  // 16 Go de RAM et faisaient crasher le Space (OOM). Optionnel : si absent,
  // /speak reste sur MODEL_SERVICE_URL (mode "un seul Space", ex. en local).
  TTS_SERVICE_URL: z.string().url("TTS_SERVICE_URL doit être une URL valide").optional(),
  TELEGRAM_TOKEN: z.string().optional(),
  // Secret partagé avec Telegram (paramètre `secret_token` de setWebhook).
  // Optionnel : si absent, l'origine des mises à jour n'est pas vérifiée.
  TELEGRAM_WEBHOOK_SECRET: z
    .string()
    .regex(/^[A-Za-z0-9_-]{16,256}$/, "TELEGRAM_WEBHOOK_SECRET : 16 à 256 caractères parmi A-Z a-z 0-9 _ -")
    .optional(),
  // URL de CE déploiement Next.js lui-même (pas un Space externe) : sert au
  // bot Telegram pour aller chercher le PDF de récépissé généré par
  // app/api/demo/demandes/[code]/recepisse (voir lib/telegram/bot.ts,
  // commande /recepisse). Optionnel, retombe sur localhost en dev.
  DEMO_BASE_URL: z.string().url("DEMO_BASE_URL doit être une URL valide").default("http://localhost:3000"),
  // Space HF dedie a l'automatisation Playwright du site DEMO (voir
  // automation-service/README.md et lib/demoAutomation.ts) : un navigateur
  // headless ne peut pas tourner dans une fonction serverless Vercel
  // standard. Optionnel : si absent, lib/demoAutomation.ts retombe sur un
  // lancement Playwright EN-PROCESS (dev local uniquement, jamais en prod).
  AUTOMATION_SERVICE_URL: z.string().url("AUTOMATION_SERVICE_URL doit être une URL valide").optional(),
  // Secret de signature du cookie de session (voir lib/session.ts).
  // Optionnel : retombe sur GEMINI_API_KEY pour les déploiements existants.
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET doit faire au moins 32 caractères").optional(),
  // Clé des routes /api/admin/* (voir lib/adminAuth.ts). Optionnelle : si
  // absente, ces routes sont désactivées.
  ADMIN_API_KEY: z.string().min(24, "ADMIN_API_KEY doit faire au moins 24 caractères").optional(),
  DATABASE_URL: z.string().min(1, "DATABASE_URL manquant"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

/**
 * Valide et renvoie les variables d'environnement.
 * Lève une erreur explicite au premier appel si la config est incomplète.
 */
export function getEnv(): Env {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Variables d'environnement invalides:\n${issues}`);
  }

  cached = parsed.data;
  return cached;
}
