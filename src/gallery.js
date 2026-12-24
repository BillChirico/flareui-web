import { profileLimits } from './community.js';
import { escapeHtml, icon } from './html.js';
import { maxCodeLength } from './profiles.js';

const resolutions = [
  '1280x720', '1280x800', '1366x768', '1600x900', '1920x1080', '1920x1200',
  '2560x1080', '2560x1440', '2560x1600', '3440x1440', '3840x1600', '3840x2160',
  '5120x1440', '5120x2880', '7680x4320',
];

const categoryIcons = {
  general: 'grid',
  leveling: 'map',
  dungeons: 'layers',
  raiding: 'bars',
  pvp: 'swords',
  controller: 'target',
};

const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

function profilePath(profile) {
  return '/profiles/' + encodeURIComponent(profile.id);
}

function dateLabel(date) {
  return dateFormat.format(new Date(date));
}

function profileTags({ category, resolution }, label) {
  return `<div class="profile-tags">
    <span class="profile-tag" data-category="${escapeHtml(category)}">${escapeHtml(label)}</span>
    ${resolution ? `<span class="profile-resolution">${escapeHtml(resolution.replace('x', ' × '))}</span>` : ''}
  </div>`;
}

function profileCover(profile) {
  const category = escapeHtml(profile.category);
  return profile.hasImage
    ? `<div class="profile-cover profile-cover-screenshot" data-category="${category}">
        <img src="${profilePath(profile)}/image" alt="${escapeHtml(profile.title)} interface screenshot" loading="lazy" decoding="async">
      </div>`
    : `<div class="profile-cover profile-cover-default" data-category="${category}" aria-hidden="true">
        <span class="profile-cover-emblem">${icon(categoryIcons[profile.category] ?? 'grid', 30)}</span>
      </div>`;
}

function profileCard(profile, categoryLabel) {
  return `<article class="profile-card">
    ${profileCover(profile)}
    <div class="profile-card-body">
      ${profileTags(profile, categoryLabel)}
      <h2><a href="${profilePath(profile)}">${escapeHtml(profile.title)}</a></h2>
      ${profile.description ? `<p>${escapeHtml(profile.description)}</p>` : ''}
      <div class="profile-card-meta">
        <span>${escapeHtml(profile.authorName)}</span>
        <time datetime="${escapeHtml(profile.createdAt)}">${dateLabel(profile.createdAt)}</time>
      </div>
    </div>
  </article>`;
}

function categoryOptions(categories, selected) {
  return categories.map(({ id, label }) => `<option value="${escapeHtml(id)}"${id === selected ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
}

function pagination({ page, pages }, path, query, category, sort) {
  if (pages < 2) return '';
  function pageLink(number, direction, iconName) {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (category) params.set('category', category);
    if (sort !== 'recent') params.set('sort', sort);
    if (number > 1) params.set('page', number);
    const href = params.size ? `${path}?${params}` : path;
    return `<a class="button button-secondary" href="${escapeHtml(href)}">${icon(iconName, 17)} ${direction}</a>`;
  }

  return `<nav class="gallery-pagination" aria-label="Profile result pages">
    ${page > 1 ? pageLink(page - 1, 'Previous', 'chevron-left') : ''}
    <span>Page ${page} of ${pages}</span>
    ${page < pages ? pageLink(page + 1, 'Next', 'chevron-right') : ''}
  </nav>`;
}

function emptyGallery({ filtered, mine, path }) {
  const title = filtered ? 'No matching profiles' : mine ? 'You haven’t shared a profile yet' : 'No community profiles yet';
  const description = filtered
    ? 'Try a different search or clear the filters.'
    : 'Export your setup from FlareUI in-game and share it here.';
  const action = filtered ? `<a class="button button-secondary" href="${path}">Clear filters</a>` : '';

  return `<div class="gallery-empty">
    <span class="gallery-empty-icon" aria-hidden="true">${icon(filtered ? 'search' : 'layers', 29)}</span>
    <h2>${title}</h2><p>${description}</p>${action}
  </div>`;
}

export function accountView({ user, next = '/profiles/mine', name = user.name, error = '' }) {
  return `<div class="wrap profile-page profile-editor">
    <a class="profile-back" href="/profiles">${icon('chevron-left', 17)} Community profiles</a>
    <header class="profile-detail-header">
      <div>
        <h1>${user.name ? 'Change your site name' : 'Choose a site name'}</h1>
        <p class="muted">This name appears on the profiles you share. Your Discord name isn’t shown.</p>
      </div>
    </header>
    <form class="profile-panel profile-form account-form" method="post" action="/account?next=${encodeURIComponent(next)}">
      ${error ? `<p class="profile-form-error" role="alert">${escapeHtml(error)}</p>` : ''}
      <label class="profile-field"><span>Site name</span>
        <input required name="name" minlength="2" maxlength="32" autocomplete="nickname" value="${escapeHtml(name)}">
        <small>2 to 32 characters. Changing it also updates the profiles you’ve already shared.</small>
      </label>
      <div class="profile-form-actions"><button type="submit" class="button button-primary">Save name</button></div>
    </form>
  </div>`;
}

export function adminView({ reports, banned }) {
  const byProfile = Map.groupBy(reports, ({ profileId }) => profileId);
  const reported = [...byProfile].map(([id, entries]) => `<li class="profile-panel">
      <h3><a href="/profiles/${encodeURIComponent(id)}">${escapeHtml(entries[0].title)}</a></h3>
      <p class="muted">Shared by ${escapeHtml(entries[0].authorName)}</p>
      <ul>${entries.map((entry) => `<li>${escapeHtml(entry.reason)} <time datetime="${escapeHtml(entry.createdAt)}">${dateLabel(entry.createdAt)}</time></li>`).join('')}</ul>
      <form method="post" action="/admin/dismiss"><input type="hidden" name="id" value="${escapeHtml(id)}">
        <button type="submit" class="button button-secondary">Dismiss reports</button></form>
    </li>`).join('');
  const members = banned.map((member) => `<li class="profile-panel">
      <h3>${escapeHtml(member.name)}</h3>
      <p class="muted">Discord ID ${escapeHtml(member.id)}, banned ${dateLabel(member.bannedAt)}</p>
      <form method="post" action="/admin/unban"><input type="hidden" name="id" value="${escapeHtml(member.id)}">
        <button type="submit" class="button button-secondary">Lift ban</button></form>
    </li>`).join('');
  return `<div class="wrap profile-page profile-editor">
    <header class="profile-detail-header"><div>
      <h1>Moderation</h1>
      <p class="muted">Open a reported profile to delete it or ban its author.</p>
    </div></header>
    <section class="admin-section"><h2>Reported profiles</h2>
      ${reported ? `<ul class="admin-list">${reported}</ul>` : '<p class="muted">No open reports.</p>'}</section>
    <section class="admin-section"><h2>Banned members</h2>
      ${members ? `<ul class="admin-list">${members}</ul>` : '<p class="muted">Nobody is banned.</p>'}</section>
  </div>`;
}

export function galleryView({ result, query = '', category = '', sort = 'recent', categories, mine = false }) {
  const path = mine ? '/profiles/mine' : '/profiles';
  const filtered = Boolean(query || category);
  const labels = new Map(categories.map(({ id, label }) => [id, label]));
  const { profiles, total } = result;

  return `<div class="profile-page">
    <header class="gallery-hero">
      <div class="wrap gallery-hero-inner">
        <div>
          ${mine ? `<a class="profile-back" href="/profiles">${icon('chevron-left', 17)} Community profiles</a>` : '<p class="eyebrow">WORLD OF WARCRAFT: FOREVER</p>'}
          <h1>${mine ? 'My profiles' : 'Community profiles'}</h1>
          <p>${mine ? 'See and manage the setups you’ve shared. <a class="text-link" href="/account">Change site name</a>' : 'Browse setups from other players and import the parts you like into FlareUI.'}</p>
        </div>
        <a class="button button-primary" href="/profiles/new">${icon('plus', 20)} Share a profile</a>
      </div>
    </header>
    <section class="wrap gallery-results" aria-label="Profile results">
      <form class="gallery-filters" action="${path}" role="search" method="get" aria-label="Search profiles">
        <label class="profile-field gallery-search">
          <span>Search</span>
          <span class="gallery-search-input">${icon('search', 20)}
            <input type="search" name="q" value="${escapeHtml(query)}" maxlength="120" placeholder="Name, author, resolution, or keyword">
          </span>
        </label>
        <label class="profile-field"><span>Category</span>
          <select name="category"><option value="">All categories</option>${categoryOptions(categories, category)}</select>
        </label>
        <label class="profile-field"><span>Sort</span>
          <select name="sort">
            <option value="recent"${sort === 'recent' ? ' selected' : ''}>Newest first</option>
            <option value="oldest"${sort === 'oldest' ? ' selected' : ''}>Oldest first</option>
          </select>
        </label>
        <button type="submit" class="button button-secondary">Apply filters</button>
      </form>
      ${total ? `<p class="gallery-count">${total.toLocaleString('en-US')} ${total === 1 ? 'profile' : 'profiles'}</p>` : ''}
      ${profiles.length
        ? `<div class="gallery-grid">${profiles.map(profile => profileCard(profile, labels.get(profile.category) ?? profile.category)).join('')}</div>`
        : emptyGallery({ filtered, mine, path })}
      ${pagination(result, path, query, category, sort)}
    </section>
  </div>`;
}

function importControls(name, code) {
  return `<button type="button" class="button button-primary" data-copy hidden>${icon('copy', 20)} Copy ${name} code</button>
    <p class="profile-copy-status" data-copy-status role="status"></p>
    <details class="profile-code-details">
      <summary>Show ${name} code</summary>
      <label class="profile-field"><span>${name} code</span>
        <textarea rows="4" readonly data-copy-source spellcheck="false">${escapeHtml(code)}</textarea>
      </label>
    </details>`;
}

function importInstructions(profile) {
  return `<section class="profile-import">
    <h2>Import in FlareUI</h2>
    <ol class="profile-steps">
      <li>In WoW: Forever, type <code>/fui</code> to open FlareUI.</li>
      <li>Open <strong>Profiles</strong> and choose <strong>Import</strong> in the <strong>Share Profile</strong> section.</li>
      <li>Paste the code, choose which settings to import, and confirm.</li>
    </ol>
    ${importControls('FlareUI', profile.code)}
  </section>
  ${profile.editModeCode ? `<section class="profile-import">
    <h2>Blizzard Edit Mode</h2>
    <ol class="profile-steps">
      <li>Press <strong>Esc</strong> and open <strong>Edit Mode</strong>.</li>
      <li>Choose <strong>Layout → Import</strong>, paste the Edit Mode code, and name the layout.</li>
    </ol>
    ${importControls('Edit Mode', profile.editModeCode)}
  </section>` : ''}`;
}

export function profileView({ profile, categoryLabel = profile.category, user, saved = false, reported = false }) {
  const path = profilePath(profile);
  const owner = user?.id === profile.authorId;
  const moderator = Boolean(user?.admin && !owner);

  return `<div class="wrap profile-page profile-detail">
    <a class="profile-back" href="/profiles">${icon('chevron-left', 17)} Community profiles</a>
    ${saved ? '<p class="profile-notice" role="status">Your profile has been saved.</p>' : ''}
    ${reported ? '<p class="profile-notice" role="status">Thanks. Your report has been sent.</p>' : ''}
    <header class="profile-detail-header">
      <div>
        ${profileTags(profile, categoryLabel)}
        <h1>${escapeHtml(profile.title)}</h1>
        <p class="profile-byline">${icon('user', 17)} <span>${escapeHtml(profile.authorName)}</span>
          <span aria-hidden="true">·</span> <time datetime="${escapeHtml(profile.createdAt)}">${dateLabel(profile.createdAt)}</time>
        </p>
      </div>
      ${owner ? `<a class="button button-secondary" href="${path}/edit">Edit profile</a>` : ''}
    </header>
    <div class="profile-columns">
      <div class="profile-main">
        ${profileCover(profile)}
        ${profile.description ? `<section class="profile-description"><h2>About this setup</h2><p>${escapeHtml(profile.description)}</p></section>` : ''}
      </div>
      <div class="profile-panel profile-imports">${importInstructions(profile)}</div>
    </div>
    ${user ? '' : '<p class="profile-report-note"><a class="text-link" href="/login?next=%2Fprofiles">Sign in to report this profile</a></p>'}
    ${user && !owner && !user.banned ? `<details class="profile-delete">
      <summary>Report profile</summary>
      <form class="profile-form account-form" method="post" action="${path}/report">
        <label class="profile-field"><span>What’s wrong with it?</span>
          <textarea required name="reason" rows="3" minlength="3" maxlength="500"></textarea>
        </label>
        <div><button type="submit" class="button button-secondary">Send report</button></div>
      </form>
    </details>` : ''}
    ${moderator ? `<details class="profile-delete">
      <summary>Ban author</summary>
      <form method="post" action="${path}/ban">
        <p>Ban ${escapeHtml(profile.authorName)} and permanently delete every profile they’ve shared?</p>
        <button type="submit" class="button button-danger">Ban and delete all</button>
      </form>
    </details>` : ''}
    ${owner || moderator ? `<details class="profile-delete">
      <summary>Delete profile</summary>
      <form method="post" action="${path}/delete">
        <p>Remove this profile from the public gallery?</p>
        <button type="submit" class="button button-danger">Delete profile</button>
      </form>
    </details>` : ''}
  </div>`;
}

export function profileFormView({ profile = null, values = profile ?? {}, categories, error = '' }) {
  const path = profile ? profilePath(profile) : '/profiles';
  const action = profile ? `${path}/edit` : '/profiles/new';

  return `<div class="wrap profile-page profile-editor">
    <a class="profile-back" href="${path}">${icon('chevron-left', 17)} ${profile ? 'Back to profile' : 'Community profiles'}</a>
    <header class="profile-detail-header">
      <div>
        <h1>${profile ? 'Edit profile' : 'Share a profile'}</h1>
        <p class="muted">${profile ? 'Update your public profile and export codes.' : 'Give your setup a name and paste the export code from FlareUI.'}</p>
      </div>
    </header>
    <div class="profile-columns">
      <form class="profile-panel profile-form" method="post" action="${action}" enctype="multipart/form-data">
        ${error ? `<p class="profile-form-error" role="alert">${escapeHtml(error)}</p>` : ''}
        <label class="profile-field"><span>Profile name</span>
          <input required name="title" minlength="3" maxlength="80" placeholder="Example: Compact dungeon setup" value="${escapeHtml(values.title ?? '')}">
        </label>
        <div class="profile-form-row">
          <label class="profile-field"><span>Category</span>
            <select name="category" required>${categoryOptions(categories, values.category ?? 'general')}</select>
          </label>
          <label class="profile-field"><span>Resolution <small>Optional</small></span>
            <input name="resolution" list="resolutions" maxlength="32" placeholder="1920x1080" value="${escapeHtml(values.resolution ?? '')}" aria-describedby="resolution-help">
            <small id="resolution-help">Choose or type your in-game resolution.</small>
          </label>
          <datalist id="resolutions">${resolutions.map(size => `<option value="${size}"></option>`).join('')}</datalist>
        </div>
        <label class="profile-field"><span>Description <small>Optional</small></span>
          <textarea name="description" rows="4" maxlength="1000" placeholder="What’s included, and who might find this useful?">${escapeHtml(values.description ?? '')}</textarea>
        </label>
        <label class="profile-field"><span>FlareUI export code</span>
          <textarea required name="code" class="profile-code-input" rows="6" maxlength="${maxCodeLength}" placeholder="FlareUI1:…" spellcheck="false" autocapitalize="off" autocomplete="off">${escapeHtml(values.code ?? '')}</textarea>
        </label>
        <label class="profile-field"><span>Blizzard Edit Mode export code <small>Optional</small></span>
          <textarea name="editModeCode" class="profile-code-input" rows="4" maxlength="${maxCodeLength}" placeholder="Paste your Edit Mode layout here" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="edit-mode-help">${escapeHtml(values.editModeCode ?? '')}</textarea>
          <small id="edit-mode-help">To share Blizzard’s bars and frames, open Esc → Edit Mode → Layout → Share → Copy to Clipboard.</small>
        </label>
        <label class="profile-field"><span>Screenshot <small>Optional</small></span>
          <input type="file" name="screenshot" accept="image/png,image/jpeg,image/webp" aria-describedby="screenshot-help">
          <small id="screenshot-help">PNG, JPEG, or WebP, up to 2 MiB.</small>
        </label>
        ${profile?.hasImage ? `<label class="profile-check"><input type="checkbox" name="removeImage" value="1"${values.removeImage ? ' checked' : ''}> Remove current screenshot</label>` : ''}
        <div class="profile-form-actions">
          <button type="submit" class="button button-primary">${profile ? 'Save changes' : 'Publish profile'}</button>
          <a class="button button-secondary" href="${path}">Cancel</a>
        </div>
      </form>
      <aside class="profile-panel">
        <h2>Export from FlareUI</h2>
        <ol class="profile-steps">
          <li>In WoW: Forever, type <code>/fui</code> to open FlareUI.</li>
          <li>Open <strong>Profiles</strong> and choose <strong>Export</strong> in the <strong>Share Profile</strong> section.</li>
          <li>Copy the full code beginning with <code>FlareUI1:</code> and paste it into the form.</li>
        </ol>
        <p class="profile-publish-note">Your profile, export codes, screenshot, and site name will be public. You can share ${profileLimits.perDay} new profiles a day, up to ${profileLimits.total} in total.</p>
      </aside>
    </div>
  </div>`;
}
