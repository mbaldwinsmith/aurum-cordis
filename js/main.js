'use strict';

/* ============================================================
   INTERSECTION OBSERVER — animate-on-scroll
   ============================================================ */

function initScrollAnimations() {
  const targets = document.querySelectorAll('.animate-on-scroll');
  if (!targets.length || !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0, rootMargin: '48px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/* ============================================================
   FRAGMENTS — let the browser handle history, scrolling and focus
   ============================================================ */

function initAnchors() {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const target = document.getElementById(link.hash.slice(1));
    if (target && !target.matches('a, button, input, select, textarea, [tabindex]')) {
      target.tabIndex = -1;
    }
  });
}

/* ============================================================
   ACTIVE NAV LINK — highlights link matching current page
   ============================================================ */

function initActiveNav() {
  const links = document.querySelectorAll('.nav__link, .nav__dropdown-link');
  const current = window.location.pathname.split('/').pop() || 'index.html';

  links.forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    const linkPage = href.split('/').pop();
    if (linkPage === current || (current === '' && linkPage === 'index.html')) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
      const dropdown = link.closest('.nav__dropdown');
      if (dropdown) {
        const toggle = dropdown.querySelector('.nav__dropdown-toggle');
        if (toggle) toggle.classList.add('active');
      }
    }
  });
}

/* ============================================================
   DROPDOWN MENUS
   ============================================================ */

function initNavigation() {
  const nav = document.querySelector('.nav');
  const menu = nav?.querySelector('.nav__links');
  const button = nav?.querySelector('.nav__hamburger');
  if (!menu || !button) return;

  const toggles = menu.querySelectorAll('.nav__dropdown-toggle');
  const closeSubmenus = () => {
    toggles.forEach((toggle) => {
      toggle.closest('.nav__dropdown').classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  };
  const closeNav = () => {
    closeSubmenus();
    menu.classList.remove('open');
    button.setAttribute('aria-expanded', 'false');
  };

  button.addEventListener('click', () => {
    if (menu.classList.contains('open')) return closeNav();
    menu.classList.add('open');
    button.setAttribute('aria-expanded', 'true');
    menu.scrollTop = 0;
  });

  toggles.forEach((toggle, index) => {
    const group = toggle.closest('.nav__dropdown');
    const list = group.querySelector('.nav__dropdown-menu');
    list.id ||= 'nav-group-' + index;
    toggle.setAttribute('aria-controls', list.id);
    toggle.removeAttribute('aria-haspopup'); // ordinary list of links, not an ARIA menu
    toggle.addEventListener('click', () => {
      const wasOpen = group.classList.contains('is-open');
      closeSubmenus();
      if (!wasOpen) {
        group.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
      }
    });
    group.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !group.contains(event.relatedTarget)) {
        group.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const expanded = menu.querySelector('.is-open .nav__dropdown-toggle');
    if (expanded) {
      closeSubmenus();
      expanded.focus();
    } else if (menu.classList.contains('open')) {
      closeNav();
      button.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target) || event.target.closest('a')) closeNav();
  });
  document.addEventListener('focusin', (event) => {
    if (!nav.contains(event.target)) closeNav();
  });
  matchMedia('(max-width: 64em)').addEventListener('change', closeNav);
  nav.classList.add('interactive');
}

/* ============================================================
   NAV SCROLL EFFECT
   ============================================================ */

function initNavScroll() {
  const nav = document.querySelector('.nav');
  if (!nav) return;

  const update = () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ============================================================
   SCROLL TO TOP BUTTON
   ============================================================ */

function initScrollToTop() {
  const btn = document.querySelector('.scroll-to-top');
  if (!btn) return;

  const update = () => btn.classList.toggle('visible', window.scrollY > 400);
  window.addEventListener('scroll', update, { passive: true });
  update();
  btn.addEventListener('click', () => {
    document.querySelector('.nav__brand')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  });
}

/* The stage strip mirrors the primary stage links. */
function initStages() {
  document.querySelectorAll('.stage-indicator__stage').forEach((stage) => {
    const label = stage.querySelector('.stage-indicator__name');
    if (!label || stage.querySelector('a')) return;
    const source = Array.from(document.querySelectorAll('.nav__dropdown-link'))
      .find((link) => link.textContent.trim() === label.textContent.trim());
    if (!source) return;
    const link = document.createElement('a');
    link.href = source.href;
    link.className = label.className;
    link.textContent = label.textContent;
    if (stage.classList.contains('active')) link.setAttribute('aria-current', 'step');
    label.replaceWith(link);
  });
}

/* Keep wide data in its own keyboard-scrollable region, not the whole page. */
function initTables() {
  document.querySelectorAll('table').forEach((table) => {
    let box = table.parentElement;
    if (box.style.overflowX !== 'auto' && !box.classList.contains('table-scroll')) {
      box = document.createElement('div');
      table.before(box);
      box.append(table);
    }
    box.classList.add('table-scroll');
    const hint = document.createElement('p');
    hint.className = 'table-hint';
    hint.textContent = 'Scroll sideways to compare columns ↔';
    box.before(hint);
    const refresh = () => {
      const wide = box.scrollWidth > box.clientWidth + 1;
      hint.hidden = !wide;
      if (wide) {
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', (table.getAttribute('aria-label') || 'Comparison') + ' — scroll horizontally');
      } else {
        ['tabindex', 'role', 'aria-label'].forEach((name) => box.removeAttribute(name));
      }
    };
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(refresh);
      observer.observe(box);
      observer.observe(table);
    } else window.addEventListener('resize', refresh);
    refresh();
  });
}

/* ============================================================
   LAZY BACKGROUND IMAGES — module cards with data-bg attribute
   Fires 200 px before the card enters view so the image is
   already fetching by the time the card fades in.
   ============================================================ */

function initLazyBackgrounds() {
  const cards = document.querySelectorAll('[data-bg]');
  if (!cards.length) return;
  if (!('IntersectionObserver' in window)) {
    cards.forEach((el) => {
      el.style.background = el.dataset.bg;
      el.classList.add('is-bg-loaded');
    });
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const bgValue = el.dataset.bg;
        observer.unobserve(el);

        // Extract the image URL so we can probe when it's fully loaded
        const urlMatch = bgValue.match(/url\(['"]?([^'")\s]+)['"]?\)/);
        if (urlMatch) {
          const probe = new Image();
          probe.onload = probe.onerror = () => {
            el.style.background = bgValue;
            el.classList.add('is-bg-loaded');
          };
          probe.src = urlMatch[1];
        } else {
          el.style.background = bgValue;
          el.classList.add('is-bg-loaded');
        }
      });
    },
    { rootMargin: '200px 0px' }
  );

  cards.forEach((el) => observer.observe(el));
}

/* ============================================================
   IMG LAZY FADE — adds .img-lazy to all non-nav images so the
   CSS shimmer shows during loading, then .is-loaded on load.
   ============================================================ */

function initImageFade() {
  document.querySelectorAll('img:not(.nav__sigil)').forEach((img) => {
    img.classList.add('img-lazy');
    if (img.complete && img.naturalWidth > 0) {
      img.classList.add('is-loaded');
    } else {
      const done = () => img.classList.add('is-loaded');
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    }
  });
}

/* ============================================================
   FOOTNOTE BACK-LINKS
   Adds return arrows to footnote entries that link to the ref
   ============================================================ */

function initFootnotes() {
  const refs = document.querySelectorAll('sup.footnote-ref[data-fn]');
  refs.forEach((ref) => {
    const id = ref.dataset.fn;
    ref.id = `fnref-${id}`;
    const note = document.getElementById(`fn-${id}`);
    if (note && !note.querySelector('.fn-back')) {
      const back = document.createElement('a');
      back.href = `#fnref-${id}`;
      back.className = 'fn-back';
      back.setAttribute('aria-label', 'Return to text');
      back.textContent = ' ↩';
      note.appendChild(back);
    }
  });
}

/* ============================================================
   BOOT
   ============================================================ */

function init() {
  initNavigation();
  initTables();
  initStages();
  initScrollAnimations();
  initLazyBackgrounds();
  initImageFade();
  initAnchors();
  initActiveNav();
  initNavScroll();
  initScrollToTop();
  initFootnotes();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
