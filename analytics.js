// Funzora engagement analytics for Google Analytics 4.
// Sends section views, dwell time, clicks, FAQ opens, scroll depth and enquiry submits.
// Disabled automatically if gtag is unavailable (e.g. blocked or offline).

(() => {
  'use strict';

  const track = (name, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
  };

  const sections = Array.from(document.querySelectorAll('main > section'));
  const sectionName = section => section.id || section.classList[0] || 'section';

  // --- Section visibility and dwell time -----------------------------------
  const coverage = new Map(); // name -> fraction of viewport covered (0..1)
  const firstSeen = new Map(); // name -> timestamp when section first crossed 50%
  const viewed = new Set(); // sections already reported with section_view
  const dwell = new Map(); // name -> { total, sent } milliseconds

  const addDwell = (name, ms) => {
    if (ms <= 0) return;
    const entry = dwell.get(name) || { total: 0, sent: 0 };
    entry.total += ms;
    dwell.set(name, entry);
  };

  const flushDwell = name => {
    const entry = dwell.get(name);
    if (!entry) return;
    const delta = entry.total - entry.sent;
    if (delta >= 1000) {
      entry.sent = entry.total;
      track('section_dwell', {
        section_name: name,
        seconds: Math.round(delta / 1000)
      });
    }
  };

  const pickActive = () => {
    let active = null;
    let best = 0.5; // needs at least half the viewport covered
    coverage.forEach((value, name) => {
      if (value >= 0.5 && (active === null || value > best)) {
        best = value;
        active = name;
      }
    });
    return active;
  };

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const name = sectionName(entry.target);
      if (!entry.isIntersecting) {
        coverage.set(name, 0);
        firstSeen.delete(name);
        continue;
      }
      const viewport = window.innerHeight || 1;
      const covered = entry.intersectionRect.height / viewport;
      coverage.set(name, Math.min(1, covered));
      if (covered < 0.5) firstSeen.delete(name);
      else if (!firstSeen.has(name)) firstSeen.set(name, Date.now());
    }
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });

  sections.forEach(section => observer.observe(section));

  let activeName = null;
  let activeSince = Date.now();

  const switchActive = now => {
    const next = pickActive();
    if (next === activeName) return;
    if (activeName) {
      addDwell(activeName, now - activeSince);
      flushDwell(activeName);
    }
    activeName = next;
    activeSince = now;
  };

  const flushCurrent = () => {
    if (!activeName) return;
    const now = Date.now();
    addDwell(activeName, now - activeSince);
    activeSince = now;
    flushDwell(activeName);
  };

  const tick = () => {
    if (document.hidden) return;
    const now = Date.now();
    switchActive(now);
    for (const [name, since] of firstSeen) {
      if (!viewed.has(name) && now - since >= 1000) {
        viewed.add(name);
        track('section_view', { section_name: name });
      }
    }
  };

  const timer = window.setInterval(tick, 1000);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushCurrent();
    else activeSince = Date.now();
  });

  window.addEventListener('pagehide', () => {
    flushCurrent();
    dwell.forEach((_entry, name) => flushDwell(name));
    window.clearInterval(timer);
  });

  // --- Clicks inside sections, dialogs, header/footer ----------------------
  const areaFor = el => {
    const section = el.closest('main > section');
    if (section) return sectionName(section);
    const dialog = el.closest('dialog');
    if (dialog) return dialog.id + '-dialog';
    const pole = el.closest('#toy-pole');
    if (pole) return 'play-pole';
    const header = el.closest('header');
    if (header) return 'header';
    const footer = el.closest('footer');
    if (footer) return 'footer';
    return 'other';
  };

  const labelFor = el => {
    let explicit = el.dataset.enquire || el.dataset.name;
    if (!explicit && el.dataset.walk !== undefined) explicit = 'walk-' + el.dataset.walk;
    if (!explicit && el.dataset.toyOpen !== undefined) explicit = 'toy-' + el.dataset.toyOpen;
    if (!explicit && el.dataset.game !== undefined) explicit = 'game-' + el.dataset.game;
    if (explicit) return String(explicit).trim();
    const aria = el.getAttribute('aria-label');
    if (aria) return aria.trim();
    const href = el.getAttribute('href');
    if (href) return href;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, 60) : (el.id || el.tagName.toLowerCase());
  };

  document.addEventListener('click', event => {
    const el = event.target instanceof Element
      ? event.target.closest('a, button, summary, [role="button"], input[type="checkbox"], select')
      : null;
    if (!el) return;
    const area = areaFor(el);
    const label = labelFor(el);
    track('section_click', {
      section_name: area,
      element_label: label,
      element_type: el.tagName.toLowerCase()
    });
    if (el.closest('a[href^="https://wa.me/"], a[href^="https://api.whatsapp.com/"]')) {
      track('whatsapp_click', { section_name: area });
    }
  }, { passive: true });

  // --- FAQ open/close ------------------------------------------------------
  document.addEventListener('toggle', event => {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open) return;
    if (!details.closest('#visit')) return;
    const summary = details.querySelector('summary');
    track('faq_open', {
      section_name: 'visit',
      question: summary ? summary.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
    });
  }, true);

  // --- Enquiry form submit (WhatsApp handoff) ------------------------------
  const enquiryForm = document.getElementById('enquiry-form');
  if (enquiryForm) {
    enquiryForm.addEventListener('submit', () => {
      const service = document.getElementById('service');
      const pkg = document.getElementById('party-package');
      track('enquiry_submit', {
        section_name: 'enquiry-dialog',
        service: service ? service.value : 'unknown',
        party_package: pkg && pkg.offsetParent !== null ? pkg.value : ''
      });
    });
  }

  // --- Scroll depth --------------------------------------------------------
  const thresholds = [25, 50, 75, 90, 100];
  const reached = new Set();
  let scrollQueued = false;

  const measureScroll = () => {
    scrollQueued = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const depth = max <= 0 ? 100 : Math.min(100, (window.scrollY / max) * 100);
    for (const threshold of thresholds) {
      if (depth >= threshold && !reached.has(threshold)) {
        reached.add(threshold);
        track('scroll_depth', { percent: threshold });
      }
    }
  };

  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(measureScroll);
  }, { passive: true });
  measureScroll();
})();
