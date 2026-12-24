import { randomUUID } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

export const categories = [
  { id: 'general', label: 'All-purpose' },
  { id: 'leveling', label: 'Leveling' },
  { id: 'dungeons', label: 'Dungeons' },
  { id: 'raiding', label: 'Raiding' },
  { id: 'pvp', label: 'PvP' },
  { id: 'controller', label: 'Controller' },
];

export class ProfileInputError extends Error {}

const pageSize = 12;
const maxImageBytes = 2 * 1024 * 1024;
export const maxCodeLength = 256 * 1024;
const maxDecodedBytes = 4 * 1024 * 1024;
const shareTag = 'FlareUI1:';

// WoW serializes Lua strings as CBOR byte strings. Its reader accepts text strings as well.
// Walk the bounded CBOR document without materializing the settings as JavaScript objects.
function verifyProfileEnvelope(data) {
  let offset = 0;

  function take(size) {
    if (size > data.length - offset) throw new Error('Truncated profile');
    const start = offset;
    offset += size;
    return start;
  }

  function argumentSize(info) {
    if (info < 24) return 0;
    if (info > 27) throw new Error('Unsupported CBOR argument');
    return 2 ** (info - 24);
  }

  function readLength(header) {
    const info = header & 31;
    const size = argumentSize(info);
    if (size === 0) return info;
    const start = take(size);
    return size === 8 ? Number(data.readBigUInt64BE(start)) : data.readUIntBE(start, size);
  }

  function readString(header) {
    const size = readLength(header);
    const start = take(size);
    // Envelope labels are short ASCII literals. Lua strings may contain arbitrary bytes.
    return size <= 7 ? data.toString('latin1', start, offset) : '';
  }

  function skip(header, depth) {
    const kind = header >> 5;
    const info = header & 31;
    if (kind < 2) {
      take(argumentSize(info));
      return;
    }
    if (kind === 2 || kind === 3) {
      take(readLength(header));
      return;
    }
    if (kind === 4 || kind === 5) {
      if (depth >= 100) throw new Error('Profile exceeds WoW’s table depth limit');
      const children = readLength(header) * (kind === 5 ? 2 : 1);
      for (let index = 0; index < children; index++) skip(data[take(1)], depth + 1);
      return;
    }
    if (kind === 7) {
      if (info >= 20 && info <= 23) return; // false, true, null, undefined
      if (info >= 25 && info <= 27) {
        take(argumentSize(info)); // floating point numbers
        return;
      }
    }
    throw new Error('Unsupported CBOR type');
  }

  const envelope = data[take(1)];
  if (envelope >> 5 !== 5) throw new Error('Expected a profile map');
  const entries = readLength(envelope);
  let hasAddon = false;
  let hasProfile = false;
  for (let index = 0; index < entries; index++) {
    const key = data[take(1)];
    const keyKind = key >> 5;
    let name = '';
    if (keyKind === 2 || keyKind === 3) name = readString(key);
    else skip(key, 1);

    const value = data[take(1)];
    const valueKind = value >> 5;
    if (name === 'addon') {
      if (hasAddon || (valueKind !== 2 && valueKind !== 3) || readString(value) !== 'FlareUI') {
        throw new Error('Expected FlareUI addon');
      }
      hasAddon = true;
    } else {
      if (name === 'profile') {
        // Both CBOR arrays and maps become Lua tables, including when the profile is empty.
        if (hasProfile || (valueKind !== 4 && valueKind !== 5)) throw new Error('Expected a profile table');
        hasProfile = true;
      }
      skip(value, 1);
    }
  }
  if (!hasAddon || !hasProfile || offset !== data.length) throw new Error('Invalid profile envelope');
}

function validateCode(code) {
  try {
    if (code.length > maxCodeLength || !code.startsWith(shareTag)) throw new Error('Invalid profile tag');
    const base64 = code.slice(shareTag.length);
    const compressed = Buffer.from(base64, 'base64');
    if (compressed.toString('base64') !== base64) throw new Error('Invalid Base64');
    // The addon uses Enum.CompressionMethod.Deflate, which has no zlib or gzip wrapper.
    const { buffer, engine } = inflateRawSync(compressed, { maxOutputLength: maxDecodedBytes, info: true });
    if (engine.bytesWritten !== compressed.length) throw new Error('Unexpected trailing bytes');
    verifyProfileEnvelope(buffer);
  } catch {
    throw new ProfileInputError('Paste a valid FlareUI export from the in-game profile settings.');
  }
}

function validateImage(image) {
  if (image == null) return null;
  const { type, bytes } = image;
  if (!Buffer.isBuffer(bytes) || bytes.length > maxImageBytes) {
    throw new ProfileInputError('Choose a screenshot up to 2 MB.');
  }
  const png = type === 'image/png' && bytes.length >= 24 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
    bytes.toString('ascii', 12, 16) === 'IHDR';
  const jpeg = type === 'image/jpeg' && bytes.length >= 4 &&
    bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = type === 'image/webp' && bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16));
  if (!png && !jpeg && !webp) throw new ProfileInputError('Choose a PNG, JPEG, or WebP screenshot.');
  return image;
}

function readEditModeCode(value) {
  // An older form may omit the field. Only an explicitly blank field clears a saved layout.
  if (value === undefined) return null;
  const code = typeof value === 'string' ? value.trim() : null;
  if (code === '') return '';
  // Match FlareUI's layout detection without assuming a specific Blizzard layout version.
  if (!code || Buffer.byteLength(code) > maxCodeLength || /[\r\n\0]/.test(code) ||
      !/^\d+ \d+ \d+ /.test(code) || !code.includes(' UIParent ')) {
    throw new ProfileInputError('Paste a Blizzard Edit Mode layout code or leave the field blank.');
  }
  return code;
}

function normalizeResolution(value) {
  const match = /^([1-9]\d{2,4}) *[xX×] *([1-9]\d{2,4})$/.exec(value);
  return match ? `${match[1]}x${match[2]}` : null;
}

function readResolution(value) {
  if (value === undefined) return null;
  if (typeof value === 'string' && value.length <= 32) {
    const trimmed = value.trim();
    if (!trimmed) return '';
    const resolution = normalizeResolution(trimmed);
    if (resolution) return resolution;
  }
  throw new ProfileInputError('Enter a screen resolution like 1920x1080 or leave it blank.');
}

function readFields(fields) {
  const title = typeof fields.title === 'string' ? fields.title.trim() : '';
  const description = typeof fields.description === 'string' ? fields.description.trim() : '';
  const code = typeof fields.code === 'string' ? fields.code.trim() : '';
  if (title.length < 3 || title.length > 80 || /[\r\n\u0000]/u.test(title)) {
    throw new ProfileInputError('Enter a title between 3 and 80 characters on one line.');
  }
  if (description.length > 1000 || description.includes('\0')) {
    throw new ProfileInputError('Keep the description to 1,000 characters.');
  }
  if (!categories.some(({ id }) => id === fields.category)) throw new ProfileInputError('Choose a category.');
  const resolution = readResolution(fields.resolution);
  validateCode(code);
  const editModeCode = readEditModeCode(fields.editModeCode);
  return { title, description, resolution, code, editModeCode, category: fields.category, image: validateImage(fields.image) };
}

const metadata = `id, title, description, category, resolution, author_id AS authorId, author_name AS authorName,
  created_at AS createdAt, updated_at AS updatedAt, image_type IS NOT NULL AS hasImage`;
const detail = `${metadata}, code, edit_mode_code AS editModeCode`;
const now = `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`;

function profileRecord(row) {
  return row ? { ...row, hasImage: Boolean(row.hasImage) } : null;
}

export function createProfileStore(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      sequence INTEGER PRIMARY KEY,
      id TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      resolution TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL,
      edit_mode_code TEXT NOT NULL DEFAULT '',
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (${now}),
      updated_at TEXT NOT NULL DEFAULT (${now}),
      image_type TEXT,
      image_bytes BLOB,
      CHECK ((image_type IS NULL) = (image_bytes IS NULL))
    ) STRICT;
    CREATE INDEX IF NOT EXISTS profiles_created ON profiles (created_at, sequence);
    CREATE INDEX IF NOT EXISTS profiles_category ON profiles (category, created_at, sequence);
    CREATE INDEX IF NOT EXISTS profiles_owner ON profiles (author_id, created_at, sequence);
  `);
  const columns = db.prepare('PRAGMA table_info(profiles)').all().map(({ name }) => name);
  if (!columns.includes('edit_mode_code')) {
    db.exec("ALTER TABLE profiles ADD COLUMN edit_mode_code TEXT NOT NULL DEFAULT ''");
  }
  if (!columns.includes('resolution')) {
    db.exec("ALTER TABLE profiles ADD COLUMN resolution TEXT NOT NULL DEFAULT ''");
  }

  // SQLite's built-in lower() only folds ASCII. Profile titles and Discord names can use any script.
  const fold = (value) => value.normalize('NFC').toLowerCase();
  db.function('profile_fold', { deterministic: true }, fold);

  const select = db.prepare(`SELECT ${detail} FROM profiles WHERE id = ?`);
  const selectImage = db.prepare(`SELECT image_type AS type, image_bytes AS bytes FROM profiles WHERE id = ? AND image_type IS NOT NULL`);
  const insert = db.prepare(`
    INSERT INTO profiles (id, title, description, category, resolution, code, edit_mode_code,
      author_id, author_name, image_type, image_bytes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${detail}
  `);
  const selectOwner = db.prepare('SELECT 1 FROM profiles WHERE id = ? AND author_id = ?');
  const edit = db.prepare(`
    UPDATE profiles SET title = ?, description = ?, category = ?, resolution = COALESCE(?, resolution),
      code = ?, updated_at = ${now},
      edit_mode_code = COALESCE(?, edit_mode_code),
      image_type = CASE WHEN ? THEN ? ELSE image_type END,
      image_bytes = CASE WHEN ? THEN ? ELSE image_bytes END
    WHERE id = ? AND author_id = ? RETURNING ${detail}
  `);
  const erase = db.prepare('DELETE FROM profiles WHERE id = ? AND author_id = ?');

  return {
    list({ query = '', category = '', sort = 'recent', ownerId = '', page = 1 } = {}) {
      const conditions = [];
      const params = {};
      const search = fold(query.trim().slice(0, 120));
      if (search) {
        conditions.push(`(instr(profile_fold(title), :query) OR instr(profile_fold(description), :query)
          OR instr(profile_fold(author_name), :query) OR resolution = :resolution)`);
        params.query = search;
        params.resolution = normalizeResolution(search);
      }
      if (category) {
        conditions.push('category = :category');
        params.category = category;
      }
      if (ownerId) {
        conditions.push('author_id = :owner');
        params.owner = ownerId;
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const { total } = db.prepare(`SELECT count(*) AS total FROM profiles ${where}`).get(params);
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const currentPage = Math.max(1, Math.min(pages, Math.trunc(Number(page)) || 1));
      const direction = sort === 'oldest' ? 'ASC' : 'DESC';
      const profiles = db.prepare(`
        SELECT ${metadata} FROM profiles ${where} ORDER BY created_at ${direction}, sequence ${direction}
        LIMIT :limit OFFSET :offset
      `).all({ ...params, limit: pageSize, offset: (currentPage - 1) * pageSize }).map(profileRecord);
      return { profiles, total, page: currentPage, pages };
    },

    get(id) {
      return profileRecord(select.get(id));
    },

    create(user, fields) {
      const { title, description, category, resolution, code, editModeCode, image } = readFields(fields);
      return profileRecord(insert.get(randomUUID(), title, description, category, resolution ?? '', code, editModeCode ?? '',
        user.id, user.name, image?.type ?? null, image?.bytes ?? null));
    },

    update(id, ownerId, fields) {
      if (!selectOwner.get(id, ownerId)) return null;
      const { title, description, category, resolution, code, editModeCode, image } = readFields(fields);
      const replaceImage = Number(Boolean(image || fields.removeImage));
      return profileRecord(edit.get(title, description, category, resolution, code, editModeCode,
        replaceImage, image?.type ?? null, replaceImage, image?.bytes ?? null, id, ownerId));
    },

    remove(id, ownerId) {
      return erase.run(id, ownerId).changes === 1;
    },

    image(id) {
      const image = selectImage.get(id);
      return image ? { type: image.type, bytes: Buffer.from(image.bytes) } : null;
    },
  };
}
