import { createHash, randomBytes } from 'node:crypto';

const flowLifetime = 10 * 60;
const sessionLifetime = 14 * 24 * 60 * 60;
const randomToken = () => randomBytes(32).toString('base64url');
const digest = (value) => createHash('sha256').update(value).digest('base64url');
const isToken = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
const destinations = new Set(['/', '/profiles', '/profiles/new', '/profiles/mine']);

function readCookie(req, name) {
  const prefix = name + '=';
  const matches = (req.headers.cookie ?? '').split(';').map((part) => part.trim())
    .filter((part) => part.startsWith(prefix));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(prefix.length);
  return isToken(token) ? token : null;
}

function redirect(res, location, cookies = []) {
  res.statusCode = 303;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (cookies.length) res.setHeader('Set-Cookie', cookies);
  res.end();
}

export function createAuth({ db, origin, clientId, clientSecret, fetchImpl = fetch }) {
  const secure = new URL(origin).protocol === 'https:';
  const prefix = secure ? '__Host-' : '';
  const sessionCookie = prefix + 'flareui_session';
  const flowCookie = prefix + 'flareui_discord';
  const redirectUri = new URL('/auth/discord/callback', origin).href;
  const enabled = Boolean(clientId && clientSecret);

  function cookie(name, value, maxAge) {
    return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS discord_oauth_flows (
      state_hash TEXT PRIMARY KEY,
      browser_hash TEXT NOT NULL UNIQUE,
      verifier TEXT NOT NULL,
      destination TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS discord_sessions (
      token_hash TEXT PRIMARY KEY,
      discord_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS discord_oauth_expiry ON discord_oauth_flows(expires_at);
    CREATE INDEX IF NOT EXISTS discord_session_expiry ON discord_sessions(expires_at);
  `);

  const insertFlow = db.prepare('INSERT INTO discord_oauth_flows VALUES (?, ?, ?, ?, ?)');
  const expireFlows = db.prepare('DELETE FROM discord_oauth_flows WHERE expires_at <= ?');
  const dropFlow = db.prepare('DELETE FROM discord_oauth_flows WHERE browser_hash = ?');
  // Claim the state in a single write before exchanging the one-time authorization code.
  const consumeFlow = db.prepare(`
    DELETE FROM discord_oauth_flows WHERE state_hash = ? AND browser_hash = ? AND expires_at > ?
    RETURNING verifier, destination
  `);
  const insertSession = db.prepare('INSERT INTO discord_sessions VALUES (?, ?, ?, ?)');
  const readSession = db.prepare(`
    SELECT discord_id AS id, display_name AS name FROM discord_sessions WHERE token_hash = ? AND expires_at > ?
  `);
  const expireSessions = db.prepare('DELETE FROM discord_sessions WHERE expires_at <= ?');
  const dropSession = db.prepare('DELETE FROM discord_sessions WHERE token_hash = ?');

  function begin(req, res, next) {
    if (!enabled) return redirect(res, '/login?unavailable=1');

    const state = randomToken();
    const browserToken = randomToken();
    const verifier = randomToken();
    const previousFlow = readCookie(req, flowCookie);
    expireFlows.run(Date.now());
    if (previousFlow) dropFlow.run(digest(previousFlow));
    insertFlow.run(digest(state), digest(browserToken), verifier,
      destinations.has(next) ? next : '/profiles', Date.now() + flowLifetime * 1000);

    const authorize = new URL('https://discord.com/oauth2/authorize');
    authorize.search = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: 'identify',
      state,
      code_challenge: digest(verifier),
      code_challenge_method: 'S256',
    });
    redirect(res, authorize.href, [cookie(flowCookie, browserToken, flowLifetime)]);
  }

  async function discordIdentity(code, verifier) {
    const tokenResponse = await fetchImpl('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
    if (!tokenResponse.ok) return null;

    const token = await tokenResponse.json();
    if (typeof token?.token_type !== 'string' || token.token_type.toLowerCase() !== 'bearer' ||
      typeof token.access_token !== 'string' || token.access_token.length > 4096 ||
      !/^[A-Za-z0-9._~+/-]+=*$/.test(token.access_token)) return null;

    const userResponse = await fetchImpl('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bearer ${token.access_token}` },
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
    if (!userResponse.ok) return null;

    const user = await userResponse.json();
    if (typeof user?.id !== 'string' || !/^[1-9][0-9]{0,19}$/.test(user.id)) return null;
    const names = [user.global_name, user.username];
    const name = names.map((value) => typeof value === 'string' ? value.trim() : '')
      .find((value) => value.length > 0 && value.length <= 80);
    return name ? { id: user.id, name } : null;
  }

  async function callback(req, res, url) {
    if (!enabled) return redirect(res, '/login?unavailable=1');
    const browserToken = readCookie(req, flowCookie);
    const states = url.searchParams.getAll('state');
    if (!browserToken || states.length !== 1 || !isToken(states[0])) return redirect(res, '/login?error=1');

    const flow = consumeFlow.get(digest(states[0]), digest(browserToken), Date.now());
    if (!flow) return redirect(res, '/login?error=1');
    const clearFlow = cookie(flowCookie, '', 0);
    const retry = '/login?error=1&next=' + encodeURIComponent(flow.destination);

    const codes = url.searchParams.getAll('code');
    if (url.searchParams.has('error') || codes.length !== 1 || !codes[0] || codes[0].length > 2048) {
      return redirect(res, retry, [clearFlow]);
    }

    let identity;
    try {
      identity = await discordIdentity(codes[0], flow.verifier);
    } catch {
      return redirect(res, retry, [clearFlow]);
    }
    if (!identity) return redirect(res, retry, [clearFlow]);

    const token = randomToken();
    const now = Date.now();
    expireSessions.run(now);
    insertSession.run(digest(token), identity.id, identity.name, now + sessionLifetime * 1000);
    const previousSession = readCookie(req, sessionCookie);
    if (previousSession) dropSession.run(digest(previousSession));
    redirect(res, flow.destination, [clearFlow, cookie(sessionCookie, token, sessionLifetime)]);
  }

  function userFor(req) {
    if (!enabled) return null;
    const token = readCookie(req, sessionCookie);
    if (!token) return null;
    const session = readSession.get(digest(token), Date.now());
    return session ? { id: session.id, name: session.name } : null;
  }

  function logout(req, res) {
    const session = readCookie(req, sessionCookie);
    if (session) dropSession.run(digest(session));
    const flow = readCookie(req, flowCookie);
    if (flow) dropFlow.run(digest(flow));
    redirect(res, '/profiles', [cookie(sessionCookie, '', 0), cookie(flowCookie, '', 0)]);
  }

  return { enabled, userFor, begin, callback, logout };
}
