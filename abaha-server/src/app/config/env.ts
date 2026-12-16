import dotenv from "dotenv";

// Real environment variables win over .env, so production needs no .env file.
dotenv.config({ quiet: true });

type NodeEnv = "development" | "production" | "test";
type LogLevel = "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";

interface EnvConfig {
  PORT: number;
  NODE_ENV: NodeEnv;
  LOG_LEVEL: LogLevel;
  DATABASE_URL: string;
  // Comma-separated in .env so extra frontend origins (preview deploys, a
  // second domain) can be allowed without a code change.
  CLIENT_URL: string[];
  BACKEND_URL: string;
  // Set to "true" behind a reverse proxy so express resolves the real client IP.
  TRUST_PROXY: boolean;
  JWT_ACCESS_SECRET: string;
  ACCESS_TOKEN_TTL_MINUTES: number;
  REFRESH_TOKEN_TTL_DAYS: number;
  BCRYPT_SALT_ROUNDS: number;
  // Shared parent domain (e.g. ".abaha.com") when client and API are on subdomains.
  COOKIE_DOMAIN?: string;
  MAX_IMAGE_SIZE_MB: number;
  MAX_IMAGES_PER_REQUEST: number;
  MAX_AUDIO_SIZE_MB: number;
  // Google sign-in (OAuth 2.0 web client). Optional: without them the server
  // still boots and Google sign-in reports "not configured".
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  // Must exactly match an "Authorized redirect URI" in Google Cloud Console.
  GOOGLE_REDIRECT_URI: string;
  // Admin portal origin, used to build password-reset links.
  ADMIN_URL: string;
  // The public site's on-demand revalidation endpoint (abaha-client
  // /api/revalidate). Optional: without it the site still refreshes within
  // its short cache lifetime.
  FRONTEND_REVALIDATE_URL?: string;
  REVALIDATE_SECRET?: string;
}

const NODE_ENVS: NodeEnv[] = ["development", "production", "test"];
const LOG_LEVELS: LogLevel[] = ["fatal", "error", "warn", "info", "debug", "trace", "silent"];

const toUrl = (key: string, value: string): string => {
  try {
    return new URL(value).toString().replace(/\/+$/, "");
  } catch {
    throw new Error(`Environment variable ${key} must be a valid URL, received "${value}"`);
  }
};

const toNumber = (key: string, fallback: number, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}): number => {
  const raw = process.env[key];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`Environment variable ${key} must be a number between ${min} and ${max}, received "${raw}"`);
  }
  return value;
};

const toOneOf = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  const raw = process.env[key] ?? fallback;
  if (!allowed.includes(raw as T)) {
    throw new Error(`Environment variable ${key} must be one of ${allowed.join(", ")}, received "${raw}"`);
  }
  return raw as T;
};

const loadEnvVariable = (): EnvConfig => {
  const requiredEnvVariable: string[] = [
    "PORT",
    "NODE_ENV",
    "DATABASE_URL",
    "CLIENT_URL",
    "BACKEND_URL",
    "JWT_ACCESS_SECRET",
    "BCRYPT_SALT_ROUNDS",
  ];

  requiredEnvVariable.forEach((key) => {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable ${key}`);
    }
  });

  return {
    PORT: toNumber("PORT", 5000, { max: 65535 }),
    NODE_ENV: toOneOf("NODE_ENV", NODE_ENVS, "development"),
    LOG_LEVEL: toOneOf("LOG_LEVEL", LOG_LEVELS, "info"),
    DATABASE_URL: toUrl("DATABASE_URL", process.env.DATABASE_URL as string),
    CLIENT_URL: (process.env.CLIENT_URL as string).split(",").map((url) => toUrl("CLIENT_URL", url.trim())),
    BACKEND_URL: toUrl("BACKEND_URL", process.env.BACKEND_URL as string),
    TRUST_PROXY: process.env.TRUST_PROXY === "true",
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET as string,
    ACCESS_TOKEN_TTL_MINUTES: toNumber("ACCESS_TOKEN_TTL_MINUTES", 15),
    REFRESH_TOKEN_TTL_DAYS: toNumber("REFRESH_TOKEN_TTL_DAYS", 7),
    BCRYPT_SALT_ROUNDS: toNumber("BCRYPT_SALT_ROUNDS", 12, { min: 10, max: 15 }),
    COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
    MAX_IMAGE_SIZE_MB: toNumber("MAX_IMAGE_SIZE_MB", 5, { min: 0.1, max: 50 }),
    MAX_IMAGES_PER_REQUEST: toNumber("MAX_IMAGES_PER_REQUEST", 10, { max: 50 }),
    MAX_AUDIO_SIZE_MB: toNumber("MAX_AUDIO_SIZE_MB", 40, { min: 1, max: 200 }),
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || undefined,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || undefined,
    GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI
      ? toUrl("GOOGLE_REDIRECT_URI", process.env.GOOGLE_REDIRECT_URI)
      : `${toUrl("BACKEND_URL", process.env.BACKEND_URL as string)}/api/v1/auth/google/callback`,
    ADMIN_URL: process.env.ADMIN_URL ? toUrl("ADMIN_URL", process.env.ADMIN_URL) : "http://localhost:3001",
    FRONTEND_REVALIDATE_URL: process.env.FRONTEND_REVALIDATE_URL
      ? toUrl("FRONTEND_REVALIDATE_URL", process.env.FRONTEND_REVALIDATE_URL)
      : undefined,
    REVALIDATE_SECRET: process.env.REVALIDATE_SECRET || undefined,
  };
};

// Refresh tokens are opaque random values (hashed in the database), so the
// access-token secret is the only signing secret today. Add any new token
// secret (reset password, OTP ticket, ...) to this list.
const assertSecretsAreDistinct = (config: EnvConfig): void => {
  const secrets: Array<[string, string]> = [["JWT_ACCESS_SECRET", config.JWT_ACCESS_SECRET]];

  const MIN_LENGTH = 32;
  const weak = secrets.filter(([, value]) => value.length < MIN_LENGTH);
  if (weak.length > 0) {
    throw new Error(
      `These signing secrets are shorter than ${MIN_LENGTH} characters: ` +
        `${weak.map(([name]) => name).join(", ")}. Generate each with ` +
        `"openssl rand -base64 48".`,
    );
  }

  for (let i = 0; i < secrets.length; i += 1) {
    for (let j = i + 1; j < secrets.length; j += 1) {
      const [nameA, valueA] = secrets[i]!;
      const [nameB, valueB] = secrets[j]!;
      if (valueA === valueB) {
        throw new Error(
          `${nameA} and ${nameB} are the same value. Every token type must be ` +
            `signed with its own secret — generate a separate one for each with ` +
            `"openssl rand -base64 48".`,
        );
      }
    }
  }
};

export const envVars = loadEnvVariable();
assertSecretsAreDistinct(envVars);

export const isProduction = envVars.NODE_ENV === "production";

const isLocalUrl = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(url);

/**
 * Settings that let the API start but are wrong for a live server. Logged as
 * warnings at startup (see server.ts) so a misconfigured deployment is obvious.
 */
export function configWarnings(): string[] {
  const warnings: string[] = [];
  if (!isProduction && !isLocalUrl(envVars.BACKEND_URL)) {
    warnings.push(
      `NODE_ENV is "${envVars.NODE_ENV}" but BACKEND_URL (${envVars.BACKEND_URL}) is a public address. ` +
        "In development mode password-reset links are returned to whoever asks for them and cookies are not Secure. " +
        'Set NODE_ENV=production on the live server.',
    );
  }
  if (isProduction && (!process.env.ADMIN_URL || isLocalUrl(envVars.ADMIN_URL))) {
    warnings.push(
      `ADMIN_URL is ${process.env.ADMIN_URL ? `"${envVars.ADMIN_URL}"` : "not set (defaults to http://localhost:3001)"}: ` +
        "password-reset links for staff will point there. Set it to the admin portal's public address, e.g. https://admin.example.com.",
    );
  }
  // The admin's sign-in check reads the API's session cookie on the admin's own
  // domain, so on different subdomains the cookie must be shared via COOKIE_DOMAIN.
  if (isProduction && process.env.ADMIN_URL && !isLocalUrl(envVars.ADMIN_URL)) {
    const apiHost = new URL(envVars.BACKEND_URL).hostname;
    const adminHost = new URL(envVars.ADMIN_URL).hostname;
    const domain = envVars.COOKIE_DOMAIN?.replace(/^\./, "").toLowerCase();
    const covers = (host: string) => Boolean(domain) && (host === domain || host.endsWith(`.${domain}`));
    if (apiHost !== adminHost && !(covers(apiHost) && covers(adminHost))) {
      warnings.push(
        `The API (${apiHost}) and admin (${adminHost}) are on different hosts but COOKIE_DOMAIN ` +
          (envVars.COOKIE_DOMAIN ? `("${envVars.COOKIE_DOMAIN}") doesn't cover both` : "is not set") +
          ": signing in will loop back to the login page. Set COOKIE_DOMAIN to the shared parent domain, e.g. .example.com.",
      );
    }
  }
  return warnings;
}
