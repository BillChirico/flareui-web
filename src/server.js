import { createHash } from 'node:crypto';
import { createServer as createHttpServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.js';
import { galleryView, profileFormView, profileView } from './gallery.js';
import { homeView, loginView, messageView, page, privacyView } from './html.js';
import { categories, createProfileStore, maxCodeLength, ProfileInputError } from './profiles.js';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));
const defaultDatabase = fileURLToPath(new URL('../data/flareui.sqlite', import.meta.url));
const maxBodyBytes = 2 * 1024 * 1024 + 2 * maxCodeLength + 32 * 1024;
const profileRoute = /^\/profiles\/([a-f0-9-]{36})(?:\/(edit|delete|image))?$/;
const publicRoute = /^\/(?:site\.css|site\.js|gallery\.css|assets\/[a-z0-9-]+\.(?:png|gif|webp|ttf|txt))$/;
const nextPages = new Set(['/', '/profiles', '/profiles/new', '/profiles/mine']);
const types = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

function redirect(res, path) {
  res.writeHead(303, { Location: path });
  res.end();
}

function loginPath(next) {
  return '/login?next=' + encodeURIComponent(next);
}

function securityHeaders(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self'",
    "form-action 'self'", "frame-ancestors 'none'", "base-uri 'none'", "object-src 'none'",
  ].join('; '));
}

function assetVersion(bytes) {
  return createHash('sha256').update(bytes).digest('hex').slice(0, 16);
}

async function versionedAsset(path) {
  const bytes = await readFile(publicDirectory + path.slice(1));
  return path + '?v=' + assetVersion(bytes);
}

async function serveAsset(url, req, res) {
  const path = url.pathname;
  try {
    const bytes = await readFile(publicDirectory + path.slice(1));
    const extension = extname(path);
    const shellAsset = extension === '.js' || extension === '.css';
    const matchesVersion = !shellAsset || url.searchParams.get('v') === assetVersion(bytes);
    res.writeHead(200, {
      'Content-Type': types[extension],
      'Content-Length': bytes.length,
      'Cache-Control': matchesVersion ? 'public, max-age=3600' : 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
  return true;
}

class FormError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function readProfileForm(req, origin) {
  const contentType = req.headers['content-type'] ?? '';
  if (!/^multipart\/form-data\s*;/i.test(contentType)) {
    req.resume();
    throw new FormError('Send the profile using the share form.', 415);
  }
  if (Number(req.headers['content-length']) > maxBodyBytes) {
    req.resume();
    throw new FormError('The submission is too large. Use a screenshot under 2 MiB.', 413);
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxBodyBytes) {
      req.resume();
      throw new FormError('The submission is too large. Use a screenshot under 2 MiB.', 413);
    }
    chunks.push(chunk);
  }

  let data;
  try {
    data = await new Request(origin, {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: Buffer.concat(chunks, length),
    }).formData();
  } catch {
    throw new FormError('The profile submission couldn’t be read.', 400);
  }
  const fields = {};
  for (const name of ['title', 'description', 'category', 'code']) {
    const value = data.get(name);
    fields[name] = typeof value === 'string' ? value : '';
  }
  for (const name of ['editModeCode', 'resolution']) {
    const value = data.get(name);
    if (typeof value === 'string') fields[name] = value;
  }
  const photo = data.get('screenshot');
  if (photo instanceof File && photo.size > 0) {
    fields.image = { type: photo.type, bytes: Buffer.from(await photo.arrayBuffer()) };
  }
  fields.removeImage = data.get('removeImage') === '1';
  return fields;
}

export function createServer({
  origin = 'http://localhost:3000',
  databasePath = defaultDatabase,
  clientId,
  clientSecret,
  fetchImpl,
} = {}) {
  const appUrl = new URL(origin);
  if (!['http:', 'https:'].includes(appUrl.protocol) || appUrl.href !== appUrl.origin + '/') {
    throw new Error('APP_ORIGIN must be an HTTP or HTTPS origin without a path.');
  }
  if (Boolean(clientId) !== Boolean(clientSecret)) {
    throw new Error('Set both Discord client credentials to enable sign-in.');
  }
  if (clientId && appUrl.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(appUrl.hostname)) {
    throw new Error('Discord sign-in requires an HTTPS APP_ORIGIN outside localhost.');
  }
  origin = appUrl.origin;

  if (databasePath !== ':memory:') mkdirSync(dirname(resolve(databasePath)), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
  const store = createProfileStore(db);
  const auth = createAuth({ db, origin, clientId, clientSecret, fetchImpl });

  async function handle(req, res) {
    securityHeaders(res);
    const url = new URL(req.url, origin);
    const { pathname: path, searchParams } = url;
    const method = req.method;
    const read = method === 'GET' || method === 'HEAD';
    const user = auth.userFor(req);
    const render = async (options, status = 200) => {
      const styles = options.active === 'profiles' ? ['/site.css', '/gallery.css'] : ['/site.css'];
      // Read versions when rendering so changes to public files also work without a server restart.
      const [script, ...stylesheets] = await Promise.all(['/site.js', ...styles].map(versionedAsset));
      const markup = page({ user, ...options, script, stylesheets });
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(method === 'HEAD' ? undefined : markup);
    };
    const showMessage = (status, title, detail) => render({ title, content: messageView(title, detail) }, status);
    const notFound = () => showMessage(404, 'Page not found', 'This page may have moved, or the profile may have been removed.');
    const showForm = (options = {}, status = 200) => render({
      title: options.profile ? 'Edit Profile' : 'Share a Profile',
      active: 'profiles',
      content: profileFormView({ categories, ...options }),
    }, status);

    // The session cookie authorizes writes. A matching Origin also binds each form to this site.
    if (method === 'POST' && req.headers.origin !== origin) {
      req.resume();
      return showMessage(403, 'Request blocked', 'Open the page on the main FlareUI site and submit the form again.');
    }
    if (url.origin !== origin) return notFound();
    if (read && publicRoute.test(path) && await serveAsset(url, req, res)) return;

    if (method === 'GET' && path === '/auth/discord') {
      return auth.begin(req, res, searchParams.get('next'));
    }
    if (method === 'GET' && path === '/auth/discord/callback') {
      return auth.callback(req, res, url);
    }
    if (method === 'POST' && path === '/auth/logout') {
      req.resume();
      return auth.logout(req, res);
    }
    if (read && path === '/') return render({ active: 'home', content: homeView() });
    if (read && path === '/privacy') return render({ title: 'Privacy', content: privacyView() });
    if (read && path === '/login') {
      const requested = searchParams.get('next');
      const next = nextPages.has(requested) ? requested : '/profiles';
      if (user) return redirect(res, next);
      return render({
        title: 'Sign In',
        content: loginView({ next, enabled: auth.enabled, error: searchParams.has('error') }),
      });
    }
    if (read && (path === '/profiles' || path === '/profiles/mine')) {
      const mine = path.endsWith('/mine');
      if (mine && !user) return redirect(res, loginPath(path));
      const query = (searchParams.get('q') ?? '').trim().slice(0, 120);
      const requestedCategory = searchParams.get('category');
      const category = categories.some(({ id }) => id === requestedCategory) ? requestedCategory : '';
      const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'recent';
      const result = store.list({ query, category, sort, ownerId: mine ? user.id : '', page: searchParams.get('page') });
      return render({
        title: mine ? 'My Profiles' : 'Community Profiles',
        active: 'profiles',
        content: galleryView({ result, query, category, sort, categories, mine }),
      });
    }

    const match = path.match(profileRoute);
    const [, id, action] = match ?? [];
    if (read && action === 'image') {
      const image = store.image(id);
      if (!image) return notFound();
      res.writeHead(200, { 'Content-Type': image.type, 'Content-Length': image.bytes.length });
      return res.end(method === 'HEAD' ? undefined : image.bytes);
    }
    if (read && id && !action) {
      const profile = store.get(id);
      if (!profile) return notFound();
      return render({
        title: profile.title,
        description: profile.description || 'A community profile for the FlareUI addon.',
        active: 'profiles',
        content: profileView({
          profile,
          categoryLabel: categories.find(({ id }) => id === profile.category)?.label,
          user,
          saved: user?.id === profile.authorId && searchParams.get('saved') === '1',
        }),
      });
    }
    if (method === 'POST' && action === 'delete') {
      req.resume();
      if (!user) return redirect(res, loginPath('/profiles/mine'));
      return store.remove(id, user.id) ? redirect(res, '/profiles/mine') : notFound();
    }
    if ((read || method === 'POST') && (path === '/profiles/new' || action === 'edit')) {
      if (!user) {
        req.resume();
        return redirect(res, loginPath(id ? '/profiles/mine' : '/profiles/new'));
      }
      const profile = id ? store.get(id) : null;
      if (id && profile?.authorId !== user.id) {
        req.resume();
        return notFound();
      }
      if (read) return showForm({ profile });

      let values;
      try {
        values = await readProfileForm(req, origin);
        const saved = id ? store.update(id, user.id, values) : store.create(user, values);
        if (!saved) return notFound();
        return redirect(res, '/profiles/' + saved.id + '?saved=1');
      } catch (error) {
        if (!(error instanceof ProfileInputError || error instanceof FormError)) throw error;
        const formValues = values && {
          title: values.title.slice(0, 80),
          description: values.description.slice(0, 1000),
          category: values.category,
          resolution: values.resolution?.slice(0, 32) ?? profile?.resolution,
          code: values.code.slice(0, maxCodeLength),
          editModeCode: values.editModeCode?.slice(0, maxCodeLength) ?? profile?.editModeCode,
          removeImage: values.removeImage,
        };
        return showForm({ profile, values: formValues, error: error.message }, error.status ?? 422);
      }
    }
    if (!read) req.resume();
    return notFound();
  }

  const server = createHttpServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error('FlareUI request failed:', error);
      if (res.headersSent) return res.destroy();
      if (res.destroyed) return;
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(page({
        title: 'Request failed',
        content: messageView('Something went wrong', 'FlareUI couldn’t complete the request. Please try again.'),
      }));
    });
  });
  server.requestTimeout = 30_000;
  server.on('close', () => db.close());
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '127.0.0.1';
  const origin = process.env.APP_ORIGIN ?? 'http://localhost:' + port;
  const server = createServer({
    origin,
    databasePath: process.env.DATABASE_PATH || defaultDatabase,
    clientId: process.env.DISCORD_CLIENT_ID,
    clientSecret: process.env.DISCORD_CLIENT_SECRET,
  });
  server.listen(port, host, () => console.log('FlareUI is ready at ' + origin));
}
