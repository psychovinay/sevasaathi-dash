import { AppError } from "../utils/AppError.js";

const SESSION_DATA_URL = "https://api.emergent.sh/auth/v1/env/oauth/session-data";

// Exchanges the one-time `session_id` from the Emergent Google redirect for the user's
// verified Google identity. This is the only call to the Emergent auth API; never from the browser.
export async function fetchGoogleIdentity(sessionId) {
  let res;
  try {
    res = await fetch(SESSION_DATA_URL, { headers: { "X-Session-ID": sessionId }, signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new AppError("Google sign-in service is unreachable, try again", 502);
  }
  if (!res.ok) throw new AppError("Google sign-in expired or was already used. Please try again.", 401);
  const data = await res.json();
  if (!data?.email) throw new AppError("Google account has no email", 401);
  return { email: String(data.email).toLowerCase(), name: data.name || data.email, picture: data.picture || "" };
}
