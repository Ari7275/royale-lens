import { config as loadDotenv } from "dotenv";
import { z } from "zod";

loadDotenv();

const envSchema = z.object({
  CR_API_TOKEN: z.string().min(1, "CR_API_TOKEN is required"),
  CR_PLAYER_TAG: z
    .string()
    .min(3)
    .transform((tag) => (tag.startsWith("#") ? tag.toUpperCase() : `#${tag.toUpperCase()}`)),
  CR_API_BASE_URL: z
    .string()
    .url()
    .default("https://api.clashroyale.com/v1")
    .transform((url) => url.replace(/\/+$/, "")),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  META_PLAYER_SAMPLE_SIZE: z.coerce.number().int().positive().default(100),
  META_CONCURRENCY: z.coerce.number().int().positive().default(5),
  /** Prefer Ranked/PoL for competitive meta sampling. */
  META_LEADERBOARD_SOURCE: z
    .enum(["pathOfLegend", "trophy", "auto"])
    .default("pathOfLegend"),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(): AppConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return parsed.data;
}
