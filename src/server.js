import { createHash } from 'node:crypto';
import { createServer as createHttpServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.js';
import { CommunityInputError, createCommunity } from './community.js';
import { accountView, adminView, galleryView, profileFormView, profileView } from './gallery.js';
import { homeView, loginView, messageView, page, privacyView } from './html.js';
import { categories, createProfileStore, maxCodeLength, ProfileInputError } from './profiles.js';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));
const defaultDatabase = fileURLToPath(new URL('../data/flareui.sqlite', import.meta.url));
const maxBodyBytes = 2 * 1024 * 1024 + 2 * maxCodeLength + 32 * 1024;
const maxFieldsBytes = 16 * 1024;
const profileRoute = /^\/profiles\/([a-f0-9-]{36})(?:\/(edit|delete|image|report|ban))?$/;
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

// Small text-only forms, such as a site name or a report.
async function readFields(req) {
  if (!/^application\/x-www-form-urlencoded\b/i.test(req.headers['content-type'] ?? '')) {
    req.resume();
    throw new FormError('Send this using the form on the site.', 415);
  }
  let length = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > maxFieldsBytes) {
      req.resume();
      throw new FormError('The submission is too large.', 413);
    }
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks, length).toString('utf8'));
}

export function createServer({
  origin = 'http://localhost:3000',
  databasePath = defaultDatabase,
  clientId,
  clientSecret,
  adminIds = [],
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
  if (adminIds.some((id) => !/^[1-9][0-9]{0,19}$/.test(id))) {
    throw new Error('ADMIN_DISCORD_IDS must be numeric Discord user IDs separated by commas.');
  }
  origin = appUrl.origin;

  if (databasePath !== ':memory:') mkdirSync(dirname(resolve(databasePath)), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
  const store = createProfileStore(db);
  const community = createCommunity(db, { adminIds });
  const auth = createAuth({ db, origin, clientId, clientSecret, fetchImpl });

  async function handle(req, res) {
    securityHeaders(res);
    const url = new URL(req.url, origin);
    const { pathname: path, searchParams } = url;
    const method = req.method;
    const read = method === 'GET' || method === 'HEAD';
    const user = community.identify(auth.userFor(req));
    const render = async (options, status = 200) => {
      const styles = options.active === 'profiles' ? ['/site.css', '/gallery.css'] : ['/site.css'];
      // Read versions when rendering so changes to public files also work without a server restart.
      const [script, ...stylesheets] = await Promise.all(['/site.js', ...styles].map(versionedAsset));
      const markup = page({ user, origin, path, ...options, script, stylesheets });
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

    const showAccount = (options = {}, status = 200) => render({
      title: 'Site Name',
      active: 'profiles',
      content: accountView({ user, ...options }),
    }, status);
    const showBanned = () => showMessage(403, 'Sharing is turned off', 'This account can’t share profiles or send reports. Contact us on Discord if you think this is a mistake.');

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

    if (path === '/account' && (read || method === 'POST')) {
      if (!user) {
        req.resume();
        return redirect(res, loginPath('/profiles/mine'));
      }
      const requested = searchParams.get('next');
      const next = nextPages.has(requested) ? requested : '/profiles/mine';
      if (read) return showAccount({ next });
      if (user.banned) {
        req.resume();
        return showBanned();
      }
      let name = '';
      try {
        name = (await readFields(req)).get('name') ?? '';
        community.setName(user.id, name);
        return redirect(res, next);
      } catch (error) {
        if (!(error instanceof CommunityInputError || error instanceof FormError)) throw error;
        return showAccount({ next, name: name.slice(0, 64), error: error.message }, error.status ?? 422);
      }
    }
    if (user?.admin && read && path === '/admin') {
      return render({
        title: 'Moderation',
        active: 'profiles',
        content: adminView({ reports: community.reports(), banned: community.banned() }),
      });
    }
    if (user?.admin && method === 'POST' && (path === '/admin/dismiss' || path === '/admin/unban')) {
      let id;
      try {
        id = (await readFields(req)).get('id') ?? '';
      } catch (error) {
        if (!(error instanceof FormError)) throw error;
        return showMessage(error.status, 'Request not completed', error.message);
      }
      if (path === '/admin/dismiss') community.dismissReports(id);
      else community.unban(id);
      return redirect(res, '/admin');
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
        image: profile.hasImage ? `/profiles/${profile.id}/image` : undefined,
        active: 'profiles',
        content: profileView({
          profile,
          categoryLabel: categories.find(({ id }) => id === profile.category)?.label,
          user,
          saved: user?.id === profile.authorId && searchParams.get('saved') === '1',
          reported: Boolean(user) && searchParams.get('reported') === '1',
        }),
      });
    }
    if (method === 'POST' && action === 'delete') {
      req.resume();
      if (!user) return redirect(res, loginPath('/profiles/mine'));
      if (store.remove(id, user.id)) return redirect(res, '/profiles/mine');
      return user.admin && community.removeProfile(id) ? redirect(res, '/admin') : notFound();
    }
    if (method === 'POST' && action === 'ban') {
      req.resume();
      return user?.admin && community.banAuthor(id) ? redirect(res, '/admin') : notFound();
    }
    if (method === 'POST' && action === 'report') {
      if (!user || user.banned) {
        req.resume();
        return user ? showBanned() : redirect(res, loginPath('/profiles'));
      }
      const profile = store.get(id);
      if (!profile || profile.authorId === user.id) {
        req.resume();
        return notFound();
      }
      try {
        const reason = (await readFields(req)).get('reason');
        // The profile may have been deleted while the report was being sent.
        if (!store.get(id)) return notFound();
        community.report(id, user, reason);
        return redirect(res, `/profiles/${id}?reported=1`);
      } catch (error) {
        if (!(error instanceof CommunityInputError || error instanceof FormError)) throw error;
        return showMessage(error.status ?? 422, 'Report not sent', error.message);
      }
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
      if (user.banned) {
        req.resume();
        return showBanned();
      }
      if (!user.name) {
        req.resume();
        return redirect(res, '/account?next=' + encodeURIComponent(id ? '/profiles/mine' : '/profiles/new'));
      }
      const blocked = id ? '' : community.publishBlock(user);
      if (blocked) {
        req.resume();
        return showMessage(429, 'Profile limit reached', blocked);
      }
      if (read) return showForm({ profile });

      let values;
      try {
        values = await readProfileForm(req, origin);
        // Reading the form takes time. Check again so a ban or parallel submissions can't slip past.
        if (community.identify(user).banned) return showBanned();
        const limit = id ? '' : community.publishBlock(user);
        if (limit) return showMessage(429, 'Profile limit reached', limit);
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
        origin,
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
    adminIds: (process.env.ADMIN_DISCORD_IDS ?? '').split(',').map((id) => id.trim()).filter(Boolean),
  });
  server.listen(port, host, () => console.log('FlareUI is ready at ' + origin));
}
