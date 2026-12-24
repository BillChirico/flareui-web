import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { profileLimits } from '../src/community.js';
import { createServer } from '../src/server.js';

const origin = 'http://localhost:3000';
const author = { id: '100000000000000001', name: 'Flare Tester' };
const stranger = { id: '100000000000000002', name: 'Another Tester' };
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+b0AwAAAAASUVORK5CYII=', 'base64');

async function fixture(t, options = {}) {
  const server = createServer({ origin, databasePath: ':memory:', ...options });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  return (path, init) => fetch(base + path, { redirect: 'manual', ...init });
}

function profileForm(title) {
  const payload = Buffer.from('a2456164646f6e47466c61726555494770726f66696c6580', 'hex');
  const form = new FormData();
  form.set('title', title);
  form.set('description', 'For raids and dungeons.');
  form.set('category', 'raiding');
  form.set('code', 'FlareUI1:' + deflateRawSync(payload).toString('base64'));
  return form;
}

async function signIn(request, id, name) {
  const start = await request('/auth/discord?next=/profiles/new');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const cookie = start.headers.getSetCookie()[0].split(';')[0];
  const callback = await request('/auth/discord/callback?state=' + state + '&code=' + id, {
    headers: { cookie },
  });
  assert.equal(callback.status, 303);
  assert.equal(callback.headers.get('location'), '/profiles/new');
  const session = callback.headers.getSetCookie().map((line) => line.split(';')[0]).filter((line) => !line.endsWith('=')).join('; ');
  if (name) assert.equal((await post(request, '/account', session, { name })).status, 303);
  return session;
}

function post(request, path, cookie, fields = {}) {
  return request(path, { method: 'POST', headers: { origin, cookie }, body: new URLSearchParams(fields) });
}

// Each Discord account's display name is "Private <id>", which must never reach a page.
const discord = {
  clientId: '100000000000000000',
  clientSecret: 'test-client-secret',
  fetchImpl: async (url, options) => {
    if (String(url).endsWith('/oauth2/token')) {
      const fields = new URLSearchParams(await new Response(options.body).text());
      return Response.json({ access_token: fields.get('code'), token_type: 'Bearer' });
    }
    const id = new Headers(options.headers).get('authorization').split(' ')[1];
    return Response.json({ id, username: 'private' + id, global_name: 'Private ' + id });
  },
};

async function publish(request, cookie, title) {
  return request('/profiles/new', { method: 'POST', headers: { origin, cookie }, body: profileForm(title) });
}

test('the landing page, public gallery, and missing pages work with Discord unconfigured', async (t) => {
  const request = await fixture(t);
  const home = await request('/');
  assert.equal(home.status, 200);
  assert.match(await home.text(), /World of Warcraft: Forever/);
  const gallery = await request('/profiles');
  assert.equal(gallery.status, 200);
  assert.match(await gallery.text(), /profiles/i);
  assert.equal((await request('/assets/brand.png')).headers.get('content-type'), 'image/png');
  assert.equal((await request('/src/server.js')).status, 404);
  assert.equal((await request('/profiles/unknown')).status, 404);
  assert.equal((await request('/profiles/new')).headers.get('location'), '/login?next=%2Fprofiles%2Fnew');
});

test('Get Started offers iTell separately from the FlareUI setup steps', async (t) => {
  const request = await fixture(t);
  const home = await (await request('/')).text();
  const setup = home.split('id="install"')[1].split('</section>')[0];
  const [steps, optional] = setup.split('</ol>');
  assert.doesNotMatch(steps, /itell/i);
  assert.match(optional, /Optional addon/);
  assert.match(optional, />iTell<\/h3>/);
  const description = optional.split('</h3>')[1].match(/<p>([^<]+)<\/p>/)[1];
  assert.match(description, /group chats/i);
  assert.match(description, /reactions/i);
  assert.match(description, /typing indicators/i);
  assert.ok(optional.includes('href="https://www.curseforge.com/wow/addons/itell"'));
  assert.ok(optional.includes('href="https://github.com/BillChirico/iTell"'));
  assert.match(optional, /src="\/assets\/itell.png"/);
  assert.equal((await request('/assets/itell.png')).headers.get('content-type'), 'image/png');
});

test('the iTell preview serves a still frame and links to the animated GIF on demand', async (t) => {
  const request = await fixture(t);
  const home = await (await request('/')).text();
  const addon = home.split('id="itell"')[1].split('</aside>')[0];
  assert.match(addon, /src="\/assets\/itell-preview\.png"/);
  assert.equal((await request('/assets/itell-preview.png')).headers.get('content-type'), 'image/png');
  const gif = '/assets/sidebar-whispers.gif';
  assert.ok(addon.includes(`href="${gif}"`));
  assert.ok(addon.includes(`data-motion-src="${gif}"`));
  assert.doesNotMatch(home, /\ssrc="[^"]+\.gif"/);
  const response = await request(gif);
  assert.equal(response.headers.get('content-type'), 'image/gif');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.toString('ascii', 0, 6), 'GIF89a');
  const frameControl = Buffer.from([0x21, 0xf9, 0x04]);
  assert.notEqual(bytes.indexOf(frameControl), bytes.lastIndexOf(frameControl));
});

test('the shared footer links to FlareUI’s Patreon and Ko-fi', async (t) => {
  const request = await fixture(t);
  for (const path of ['/', '/profiles']) {
    const page = await (await request(path)).text();
    const footer = page.slice(page.indexOf('<footer'));
    assert.match(footer, /<a href="https:\/\/www\.patreon\.com\/malkkav">Support on Patreon /);
    assert.match(footer, /<a href="https:\/\/ko-fi\.com\/malkkav">Send a tip on Ko-fi /);
  }
});

test('the home page asks for support right after the community profiles', async (t) => {
  const request = await fixture(t);
  const home = await (await request('/')).text();
  const order = ['class="profiles-promo', 'id="support"', 'id="install"'].map((mark) => home.indexOf(mark));
  assert.ok(order[0] > 0 && order[0] < order[1] && order[1] < order[2]);
  const support = home.slice(order[1], order[2]);
  assert.ok(support.includes('href="https://www.patreon.com/malkkav"'));
  assert.ok(support.includes('href="https://ko-fi.com/malkkav"'));
});

test('each feature card offers a locally served animation, and two play by themselves', async (t) => {
  const request = await fixture(t);
  const home = await (await request('/')).text();
  const previews = [...home.matchAll(/(?:data-motion-src|\ssrc)="([^"]+-motion\.webp)"/g)].map((match) => match[1]);
  assert.deepEqual(previews, [
    '/assets/unit-frames-motion.webp',
    '/assets/action-bars-motion.webp',
    '/assets/map-quests-motion.webp',
    '/assets/chat-motion.webp',
    '/assets/damage-meter-motion.webp',
    '/assets/radial-motion.webp',
  ]);
  assert.deepEqual(home.match(/\ssrc="[^"]+-motion\.webp"/g), [
    ' src="/assets/unit-frames-motion.webp"', ' src="/assets/radial-motion.webp"',
  ]);

  for (const path of previews) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('content-type'), 'image/webp', path);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path);
    assert.ok(bytes.includes('ANIM'), path);
    assert.notEqual(bytes.indexOf('ANMF'), bytes.lastIndexOf('ANMF'), path);
  }
});

test('page markup selects the version of each client asset that the server is serving', async (t) => {
  const request = await fixture(t);
  for (const [path, expected] of [
    ['/', ['/site.css', '/site.js']],
    ['/profiles', ['/site.css', '/gallery.css', '/site.js']],
  ]) {
    const html = await (await request(path)).text();
    const assets = [...html.matchAll(/(?:href|src)="(\/(?:site\.(?:css|js)|gallery\.css)\?v=([a-f0-9]{16}))"/g)];
    assert.deepEqual(assets.map(([, url]) => url.split('?')[0]), expected, path);
    for (const [, url, version] of assets) {
      const response = await request(url);
      assert.equal(response.status, 200, url);
      const bytes = Buffer.from(await response.arrayBuffer());
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
      assert.equal(version, hash, url);
    }
  }
});

test('Discord requires paired credentials and HTTPS on a public hostname', () => {
  assert.throws(
    () => createServer({ databasePath: ':memory:', clientId: '123' }),
    /both Discord client credentials/,
  );
  assert.throws(
    () => createServer({ origin: 'http://flareui.example', databasePath: ':memory:', clientId: '123', clientSecret: 'secret' }),
    /HTTPS APP_ORIGIN/,
  );
});

test('Discord users can publish, search, edit, and delete their own profile', async (t) => {
  const request = await fixture(t, {
    clientId: '100000000000000000',
    clientSecret: 'test-client-secret',
    fetchImpl: async (url, options) => {
      if (String(url).endsWith('/oauth2/token')) {
        const fields = new URLSearchParams(await new Response(options.body).text());
        return Response.json({ access_token: fields.get('code'), token_type: 'Bearer' });
      }
      const user = options.headers.Authorization?.endsWith(author.id)
        || new Headers(options.headers).get('authorization')?.endsWith(author.id) ? author : stranger;
      return Response.json({ id: user.id, username: user.name, global_name: user.name });
    },
  });
  const cookie = await signIn(request, author.id, author.name);
  const otherCookie = await signIn(request, stranger.id, stranger.name);
  const options = { method: 'POST', headers: { origin, cookie } };
  const form = await (await request('/profiles/new', { headers: { cookie } })).text();
  assert.match(form, /name="resolution"[^>]*list="resolutions"/);
  assert.match(form, /<option value="1920x1080"/);
  assert.match(form, /Blizzard Edit Mode export code <small>Optional<\/small>/);
  assert.match(form, /<textarea name="editModeCode"/);
  const invalid = await request('/profiles/new', { ...options, body: profileForm('<'.repeat(1_000_000)) });
  assert.equal(invalid.status, 422);
  assert.ok((await invalid.text()).length < 12_000);
  const newProfile = profileForm('Bronze <Raid>');
  newProfile.set('resolution', '3440x1440');
  const layout = '5 0 1 0 0 0 0 7 UIParent -189.5 84.0 -1 ##$$%,&%';
  const escapedLayout = layout.replace('&', '&amp;');
  newProfile.set('editModeCode', 'wrong </textarea> code');
  const badLayout = await request('/profiles/new', { ...options, body: newProfile });
  assert.equal(badLayout.status, 422);
  const rejected = await badLayout.text();
  assert.match(rejected, /role="alert">Paste a Blizzard Edit Mode layout code/);
  assert.match(rejected, /wrong &lt;\/textarea&gt; code/);
  assert.match(rejected, /name="resolution"[^>]*value="3440x1440"/);
  assert.ok(rejected.includes(newProfile.get('code')));
  newProfile.set('editModeCode', layout);
  newProfile.set('screenshot', new File([pixel], 'cover.png', { type: 'image/png' }));
  const create = await request('/profiles/new', { ...options, body: newProfile });
  assert.equal(create.status, 303);
  const url = create.headers.get('location').split('?')[0];
  assert.match(url, /^\/profiles\/[a-z0-9-]+$/i);

  const detail = await (await request(url)).text();
  assert.match(detail, /Bronze &lt;Raid&gt;/);
  assert.match(detail, /3440 × 1440/);
  assert.match(detail, /FlareUI1:/);
  const sources = [...detail.matchAll(/<textarea[^>]*data-copy-source[^>]*>([^<]*)<\/textarea>/g)];
  assert.deepEqual(sources.map((match) => match[1]), [newProfile.get('code'), escapedLayout]);
  assert.match(detail, /Copy Edit Mode code/);
  assert.doesNotMatch(detail, /<Raid>/);
  const image = await request(url + '/image');
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), pixel);
  const results = await (await request('/profiles?q=bronze&category=raiding')).text();
  assert.match(results, /Bronze &lt;Raid&gt;/);
  assert.match(results, /3440 × 1440/);
  assert.equal((await request(url + '/edit', { headers: { cookie: otherCookie } })).status, 404);
  assert.equal((await request(url + '/delete', { method: 'POST', headers: { origin, cookie: otherCookie } })).status, 404);
  assert.equal((await request(url + '/delete', { method: 'POST', headers: { origin: 'https://elsewhere.example', cookie } })).status, 403);

  const editor = await (await request(url + '/edit', { headers: { cookie } })).text();
  assert.ok(editor.includes(escapedLayout));
  assert.match(editor, /name="resolution"[^>]*value="3440x1440"/);
  const changes = profileForm('Bronze Dungeon');
  changes.set('resolution', '');
  changes.set('editModeCode', '');
  const edit = await request(url + '/edit', { ...options, body: changes });
  assert.equal(edit.status, 303);
  const edited = await (await request(url)).text();
  assert.match(edited, /Bronze Dungeon/);
  assert.doesNotMatch(edited, /Edit Mode/);
  assert.doesNotMatch(edited, /3440 × 1440/);
  assert.equal(edited.match(/data-copy-source/g).length, 1);
  assert.equal((await request(url + '/image')).status, 200);
  assert.equal((await request(url + '/delete', options)).status, 303);
  assert.equal((await request(url)).status, 404);
});

test('members share under a chosen site name, and their Discord name never appears', async (t) => {
  const request = await fixture(t, discord);
  const cookie = await signIn(request, author.id);
  assert.equal((await request('/profiles/new', { headers: { cookie } })).headers.get('location'), '/account?next=%2Fprofiles%2Fnew');
  assert.equal((await publish(request, cookie, 'Too early')).headers.get('location'), '/account?next=%2Fprofiles%2Fnew');
  const account = await (await request('/account', { headers: { cookie } })).text();
  assert.doesNotMatch(account, /Private 1/);

  for (const name of ['x', '   ', 'a'.repeat(33), '<b>', 'Bad\u202Ename', 'Malkkav', 'M.a l-kkav', 'FlareUI']) {
    assert.equal((await post(request, '/account', cookie, { name })).status, 422, name);
  }
  const saved = await post(request, '/account?next=/profiles/new', cookie, { name: 'Éclat  Two' });
  assert.equal(saved.headers.get('location'), '/profiles/new');
  assert.equal((await post(request, '/account?next=https://elsewhere.example', cookie, { name: 'Éclat Two' })).headers.get('location'), '/profiles/mine');

  const other = await signIn(request, stranger.id);
  assert.equal((await post(request, '/account', other, { name: 'éCLAT two' })).status, 422);

  const url = (await publish(request, cookie, 'Named')).headers.get('location').split('?')[0];
  assert.match(await (await request(url)).text(), /Éclat Two/);
  await post(request, '/account', cookie, { name: 'New Name' });
  for (const page of [url, '/profiles']) {
    const html = await (await request(page, { headers: { cookie } })).text();
    assert.match(html, /New Name/);
    assert.doesNotMatch(html, /Éclat|Private 1|private1/);
  }
});

test('new profiles are limited per day', async (t) => {
  const request = await fixture(t, discord);
  const cookie = await signIn(request, author.id, 'Busy');
  for (let index = 0; index < profileLimits.perDay; index++) {
    assert.equal((await publish(request, cookie, 'Setup ' + index)).status, 303);
  }
  assert.equal((await publish(request, cookie, 'One more')).status, 429);
  assert.equal((await request('/profiles/new', { headers: { cookie } })).status, 429);
});

test('moderators review reports, delete profiles, and ban authors', async (t) => {
  const moderator = '100000000000000009';
  const request = await fixture(t, { ...discord, adminIds: [moderator] });
  const admin = await signIn(request, moderator, 'Malkkav');
  const cookie = await signIn(request, author.id, 'Author');
  const other = await signIn(request, stranger.id);
  const create = async (title) => (await publish(request, cookie, title)).headers.get('location').split('?')[0];
  const first = await create('First');
  const second = await create('Second');

  assert.equal((await request(first + '/report', { method: 'POST', headers: { origin } })).headers.get('location'), '/login?next=%2Fprofiles');
  assert.equal((await post(request, first + '/report', cookie, { reason: 'My own' })).status, 404);
  assert.equal((await post(request, first + '/report', other, { reason: '' })).status, 422);
  assert.equal((await post(request, first + '/report', other, { reason: 'Old reason' })).status, 303);
  assert.equal((await post(request, first + '/report', other, { reason: 'Rude <picture>' })).status, 303);

  for (const headers of [{}, { cookie }, { cookie: other }]) {
    assert.equal((await request('/admin', { headers })).status, 404);
    const page = await (await request(first, { headers })).text();
    assert.doesNotMatch(page, /Ban author|Rude/);
  }
  assert.equal((await post(request, first + '/ban', other)).status, 404);
  assert.equal((await post(request, first + '/delete', other)).status, 404);
  assert.equal((await post(request, '/admin/dismiss', other, { id: first.split('/')[2] })).status, 404);

  const queue = async () => (await request('/admin', { headers: { cookie: admin } })).text();
  assert.match(await queue(), /Rude &lt;picture&gt;/);
  assert.doesNotMatch(await queue(), /Old reason/);
  await post(request, '/admin/dismiss', admin, { id: first.split('/')[2] });
  assert.match(await queue(), /No open reports/);

  // Deleting a profile clears its reports.
  await post(request, first + '/report', other, { reason: 'Again' });
  assert.equal((await post(request, first + '/delete', admin)).status, 303);
  assert.equal((await request(first)).status, 404);
  assert.match(await queue(), /No open reports/);

  assert.equal((await post(request, second + '/ban', admin)).status, 303);
  assert.equal((await request(second)).status, 404);
  assert.equal((await publish(request, cookie, 'Back again')).status, 403);
  assert.equal((await post(request, '/account', cookie, { name: 'Someone else' })).status, 403);
  await post(request, '/admin/unban', admin, { id: author.id });
  assert.match(await queue(), /Nobody is banned/);
  assert.equal((await publish(request, cookie, 'Back again')).status, 303);
});

test('moderators cannot be banned, and their IDs must be numeric', async (t) => {
  const request = await fixture(t, { ...discord, adminIds: [author.id, stranger.id] });
  const cookie = await signIn(request, author.id, 'Malkkav');
  const other = await signIn(request, stranger.id, 'Second');
  const url = (await publish(request, cookie, 'Mine')).headers.get('location').split('?')[0];
  assert.equal((await post(request, url + '/ban', other)).status, 404);
  assert.equal((await request(url)).status, 200);
  assert.throws(() => createServer({ databasePath: ':memory:', adminIds: ['malkkav'] }), /numeric/);
});

test('shared links carry a title, description, and picture', async (t) => {
  const request = await fixture(t, discord);
  const cookie = await signIn(request, author.id, 'Author');
  const home = await (await request('/')).text();
  assert.ok(home.includes(`<meta property="og:image" content="${origin}/assets/social.webp">`));
  assert.equal((await request('/assets/social.webp')).headers.get('content-type'), 'image/webp');
  assert.ok(home.includes('id="discord"'));

  const form = profileForm('Preview "quoted"');
  form.set('screenshot', new File([pixel], 'cover.png', { type: 'image/png' }));
  const created = await request('/profiles/new', { method: 'POST', headers: { origin, cookie }, body: form });
  const url = created.headers.get('location').split('?')[0];
  const page = await (await request(url + '?saved=1')).text();
  assert.ok(page.includes('<meta property="og:title" content="Preview &quot;quoted&quot;">'));
  assert.ok(page.includes(`<meta property="og:url" content="${origin}${url}">`));
  assert.ok(page.includes(`<meta property="og:image" content="${origin}${url}/image">`));
});

test('the hero shows its first picture without scripts and lists the rest for the slideshow', async (t) => {
  const request = await fixture(t);
  const home = await (await request('/')).text();
  const hero = home.slice(home.indexOf('data-slides>'), home.indexOf('</figure>'));
  const images = [...hero.matchAll(/<img src="([^"]+)"[^>]*>/g)];
  assert.deepEqual(images.map(([, src]) => src), [
    '/assets/hero-world.webp', '/assets/hero-before-after.webp', '/assets/hero-make-it-yours.webp',
  ]);
  assert.deepEqual(images.map(([tag]) => tag.includes('is-active')), [true, false, false]);
  assert.deepEqual(images.map(([tag]) => tag.includes('aria-hidden="true"')), [false, true, true]);
  assert.match(hero, /data-slide-controls hidden/);
  assert.equal([...hero.matchAll(/data-slide-to=/g)].length, images.length);
  for (const [, src] of images) assert.equal((await request(src)).headers.get('content-type'), 'image/webp', src);
});
