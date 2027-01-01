/* ============================================================
   AUTOMAGIC 33 — Mesure d'audience avec consentement CNIL
   Cookies propres (1re partie), aucune publicité, aucun traceur tiers
   ============================================================ */

(function () {
  'use strict';

  const CONSENT_COOKIE = 'am33_consent';
  const VID_COOKIE = 'am33_vid';
  const SID_COOKIE = 'am33_sid';
  const IGNORE_KEY = 'am33_ignore_stats';
  const SESSION_SRC_KEY = 'am33_src';
  const SESSION_PV_KEY = 'am33_pv';
  const SESSION_ENGAGED_KEY = 'am33_eng';
  const LAST_DAY_KEY = 'am33_last_day';

  const CONSENT_MAX_AGE = 15552000; // 6 mois
  const VID_MAX_AGE = 34186000;     // 13 mois
  const SID_MAX_AGE = 1800;         // 30 minutes

  const STATS_API_URL = (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === 'automagic33.cloud.run' ||
    window.location.hostname.endsWith('.run.app')
  )
    ? '/api/stats/hit'
    : 'https://automagic33.cloud.run/api/stats/hit';

  const PAGE_MAP = {
    '/': 'home',
    '/index.html': 'home',
    '/tarifs.html': 'tarifs',
    '/tarifs': 'tarifs',
    '/prestations.html': 'tarifs',
    '/galerie.html': 'galerie',
    '/galerie': 'galerie',
    '/rendez-vous.html': 'rendez_vous',
    '/rendez-vous': 'rendez_vous',
    '/qui-sommes-nous.html': 'qui_sommes_nous',
    '/qui-sommes-nous': 'qui_sommes_nous',
    '/infos.html': 'qui_sommes_nous',
    '/faq.html': 'faq',
    '/faq': 'faq',
    '/contact.html': 'contact',
    '/contact': 'contact',
    '/nettoyage-voiture-domicile-bordeaux.html': 'nettoyage_bordeaux',
    '/renovation-phares-bordeaux.html': 'phares_bordeaux',
    '/vitres-teintees-gironde.html': 'vitres_gironde',
    '/ciel-de-toit-gironde.html': 'ciel_de_toit_gironde',
    '/deflocage-vehicule-bordeaux.html': 'deflocage_bordeaux',
    '/personnalisation-auto-gironde.html': 'perso_gironde',
    '/mentions-legales.html': 'mentions_legales',
    '/politique-confidentialite.html': 'confidentialite',
    '/cgv.html': 'cgv'
  };

  function getCookie(name) {
    const prefix = name + '=';
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (let i = 0; i < parts.length; i += 1) {
      if (parts[i].startsWith(prefix)) {
        return decodeURIComponent(parts[i].slice(prefix.length));
      }
    }
    return null;
  }

  function setCookie(name, value, maxAgeSeconds) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
  }

  function deleteCookie(name) {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  }

  function randomHex(bytesLen) {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const arr = new Uint8Array(bytesLen);
      window.crypto.getRandomValues(arr);
      return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
    }
    let out = '';
    for (let i = 0; i < bytesLen * 2; i += 1) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  }

  function todayParisCompact() {
    try {
      const formatted = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Paris',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
      return formatted.replace(/-/g, '');
    } catch {
      const d = new Date();
      return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
    }
  }

  function safeStorageGet(store, key) {
    try {
      return store.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(store, key, value) {
    try {
      store.setItem(key, value);
    } catch {
      // Ignore storage errors (private browsing)
    }
  }

  function safeStorageRemove(store, key) {
    try {
      store.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }

  function showToast(message) {
    const existing = document.getElementById('am33-stats-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'am33-stats-toast';
    toast.className = 'stats-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;
    document.body.appendChild(toast);
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  function handleOwnerExcludeParam() {
    let params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    const statsParam = params.get('stats');
    if (statsParam !== 'ignore' && statsParam !== 'track') return;

    if (statsParam === 'ignore') {
      safeStorageSet(window.localStorage, IGNORE_KEY, '1');
      showToast('Tes visites ne sont plus comptées sur cet appareil.');
    } else {
      safeStorageRemove(window.localStorage, IGNORE_KEY);
      showToast('Suivi réactivé sur cet appareil.');
    }

    params.delete('stats');
    const qs = params.toString();
    const cleanUrl = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState(null, '', cleanUrl);
    }
  }

  function isIgnored() {
    return safeStorageGet(window.localStorage, IGNORE_KEY) === '1';
  }

  function hasConsent() {
    return getCookie(CONSENT_COOKIE) === '1';
  }

  function getPageKey() {
    const p = (window.location.pathname || '/').toLowerCase();
    return PAGE_MAP[p] || 'other';
  }

  function getDevice() {
    const w = window.innerWidth || document.documentElement.clientWidth || 1024;
    if (w < 768) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }

  function detectSource() {
    try {
      const utm = (new URLSearchParams(window.location.search).get('utm_source') || '').toLowerCase();
      if (utm) {
        if (utm.includes('google_maps') || utm.includes('gmb') || utm.includes('maps') || utm.includes('gbp')) return 'google_maps';
        if (utm.includes('google')) return 'google';
        if (utm.includes('insta')) return 'instagram';
        if (utm.includes('tiktok')) return 'tiktok';
        if (utm.includes('facebook') || utm === 'fb') return 'facebook';
        if (utm === 'direct') return 'direct';
        return 'other';
      }
    } catch {
      // Ignore invalid URL
    }

    const ref = document.referrer;
    if (!ref) return 'direct';
    let host = '';
    try {
      host = new URL(ref).hostname.toLowerCase();
    } catch {
      return 'other';
    }
    if (!host || host === window.location.hostname.toLowerCase()) return 'direct';
    if (host.includes('automagic33.com') || host.includes('automagic33.cloud.run') || host.includes('automagic33.github.io')) return 'direct';
    if (host.includes('maps.google.') || host === 'maps.app.goo.gl') return 'google_maps';
    if (host.includes('google.')) return 'google';
    if (host.includes('instagram.com')) return 'instagram';
    if (host.includes('tiktok.com')) return 'tiktok';
    if (host.includes('facebook.com') || host === 'fb.me' || host === 'fb.com') return 'facebook';
    return 'other';
  }

  function sendHit(payload, useBeacon) {
    if (!hasConsent() || isIgnored()) return;
    const body = JSON.stringify(payload);
    if (useBeacon && navigator.sendBeacon) {
      try {
        const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(STATS_API_URL, blob)) return;
      } catch {
        // Fallback to fetch below
      }
    }
    try {
      fetch(STATS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body,
        keepalive: Boolean(useBeacon),
        credentials: 'omit'
      }).catch(() => {});
    } catch {
      // Never break page UX on analytics error
    }
  }

  let pageviewSent = false;
  let engagedSent = false;
  let activeStartMs = document.visibilityState === 'visible' ? Date.now() : null;
  let activeAccumMs = 0;
  let durationFlushed = false;
  let engagementTimer = null;

  function clearTrackingCookies() {
    deleteCookie(VID_COOKIE);
    deleteCookie(SID_COOKIE);
    safeStorageRemove(window.sessionStorage, SESSION_SRC_KEY);
    safeStorageRemove(window.sessionStorage, SESSION_PV_KEY);
    safeStorageRemove(window.sessionStorage, SESSION_ENGAGED_KEY);
  }

  function recordEngagedSession() {
    if (engagedSent || !hasConsent() || isIgnored()) return;
    if (safeStorageGet(window.sessionStorage, SESSION_ENGAGED_KEY) === '1') {
      engagedSent = true;
      return;
    }
    engagedSent = true;
    safeStorageSet(window.sessionStorage, SESSION_ENGAGED_KEY, '1');
    sendHit({ type: 'engagement', engagedSession: true }, false);
  }

  function flushDuration(useBeacon) {
    if (!pageviewSent || durationFlushed || !hasConsent() || isIgnored()) return;
    if (activeStartMs !== null) {
      activeAccumMs += Math.max(0, Date.now() - activeStartMs);
      activeStartMs = document.visibilityState === 'visible' ? Date.now() : null;
    }
    const seconds = Math.round(activeAccumMs / 1000);
    if (seconds < 1) return;
    durationFlushed = true;
    activeAccumMs = 0;
    const clamped = Math.min(seconds, 600);
    sendHit({
      type: 'engagement',
      seconds: clamped,
      engagedSession: !engagedSent && clamped >= 15
    }, useBeacon);
    if (clamped >= 15) {
      engagedSent = true;
      safeStorageSet(window.sessionStorage, SESSION_ENGAGED_KEY, '1');
    }
  }

  function trackPageview() {
    if (pageviewSent || !hasConsent() || isIgnored()) return;
    pageviewSent = true;

    const today = todayParisCompact();
    const existingVid = getCookie(VID_COOKIE);
    let vid = existingVid;
    let isNewVisitor = false;
    let isReturningVisitor = false;
    let isDailyUnique = false;

    if (!vid) {
      vid = `${randomHex(8)}.${today}`;
      setCookie(VID_COOKIE, vid, VID_MAX_AGE);
      isNewVisitor = true;
      isDailyUnique = true;
      safeStorageSet(window.localStorage, LAST_DAY_KEY, today);
    } else {
      const parts = vid.split('.');
      const firstDay = parts[1] || today;
      isReturningVisitor = firstDay !== today;
      const lastDay = safeStorageGet(window.localStorage, LAST_DAY_KEY);
      if (lastDay !== today) {
        isDailyUnique = true;
        safeStorageSet(window.localStorage, LAST_DAY_KEY, today);
      }
      setCookie(VID_COOKIE, vid, VID_MAX_AGE);
    }

    const existingSid = getCookie(SID_COOKIE);
    let sid = existingSid;
    let isNewSession = false;
    let source = safeStorageGet(window.sessionStorage, SESSION_SRC_KEY) || '';
    let pvCount = Number(safeStorageGet(window.sessionStorage, SESSION_PV_KEY) || '0');

    if (!sid) {
      sid = randomHex(6);
      isNewSession = true;
      source = detectSource();
      pvCount = 0;
      safeStorageSet(window.sessionStorage, SESSION_SRC_KEY, source);
      safeStorageRemove(window.sessionStorage, SESSION_ENGAGED_KEY);
    } else if (!source) {
      source = detectSource();
      safeStorageSet(window.sessionStorage, SESSION_SRC_KEY, source);
    }

    setCookie(SID_COOKIE, sid, SID_MAX_AGE);
    pvCount += 1;
    safeStorageSet(window.sessionStorage, SESSION_PV_KEY, String(pvCount));

    sendHit({
      type: 'pageview',
      page: getPageKey(),
      source,
      device: getDevice(),
      isNewSession,
      isDailyUnique,
      isNewVisitor,
      isReturningVisitor: isNewSession && isReturningVisitor
    }, false);

    if (pvCount >= 2 && safeStorageGet(window.sessionStorage, SESSION_ENGAGED_KEY) !== '1') {
      recordEngagedSession();
    } else if (safeStorageGet(window.sessionStorage, SESSION_ENGAGED_KEY) !== '1') {
      if (engagementTimer) window.clearTimeout(engagementTimer);
      engagementTimer = window.setTimeout(() => {
        if (document.visibilityState === 'visible') {
          recordEngagedSession();
        }
      }, 15000);
    }
  }

  function trackEvent(eventName, extra) {
    if (!hasConsent() || isIgnored()) return;
    if (getCookie(SID_COOKIE)) {
      setCookie(SID_COOKIE, getCookie(SID_COOKIE), SID_MAX_AGE);
    }
    const payload = { type: 'event', event: eventName };
    if (extra && typeof extra === 'object') {
      if (Array.isArray(extra.categories)) payload.categories = extra.categories;
      if (typeof extra.hasPhotos === 'boolean') payload.hasPhotos = extra.hasPhotos;
      if (typeof extra.tab === 'string') payload.tab = extra.tab;
      if (typeof extra.filter === 'string') payload.filter = extra.filter;
    }
    sendHit(payload, true);
  }

  function bindClickTracking() {
    document.addEventListener('click', (e) => {
      if (!hasConsent() || isIgnored()) return;
      const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      const href = (anchor.getAttribute('href') || '').trim();
      if (!href) return;
      const lower = href.toLowerCase();

      if (lower.startsWith('tel:')) {
        trackEvent('call_click');
      } else if (lower.startsWith('sms:')) {
        trackEvent('sms_click');
      } else if (lower.includes('maps.app.goo.gl') || lower.includes('google.com/maps')) {
        trackEvent('google_maps_click');
      } else if (lower.includes('instagram.com/')) {
        trackEvent('social_instagram');
      } else if (lower.includes('tiktok.com/')) {
        trackEvent('social_tiktok');
      } else if (lower.includes('facebook.com/')) {
        trackEvent('social_facebook');
      } else if (lower.startsWith('/rendez-vous.html') || lower.startsWith('rendez-vous.html')) {
        if (getPageKey() !== 'rendez_vous') {
          trackEvent('rdv_click');
        }
      }
    }, { passive: true });
  }

  function bindLifecycle() {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushDuration(true);
      } else {
        durationFlushed = false;
        activeStartMs = Date.now();
      }
    });
    window.addEventListener('pagehide', () => {
      flushDuration(true);
    });
  }

  function removeBanner() {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  }

  function setConsent(accepted) {
    removeBanner();
    if (accepted) {
      setCookie(CONSENT_COOKIE, '1', CONSENT_MAX_AGE);
      trackPageview();
    } else {
      setCookie(CONSENT_COOKIE, '0', CONSENT_MAX_AGE);
      clearTrackingCookies();
      if (engagementTimer) {
        window.clearTimeout(engagementTimer);
        engagementTimer = null;
      }
    }
  }

  function openConsentBanner() {
    if (document.getElementById('cookie-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'cookie-banner';
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Préférences cookies');

    const title = document.createElement('p');
    title.className = 'cookie-title';
    title.textContent = 'Cookies & statistiques';

    const desc = document.createElement('p');
    desc.className = 'cookie-desc';
    desc.append(
      document.createTextNode("AutoMagic 33 utilise uniquement ses propres cookies de mesure d'audience pour améliorer le site (aucune pub, aucune revente de données). ")
    );
    const moreLink = document.createElement('a');
    moreLink.href = '/politique-confidentialite.html#cookies';
    moreLink.textContent = 'En savoir plus';
    desc.appendChild(moreLink);

    const actions = document.createElement('div');
    actions.className = 'cookie-actions';

    const rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.className = 'cookie-btn cookie-btn-reject';
    rejectBtn.textContent = 'Tout refuser';
    rejectBtn.addEventListener('click', () => setConsent(false));

    const acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.className = 'cookie-btn cookie-btn-accept';
    acceptBtn.textContent = 'Accepter';
    acceptBtn.addEventListener('click', () => setConsent(true));

    actions.append(rejectBtn, acceptBtn);
    banner.append(title, desc, actions);
    document.body.appendChild(banner);
  }

  function wireCookieButtons() {
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-open-cookies]') : null;
      if (!btn) return;
      e.preventDefault();
      openConsentBanner();
    });
  }

  handleOwnerExcludeParam();
  bindClickTracking();
  bindLifecycle();
  wireCookieButtons();

  window.AM33Stats = {
    openConsent: openConsentBanner,
    trackEvent,
    setConsent
  };

  const currentConsent = getCookie(CONSENT_COOKIE);
  if (currentConsent === '1') {
    trackPageview();
  } else if (currentConsent === null) {
    openConsentBanner();
  }
})();
