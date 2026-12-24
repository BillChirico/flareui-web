export class CommunityInputError extends Error {}

export const profileLimits = { perDay: 5, total: 30 };
const reportsPerDay = 20;
const reservedNames = new Set(['malkkav', 'flareui', 'flareuiteam', 'admin', 'administrator', 'moderator']);

const nameKey = (name) => name.normalize('NFKC').toLowerCase();
const dayAgo = () => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

function readName(value) {
  const name = typeof value === 'string' ? value.normalize('NFC').trim().replace(/ {2,}/g, ' ') : '';
  const length = [...name].length;
  // Combining marks are allowed because many scripts need them. Control and invisible characters are not.
  if (length < 2 || length > 32 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _.'-]*$/u.test(name)) {
    throw new CommunityInputError('Use 2 to 32 letters, numbers, spaces, dots, dashes, apostrophes, or underscores. Start with a letter or number.');
  }
  return name;
}

// Site names, reports, and bans. Needs the profiles table, so create the profile store first.
export function createCommunity(db, { adminIds = [] } = {}) {
  const admins = new Set(adminIds);
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      discord_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_key TEXT NOT NULL UNIQUE,
      banned_at TEXT
    ) STRICT;
    CREATE TABLE IF NOT EXISTS reports (
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      reporter_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (profile_id, reporter_id)
    ) STRICT;
  `);

  const selectMember = db.prepare('SELECT name, banned_at AS bannedAt FROM members WHERE discord_id = ?');
  const selectNameOwner = db.prepare('SELECT discord_id AS id FROM members WHERE name_key = ?');
  const saveName = db.prepare(`
    INSERT INTO members (discord_id, name, name_key) VALUES (?, ?, ?)
    ON CONFLICT (discord_id) DO UPDATE SET name = excluded.name, name_key = excluded.name_key
  `);
  const renameProfiles = db.prepare('UPDATE profiles SET author_name = ? WHERE author_id = ?');
  const countProfiles = db.prepare(`
    SELECT count(*) AS total, coalesce(sum(created_at > ?), 0) AS today FROM profiles WHERE author_id = ?
  `);
  const selectAuthor = db.prepare('SELECT author_id AS id, author_name AS name FROM profiles WHERE id = ?');
  const removeProfile = db.prepare('DELETE FROM profiles WHERE id = ?');
  const removeProfiles = db.prepare('DELETE FROM profiles WHERE author_id = ?');
  // Authors from before site names existed have no member row yet. Their ID stands in as the name key.
  const banMember = db.prepare(`
    INSERT INTO members (discord_id, name, name_key, banned_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (discord_id) DO UPDATE SET banned_at = excluded.banned_at
  `);
  const unbanMember = db.prepare('UPDATE members SET banned_at = NULL WHERE discord_id = ?');
  const selectBanned = db.prepare(`
    SELECT discord_id AS id, name, banned_at AS bannedAt FROM members WHERE banned_at IS NOT NULL ORDER BY banned_at DESC
  `);
  const countReports = db.prepare('SELECT count(*) AS today FROM reports WHERE reporter_id = ? AND created_at > ?');
  const saveReport = db.prepare(`
    INSERT INTO reports (profile_id, reporter_id, reason, created_at) VALUES (?, ?, ?, ?)
    ON CONFLICT (profile_id, reporter_id) DO UPDATE SET reason = excluded.reason, created_at = excluded.created_at
  `);
  const dropReports = db.prepare('DELETE FROM reports WHERE profile_id = ?');
  const selectReports = db.prepare(`
    SELECT r.profile_id AS profileId, r.reason, r.created_at AS createdAt, p.title, p.author_name AS authorName
    FROM reports r JOIN profiles p ON p.id = r.profile_id ORDER BY r.created_at DESC LIMIT 200
  `);

  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return {
    // Adds the public site name to a Discord identity. The Discord name itself is never shown.
    identify(identity) {
      if (!identity) return null;
      const member = selectMember.get(identity.id);
      return {
        id: identity.id,
        name: member?.name ?? '',
        banned: Boolean(member?.bannedAt),
        admin: admins.has(identity.id),
      };
    },

    setName(id, value) {
      const name = readName(value);
      const key = nameKey(name);
      if (reservedNames.has(key.replace(/[^\p{L}\p{N}]/gu, '')) && !admins.has(id)) {
        throw new CommunityInputError('That name is reserved. Choose another one.');
      }
      transaction(() => {
        const taken = selectNameOwner.get(key);
        if (taken && taken.id !== id) throw new CommunityInputError('That name is taken. Choose another one.');
        saveName.run(id, name, key);
        renameProfiles.run(name, id);
      });
      return name;
    },

    // Why this member can't publish another profile right now, or an empty string.
    publishBlock(user) {
      if (user.admin) return '';
      const { total, today } = countProfiles.get(dayAgo(), user.id);
      if (total >= profileLimits.total) {
        return `You can share up to ${profileLimits.total} profiles. Delete one to make room.`;
      }
      if (today >= profileLimits.perDay) {
        return `You can share up to ${profileLimits.perDay} new profiles in 24 hours. Please try again later.`;
      }
      return '';
    },

    report(profileId, user, value) {
      const reason = typeof value === 'string' ? value.trim() : '';
      if (reason.length < 3 || reason.length > 500 || reason.includes('\0')) {
        throw new CommunityInputError('Describe the problem in 3 to 500 characters.');
      }
      if (countReports.get(user.id, dayAgo()).today >= reportsPerDay) {
        throw new CommunityInputError('You’ve sent a lot of reports today. Please contact us on Discord instead.');
      }
      saveReport.run(profileId, user.id, reason, new Date().toISOString());
    },

    reports: () => selectReports.all(),
    dismissReports: (profileId) => dropReports.run(profileId).changes > 0,
    removeProfile: (profileId) => removeProfile.run(profileId).changes === 1,
    banned: () => selectBanned.all(),
    unban: (id) => unbanMember.run(id).changes === 1,

    // Blocks a profile's author from publishing and removes everything they have shared.
    banAuthor(profileId) {
      const author = selectAuthor.get(profileId);
      if (!author || admins.has(author.id)) return false;
      transaction(() => {
        banMember.run(author.id, author.name, 'id:' + author.id, new Date().toISOString());
        removeProfiles.run(author.id);
      });
      return true;
    },
  };
}
