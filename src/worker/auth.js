import { HttpError, parseCookies, serializeCookie, clearCookie, redirect } from './http.js';
import { b64urlDecode, randomToken, sha256Hex, pkceChallenge, timingSafeEqual } from './crypto.js';
import { deviceLabel } from './device.js';

export const SESSION_COOKIE = '__Host-mm_session';
const OAUTH_COOKIE = '__Host-mm_oauth';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const TOUCH_INTERVAL_MS = 10 * 60 * 1000; // limit database writes
const OAUTH_TTL_SECONDS = 600;

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

function redirectUri(request, env) {
  return `${env.APP_ORIGIN || new URL(request.url).origin}/auth/google/callback`;
}

function failRedirect(code) {
  const res = redirect(`/?auth_error=${code}`);
  res.headers.append('set-cookie', clearCookie(OAUTH_COOKIE));
  return res;
}

// ---------------------------------------------------------------- login start
export async function startGoogleLogin(request, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return failRedirect('not_configured');

  const state = randomToken(16);
  const verifier = randomToken(32);
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(request, env),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: await pkceChallenge(verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  const res = redirect(`${GOOGLE_AUTH_URL}?${params}`);
  res.headers.append('set-cookie', serializeCookie(OAUTH_COOKIE, `${state}.${verifier}`, OAUTH_TTL_SECONDS));
  return res;
}

// ------------------------------------------------------------- id_token checks
export function readIdTokenClaims(idToken) {
  const parts = String(idToken ?? '').split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  } catch {
    return null;
  }
}

// The token comes straight from Google's token endpoint over TLS, authenticated with our
// client secret, so (per Google's docs) checking the claims is enough; no signature check needed.
export function claimsAreValid(claims, clientId, nowMs) {
  if (!claims || typeof claims !== 'object') return false;
  const issuerOk = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  return (
    issuerOk &&
    claims.aud === clientId &&
    typeof claims.sub === 'string' && claims.sub !== '' &&
    typeof claims.exp === 'number' && claims.exp * 1000 > nowMs &&
    typeof claims.email === 'string' && claims.email !== '' &&
    (claims.email_verified === true || claims.email_verified === 'true')
  );
}

function cleanProfile(claims) {
  const email = claims.email.slice(0, 320);
  const name = String(claims.name || email.split('@')[0]).slice(0, 200);
  const picture =
    typeof claims.picture === 'string' && claims.picture.startsWith('https://') && claims.picture.length <= 500
      ? claims.picture
      : null;
  return { sub: claims.sub, email, name, picture };
}

// ------------------------------------------------------------- login callback
export async function finishGoogleLogin(request, env, db, ctx) {
  const url = new URL(request.url);
  if (url.searchParams.get('error')) return failRedirect('cancelled');

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const saved = parseCookies(request.headers.get('cookie'))[OAUTH_COOKIE] ?? '';
  const [savedState, verifier] = saved.split('.');
  if (!code || !state || !savedState || !verifier || !timingSafeEqual(state, savedState)) {
    return failRedirect('state');
  }

  let tokenResponse;
  try {
    tokenResponse = await ctx.fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri(request, env),
        grant_type: 'authorization_code',
        code_verifier: verifier,
      }),
    });
  } catch {
    return failRedirect('google');
  }
  if (!tokenResponse.ok) return failRedirect('google');

  const body = await tokenResponse.json().catch(() => null);
  const claims = readIdTokenClaims(body?.id_token);
  if (!claimsAreValid(claims, env.GOOGLE_CLIENT_ID, ctx.now())) return failRedirect('google');

  const now = ctx.now();
  const userId = await db.upsertUserFromGoogle(cleanProfile(claims), now);

  const token = randomToken(32);
  await db.createSession({
    userId,
    tokenHash: await sha256Hex(token), // only the hash is stored; the token lives in the cookie
    device: deviceLabel(request.headers.get('user-agent') ?? ''),
    now,
    expiresAt: now + SESSION_TTL_MS,
  });

  const res = redirect('/');
  res.headers.append('set-cookie', serializeCookie(SESSION_COOKIE, token, SESSION_TTL_MS / 1000));
  res.headers.append('set-cookie', clearCookie(OAUTH_COOKIE));
  return res;
}

// ------------------------------------------------------------------- sessions
/** Returns { sessionId, user } for a valid session cookie, otherwise null. */
export async function requireSession(request, db, ctx) {
  const token = parseCookies(request.headers.get('cookie'))[SESSION_COOKIE];
  if (!token || token.length > 200) return null;

  const row = await db.findSessionByTokenHash(await sha256Hex(token));
  if (!row) return null;

  const now = ctx.now();
  if (row.expires_at <= now) {
    await db.deleteSessionById(row.session_id);
    return null;
  }
  if (now - row.last_seen_at > TOUCH_INTERVAL_MS) await db.touchSession(row.session_id, now);

  return {
    sessionId: row.session_id,
    user: { id: row.user_id, email: row.email, name: row.name, picture: row.picture },
  };
}

export function requireSessionOr401(session) {
  if (!session) throw new HttpError(401, 'unauthenticated');
  return session;
}

export const sessionCookieCleared = () => clearCookie(SESSION_COOKIE);
