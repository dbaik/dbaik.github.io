import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

let casesData = [];

window.addEventListener('DOMContentLoaded', () => {
  initCursor();
  initMobileNav();
  initHeroVideo();
  fetchAndRenderCuratedFilms();
  initCraftExhibit();
  initTypographicRoster();
  initContactInteractions();
  if (!prefersReducedMotion) {
    initMontageMotion();
  }
});

/* ══════════════════════════════════════════════════════════════════════════
   1. VIEWPORT CURSOR (Desktop only, minimal magnetic dot)
   ══════════════════════════════════════════════════════════════════════════ */
function initCursor() {
  if (isTouchDevice) return;

  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;

  const xDot = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
  const yDot = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });
  const xRing = gsap.quickTo(ring, 'x', { duration: 0.22, ease: 'power2.out' });
  const yRing = gsap.quickTo(ring, 'y', { duration: 0.22, ease: 'power2.out' });

  window.addEventListener('mousemove', (e) => {
    xDot(e.clientX);
    yDot(e.clientY);
    xRing(e.clientX);
    yRing(e.clientY);
  });

  document.addEventListener('mouseenter', (e) => {
    if (e.target.closest('a, button, .film-surface, .roster-entry, .craft-divider-line')) {
      ring.classList.add('active');
    }
  }, true);

  document.addEventListener('mouseleave', (e) => {
    if (e.target.closest('a, button, .film-surface, .roster-entry, .craft-divider-line')) {
      ring.classList.remove('active');
    }
  }, true);
}

/* ══════════════════════════════════════════════════════════════════════════
   2. MOBILE NAV
   ══════════════════════════════════════════════════════════════════════════ */
function initMobileNav() {
  const btn = document.getElementById('mobile-menu-btn');
  const nav = document.getElementById('mobile-nav');
  if (!btn || !nav) return;

  let open = false;

  btn.addEventListener('click', () => {
    open = !open;
    if (open) {
      nav.classList.remove('opacity-0', 'pointer-events-none');
      nav.classList.add('opacity-100', 'pointer-events-auto');
      document.body.style.overflow = 'hidden';
      btn.textContent = 'Close';
    } else {
      closeNav();
    }
  });

  nav.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.addEventListener('click', () => closeNav());
  });

  function closeNav() {
    open = false;
    nav.classList.add('opacity-0', 'pointer-events-none');
    nav.classList.remove('opacity-100', 'pointer-events-auto');
    document.body.style.overflow = '';
    btn.textContent = 'Menu';
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   3. HERO VIDEO ENGINE (Naked playback, clean sound toggle)
   ══════════════════════════════════════════════════════════════════════════ */
function initHeroVideo() {
  const video = document.getElementById('hero-video');
  const soundBtn = document.getElementById('hero-sound-btn');
  const soundIcon = document.getElementById('sound-icon');
  const soundText = document.getElementById('sound-text');

  if (video) {
    video.addEventListener('playing', () => {
      video.classList.remove('opacity-0');
      video.classList.add('opacity-100');
    });
    video.play().then(() => {
      video.classList.remove('opacity-0');
      video.classList.add('opacity-100');
    }).catch(() => {
      // Intentional dark cinematic placeholder underneath remains visible
    });
  }

  if (soundBtn && video) {
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      if (video.muted) {
        soundIcon.textContent = '🔇';
        soundText.textContent = 'Sound';
        soundBtn.classList.remove('bg-white', 'text-brand-bg');
      } else {
        soundIcon.textContent = '🔊';
        soundText.textContent = 'Live';
        soundBtn.classList.add('bg-white', 'text-brand-bg');
      }
    });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   4. CURATED REEL SEQUENCE (Selected Works)
   ══════════════════════════════════════════════════════════════════════════ */
async function fetchAndRenderCuratedFilms() {
  const container = document.getElementById('films-sequence');
  if (!container) return;

  try {
    const res = await fetch('/cases.json');
    if (!res.ok) throw new Error('Could not fetch cases.json');
    casesData = await res.json();
    renderCuratedSequence(casesData, container);
    initVideoObserver();
    initSignatureDevice();
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="text-center font-mono text-xs text-brand-muted py-20">Archive loading error</p>';
  }
}

function renderCuratedSequence(items, container) {
  container.innerHTML = '';

  const c1 = items[0]; // Burger (Hero Film)
  const c2 = items[1]; // Dental (Vertical Reel)
  const c3 = items[2]; // SaaS (Full Cinema)
  const c4 = items[3]; // Pet (Vertical Reel)
  const c5 = items[4]; // Sneaker (Square Spot)
  const c6 = items[5]; // Real Estate (Landscape Tour)

  // ── SCENE 01: Hero Film (Widescreen Landscape) ──
  if (c1) {
    const scene1 = document.createElement('div');
    scene1.className = 'curated-scene grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center';
    scene1.innerHTML = `
      <div class="lg:col-span-8">
        <div class="film-surface aspect-[16/9] w-full" data-slug="${c1.slug}" data-accent="${c1.accent_tone || '#FF5520'}">
          <video src="${c1.cover_video}" muted loop playsinline preload="none" poster="${c1.cover_image}" class="film-player" loading="lazy"></video>
        </div>
      </div>
      <div class="lg:col-span-4 space-y-3.5 lg:pl-2">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono uppercase tracking-wider text-brand-muted">${c1.project_type}</span>
            <span class="text-[10px] font-mono uppercase px-2 py-0.5 border border-white/15 text-brand-muted tracking-widest">${c1.status_label || 'SPEC CONCEPT'}</span>
          </div>
          <h3 class="title-editorial text-2xl sm:text-3xl text-white hover:text-white/70 transition-colors cursor-pointer trigger-drawer" data-slug="${c1.slug}">
            ${c1.descriptive_title || c1.brand || c1.client_name}
          </h3>
          <p class="text-xs font-mono text-white/50">“${c1.title}”</p>
        </div>
        <p class="text-brand-subtle text-sm leading-relaxed">
          ${c1.sections?.challenge?.split('.')[0] || 'A craft burger chain needed to break through saturated social feeds.'}.
        </p>
        <button class="trigger-drawer text-xs font-mono text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors inline-flex items-center gap-2 cursor-pointer pt-1" data-slug="${c1.slug}">
          <span>View Project ➔</span>
        </button>
      </div>
    `;
    container.appendChild(scene1);
  }

  // ── SCENE 02 & 03: Double Feature (Vertical Reel + Square Spot) ──
  if (c2 && c5) {
    const scene23 = document.createElement('div');
    scene23.className = 'curated-scene grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start';
    scene23.innerHTML = `
      <!-- Left: Vertical 9:16 Character Reel -->
      <div class="lg:col-span-5 space-y-4">
        <div class="film-surface aspect-[9/16] max-w-sm mx-auto lg:mx-0 w-full" data-slug="${c2.slug}" data-accent="${c2.accent_tone || '#3B82F6'}">
          <video src="${c2.cover_video}" muted loop playsinline preload="none" poster="${c2.cover_image}" class="film-player" loading="lazy"></video>
        </div>
        <div class="space-y-1.5 max-w-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono text-brand-muted uppercase tracking-wider">${c2.project_type}</span>
            <span class="text-[10px] font-mono uppercase px-2 py-0.5 border border-white/15 text-brand-muted tracking-widest">${c2.status_label || 'SPEC CONCEPT'}</span>
          </div>
          <h3 class="title-editorial text-xl sm:text-2xl text-white hover:text-white/70 transition-colors cursor-pointer trigger-drawer" data-slug="${c2.slug}">
            ${c2.descriptive_title || c2.brand || c2.client_name}
          </h3>
          <p class="text-xs font-mono text-white/50">“${c2.title}”</p>
          <p class="text-brand-subtle text-xs leading-relaxed pt-1">
            ${c2.sections?.challenge?.split('.')[0] || 'Transforming patient hesitation around dental procedures into an intuitive, friendly animated narrative'}.
          </p>
          <button class="trigger-drawer text-xs font-mono text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors inline-flex items-center gap-2 cursor-pointer pt-2" data-slug="${c2.slug}">
            <span>View Project ➔</span>
          </button>
        </div>
      </div>

      <!-- Right: Square 1:1 Kinetic Ad + Narrative -->
      <div class="lg:col-span-7 space-y-6 lg:pt-12">
        <div class="film-surface aspect-square max-w-lg w-full" data-slug="${c5.slug}" data-accent="${c5.accent_tone || '#06B6D4'}">
          <video src="${c5.cover_video}" muted loop playsinline preload="none" poster="${c5.cover_image}" class="film-player" loading="lazy"></video>
        </div>
        <div class="space-y-2 max-w-lg">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono text-brand-muted uppercase tracking-wider">${c5.project_type}</span>
            <span class="text-[10px] font-mono uppercase px-2 py-0.5 border border-white/15 text-brand-muted tracking-widest">${c5.status_label || 'SPEC CONCEPT'}</span>
          </div>
          <h3 class="title-editorial text-2xl sm:text-3xl text-white hover:text-white/70 transition-colors cursor-pointer trigger-drawer" data-slug="${c5.slug}">
            ${c5.descriptive_title || c5.brand || c5.client_name}
          </h3>
          <p class="text-xs font-mono text-white/50">“${c5.title}”</p>
          <p class="text-brand-subtle text-sm leading-relaxed">
            ${c5.sections?.challenge?.split('.')[0] || 'Communicating footwear lightness and cushioning through dynamic motion in high-fashion 3D'}.
          </p>
          <button class="trigger-drawer text-xs font-mono text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors inline-flex items-center gap-2 cursor-pointer pt-1" data-slug="${c5.slug}">
            <span>View Project ➔</span>
          </button>
        </div>
      </div>
    `;
    container.appendChild(scene23);
  }

  // ── SCENE 04: Full Cinema Horizon (2.39:1 Anamorphic) ──
  if (c3) {
    const scene4 = document.createElement('div');
    scene4.className = 'curated-scene space-y-4';
    scene4.innerHTML = `
      <div class="film-surface aspect-[21/9] lg:aspect-[2.39/1] w-full" data-slug="${c3.slug}" data-accent="${c3.accent_tone || '#8B5CF6'}">
        <video src="${c3.cover_video}" muted loop playsinline preload="none" poster="${c3.cover_image}" class="film-player" loading="lazy"></video>
      </div>
      <div class="flex flex-col md:flex-row md:items-baseline justify-between gap-4 pt-1">
        <div class="space-y-1.5 max-w-2xl">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono text-brand-muted uppercase tracking-wider">${c3.project_type}</span>
            <span class="text-[10px] font-mono uppercase px-2 py-0.5 border border-white/15 text-brand-muted tracking-widest">${c3.status_label || 'SPEC CONCEPT'}</span>
          </div>
          <h3 class="title-editorial text-2xl sm:text-3xl text-white hover:text-white/70 transition-colors cursor-pointer trigger-drawer" data-slug="${c3.slug}">
            ${c3.descriptive_title || c3.brand || c3.client_name}
          </h3>
          <p class="text-xs font-mono text-white/50">“${c3.title}”</p>
          <p class="text-brand-subtle text-sm leading-relaxed pt-0.5">
            ${c3.sections?.challenge?.split('.')[0] || 'Screen recordings and feature checklists failed to communicate value.'}.
          </p>
        </div>
        <button class="trigger-drawer text-xs font-mono text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap" data-slug="${c3.slug}">
          <span>View Project ➔</span>
        </button>
      </div>
    `;
    container.appendChild(scene4);
  }

  // ── SCENE 05 & 06: Double Feature (Mascot Reel + Architectural Tour) ──
  if (c4 && c6) {
    const scene56 = document.createElement('div');
    scene56.className = 'curated-scene grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center';
    scene56.innerHTML = `
      <!-- Left: 9:16 Vertical Character Reel -->
      <div class="lg:col-span-5 space-y-4">
        <div class="film-surface aspect-[9/16] max-w-sm mx-auto lg:mx-0 w-full" data-slug="${c4.slug}" data-accent="${c4.accent_tone || '#F59E0B'}">
          <video src="${c4.cover_video}" muted loop playsinline preload="none" poster="${c4.cover_image}" class="film-player" loading="lazy"></video>
        </div>
        <div class="space-y-1.5 max-w-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono text-brand-muted uppercase tracking-wider">${c4.project_type}</span>
            <span class="text-[10px] font-mono uppercase px-2 py-0.5 border border-white/15 text-brand-muted tracking-widest">${c4.status_label || 'SPEC CONCEPT'}</span>
          </div>
          <h3 class="title-editorial text-xl sm:text-2xl text-white hover:text-white/70 transition-colors cursor-pointer trigger-drawer" data-slug="${c4.slug}">
            ${c4.descriptive_title || c4.brand || c4.client_name}
          </h3>
          <p class="text-xs font-mono text-white/50">“${c4.title}”</p>
          <p class="text-brand-subtle text-xs leading-relaxed pt-0.5">
            ${c4.sections?.challenge?.split('.')[0] || 'Creating an endearing brand icon that pet parents follow on social media'}.
          </p>
          <button class="trigger-drawer text-xs font-mono text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors inline-flex items-center gap-2 cursor-pointer pt-1" data-slug="${c4.slug}">
            <span>View Project ➔</span>
          </button>
        </div>
      </div>

      <!-- Right: 16:9 Architectural Tour -->
      <div class="lg:col-span-7 space-y-4">
        <div class="film-surface aspect-[16/9] w-full" data-slug="${c6.slug}" data-accent="${c6.accent_tone || '#10B981'}">
          <video src="${c6.cover_video}" muted loop playsinline preload="none" poster="${c6.cover_image}" class="film-player" loading="lazy"></video>
        </div>
        <div class="space-y-1.5 max-w-lg">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono text-brand-muted uppercase tracking-wider">${c6.project_type}</span>
            <span class="text-[10px] font-mono uppercase px-2 py-0.5 border border-white/15 text-brand-muted tracking-widest">${c6.status_label || 'SPEC CONCEPT'}</span>
          </div>
          <h3 class="title-editorial text-2xl text-white hover:text-white/70 transition-colors cursor-pointer trigger-drawer" data-slug="${c6.slug}">
            ${c6.descriptive_title || c6.brand || c6.client_name}
          </h3>
          <p class="text-xs font-mono text-white/50">“${c6.title}”</p>
          <p class="text-brand-subtle text-xs leading-relaxed pt-0.5">
            ${c6.sections?.challenge?.split('.')[0] || 'Miniature tilt-shift diorama bringing architectural blueprints to life'}.
          </p>
          <button class="trigger-drawer text-xs font-mono text-white border-b border-white/30 hover:border-white pb-0.5 transition-colors inline-flex items-center gap-2 cursor-pointer pt-1" data-slug="${c6.slug}">
            <span>View Project ➔</span>
          </button>
        </div>
      </div>
    `;
    container.appendChild(scene56);
  }

  // Click bindings
  document.querySelectorAll('.trigger-drawer, .film-surface').forEach(el => {
    el.addEventListener('click', () => {
      const slug = el.dataset.slug || el.closest('[data-slug]')?.dataset.slug;
      if (!slug) return;
      const item = casesData.find(c => c.slug === slug);
      if (item) openCaseDrawer(item);
    });
  });

  ScrollTrigger.refresh();
}

/* ══════════════════════════════════════════════════════════════════════════
   5. SIGNATURE DEVICE: LUMINESCENCE AURA
   ══════════════════════════════════════════════════════════════════════════ */
function initSignatureDevice() {
  const filmSurfaces = document.querySelectorAll('.film-surface[data-accent]');
  
  filmSurfaces.forEach(surface => {
    surface.addEventListener('mouseenter', (e) => {
      const hex = surface.dataset.accent || '#FF5520';
      const rect = surface.getBoundingClientRect();
      const xPct = Math.round((rect.left + rect.width / 2) / window.innerWidth * 100);
      const yPct = Math.round((rect.top + rect.height / 2) / window.innerHeight * 100);
      
      // Convert hex to rgb
      const r = parseInt(hex.slice(1, 3), 16) || 255;
      const g = parseInt(hex.slice(3, 5), 16) || 85;
      const b = parseInt(hex.slice(5, 7), 16) || 32;

      document.body.style.setProperty('--ambient-x', `${xPct}%`);
      document.body.style.setProperty('--ambient-y', `${yPct}%`);
      document.body.style.setProperty('--ambient-glow', `rgba(${r}, ${g}, ${b}, 0.07)`);
    });

    surface.addEventListener('mouseleave', () => {
      document.body.style.setProperty('--ambient-glow', 'rgba(255, 85, 32, 0.02)');
    });
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   6. VIDEO OBSERVER
   ══════════════════════════════════════════════════════════════════════════ */
function initVideoObserver() {
  const videos = document.querySelectorAll('.film-player');
  if (!videos.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const vid = entry.target;
      if (entry.isIntersecting) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, {
    rootMargin: '100px 0px',
    threshold: 0.15
  });

  videos.forEach(v => observer.observe(v));
}

/* ══════════════════════════════════════════════════════════════════════════
   7. DIRECTORIAL CRAFT (Quiet Comparative Exhibit)
   ══════════════════════════════════════════════════════════════════════════ */
function initCraftExhibit() {
  const container = document.getElementById('craft-stage');
  const divider = document.getElementById('craft-divider');
  const afterLayer = document.getElementById('craft-after-layer');
  if (!container || !divider || !afterLayer) return;

  let isDragging = false;

  function updateSplit(clientX) {
    const rect = container.getBoundingClientRect();
    let x = clientX - rect.left;
    x = Math.max(0, Math.min(rect.width, x));
    const pct = (x / rect.width) * 100;
    
    divider.style.left = pct + '%';
    afterLayer.style.clipPath = `inset(0 0 0 ${pct}%)`;
  }

  divider.addEventListener('mousedown', (e) => {
    isDragging = true;
    e.preventDefault();
  });
  window.addEventListener('mousemove', (e) => {
    if (isDragging) updateSplit(e.clientX);
  });
  window.addEventListener('mouseup', () => { isDragging = false; });

  divider.addEventListener('touchstart', (e) => {
    isDragging = true;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    if (isDragging && e.touches[0]) updateSplit(e.touches[0].clientX);
  }, { passive: true });
  window.addEventListener('touchend', () => { isDragging = false; });

  container.addEventListener('click', (e) => {
    if (e.target === divider) return;
    updateSplit(e.clientX);
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   8. TYPOGRAPHIC ROSTER (Collaboration)
   ══════════════════════════════════════════════════════════════════════════ */
function initTypographicRoster() {
  const entries = document.querySelectorAll('.roster-entry');
  entries.forEach(entry => {
    entry.addEventListener('click', () => {
      const isAlreadyActive = entry.classList.contains('active');
      entries.forEach(e => e.classList.remove('active'));
      if (!isAlreadyActive) {
        entry.classList.add('active');
      }
    });
  });
}

/* ══════════════════════════════════════════════════════════════════════════
   9. CASE STUDY DRAWER & CONTACT MODALS
   ══════════════════════════════════════════════════════════════════════════ */
function openCaseDrawer(item) {
  const drawer = document.getElementById('case-drawer');
  if (!drawer) return;

  document.getElementById('drawer-cover').src = item.cover_image;
  document.getElementById('drawer-title').textContent = item.descriptive_title || item.brand || item.client_name;
  
  const creativeTitleEl = document.getElementById('drawer-creative-title');
  if (creativeTitleEl) {
    creativeTitleEl.textContent = item.title ? `“${item.title}”` : '';
  }

  document.getElementById('drawer-type').textContent = item.project_type;
  const brandEl = document.getElementById('drawer-brand') || document.getElementById('drawer-client');
  if (brandEl) {
    brandEl.textContent = item.brand || item.client_name;
  }
  document.getElementById('drawer-status').textContent = item.status_label || (item.status === 'client' ? 'COMMISSIONED WORK' : 'SPEC CONCEPT');

  const sectionsEl = document.getElementById('drawer-sections');
  sectionsEl.innerHTML = '';

  const labelMap = [
    { key: 'challenge', label: 'Challenge' },
    { key: 'creative_response', fallbackKey: 'creative_direction', label: 'Creative Response' },
    { key: 'role', fallbackProp: 'role', label: 'Role' },
    { key: 'deliverables', label: 'Deliverables' },
    { key: 'outcome', label: 'Outcome' }
  ];

  labelMap.forEach(({ key, fallbackKey, fallbackProp, label }) => {
    let txt = item.sections?.[key] || (fallbackKey ? item.sections?.[fallbackKey] : null);
    if (!txt && fallbackProp && item[fallbackProp]) {
      txt = item[fallbackProp];
    }
    if (!txt) return;

    const block = document.createElement('div');
    block.className = 'space-y-1.5';
    block.innerHTML = `
      <p class="text-xs font-mono uppercase tracking-wider text-brand-muted">${label}</p>
      <p class="text-brand-subtle text-sm leading-relaxed whitespace-pre-line">${txt}</p>
    `;
    sectionsEl.appendChild(block);
  });

  const tagsEl = document.getElementById('drawer-tags');
  tagsEl.innerHTML = '';
  if (item.tags && item.tags.length) {
    item.tags.forEach(t => {
      const span = document.createElement('span');
      span.className = 'text-xs font-mono text-brand-muted border border-white/8 px-2.5 py-1';
      span.textContent = t;
      tagsEl.appendChild(span);
    });
  }

  drawer.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCaseDrawer() {
  const drawer = document.getElementById('case-drawer');
  if (drawer) {
    drawer.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function initContactInteractions() {
  const modal = document.getElementById('contact-modal');
  const closeModalBtn = document.getElementById('close-modal');
  const closeDrawerBtn = document.getElementById('close-drawer');
  const drawer = document.getElementById('case-drawer');

  if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeCaseDrawer);
  if (drawer) drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeCaseDrawer();
  });

  document.querySelectorAll('.open-contact-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const contactSection = document.getElementById('contact');
      if (contactSection) {
        const rect = contactSection.getBoundingClientRect();
        if (rect.top >= -80 && rect.top <= window.innerHeight * 0.7) {
          return;
        }
      }
      e.preventDefault();
      if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCaseDrawer();
      closeModal();
    }
  });

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      contactForm.classList.add('hidden');
      document.getElementById('contact-success').classList.remove('hidden');
    });
  }

  const modalForm = document.getElementById('modal-form');
  if (modalForm) {
    modalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      modalForm.classList.add('hidden');
      document.getElementById('modal-success').classList.remove('hidden');
    });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   10. CINEMATIC MONTAGE MOTION (CUT, HOLD, REVEAL)
   ══════════════════════════════════════════════════════════════════════════ */
function initMontageMotion() {
  // Title sequence entrance
  gsap.from('#hero h1', {
    y: 35,
    opacity: 0,
    duration: 1.1,
    ease: 'power3.out',
    delay: 0.1
  });

  gsap.from('#hero .film-surface', {
    scale: 0.98,
    opacity: 0,
    duration: 1.2,
    ease: 'power2.out',
    delay: 0.25
  });

  // Curated scene entrance
  gsap.utils.toArray('.curated-scene').forEach(scene => {
    gsap.from(scene, {
      y: 40,
      opacity: 0,
      duration: 0.85,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: scene,
        start: 'top 85%',
        once: true
      }
    });
  });
}
