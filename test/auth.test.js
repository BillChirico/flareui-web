import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createAuth } from '../src/auth.js';

const origin = 'https://flareui.example';
const callbackPath = '/auth/discord/callback';
const identity = { id: '298241295364341760', name: 'Flare Raider' };

function response() {
  return {
    headers: new Map(),
    setHeader(name, value) { this.headers.set(name.toLowerCase(), value); },
    getHeader(name) { return this.headers.get(name.toLowerCase()); },
    end() {},
  };
}

function request(cookie = '') {
  return { headers: { cookie } };
}

function cookieFor(res, suffix) {
  return res.getHeader('Set-Cookie').find((cookie) => cookie.split('=')[0].endsWith(suffix));
}

function cookieHeader(cookie) {
  return cookie.split(';')[0];
}

function flow(auth, next) {
  const res = response();
  auth.begin(request(), res, next);
  assert.equal(res.statusCode, 303);
  const location = new URL(res.getHeader('Location'));
  const cookie = cookieFor(res, 'flareui_discord');
  const callback = new URL(callbackPath, origin);
  callback.searchParams.set('state', location.searchParams.get('state'));
  callback.searchParams.set('code', 'provider-code');
  return { res, location, cookie, callback };
}

function setup(t, overrides = {}) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const options = { db, origin, clientId: 'test-client', clientSecret: 'test-secret', ...overrides };
  return { db, auth: createAuth(options), options };
}

function provider(url) {
  if (url === 'https://discord.com/api/oauth2/token') {
    return Response.json({ token_type: 'Bearer', access_token: 'access-token', expires_in: 604800,
      refresh_token: 'refresh-token', scope: 'identify' });
  }
  assert.equal(url, 'https://discord.com/api/v10/users/@me');
  return Response.json({ id: identity.id, username: 'flareraider', global_name: identity.name, avatar: null,
    discriminator: '0', public_flags: 0 });
}

test('starts a Discord identify grant and preserves an allowlisted destination through PKCE', async (t) => {
  const calls = [];
  const { auth } = setup(t, { fetchImpl: async (url, init) => {
    calls.push([url, init]);
    return provider(url);
  } });
  const { location, cookie, callback } = flow(auth, '/profiles/new');

  assert.equal(location.origin + location.pathname, 'https://discord.com/oauth2/authorize');
  assert.equal(location.searchParams.get('scope'), 'identify');
  assert.equal(location.searchParams.get('response_type'), 'code');
  assert.equal(location.searchParams.get('client_id'), 'test-client');
  assert.equal(location.searchParams.get('redirect_uri'), origin + callbackPath);
  assert.equal(location.searchParams.get('code_challenge_method'), 'S256');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /; Secure/);

  const res = response();
  await auth.callback(request(cookieHeader(cookie)), res, callback);

  assert.equal(res.statusCode, 303);
  assert.equal(res.getHeader('Location'), '/profiles/new');
  assert.equal(calls[0][1].body.get('code'), 'provider-code');
  assert.equal(calls[0][1].body.get('client_secret'), 'test-secret');
  assert.equal(calls[0][1].body.get('grant_type'), 'authorization_code');
  assert.equal(calls[0][1].body.get('redirect_uri'), origin + callbackPath);
  assert.equal(createHash('sha256').update(calls[0][1].body.get('code_verifier')).digest('base64url'),
    location.searchParams.get('code_challenge'));
  assert.equal(new Headers(calls[1][1].headers).get('Authorization'), 'Bearer access-token');
  const session = cookieFor(res, 'flareui_session');
  assert.match(session, /HttpOnly/);
  assert.match(session, /SameSite=Lax/);
  assert.match(session, /; Secure/);
  assert.doesNotMatch(session, /access-token|refresh-token/);
  assert.deepEqual(auth.userFor(request(cookieHeader(session))), identity);
});

test('rejects a mismatched browser and consumes a valid OAuth transaction only once', async (t) => {
  let calls = 0;
  const exchange = Promise.withResolvers();
  const { auth } = setup(t, { fetchImpl: async (url) => {
    calls++;
    if (url.endsWith('/oauth2/token')) await exchange.promise;
    return provider(url);
  } });
  const first = flow(auth, '/profiles');
  const second = flow(auth, '/profiles');

  const mismatched = response();
  await auth.callback(request(cookieHeader(second.cookie)), mismatched, first.callback);
  assert.equal(mismatched.getHeader('Location'), '/login?error=1');
  assert.equal(calls, 0);

  const success = response();
  const replay = response();
  const callbacks = [
    auth.callback(request(cookieHeader(first.cookie)), success, first.callback),
    auth.callback(request(cookieHeader(first.cookie)), replay, first.callback),
  ];
  exchange.resolve();
  await Promise.all(callbacks);

  assert.equal(success.getHeader('Location'), '/profiles');
  assert.equal(replay.getHeader('Location'), '/login?error=1');
  assert.equal(calls, 2);
});

test('rejects expired Discord transactions before contacting Discord', async (t) => {
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  let calledDiscord = false;
  const { auth } = setup(t, { fetchImpl: () => { calledDiscord = true; } });
  const { cookie, callback } = flow(auth, '/profiles/new');
  now += 10 * 60 * 1000;
  const res = response();
  await auth.callback(request(cookieHeader(cookie)), res, callback);
  assert.equal(res.getHeader('Location'), '/login?error=1');
  assert.equal(calledDiscord, false);
});

test('restricts redirect destinations and keeps sessions valid across app instances until logout', async (t) => {
  const { auth, options } = setup(t, { fetchImpl: provider });
  const { cookie, callback } = flow(auth, '//outside.example');
  const login = response();
  await auth.callback(request(cookieHeader(cookie)), login, callback);
  assert.equal(login.getHeader('Location'), '/profiles');

  const session = request(cookieHeader(cookieFor(login, 'flareui_session')));
  const restarted = createAuth(options);
  assert.deepEqual(restarted.userFor(session), identity);

  const logout = response();
  restarted.logout(session, logout);
  assert.equal(logout.statusCode, 303);
  assert.equal(logout.getHeader('Location'), '/profiles');
  assert.match(cookieFor(logout, 'flareui_session'), /Max-Age=0/);
  assert.equal(auth.userFor(session), null);
});

test('skips authentication when Discord credentials are unavailable', (t) => {
  const { auth } = setup(t, { clientId: '', clientSecret: '' });
  const res = response();
  assert.equal(auth.enabled, false);
  assert.equal(auth.userFor(request()), null);
  auth.begin(request(), res, '/profiles/new');
  assert.equal(res.getHeader('Location'), '/login?unavailable=1');
});

test('rejects a failed Discord user lookup without issuing a session', async (t) => {
  const { auth } = setup(t, { fetchImpl: (url) => url.endsWith('/users/@me')
    ? new Response('Unavailable', { status: 503 }) : provider(url) });
  const { cookie, callback } = flow(auth, '/profiles/new');
  const res = response();

  await auth.callback(request(cookieHeader(cookie)), res, callback);

  assert.equal(res.getHeader('Location'), '/login?error=1&next=%2Fprofiles%2Fnew');
  assert.equal(cookieFor(res, 'flareui_session'), undefined);
});
