import { json, HttpError, withSecurityHeaders } from './http.js';
import { createDb } from './db.js';
import {
  startGoogleLogin, finishGoogleLogin, requireSession, requireSessionOr401, sessionCookieCleared,
} from './auth.js';
import { parsePrefs } from '../../public/js/prefs.js';

const MAX_BODY_BYTES = 4096;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default {
  fetch: (request, env) => handle(request, env),
};

/** `deps` exists so tests can replace the network and the clock. */
export async function handle(request, env, deps = {}) {
  const ctx = {
    fetch: deps.fetch ?? ((...args) => fetch(...args)),
    now: deps.now ?? (() => Date.now()),
  };
  let response;
  try {
    response = await route(request, env, ctx);
  } catch (err) {
    if (err instanceof HttpError) {
      response = json({ error: err.code }, err.status);
    } else {
      console.error('unhandled error', err);
      response = json({ error: 'server_error' }, 500);
    }
  }
  return withSecurityHeaders(response);
}

function allow(request, ...methods) {
  if (!methods.includes(request.method)) throw new HttpError(405, 'method_not_allowed');
}

// Browsers always send Origin on POST/PUT/DELETE; anything else is rejected (CSRF protection).
function assertSameOrigin(request, url) {
  if (request.headers.get('origin') !== url.origin) throw new HttpError(403, 'bad_origin');
}

async function readJson(request) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) throw new HttpError(413, 'too_large');
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, 'too_large');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
}

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (!path.startsWith('/api/') && !path.startsWith('/auth/')) {
    return env.ASSETS.fetch(request); // the web app itself
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') assertSameOrigin(request, url);
  const db = createDb(env.DB);

  if (path === '/api/health') {
    allow(request, 'GET');
    return json({ ok: true });
  }

  if (path === '/auth/google/start') {
    allow(request, 'GET');
    return startGoogleLogin(request, env);
  }
  if (path === '/auth/google/callback') {
    allow(request, 'GET');
    return finishGoogleLogin(request, env, db, ctx);
  }

  if (path === '/auth/logout') {
    allow(request, 'POST');
    const session = await requireSession(request, db, ctx);
    if (session) await db.deleteSessionById(session.sessionId);
    const res = json({ ok: true });
    res.headers.append('set-cookie', sessionCookieCleared());
    return res;
  }

  if (path === '/api/me') {
    allow(request, 'GET');
    const session = await requireSession(request, db, ctx);
    if (!session) return json({ user: null, settings: null });
    return json({ user: session.user, settings: await db.forUser(session.user.id).getSettings() });
  }

  if (path === '/api/settings') {
    allow(request, 'PUT');
    const session = requireSessionOr401(await requireSession(request, db, ctx));
    const prefs = parsePrefs(await readJson(request));
    if (!prefs) throw new HttpError(400, 'invalid_settings');
    await db.forUser(session.user.id).saveSettings(prefs, ctx.now());
    return json({ settings: prefs });
  }

  if (path === '/api/sessions') {
    allow(request, 'GET');
    const session = requireSessionOr401(await requireSession(request, db, ctx));
    const rows = await db.forUser(session.user.id).listSessions(ctx.now());
    return json({
      sessions: rows.map((r) => ({
        id: r.id,
        device: r.device,
        createdAt: r.created_at,
        lastSeenAt: r.last_seen_at,
        current: r.id === session.sessionId,
      })),
    });
  }

  const sessionMatch = path.match(/^\/api\/sessions\/([^/]+)$/);
  if (sessionMatch) {
    allow(request, 'DELETE');
    const session = requireSessionOr401(await requireSession(request, db, ctx));
    const id = sessionMatch[1];
    if (!UUID.test(id)) throw new HttpError(404, 'not_found');
    const removed = await db.forUser(session.user.id).revokeSession(id);
    if (!removed) throw new HttpError(404, 'not_found'); // also hides other users' sessions
    const res = json({ ok: true });
    if (id === session.sessionId) res.headers.append('set-cookie', sessionCookieCleared());
    return res;
  }

  throw new HttpError(404, 'not_found');
}
