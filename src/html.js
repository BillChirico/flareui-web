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

export function page({ title, description, active, user, content, script = '/site.js', stylesheets = ['/site.css'] }) {
  const nav = [
    ['Home', '/', 'home'],
    ['Features', '/#features', 'features'],
    ['Profiles', '/profiles', 'profiles'],
    ['Get Started', '/#install', 'install'],
  ];
  const navigation = nav.map(([label, href, key]) => `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const session = user
    ? `<a class="account-name" href="/profiles/mine">${icon('user', 17)} <span>${escapeHtml(user.name)}</span></a>
       <form method="post" action="/auth/logout"><button class="signout" type="submit">Sign Out</button></form>`
    : `<a class="button button-secondary account-button" href="/login${active === 'profiles' ? '?next=%2Fprofiles' : ''}">${icon('discord', 18)} <span>Sign In</span></a>`;
  const summary = description ?? 'A modular addon for World of Warcraft: Forever. Explore FlareUI and share your favorite profiles.';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#100e0c">
  <meta name="description" content="${escapeHtml(summary)}">
  <title>${title ? escapeHtml(title) + ' · FlareUI' : 'FlareUI · World of Warcraft: Forever Addon'}</title>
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
          <p>A modular addon for World of Warcraft: Forever.</p>
        </div>
        <div class="footer-links">
          <a href="/#features">Features</a><a href="/profiles">Profiles</a><a href="/#install">Get Started</a><a href="/privacy">Privacy</a>
        </div>
        <div class="footer-links footer-external">
          <a href="${links.discord}">${icon('discord', 17)} Discord</a><a href="${links.github}">${icon('github', 17)} GitHub</a><a href="${links.curseforge}">CurseForge ${icon('arrow-up-right', 15)}</a><a href="${links.wago}">Wago ${icon('arrow-up-right', 15)}</a>
          <a href="${links.patreon}">Patreon ${icon('arrow-up-right', 15)}</a>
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
  { title: 'Unit Frames', icon: 'target', image: 'unit-frames', alt: 'Bronze player and target frames in Forever Style',
    text: 'Choose a style for player, target, party, and raid frames. Customize the details from portraits to power bars.' },
  { title: 'Action Bars', icon: 'bars', image: 'action-bars', alt: 'FlareUI action bars showing ability icons and keybinds',
    text: 'See keybinds and cooldowns at a glance. Adjust the size, appearance, and visibility of your bars.' },
  { title: 'Map & Quests', icon: 'map', image: 'map-quests', alt: 'FlareUI minimap and quest tracker with quest progress',
    text: 'Keep directions, objectives, and quest items close with a customizable minimap and tracker.' },
  { title: 'Chat', icon: 'message', image: 'chat', alt: 'FlareUI chat panel with channel names and chat controls',
    text: 'Choose how much chat you see, how it looks, and when it fades.' },
  { title: 'Damage Meter', icon: 'swords', image: 'damage-meter', alt: 'FlareUI damage meter with party damage totals',
    text: 'Make Blizzard’s damage meter easier to read with adjustable windows, bar styles, and spacing.' },
  { title: 'Radial Menu', icon: 'layers', image: 'radial', alt: 'An in-game FlareUI radial menu with circular ability slots',
    text: 'Put spells, mounts, items, and macros a keypress away with custom radial menus.' },
];

export function homeView() {
  const cards = features.map((feature) => `
    <article class="feature-card" data-motion-src="/assets/${feature.image}-motion.webp">
      <div class="feature-media feature-media--${feature.image}"><img src="/assets/${feature.image}.webp" alt="${feature.alt}" loading="lazy"></div>
      <div class="feature-card-body">
        <span class="feature-icon">${icon(feature.icon, 19)}</span>
        <h3>${feature.title}</h3>
        <p>${feature.text}</p>
      </div>
    </article>`).join('');
  return `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Built for World of Warcraft: Forever</p>
      <h1>Keep the look.<br><span>Make it yours.</span></h1>
      <p class="hero-lede">FlareUI brings more control to the Blizzard interface you already know. Turn on the modules you want and build a setup that feels like yours.</p>
      <div class="hero-actions">
        <a class="button button-primary" href="${links.curseforge}">${icon('download', 19)} Download FlareUI</a>
        <a class="button button-secondary" href="/profiles">Browse Profiles ${icon('arrow-right', 17)}</a>
      </div>
    </div>
    <figure class="hero-preview">
      <div class="preview-frame" data-motion-src="/assets/edit-mode-motion.webp"><img src="/assets/edit-mode.webp" width="900" height="502" alt="World of Warcraft: Forever with FlareUI frames, action bars, and damage meter visible in Edit Mode" fetchpriority="high"></div>
      <figcaption><span><span class="preview-dot"></span> FlareUI in Blizzard Edit Mode</span><a href="${links.curseforge}/gallery">View Gallery ${icon('arrow-up-right', 14)}</a></figcaption>
    </figure>
  </div>
</section>
<section class="feature-section" id="features">
  <div class="wrap">
    <div class="section-heading">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Explore the modules</p>
      <h2>Build your interface piece by piece.</h2>
      <p>Enable each module independently, from the bars you fight with to the map you explore with.</p>
    </div>
    <div class="feature-grid">${cards}</div>
  </div>
</section>
<section class="profiles-promo wrap">
  <div class="profiles-panel">
    <div class="profiles-copy">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Community Profiles</p>
      <h2>Start with a setup you like.</h2>
      <p>Find a layout shared by another player, copy its FlareUI export string, and import the parts you want in game. You can share your own, too.</p>
      <a class="button button-primary" href="/profiles">Explore Profiles ${icon('arrow-right', 18)}</a>
    </div>
    <div class="promo-mascot"><img src="/assets/brand.png" width="512" height="512" alt="" loading="lazy"></div>
  </div>
</section>
<section class="install-section" id="install">
  <div class="wrap">
    <div class="section-heading">
      <p class="eyebrow"><span class="eyebrow-mark"></span> Get Started</p>
      <h2>Set up FlareUI in minutes.</h2>
    </div>
    <ol class="install-grid">
      <li><h3>Install FlareUI</h3><p>Get FlareUI for WoW: Forever through <a href="${links.curseforge}">CurseForge</a> or <a href="${links.wago}">Wago</a>.</p></li>
      <li><h3>Open the settings</h3><p>Log in and type <code>/fui</code>. Turn on the modules you’d like to use.</p></li>
      <li><h3>Make it yours</h3><p>Move frames in Blizzard’s Edit Mode or <a href="/profiles">import a community profile</a>.</p></li>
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
    <p>FlareUI uses your Discord account ID and display name to identify you and show who shared a profile. A session cookie keeps you signed in. Signing out ends that session.</p>
    <h2>Public profiles</h2>
    <p>Publishing makes your profile title, description, FlareUI code, and display name public, along with any screen resolution, Blizzard Edit Mode code, or screenshot you include. You can edit or delete your submissions from <a href="/profiles/mine">My Profiles</a>.</p>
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
