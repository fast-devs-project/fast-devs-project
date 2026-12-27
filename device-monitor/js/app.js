/* ============================================================
   Device Monitor² — Main JS
   ============================================================ */

/* ——— CONFIG ——— */
const APP_STORE_URL = 'https://apps.apple.com/app/device-monitor/id1522870046';
const SUPPORT_URL = '../#contact';
const CACHE_VER = new URL(document.currentScript?.src || window.location.href).searchParams.get('v') || 'dev';

/* ——— Feature icon colors ——— */
const FEATURE_COLORS = {
  device: { bg: 'rgba(59,130,246,0.12)', color: '#3B82F6' },
  dashboard: { bg: 'rgba(59,130,246,0.12)', color: '#3B82F6' },
  sensors: { bg: 'rgba(139,92,246,0.12)', color: '#8B5CF6' },
  ram: { bg: 'rgba(6,182,212,0.12)', color: '#06B6D4' },
  storage: { bg: 'rgba(16,185,129,0.12)', color: '#10B981' },
  cpu: { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
  gpu: { bg: 'rgba(236,72,153,0.12)', color: '#EC4899' },
  network: { bg: 'rgba(59,130,246,0.12)', color: '#3B82F6' },
  battery: { bg: 'rgba(132,204,22,0.12)', color: '#84CC16' },
  power: { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
  temperatures: { bg: 'rgba(249,115,22,0.12)', color: '#F97316' },
  fans: { bg: 'rgba(6,182,212,0.12)', color: '#06B6D4' },
  display: { bg: 'rgba(6,182,212,0.12)', color: '#06B6D4' },
  camera: { bg: 'rgba(139,92,246,0.12)', color: '#8B5CF6' },
  widgets: { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B' },
  shortcuts: { bg: 'rgba(236,72,153,0.12)', color: '#EC4899' },
  customization: { bg: 'rgba(168,85,247,0.12)', color: '#A855F7' },
  'quick-actions': { bg: 'rgba(249,115,22,0.12)', color: '#F97316' },
};


/* ——— Changelog badges: chiave → colore (testo in i18n "changelog.badge.<chiave>") ——— */
const CHANGELOG_BADGES = {
  latest: '#3B82F6',
  major: '#E86A33',
  fix: '#EF4444',
  first: '#10B981',
};

const COMPAT_GRADIENTS = {
  iPhone: 'linear-gradient(135deg,#3B82F6,#06B6D4)',
  iPad: 'linear-gradient(135deg,#8B5CF6,#3B82F6)',
  'Apple Watch': 'linear-gradient(135deg,#EC4899,#8B5CF6)',
  Mac: 'linear-gradient(135deg,#6B7280,#4B5563)',
};

/* ============================================================
   DATA LOADER
   Returns null if fetch() fails (e.g. CORS when opening index.html
   from the filesystem) or the JSON is invalid. Results are cached, so
   re-renders on language switch don't download the files again.
   ============================================================ */
const _jsonCache = new Map();

function loadJSON(path) {
  if (!_jsonCache.has(path)) {
    _jsonCache.set(path, fetch(`${path}?v=${CACHE_VER}`)
      .then(res => {
        if (!res.ok) throw new Error(res.status);
        return res.json();
      })
      .catch(() => {
        console.warn(`[DeviceMonitor] Could not fetch ${path} – check CORS or use a static server.`);
        return null;
      }));
  }
  return _jsonCache.get(path);
}

/* ============================================================
   LAZY MEDIA
   ============================================================ */
let lazyMediaObserver = null;

function loadLazyMedia(el) {
  if (!el?.dataset.lazySrc) return;
  el.src = el.dataset.lazySrc;
  el.removeAttribute('data-lazy-src');
  el.dataset.lazyLoaded = 'true';
}

function observeLazyMedia(scope = document) {
  const media = scope.querySelectorAll('[data-lazy-src]:not([data-lazy-loaded])');
  if (!media.length) return;

  if (!('IntersectionObserver' in window)) {
    media.forEach(loadLazyMedia);
    return;
  }

  if (!lazyMediaObserver) {
    lazyMediaObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        loadLazyMedia(entry.target);
        lazyMediaObserver.unobserve(entry.target);
      });
    }, { rootMargin: '420px 0px', threshold: 0.01 });
  }

  media.forEach(el => lazyMediaObserver.observe(el));
}

/* ============================================================
   RENDER — FEATURES
   ============================================================ */
async function renderFeatures() {
  const data = await loadJSON('data/features.json');
  const grid = document.getElementById('features-grid');
  if (!grid || !data) return;

  const isEn = _currentLang === 'en';
  grid.innerHTML = data.map((f, i) => {
    const c = FEATURE_COLORS[f.id] || { bg: 'rgba(59,130,246,0.12)', color: '#3B82F6' };
    const title = (isEn && f.title_en) ? f.title_en : f.title;
    const desc = (isEn && f.description_en) ? f.description_en : f.description;
    return `
      <div class="glass-card feature-card reveal reveal-delay-${(i % 5) + 1}" role="listitem">
        <div class="feature-icon" style="background:${c.bg}; color:${c.color}">
          ${icon(f.icon)}
        </div>
        <div class="feature-title">${title.toUpperCase()}</div>
        <div class="feature-desc">${desc}</div>
      </div>`;
  }).join('');

  observeReveal();
}

/* ============================================================
   RENDER — KITS
   ============================================================ */
async function renderKits() {
  const data = await loadJSON('data/kits.json');
  const grid = document.getElementById('kits-grid');
  if (!grid || !data) return;

  const isEn = _currentLang === 'en';
  grid.innerHTML = data.map((k, i) => {
    const grad = k.gradient || 'linear-gradient(135deg,#3B82F6,#8B5CF6)';
    const desc = (isEn && k.description_en) ? k.description_en : k.description;
    const features = (isEn && k.features_en) ? k.features_en : k.features;
    const badge = (isEn && k.badge_en !== undefined) ? k.badge_en : k.badge;

    // A feature is either a string or a platform group: { platform, items: [...] }
    const featuresHtml = features.map(f => `
      <li class="kit-feature">
        <span class="kit-feature-check">${icon('check')}</span>
        ${typeof f === 'string' ? `<span>${f}</span>` : `
        <div>
          <span class="kit-feature-platform">${f.platform}:</span>
          <ul class="kit-subfeatures">${f.items.map(item => `<li>${item}</li>`).join('')}</ul>
        </div>`}
      </li>`).join('');

    const badgeHtml = badge
      ? `<span class="kit-badge">${badge}</span>`
      : '';

    return `
      <div class="glass-card kit-card reveal reveal-delay-${(i % 4) + 1}"
           style="--kit-gradient:${grad}">
        <div class="kit-header">
          <div class="kit-icon-img-wrap">
            <img src="${k.image}" alt="" class="kit-icon-img" width="56" height="56" loading="lazy" decoding="async">
          </div>
          <div style="text-align:right; flex:1">
            <div class="kit-price">${k.price}</div>
            <div class="kit-price-label">${t('kits.price.label')}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div class="kit-title">${k.name}</div>
          ${badgeHtml}
        </div>
        <div class="kit-description">${desc}</div>
        ${featuresHtml ? `<ul class="kit-features">${featuresHtml}</ul>` : ''}
      </div>`;
  }).join('');

  observeReveal();
}

/* ============================================================
   RENDER — COMPATIBILITY
   ============================================================ */
async function renderCompatibility() {
  const data = await loadJSON('data/compatibility.json');
  const grid = document.getElementById('compat-grid');
  if (!grid || !data) return;

  const isEn = _currentLang === 'en';
  grid.innerHTML = data.map((c, i) => {
    const grad = COMPAT_GRADIENTS[c.device] || 'linear-gradient(135deg,#3B82F6,#8B5CF6)';
    const desc = (isEn && c.description_en) ? c.description_en : c.description;
    return `
      <div class="glass-card compat-card reveal reveal-delay-${i + 1}">
        <div class="compat-icon" style="background:${grad}">
          ${icon(c.icon)}
        </div>
        <div class="compat-device">${c.device}</div>
        <div class="compat-req">${c.requirement}</div>
        <div class="compat-desc">${desc}</div>
      </div>`;
  }).join('');

  observeReveal();
}

/* ============================================================
   RENDER — GALLERY
   ============================================================ */
function initGalleryTabs(tabList) {
  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectTab(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', i === index);
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    const panel = panels[index];
    observeLazyMedia(panel.querySelector('[role="tabpanel"]:not([hidden])') || panel);
  }

  tabList.addEventListener('click', e => {
    const index = tabs.indexOf(e.target.closest('[role="tab"]'));
    if (index !== -1) selectTab(index);
  });

  tabList.addEventListener('keydown', e => {
    const index = tabs.indexOf(e.target);
    if (index === -1) return;
    let next;
    switch (e.key) {
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    e.preventDefault();
    selectTab(next);
    tabs[next].focus();
  });
}

async function renderGallery() {
  const data = await loadJSON('data/gallery.json');
  const container = document.getElementById('gallery-container');
  const tabsEl = document.getElementById('gallery-tabs');
  if (!container || !tabsEl || !data) return;

  const sections = Object.entries(data);

  function renderTab(key, label, selected, style = 'gallery-tab') {
    return `
      <button class="${style}" type="button" id="gallery-tab-${key}" role="tab"
              aria-selected="${selected}" aria-controls="gallery-panel-${key}"
              tabindex="${selected ? 0 : -1}">${label}</button>`;
  }

  function renderPanel(key, content, selected, focusable = false) {
    return `
      <div id="gallery-panel-${key}" role="tabpanel" aria-labelledby="gallery-tab-${key}"
           ${selected ? '' : 'hidden'}${focusable ? ' tabindex="0"' : ''}>${content}</div>`;
  }

  tabsEl.innerHTML = sections.map(([key, sec], i) => renderTab(key, sec.label, i === 0)).join('');

  /* video preview — prima card delle rispettive griglie */
  const SECTION_VIDEOS = {
    iphone: {
      id: 'vimeo-preview-iphone',
      vimeoId: '1203173167',
      titleKey: 'gallery.video.iphone',
    },
    ipad: {
      id: 'vimeo-preview-ipad',
      vimeoId: '1202907030',
      titleKey: 'gallery.video.ipad',
    },
  };

  function renderGrid(key, screenshots) {
    const gridClass = key === 'ipad' ? 'ipad-grid'
      : key === 'watch' ? 'watch-grid'
        : key === 'mac' ? 'mac-grid'
          : key === 'iphone-duo' ? 'duo-grid' : '';
    const ratio = key === 'ipad' ? '1280/960'
      : key === 'iphone-duo' ? '2853/2007'
        : key === 'watch' ? '5/8'
          : key === 'mac' ? '16/10' : '1290/2796';

    /* data-alt-it/en: applyLang aggiorna le didascalie senza ridisegnare (e ricaricare) la galleria */
    const thumbs = screenshots.map(s => {
      const alt = (_currentLang === 'en' && s.alt_en) ? s.alt_en : s.alt;
      return `
      <div class="gallery-thumb" style="--thumb-ratio:${ratio}" role="button"
           tabindex="0"
           aria-label="${alt}"
           data-src="${s.url}" data-alt="${alt}"
           data-alt-it="${s.alt}" data-alt-en="${s.alt_en || s.alt}">
        <img data-lazy-src="${s.url}" alt="${alt}" loading="lazy" decoding="async">
      </div>`;
    }).join('');

    /* Anteponi la card video ai pannelli che hanno un video di anteprima */
    const video = SECTION_VIDEOS[key];
    const videoHtml = video ? `
      <div class="gallery-thumb is-video" style="--thumb-ratio:${ratio}">
        <div class="gallery-video-badge">
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
          Video
        </div>
        <div class="gallery-video-wrap">
          <iframe id="${video.id}"
                  data-lazy-src="https://player.vimeo.com/video/${video.vimeoId}?badge=0&autopause=0&player_id=${video.id}&app_id=58479&loop=1&muted=1"
                  allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
                  referrerpolicy="strict-origin-when-cross-origin"
                  data-i18n-title="${video.titleKey}" title="${t(video.titleKey)}"
                  loading="lazy"></iframe>
        </div>
      </div>` : '';

    return `<div class="gallery-grid ${gridClass}">${videoHtml}${thumbs}</div>`;
  }

  container.innerHTML = sections.map(([key, sec], i) => {
    const grid = renderGrid(key, sec.screenshots);
    if (key !== 'iphone' || !sec.duo) return renderPanel(key, grid, i === 0);

    const duoEmpty = sec.duo.screenshots.length === 0;
    const duoContent = duoEmpty
      ? `<p class="gallery-empty" data-i18n="gallery.duo.empty">${t('gallery.duo.empty')}</p>`
      : renderGrid('iphone-duo', sec.duo.screenshots);
    return renderPanel(key, `
      <div class="gallery-subtabs" role="tablist" aria-label="${t('gallery.aria.iphoneTabs')}"
           data-i18n-aria="gallery.aria.iphoneTabs">
        ${renderTab('iphone-standard', sec.label, true, 'gallery-subtab')}
        ${renderTab('iphone-duo', sec.duo.label, false, 'gallery-subtab')}
      </div>
      ${renderPanel('iphone-standard', grid, true)}
      ${renderPanel('iphone-duo', duoContent, false, duoEmpty)}`, i === 0);
  }).join('');

  initGalleryTabs(tabsEl);
  const subtabs = container.querySelector('.gallery-subtabs');
  if (subtabs) initGalleryTabs(subtabs);
  const firstGrid = container.querySelector('.gallery-grid');
  if (firstGrid) observeLazyMedia(firstGrid);

  /* lightbox — apre con indice, esclude le card video */
  function showScreenshot(e) {
    const thumb = e.target.closest('.gallery-thumb');
    if (!thumb || thumb.classList.contains('is-video')) return;
    e.preventDefault();
    const grid = thumb.closest('.gallery-grid');
    const thumbs = Array.from(grid.querySelectorAll('.gallery-thumb:not(.is-video)'));
    openLightbox(thumbs, thumbs.indexOf(thumb));
  }

  container.addEventListener('click', showScreenshot);
  container.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') showScreenshot(e);
  });
}

/* ============================================================
   RENDER — CHANGELOG
   ============================================================ */
async function renderChangelog() {
  const data = await loadJSON('data/changelog.json');
  const list = document.getElementById('changelog-list');
  if (!list || !data) return;

  /* Aggiorna dinamicamente il numero di versione nell'hero badge */
  const iosEntry = data.find(e => e.platform === 'ios');
  const macEntry = data.find(e => e.platform === 'macos');
  const versionSpan = document.getElementById('hero-version');
  if (versionSpan && iosEntry?.version) {
    versionSpan.textContent = iosEntry.version;
  }
  const versionMacSpan = document.getElementById('hero-version-mac');
  if (versionMacSpan && macEntry?.version) {
    versionMacSpan.textContent = macEntry.version;
  }

  const isEn = _currentLang === 'en';

  function buildCard(item, delay) {
    const highlights = (isEn && item.highlights_en) ? item.highlights_en : item.highlights;
    const badges = [].concat(item.badge || []).filter(b => CHANGELOG_BADGES[b]);
    const badgeHtml = badges.length
      ? `<div class="changelog-badges">${badges.map(b =>
          `<span class="changelog-badge" style="--badge-color:${CHANGELOG_BADGES[b]}">${t(`changelog.badge.${b}`)}</span>`
        ).join('')}</div>`
      : '';
    const platformLabel = item.platform === 'macos' ? 'macOS' : 'iOS';
    const highlightsHtml = highlights.map(h =>
      `<li class="changelog-highlight">${h}</li>`
    ).join('');
    return `
      <div class="glass-card changelog-item reveal reveal-delay-${delay}">
        <div class="changelog-version-col">
          <div class="changelog-version">${item.version}</div>
          <div class="changelog-platform">${platformLabel}</div>
          ${item.date ? `<div class="changelog-date">${item.date}</div>` : ''}
          ${badgeHtml}
        </div>
        <div class="changelog-divider"></div>
        <div class="changelog-content">
          <ul class="changelog-highlights">${highlightsHtml}</ul>
        </div>
      </div>`;
  }

  /* prime 2 versioni affiancate */
  const featured = data.slice(0, 2);
  const rest = data.slice(2);

  const featuredHtml = `
    <div class="changelog-featured reveal">
      ${featured.map((item, i) => buildCard(item, i + 1)).join('')}
    </div>`;

  /* sezione espandibile per le versioni precedenti.
     Le card vengono inserite nel DOM solo al primo click: renderizzarle subito
     (anche nascoste) gonfia il DOM iniziale di ~100 nodi per versione, il che
     allunga style/layout sul main thread e peggiora il TBT su mobile. */
  const expandHtml = rest.length ? `
    <div class="changelog-expand-wrap">
      <button class="changelog-expand-btn" aria-expanded="false" aria-controls="changelog-older">
        <span class="changelog-expand-label">${t('changelog.expand')}</span>
        <span class="changelog-expand-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
               stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </span>
      </button>
      <div class="changelog-older" id="changelog-older" hidden></div>
    </div>` : '';

  list.innerHTML = featuredHtml + expandHtml;

  /* toggle espandi/comprimi */
  const btn = list.querySelector('.changelog-expand-btn');
  btn?.addEventListener('click', () => {
    const older = document.getElementById('changelog-older');
    /* render differito: popola le vecchie versioni solo alla prima apertura */
    if (!older.dataset.rendered) {
      older.innerHTML = rest.map((item, i) => buildCard(item, (i % 4) + 1)).join('');
      older.dataset.rendered = 'true';
    }
    const open = !older.hidden;
    older.hidden = open;
    btn.setAttribute('aria-expanded', String(!open));
    btn.querySelector('.changelog-expand-label').textContent =
      open ? t('changelog.expand') : t('changelog.collapse');
    btn.classList.toggle('open', !open);
    if (!open) {
      /* rivela le card appena apparse */
      observeReveal();
    }
  });

  observeReveal();
}

/* ============================================================
   RENDER — PRESS
   ============================================================ */
async function renderPress() {
  const data = await loadJSON('data/press.json');
  const grid = document.getElementById('press-grid');
  if (!grid || !data) return;

  const youtubeIcon = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M23 7s-.3-2-1.2-2.8c-1.1-1.2-2.4-1.2-3-1.3C16.1 2.7 12 2.7 12 2.7s-4.1 0-6.8.2c-.6.1-1.9.1-3 1.3C1.3 5 1 7 1 7S.7 9.1.7 11.3v2c0 2.1.3 4.2.3 4.2s.3 2 1.2 2.8c1.1 1.2 2.6 1.1 3.3 1.2C7.3 21.7 12 21.7 12 21.7s4.1 0 6.8-.3c.6-.1 1.9-.1 3-1.3.9-.8 1.2-2.8 1.2-2.8s.3-2.1.3-4.2v-2C23.3 9.1 23 7 23 7zM9.7 15.5V8.4l8.1 3.6-8.1 3.5z"/></svg>`;
  const articleIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`;

  grid.innerHTML = data.map((item, i) => {
    const isVideo = item.type === 'video';
    const iconHtml = isVideo ? youtubeIcon : articleIcon;
    const iconStyle = isVideo
      ? 'background:rgba(255,0,0,0.1);color:#FF4444;'
      : 'background:rgba(59,130,246,0.1);color:var(--accent-blue);';
    return `
      <a href="${item.url}" target="_blank" rel="noopener"
         class="glass-card press-card reveal reveal-delay-${(i % 4) + 1}">
        <div class="press-icon" style="${iconStyle}">${iconHtml}</div>
        <div class="press-body">
          <div class="press-title">${item.title}</div>
          <div class="press-meta">
            ${item.source} · <span class="press-meta-lang">${item.lang}</span>
          </div>
        </div>
      </a>`;
  }).join('');

  observeReveal();
}

/* ============================================================
   LIGHTBOX con navigazione frecce
   ============================================================ */
let _lbThumbs = [];
let _lbIdx = 0;
let _lbReturnFocus = null;

function openLightbox(thumbs, idx) {
  _lbThumbs = thumbs;
  _lbIdx = idx;
  _lbRender();
  _lbReturnFocus = document.activeElement;
  const lb = document.getElementById('lightbox');
  lb.classList.add('open');
  lb.querySelector('.lightbox-close').focus();
  document.body.style.overflow = 'hidden';
}

function _lbRender() {
  const lb = document.getElementById('lightbox');
  const img = lb.querySelector('.lightbox-img');
  const th = _lbThumbs[_lbIdx];
  img.src = th.dataset.src;
  img.alt = th.dataset.alt;

  const hasPrev = _lbIdx > 0;
  const hasNext = _lbIdx < _lbThumbs.length - 1;
  lb.querySelector('.lightbox-prev').style.display = hasPrev ? 'grid' : 'none';
  lb.querySelector('.lightbox-next').style.display = hasNext ? 'grid' : 'none';

  lb.querySelector('.lightbox-counter').textContent =
    `${_lbIdx + 1} / ${_lbThumbs.length}`;
}

function _lbNav(dir) {
  const next = _lbIdx + dir;
  if (next < 0 || next >= _lbThumbs.length) return;
  _lbIdx = next;
  _lbRender();
}

function closeLightbox() {
  document.getElementById('lightbox').classList.remove('open');
  document.body.style.overflow = '';
  _lbThumbs = [];
  _lbIdx = 0;
  _lbReturnFocus?.focus();
  _lbReturnFocus = null;
}

/* ============================================================
   INTERSECTION OBSERVER — Scroll reveal
   ============================================================ */
let revealObserver = null;

function observeReveal() {
  if (revealObserver) {
    document.querySelectorAll('.reveal:not(.observed)').forEach(el => {
      el.classList.add('observed');
      revealObserver.observe(el);
    });
    return;
  }

  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(el => {
    el.classList.add('observed');
    revealObserver.observe(el);
  });
}

/* ============================================================
   NAV
   ============================================================ */
function initNav() {
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav-mobile-toggle');
  const links = document.querySelector('.nav-links');

  nav.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 30);
  }, { passive: true });

  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });

  /* Close mobile nav on link click */
  links?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ============================================================
   I18N
   ============================================================ */
let _strings = {};
let _currentLang = 'it';

async function initI18n() {
  const data = await loadJSON('data/i18n.json');
  if (!data) return;

  /* Rileva lingua salvata o browser */
  const saved = localStorage.getItem('site_lang');
  const browser = navigator.language?.slice(0, 2).toLowerCase();
  _currentLang = saved || (browser === 'it' ? 'it' : 'en');

  _strings = data;
  applyLang(_currentLang, false);

  /* Bottoni switcher */
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.lang;
      if (lang === _currentLang) return;
      _currentLang = lang;
      localStorage.setItem('site_lang', lang);
      applyLang(lang);
    });
  });
}

/* Numeri nel formato della lingua: 4,7 · 46.066 (it) — 4.7 · 46,066 (en) */
function formatNumber(value, lang = _currentLang) {
  return Number(value).toLocaleString(lang === 'it' ? 'it-IT' : 'en-US', { useGrouping: 'always' });
}

function t(key) {
  return (_strings[_currentLang]?.[key]) ?? (_strings['it']?.[key]) ?? key;
}

function applyLang(lang, rerenderDynamic = true) {
  const strings = _strings[lang] || _strings['it'];
  document.documentElement.lang = lang;

  /* Aggiorna bottoni switcher */
  document.querySelectorAll('.lang-btn').forEach(btn => {
    const active = btn.dataset.lang === lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  /* data-i18n → textContent */
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    const val = strings[key];
    if (val === undefined) return;

    /* Gestione token {version}, {score}, {count} */
    if (key === 'hero.badge') {
      const ver = document.getElementById('hero-version')?.textContent || '…';
      el.innerHTML = val.replace('{version}', `<span id="hero-version">${ver}</span>`);
      return;
    }
    if (key === 'hero.badge.mac') {
      const ver = document.getElementById('hero-version-mac')?.textContent || '…';
      el.innerHTML = val.replace('{version}', `<span id="hero-version-mac">${ver}</span>`);
      return;
    }
    if (key === 'hero.rating') {
      const count = formatNumber(el.dataset.count, lang);
      el.textContent = val.replace('{count}', count);
      return;
    }
    el.textContent = val;
  });

  /* Didascalie della galleria */
  document.querySelectorAll('.gallery-thumb[data-alt-it]').forEach(th => {
    const alt = lang === 'en' ? th.dataset.altEn : th.dataset.altIt;
    th.dataset.alt = alt;
    th.setAttribute('aria-label', alt);
    th.querySelector('img')?.setAttribute('alt', alt);
  });

  /* data-number → numero localizzato (+ data-suffix) */
  document.querySelectorAll('[data-number]').forEach(el => {
    el.textContent = formatNumber(el.dataset.number, lang) + (el.dataset.suffix || '');
  });

  /* data-i18n-aria → aria-label */
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const key = el.dataset.i18nAria;
    const val = strings[key];
    if (val) el.setAttribute('aria-label', val);
  });

  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    el.title = t(el.dataset.i18nTitle);
  });

  /* Swap immagini localizzate (banner, badge) */
  document.querySelectorAll('[data-i18n-src]').forEach(el => {
    const src = el.getAttribute('src');
    const newSrc = src.replace(/\/(it|en)\//, `/${lang}/`);
    if (newSrc !== src) el.setAttribute('src', newSrc);
  });

  /* Ri-renderizza tutte le sezioni dinamiche con testi traducibili */
  if (rerenderDynamic && _strings[lang]) {
    renderFeatures();
    renderKits();
    renderCompatibility();
    renderChangelog();
  }
}

/* ============================================================
   SET App Store Links
   ============================================================ */
function initLinks() {
  document.querySelectorAll('[data-appstore]').forEach(el => {
    el.href = APP_STORE_URL;
  });
  document.querySelectorAll('[data-support]').forEach(el => {
    el.href = SUPPORT_URL;
  });
}


/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  initNav();
  initLinks();
  await initI18n();

  /* Lightbox */
  const lb = document.getElementById('lightbox');
  lb?.querySelector('.lightbox-close')?.addEventListener('click', closeLightbox);
  lb?.querySelector('.lightbox-prev')?.addEventListener('click', () => _lbNav(-1));
  lb?.querySelector('.lightbox-next')?.addEventListener('click', () => _lbNav(+1));
  lb?.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (!lb?.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') _lbNav(-1);
    if (e.key === 'ArrowRight') _lbNav(+1);
  });


  /* Changelog is the heaviest JSON (~34 KB) and sits below the fold. Kick it
     off now so it downloads in parallel, but don't block the critical render on
     it — it self-registers its reveal elements when done. The hero version
     badge it fills in updates as soon as the fetch resolves. */
  renderChangelog();

  /* Render the above-the-fold dynamic sections in parallel */
  await Promise.all([
    renderFeatures(),
    renderKits(),
    renderCompatibility(),
    renderGallery(),
    renderPress(),
  ]);

  /* Final observe for static reveal elements */
  observeReveal();

  /* Scroll to hash anchor after all dynamic content is rendered */
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          target.scrollIntoView({ behavior: 'instant' });
        });
      });
    }
  }
});
