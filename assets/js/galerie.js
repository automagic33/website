/* ============================================================
   AUTOMAGIC 33 — Galerie : Filtres, Vidéos & Sliders Avant/Après
   ============================================================ */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)').matches;

  // === FILTRES ACCESSIBLES ===
  const filterBtns = Array.from(document.querySelectorAll('.gal-tab'));
  const items = Array.from(document.querySelectorAll('[data-cat]'));
  const statusEl = document.getElementById('gal-status');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      let visibleCount = 0;
      items.forEach((el) => {
        const show = filter === 'all' || el.dataset.cat === filter;
        el.hidden = !show;
        if (show) visibleCount++;
      });
      if (statusEl) {
        statusEl.textContent = visibleCount > 1
          ? `${visibleCount} réalisations affichées.`
          : `${visibleCount} réalisation affichée.`;
      }
      if (window.AM33Stats && typeof window.AM33Stats.trackEvent === 'function') {
        window.AM33Stats.trackEvent('gallery_filter', { filter });
      }
    });
  });

  // === VIDÉOS (clic/tap partout + survol desktop) ===
  document.querySelectorAll('.gal-card').forEach((card) => {
    const video = card.querySelector('video');
    const playBtn = card.querySelector('.play-btn');
    if (!video || !playBtn) return;

    const ensureSrc = () => {
      if (!video.src && video.dataset.src) {
        video.src = video.dataset.src;
      }
    };

    const setPlayingState = (playing) => {
      card.classList.toggle('is-playing', playing);
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.setAttribute(
        'aria-label',
        playing ? `Mettre en pause : ${playBtn.dataset.label}` : `Lire la vidéo : ${playBtn.dataset.label}`
      );
    };

    playBtn.addEventListener('click', () => {
      ensureSrc();
      if (video.paused) {
        video.play().then(() => setPlayingState(true)).catch(() => setPlayingState(false));
      } else {
        video.pause();
        setPlayingState(false);
      }
    });

    if (canHover && !prefersReducedMotion) {
      card.addEventListener('mouseenter', () => {
        ensureSrc();
        video.play().then(() => setPlayingState(true)).catch(() => {});
      });
      card.addEventListener('mouseleave', () => {
        video.pause();
        video.currentTime = 0;
        setPlayingState(false);
      });
    }
  });

  // === SLIDERS AVANT / APRÈS (input range natif clavier + tactile + souris) ===
  document.querySelectorAll('.ba-card').forEach((card) => {
    const range = card.querySelector('.ba-range');
    if (!range) return;

    const sync = () => {
      const val = Math.max(2, Math.min(98, Number(range.value) || 50));
      card.style.setProperty('--pos', val + '%');
    };

    range.addEventListener('input', sync);
    range.addEventListener('change', sync);
    sync();
  });
})();
