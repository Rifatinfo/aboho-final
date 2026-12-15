import { OAuth2Client } from "google-auth-library";
import { envVars } from "./env.js";

let client: OAuth2Client | null | undefined;

/**
 * The Google OAuth client, or null when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
 * are not set (Google sign-in then reports "not configured" instead of the
 * server refusing to boot).
 */
export function getGoogleClient(): OAuth2Client | null {
  if (client !== undefined) return client;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = envVars;
  client =
    GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
      ? new OAuth2Client({
          clientId: GOOGLE_CLIENT_ID,
          clientSecret: GOOGLE_CLIENT_SECRET,
          redirectUri: GOOGLE_REDIRECT_URI,
        })
      : null;
  return client;
}
