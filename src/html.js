const links = {
  curseforge: 'https://www.curseforge.com/wow/addons/flareui',
  wago: 'https://addons.wago.io/addons/flareui',
  github: 'https://github.com/malkkav/FlareUI',
  itellCurseforge: 'https://www.curseforge.com/wow/addons/itell',
  itellGithub: 'https://github.com/BillChirico/iTell',
  discord: 'https://discord.com/invite/x4ugMQwMCR',
  patreon: 'https://www.patreon.com/malkkav',
  kofi: 'https://ko-fi.com/malkkav',
};

const paths = {
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
  play: '<path d="M6 4v16l13-8Z" fill="currentColor"/>',
  discord: '<path fill="currentColor" stroke="none" d="M19.7 5.3a18.2 18.2 0 0 0-4.5-1.4l-.6 1.1a16.8 16.8 0 0 0-5.2 0l-.6-1.1a18 18 0 0 0-4.5 1.4C1.5 9.4.8 13.5 1.2 17.5a18 18 0 0 0 5.5 2.8l1.2-1.8-1.8-.9.4-.3c3.5 1.6 7.4 1.6 10.9 0l.5.3-1.8.9 1.2 1.8a18 18 0 0 0 5.5-2.8c.5-4.7-.8-8.8-3.1-12.2ZM8.4 14.9c-1 0-1.9-.9-1.9-2s.8-2 1.9-2c1 0 1.8.9 1.8 2s-.8 2-1.8 2Zm7.2 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.9 2-.9 2-1.9 2Z"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.9c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.7.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.5 2.4 1.1 2.9.9.1-.6.4-1.1.7-1.3-2.2-.3-4.6-1.1-4.6-4.9 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.6 0 0 .9-.3 2.8 1a9.8 9.8 0 0 1 5.1 0c1.9-1.3 2.8-1 2.8-1 .5 1.3.2 2.3.1 2.6.7.7 1 1.6 1 2.7 0 3.8-2.3 4.6-4.6 4.9.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A10 10 0 0 0 12 2Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.2"/><path d="m15.2 15.2 4.8 4.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pause: '<path d="M8 5v14m8-14v14"/>',
  heart: '<path d="M12 20S4 15.2 4 9.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.2 12 20 12 20Z"/>',
  cup: '<path d="M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9Zm12 1h2a2.5 2.5 0 0 1 0 5h-2M8 3v3m4-3v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  bars: '<rect x="3" y="6" width="18" height="5" rx="1"/><rect x="3" y="14" width="18" height="4" rx="1"/><path d="M9 6v5m6 3v4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16m6-14v16"/>',
  message: '<path d="M4 5h16v11H9l-5 4V5Zm4 5h8m-8 3h5"/>',
  swords: '<path d="m3 3 4 1 13 13-3 3L4 7 3 3Zm13 13 5 5m-6-2 4-4M21 3l-4 1-4 4m-5 5-4 4 3 3 4-4m-3 0-5 5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.3"/><path d="m4 17 4-4 3 3 4-5 5 6"/>',
  user: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/>',
  'chevron-left': '<path d="m15 6-6 6 6 6"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
};

export function icon(name, size = 20) {
  if (!Object.hasOwn(paths, name)) return '';
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

export function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);
}

export function page({ title, description, active, user, origin, path = '/', image = '/assets/social.webp', content, script = '/site.js', stylesheets = ['/site.css'] }) {
  const nav = [
    ['Home', '/', 'home'],
    ['Features', '/#features', 'features'],
    ['Profiles', '/profiles', 'profiles'],
    ['Get Started', '/#install', 'install'],
  ];
  const navigation = nav.map(([label, href, key]) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const session = user
    ? `<a class="account-name" href="/profiles/mine">${icon('user', 17)} <span>${escapeHtml(user.name || 'My Profiles')}</span></a>
       ${user.admin ? '<a class="signout" href="/admin">Moderation</a>' : ''}
       <form method="post" action="/auth/logout"><button class="signout" type="submit">Sign Out</button></form>`
    : `<a class="button button-secondary account-button" href="/login${active === 'profiles' ? '?next=%2Fprofiles' : ''}">${icon('discord', 18)} <span>Sign In</span></a>`;
  const summary = description ?? 'The all-in-one UI addon for World of Warcraft: Forever. Free, with setups shared by other players.';
  const heading = title ? title + ' · FlareUI' : 'FlareUI · World of Warcraft: Forever Addon';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#100e0c">
  <meta name="description" content="${escapeHtml(summary)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="FlareUI">
  <meta property="og:title" content="${escapeHtml(title ?? heading)}">
  <meta property="og:description" content="${escapeHtml(summary)}">
  <meta property="og:url" content="${escapeHtml(origin + path)}">
  <meta property="og:image" content="${escapeHtml(origin + image)}">
  <meta name="twitter:card" content="summary_large_image">
  <title>${escapeHtml(heading)}</title>
  <link rel="icon" href="/assets/favicon.png">
  ${stylesheets.map((url) => `<link rel="stylesheet" href="${escapeHtml(url)}">`).join('\n  ')}
  <script src="${escapeHtml(script)}" defer></script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-row">
      <a class="brand" href="/">
        <img src="/assets/favicon.png" alt="" width="38" height="38">
        <span>Flare<span class="brand-accent">UI</span></span>
      </a>
      <nav class="site-nav" aria-label="Main navigation">${navigation}</nav>
      <div class="header-account">${session}</div>
    </div>
  </header>
  <main id="main" tabindex="-1">${content}</main>
  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand" href="/"><img src="/assets/favicon.png" alt="" width="38" height="38"><span>Flare<span class="brand-accent">UI</span></span></a>
          <p>Your friendly UI Overhowl</p>
        </div>
        <div class="footer-links">
          <a href="/#features">Features</a><a href="/profiles">Profiles</a><a href="/#install">Get Started</a><a href="/privacy">Privacy</a>
        </div>
        <div class="footer-links footer-external">
          <a href="${links.discord}">${icon('discord', 17)} Discord</a><a href="${links.github}">${icon('github', 17)} GitHub</a><a href="${links.curseforge}">CurseForge ${icon('arrow-up-right', 15)}</a><a href="${links.wago}">Wago ${icon('arrow-up-right', 15)}</a>
        </div>
        <div class="footer-links">
          <a href="${links.patreon}">Support on Patreon ${icon('arrow-up-right', 15)}</a>
          <a href="${links.kofi}">Send a tip on Ko-fi ${icon('arrow-up-right', 15)}</a>
        </div>
      </div>
      <div class="footer-legal"><span>Flare artwork by Clari Turela.</span><span>World of Warcraft is a trademark of Blizzard Entertainment, Inc.</span></div>
    </div>
  </footer>
</body>
</html>`;
}

const features = [
  { title: 'Unit Frames', icon: 'target', image: 'unit-frames', moving: true, alt: 'Player and target frames switching between FlareUI’s three styles',
    text: 'Three styles for you, your target, your group, and bosses. Change everything from portraits to power bars.' },
  { title: 'Action Bars', icon: 'bars', image: 'action-bars', alt: 'FlareUI action bars showing ability icons and keybinds',
    text: 'See keybinds and cooldowns at a glance. Adjust the size, appearance, and visibility of your bars.' },
  { title: 'Map & Quests', icon: 'map', image: 'map-quests', alt: 'FlareUI minimap and quest tracker with quest progress',
    text: 'A minimap and quest tracker you can move, resize, and restyle.' },
  { title: 'Chat', icon: 'message', image: 'chat', alt: 'FlareUI chat panel with channel names and chat controls',
    text: 'Choose how much chat you see, how it looks, and when it fades.' },
  { title: 'Damage Meter', icon: 'swords', image: 'damage-meter', alt: 'FlareUI damage meter with party damage totals',
    text: 'Make Blizzard’s damage meter easier to read with adjustable windows, bar styles, and spacing.' },
  { title: 'Radial Menu', icon: 'layers', image: 'radial', moving: true, alt: 'A FlareUI radial menu with the highlight moving from slot to slot',
    text: 'Hold a key, point, let go. For spells, mounts, items, and macros, with mouse or gamepad.' },
];

const moreFeatures = [
  ['Nameplates', 'Plates for enemies and friends, with threat colors, cast bars, and your debuffs.'],
  ['Resource Bars', 'Health, power, combo points, and swing timers as bars you place anywhere.'],
  ['Cooldown Manager', 'Blizzard’s Cooldown Manager in <strong>FlareUI</strong>’s style, with keybinds on the icons.'],
  ['Buffs & Debuffs', 'Round or square icons, with timers, sorting, and filters.'],
  ['Buff Reminders', 'An icon for each buff you or your group are missing. Click it to cast.'],
  ['Data Bar', 'The micro menu, a clock, gold, bags, professions, and more in one thin bar.'],
  ['Bags & Looting', 'Bag and bank windows with filters and item levels, plus a loot feed.'],
  ['Tooltips', 'Cleaner tooltips with colored borders that can follow your mouse.'],
  ['Quality of Life', 'Small helpers for gossip, training, mail, flights, and more.'],
];

const languages = [
  ['en', 'English'], ['de', 'Deutsch'], ['es', 'Español'], ['fr', 'Français'], ['it', 'Italiano'],
  ['nl', 'Nederlands'], ['hu', 'Magyar'], ['pt-BR', 'Português'], ['ru', 'Русский'], ['ko', '한국어'],
  ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'],
];

const heroSlides = [
  { image: 'hero-world', caption: 'Out in the world',
    alt: 'A full game screen with FlareUI’s quest tracker, minimap, chat, action bars, and damage meter' },
  { image: 'hero-before-after', caption: 'Before and after FlareUI', seconds: 9,
    alt: 'The same game scene switching between Blizzard’s interface and FlareUI, titled Still Warcraft. Just Better.' },
  { image: 'hero-make-it-yours', caption: 'Move it, resize it, recolor it', seconds: 9,
    alt: 'A player frame being moved and resized in Edit Mode, then a class color being changed with a color wheel' },
];

// A moving card is a small clip that always plays. The others play on hover.
function featureCard(feature) {
  const source = feature.moving ? `${feature.image}-motion` : feature.image;
  return `
    <article class="feature-card"${feature.moving ? '' : ` data-motion-src="/assets/${feature.image}-motion.webp"`}>
      <div class="feature-media feature-media--${feature.image}"><img src="/assets/${source}.webp" alt="${feature.alt}" loading="lazy"></div>
      <div class="feature-card-body">
        <span class="feature-icon">${icon(feature.icon, 19)}</span>
        <h3>${feature.title}</h3>
        <p>${feature.text}</p>
      </div>
    </article>`;
}

export function homeView() {
  const cards = features.map(featureCard).join('');
  return `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Your friendly UI Overhowl</p>
      <h1>The all-in-one <br>UI addon for <span>WoW: Forever</span></h1>
      <p class="hero-lede"><strong>FlareUI</strong> keeps the Blizzard look and makes it yours. Change your frames, bars, nameplates, map, chat, and more. <strong>Use all of it, or just the parts you want.</strong></p>
      <div class="hero-actions">
        <a class="button button-primary" href="${links.curseforge}">${icon('download', 19)} Download FlareUI</a>
        <a class="button button-secondary" href="/profiles">Browse Profiles ${icon('arrow-right', 17)}</a>
      </div>
      <p class="hero-note"><strong>Free</strong> on <a href="${links.curseforge}">CurseForge</a> and <a href="${links.wago}">Wago</a>.</p>
    </div>
    <figure class="hero-preview">
      <div class="preview-frame">
        <div class="hero-slides" data-slides>${heroSlides.map((slide, index) => `<img src="/assets/${slide.image}.webp" width="1280" height="720" alt="${slide.alt}" data-caption="${slide.caption}" data-seconds="${slide.seconds ?? 6}"${index ? ' aria-hidden="true"' : ' class="is-active" fetchpriority="high"'}>`).join('')}</div>
      </div>
      <figcaption>
        <span class="slide-caption"><span class="preview-dot"></span> <span data-slide-caption>${heroSlides[0].caption}</span></span>
        <span class="slide-controls" data-slide-controls hidden>
          ${heroSlides.map((slide, index) => `<button type="button" class="slide-dot" data-slide-to="${index}" aria-label="Show picture ${index + 1}: ${slide.caption}"${index ? '' : ' aria-current="true"'}></button>`).join('')}
          <button type="button" class="slide-toggle" data-slide-toggle aria-label="Pause slideshow"><span data-when="playing">${icon('pause', 16)}</span><span data-when="paused" hidden>${icon('play', 16)}</span></button>
        </span>
        <a href="${links.curseforge}/gallery">View Gallery ${icon('arrow-up-right', 14)}</a>
      </figcaption>
    </figure>
  </div>
</section>
<section class="feature-section" id="features">
  <div class="wrap">
    <div class="section-heading">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Explore the modules</p>
      <h2>Turn on only what you want</h2>
      <p><strong>FlareUI</strong> is made of modules. Each one has its own switch.</p>
    </div>
    <div class="feature-grid">${cards}</div>
    <h3 class="more-heading">And more</h3>
    <ul class="more-grid">${moreFeatures.map(([name, text]) => `<li><h4>${escapeHtml(name)}</h4><p>${text}</p></li>`).join('')}</ul>
    <p class="language-list"><strong>In your language:</strong> ${languages.map(([code, name]) => `<span lang="${code}">${name}</span>`).join(' · ')}</p>
  </div>
</section>
<section class="discord-section wrap" id="discord">
  <div class="discord-panel">
    <div class="discord-copy">
      <h2>Join the pack on Discord</h2>
      <p><strong>FlareUI</strong> is built with its players. Come shape what comes next.</p>
      <a class="button button-discord" href="${links.discord}">${icon('discord', 21)} Join the Discord</a>
    </div>
    <ul class="discord-perks">
      <li><h3>Try betas first</h3><p>Test new features early and help find the bugs.</p></li>
      <li><h3>Share your ideas</h3><p>Suggest what <strong>FlareUI</strong> should do next.</p></li>
      <li><h3>Report bugs</h3><p>Post a bug and follow it until it’s fixed.</p></li>
      <li><h3>Get help</h3><p>Ask about any setting in the help forum.</p></li>
    </ul>
  </div>
</section>
<section class="profiles-promo wrap">
  <div class="profiles-panel">
    <div class="profiles-copy">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Community Profiles</p>
      <h2>Start with a setup you like</h2>
      <p>Find a setup another player shared, copy it, and <strong>import the parts you want</strong> in game. You can share yours too.</p>
      <a class="button button-primary" href="/profiles">Explore Profiles ${icon('arrow-right', 18)}</a>
    </div>
    <div class="promo-mascot"><img src="/assets/brand.png" width="512" height="512" alt="" loading="lazy"></div>
  </div>
</section>
<section class="support-section wrap" id="support">
  <div class="support-panel">
    <span class="support-icon">${icon('heart', 28)}</span>
    <h2>Enjoying FlareUI?</h2>
    <p><strong>FlareUI is free and always will be.</strong> If it makes your adventures a little better, you can help me keep working on it. Every bit means a lot. Thank you!</p>
    <p class="support-signature">Malkkav</p>
    <div class="support-actions">
      <a class="button button-primary" href="${links.patreon}">${icon('heart', 19)} Support on Patreon</a>
      <a class="button button-secondary" href="${links.kofi}">${icon('cup', 19)} Tip on Ko-fi</a>
    </div>
  </div>
</section>
<section class="install-section" id="install">
  <div class="wrap">
    <div class="section-heading">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Get Started</p>
      <h2>Set up FlareUI in minutes</h2>
    </div>
    <ol class="install-grid">
      <li><h3>Install FlareUI</h3><p>Get <strong>FlareUI</strong> for WoW: Forever through <a href="${links.curseforge}">CurseForge</a> or <a href="${links.wago}">Wago</a>.</p></li>
      <li><h3>Open the settings</h3><p>Log in and type <code>/fui</code>. Turn on the modules you’d like to use.</p></li>
      <li><h3>Make it yours</h3><p>Move frames in Blizzard’s <strong>Edit Mode</strong> or <a href="/profiles">import a community profile</a>.</p></li>
    </ol>
    <aside class="optional-addon" id="itell" aria-labelledby="itell-title">
      <div class="addon-copy">
        <div class="addon-heading">
          <img src="/assets/itell.png" alt="" width="72" height="72" loading="lazy">
          <div>
            <p class="eyebrow"><span class="eyebrow-mark"></span> Optional addon</p>
            <h3 id="itell-title">iTell</h3>
          </div>
        </div>
        <p>Keep character and Battle.net whispers in one window. Search past messages or switch chats without losing your draft. With friends who use iTell, you can start group chats, share message reactions, and see typing indicators in whispers.</p>
        <div class="addon-links">
          <a class="button button-secondary" href="${links.itellCurseforge}">Get iTell on CurseForge ${icon('arrow-up-right', 16)}</a>
          <a class="text-link" href="${links.itellGithub}">${icon('github', 17)} iTell on GitHub</a>
        </div>
      </div>
      <a class="addon-preview" href="/assets/sidebar-whispers.gif" data-motion-src="/assets/sidebar-whispers.gif">
        <span class="feature-media"><img src="/assets/itell-preview.png" width="1440" height="980" alt="iTell conversation sidebar and whispers with Mira Vale" loading="lazy"></span>
        <span class="text-link">${icon('play', 14)} Play full preview</span>
      </a>
      <dialog class="preview-dialog" aria-label="iTell preview">
        <form method="dialog"><button class="button button-secondary" autofocus>Close ${icon('x', 16)}</button></form>
      </dialog>
    </aside>
  </div>
</section>`;
}

export function loginView({ next, enabled, error }) {
  return `<section class="wrap account-page">
    <div class="account-panel">
      <span class="account-icon">${icon('discord', 30)}</span>
      <h1>Sign in to FlareUI</h1>
      <p>Connect your Discord account to publish and manage profiles.</p>
      ${error ? '<p class="notice" role="alert">Discord sign-in couldn’t be completed. Please try again.</p>' : ''}
      ${enabled
        ? `<a class="button button-primary" href="/auth/discord?next=${encodeURIComponent(next)}">${icon('discord', 19)} Continue with Discord</a>`
        : '<p class="notice">Discord sign-in is currently unavailable.</p>'}
      <a class="text-link" href="/profiles">Browse profiles ${icon('arrow-right', 16)}</a>
    </div>
  </section>`;
}

export function privacyView() {
  return `<article class="wrap text-page">
    <h1>Privacy</h1>
    <h2>Discord sign-in</h2>
    <p>FlareUI stores your Discord account ID to identify you, and keeps your Discord display name with your sign-in session. Neither is shown to other visitors. A session cookie keeps you signed in. Signing out ends that session.</p>
    <p>You choose a separate site name before sharing. It appears on every profile you share.</p>
    <h2>Public profiles</h2>
    <p>Publishing makes your profile title, description, FlareUI code, and site name public, along with any screen resolution, Blizzard Edit Mode code, or screenshot you include. You can edit or delete your submissions from <a href="/profiles/mine">My Profiles</a>.</p>
    <h2>Reports and moderation</h2>
    <p>If you report a profile, we store your Discord account ID and your message until the report is dismissed or the profile is deleted. Moderators see the message. Moderators can delete profiles and ban accounts that misuse the site. A ban keeps the account ID and site name on file.</p>
    <h2>Contact</h2>
    <p>For questions about this site, contact the FlareUI team on <a href="${links.discord}">Discord</a>.</p>
  </article>`;
}

export function messageView(title, detail) {
  return `<section class="wrap text-page">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(detail)}</p>
    <a class="button button-secondary" href="/profiles">Browse Profiles ${icon('arrow-right', 18)}</a>
  </section>`;
}
