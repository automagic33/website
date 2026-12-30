/* ============================================================
   AUTOMAGIC 33 — Scripts partagés (zero inline handlers)
   ============================================================ */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);

  // === MENU BURGER ACCESSIBLE ===
  const burger = document.getElementById('burger');
  const mobileNav = document.getElementById('mobileNav');

  function setMenuOpen(open) {
    if (!burger || !mobileNav) return;
    mobileNav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }

  if (burger && mobileNav) {
    burger.addEventListener('click', () => {
      const isOpen = mobileNav.classList.contains('open');
      setMenuOpen(!isOpen);
    });

    document.addEventListener('click', (e) => {
      if (mobileNav.classList.contains('open') && !burger.contains(e.target) && !mobileNav.contains(e.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
        setMenuOpen(false);
        burger.focus();
      }
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
  }

  // === DROPDOWN DESKTOP ACCESSIBLE ===
  document.querySelectorAll('.nav-dropdown-parent').forEach((parent) => {
    const trigger = parent.querySelector('.nav-dropdown-trigger');
    if (!trigger) return;

    parent.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        parent.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus();
      }
    });

    parent.addEventListener('focusin', () => {
      trigger.setAttribute('aria-expanded', 'true');
    });

    parent.addEventListener('focusout', (e) => {
      if (!parent.contains(e.relatedTarget)) {
        parent.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // === REVEAL AU SCROLL ===
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );
      revealEls.forEach((el) => observer.observe(el));
    }
  }

  // === ACCORDÉON FAQ PARTAGÉ ===
  const faqButtons = document.querySelectorAll('.faq-question');
  if (faqButtons.length) {
    faqButtons.forEach((btn, idx) => {
      const answer = btn.nextElementSibling;
      if (answer && !answer.id) {
        answer.id = 'faq-panel-' + (idx + 1);
      }
      if (answer) {
        btn.setAttribute('aria-controls', answer.id);
      }
      btn.addEventListener('click', () => {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        faqButtons.forEach((other) => {
          other.setAttribute('aria-expanded', 'false');
          if (other.nextElementSibling) {
            other.nextElementSibling.classList.remove('open');
          }
        });
        if (!isOpen && answer) {
          btn.setAttribute('aria-expanded', 'true');
          answer.classList.add('open');
        }
      });
    });
  }

  // === VIDÉO HERO (non bloquante, respecte prefers-reduced-motion & saveData) ===
  const heroVideo = document.getElementById('hero-video');
  if (heroVideo && !prefersReducedMotion && !saveData) {
    const startHeroVideo = () => {
      const src = heroVideo.getAttribute('data-src');
      if (!src) return;
      heroVideo.src = src;
      heroVideo.addEventListener(
        'playing',
        () => {
          heroVideo.classList.add('is-ready');
          if (heroVideo.parentElement) {
            heroVideo.parentElement.classList.add('has-video');
          }
        },
        { once: true }
      );
      heroVideo.addEventListener(
        'canplay',
        () => {
          heroVideo.play().catch(() => {});
        },
        { once: true }
      );
      heroVideo.load();
    };
    if ('requestIdleCallback' in window) {
      window.addEventListener('load', () => window.requestIdleCallback(startHeroVideo, { timeout: 1500 }), { once: true });
    } else {
      window.addEventListener('load', () => window.setTimeout(startHeroVideo, 400), { once: true });
    }
  }

  // === VIDÉOS DE RÉALISATIONS (IntersectionObserver desktop + bouton play/pause mobile) ===
  const avapCards = document.querySelectorAll('.avap-media');
  if (avapCards.length) {
    const isDesktop = () => window.innerWidth >= 768 && !prefersReducedMotion && !saveData;

    avapCards.forEach((wrap) => {
      const vid = wrap.querySelector('video');
      const btn = wrap.querySelector('.avap-play-btn');
      if (!vid || !btn) return;

      const updateBtn = (playing) => {
        wrap.classList.toggle('is-playing', playing);
        btn.setAttribute('aria-pressed', String(playing));
        btn.setAttribute('aria-label', playing ? 'Mettre la vidéo en pause' : 'Lire la vidéo');
      };

      const ensureSrc = () => {
        if (!vid.src && vid.dataset.src) {
          vid.src = vid.dataset.src;
          vid.load();
        }
      };

      btn.addEventListener('click', () => {
        ensureSrc();
        if (vid.paused) {
          vid.play().then(() => updateBtn(true)).catch(() => updateBtn(false));
        } else {
          vid.pause();
          updateBtn(false);
        }
      });

      vid.addEventListener('play', () => updateBtn(true));
      vid.addEventListener('pause', () => updateBtn(false));
    });

    if ('IntersectionObserver' in window) {
      const videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const wrap = entry.target;
            const vid = wrap.querySelector('video');
            if (!vid) return;
            if (entry.isIntersecting && isDesktop()) {
              if (!vid.src && vid.dataset.src) {
                vid.src = vid.dataset.src;
              }
              vid.play().catch(() => {});
            } else if (!entry.isIntersecting && !vid.paused) {
              vid.pause();
            }
          });
        },
        { threshold: 0.35 }
      );
      avapCards.forEach((wrap) => videoObserver.observe(wrap));
    }
  }

  // === CARROUSELS MOBILES (dots accessibles) ===
  function initCarouselDots(gridSelector, cardSelector, dotsSelector) {
    const grid = document.querySelector(gridSelector);
    const dots = document.querySelectorAll(dotsSelector);
    if (!grid || !dots.length) return;
    const cards = Array.from(grid.querySelectorAll(cardSelector));

    const setActiveDot = (activeIndex) => {
      dots.forEach((dot, idx) => {
        const active = idx === activeIndex;
        dot.classList.toggle('active', active);
        dot.setAttribute('aria-current', active ? 'true' : 'false');
      });
    };

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.dataset.index);
        if (cards[idx]) {
          cards[idx].scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
          setActiveDot(idx);
        }
      });
    });

    let scrollTimer = null;
    grid.addEventListener(
      'scroll',
      () => {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          const center = grid.scrollLeft + grid.offsetWidth / 2;
          let activeIdx = 0;
          let minDist = Infinity;
          cards.forEach((card, i) => {
            const cardCenter = card.offsetLeft + card.offsetWidth / 2;
            const dist = Math.abs(cardCenter - center);
            if (dist < minDist) {
              minDist = dist;
              activeIdx = i;
            }
          });
          setActiveDot(activeIdx);
        }, 60);
      },
      { passive: true }
    );
  }

  initCarouselDots('.avap-grid', '.avap-card', '.avap-dot');
  initCarouselDots('.avis-grid', '.avis-card', '.avis-dot');
})();
