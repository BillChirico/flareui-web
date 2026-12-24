import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { deflateRawSync, deflateSync } from 'node:zlib';
import { createProfileStore, ProfileInputError } from '../src/profiles.js';

const owner = { id: '10000000000000001', name: 'Éclat' };
const visitor = { id: '10000000000000002', name: 'Moon' };
// A map with WoW-style byte strings, containing addon = FlareUI and an empty profile table.
const cbor = Buffer.from('a2456164646f6e47466c61726555494770726f66696c6580', 'hex');
const encode = (bytes) => `FlareUI1:${deflateRawSync(bytes).toString('base64')}`;
const code = encode(cbor);
const editModeCode = "5 0 1 0 0 0 0 7 UIParent -189.5 84.0 -1 ##$$%,&''%)$+$,$";
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64');
const fields = { title: 'Raid HUD', description: 'Made for healing', category: 'raiding', code };

function openStore(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  return createProfileStore(db);
}

test('persists the normalized profile and cover across database connections', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'flareui-profiles-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'profiles.sqlite');
  const first = new DatabaseSync(path);
  const saved = createProfileStore(first).create(owner, {
    ...fields, title: ' Raid HUD ', description: ' Made for healing  ', code: `\n${code}\n`,
    resolution: ' 3440 × 1440 ', editModeCode: ` ${editModeCode}\n`, image: { type: 'image/png', bytes: png },
  });
  first.close();
  const second = new DatabaseSync(path);
  try {
    const store = createProfileStore(second);
    const loaded = store.get(saved.id);
    assert.deepEqual(loaded, saved);
    assert.equal(loaded.title, 'Raid HUD');
    assert.equal(loaded.description, 'Made for healing');
    assert.equal(loaded.code, code);
    assert.equal(loaded.resolution, '3440x1440');
    assert.equal(loaded.editModeCode, editModeCode);
    assert.equal(loaded.authorName, 'Éclat');
    assert.equal(loaded.hasImage, true);
    assert.match(loaded.createdAt, /^\d{4}-\d{2}-\d{2}T.*Z$/);
    assert.deepEqual(store.image(saved.id), { type: 'image/png', bytes: png });
  } finally {
    second.close();
  }
});

test('upgrades existing profiles and lets owners add, retain, or clear an Edit Mode layout', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const { id } = createProfileStore(db).create(owner, fields);
  db.exec('ALTER TABLE profiles DROP COLUMN edit_mode_code');
  const store = createProfileStore(db);
  assert.equal(store.get(id).editModeCode, '');
  assert.equal(store.get(id).code, code);
  assert.equal(store.update(id, owner.id, { ...fields, editModeCode }).editModeCode, editModeCode);
  assert.equal(store.update(id, visitor.id, { ...fields, editModeCode: '' }), null);
  assert.equal(store.update(id, owner.id, fields).editModeCode, editModeCode);
  assert.equal(store.update(id, owner.id, { ...fields, editModeCode: '  ' }).editModeCode, '');
});

test('upgrades profiles without losing layouts and supports custom resolutions and clearing', (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const { id } = createProfileStore(db).create(owner, { ...fields, editModeCode });
  db.exec('ALTER TABLE profiles DROP COLUMN resolution');
  const store = createProfileStore(db);
  assert.equal(store.get(id).resolution, '');
  assert.equal(store.list({ query: '3024x1964' }).total, 0);
  const updated = store.update(id, owner.id, { ...fields, resolution: '3024 X 1964' });
  assert.equal(updated.editModeCode, editModeCode);
  assert.equal(updated.resolution, '3024x1964');
  assert.equal(store.list({ query: '3024 × 1964' }).profiles[0].resolution, '3024x1964');
  assert.equal(store.update(id, owner.id, fields).resolution, '3024x1964');
  assert.equal(store.update(id, owner.id, { ...fields, resolution: ' ' }).resolution, '');
});

test('shows public profile metadata with category, literal text, and ownership filters', (t) => {
  const store = openStore(t);
  const raid = store.create(owner, { ...fields, title: 'Raid 100% ready' });
  const other = store.create(visitor, { ...fields, title: 'Dungeon HUD', category: 'dungeons' });
  const list = store.list();
  assert.equal(list.total, 2);
  assert.deepEqual(list.profiles.map(({ id }) => id), [other.id, raid.id]);
  assert.equal('code' in list.profiles[0], false);
  assert.equal('editModeCode' in list.profiles[0], false);
  assert.equal('image' in list.profiles[0], false);
  assert.deepEqual(store.list({ sort: 'oldest' }).profiles.map(({ id }) => id), [raid.id, other.id]);
  assert.deepEqual(store.list({ query: 'ÉCLAT', ownerId: owner.id }).profiles.map(({ id }) => id), [raid.id]);
  assert.equal(store.list({ query: '%', category: 'raiding' }).total, 1);
  assert.equal(store.list({ query: 'heal', category: 'dungeons' }).total, 1);
  assert.equal(store.list({ query: '%', ownerId: visitor.id }).total, 0);
});

test('paginates profile metadata and clamps the requested page', (t) => {
  const store = openStore(t);
  for (let index = 0; index < 13; index++) store.create(owner, { ...fields, title: `Raid setup ${index}` });
  const last = store.list({ page: 300 });
  assert.equal(last.page, 2);
  assert.equal(last.pages, 2);
  assert.equal(last.total, 13);
  assert.deepEqual(last.profiles.map(({ title }) => title), ['Raid setup 0']);
  assert.equal(store.list({ page: -1 }).page, 1);
});

test('only owners may edit or remove a profile, and edits can preserve or remove the cover', (t) => {
  const store = openStore(t);
  const saved = store.create(owner, { ...fields, image: { type: 'image/png', bytes: png } });
  assert.equal(store.update(saved.id, visitor.id, { ...fields, title: 'Unowned edit' }), null);
  assert.equal(store.remove(saved.id, visitor.id), false);
  assert.equal(store.get(saved.id).title, fields.title);
  const edited = store.update(saved.id, owner.id, { ...fields, title: 'New title' });
  assert.equal(edited.title, 'New title');
  assert.equal(edited.id, saved.id);
  assert.equal(edited.hasImage, true);
  assert.equal(store.update(saved.id, owner.id, { ...fields, removeImage: true }).hasImage, false);
  assert.equal(store.image(saved.id), null);
  assert.equal(store.remove(saved.id, owner.id), true);
  assert.equal(store.get(saved.id), null);
});

test('rejects malformed input, mislabeled images, and out-of-bounds metadata', (t) => {
  const store = openStore(t);
  for (const patch of [
    { title: 'ok' }, { title: 'x'.repeat(81) }, { description: 'x'.repeat(1001) },
    { category: 'bad' }, { code: 'Other1:AAAA' }, { code: 'FlareUI1:AAAA' },
    { resolution: '0x1080' }, { resolution: '1920' }, { resolution: '1920x1080<script>' },
    { resolution: '123456x1080' }, { resolution: '1920x000' },
    { code: `FlareUI1:${'A'.repeat(256 * 1024)}` },
    { editModeCode: code }, { editModeCode: '5 0 59 incomplete' },
    { editModeCode: editModeCode + '\0' }, { editModeCode: editModeCode.repeat(6000) },
    { image: { type: 'image/jpeg', bytes: png } },
    { image: { type: 'image/svg+xml', bytes: Buffer.from('<svg/>') } },
    { image: { type: 'image/png', bytes: Buffer.alloc(2 * 1024 * 1024 + 1) } },
  ]) {
    assert.throws(() => store.create(owner, { ...fields, ...patch }), ProfileInputError);
  }
  assert.equal(store.list().total, 0);
});

test('checks native compression and the complete CBOR profile envelope', (t) => {
  const store = openStore(t);
  const withMap = Buffer.from('a2656164646f6e67466c61726555496770726f66696c65a14463686174a1476f706163697479fb3fe0000000000000', 'hex');
  const wrongAddon = Buffer.from('a2456164646f6e474f7468657255494770726f66696c6580', 'hex');
  const wrongProfile = Buffer.from('a2456164646f6e47466c61726555494770726f66696c65f5', 'hex');
  const compressedWithExtraByte = Buffer.concat([deflateRawSync(cbor), Buffer.from([0])]);
  const invalid = [
    encode(wrongAddon), encode(wrongProfile), encode(cbor.subarray(0, -1)),
    encode(Buffer.concat([cbor, Buffer.from([0])])),
    `FlareUI1:${compressedWithExtraByte.toString('base64')}`,
    `FlareUI1:${deflateSync(cbor).toString('base64')}`,
    `FlareUI1:${deflateRawSync(Buffer.alloc(4 * 1024 * 1024 + 1)).toString('base64')}`,
  ];
  for (const invalidCode of invalid) {
    assert.throws(() => store.create(owner, { ...fields, code: invalidCode }), ProfileInputError);
  }
  assert.equal(store.create(owner, { ...fields, code: encode(withMap) }).code, encode(withMap));
});

test('accepts a profile with sparse Lua array entries encoded as CBOR undefined', (t) => {
  const store = openStore(t);
  const sparse = Buffer.from('a2456164646f6e47466c61726555494770726f66696c658301f703', 'hex');
  assert.equal(store.create(owner, { ...fields, code: encode(sparse) }).code, encode(sparse));
});
