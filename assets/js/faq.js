/* ============================================================
   AUTOMAGIC 33 — Recherche instantanée FAQ (insensible aux accents)
   ============================================================ */

(function () {
  'use strict';

  const input = document.getElementById('faqSearch');
  const clearBtn = document.getElementById('faqSearchClear');
  const noResults = document.getElementById('faqNoResults');
  const statusEl = document.getElementById('faqStatus');
  if (!input) return;

  const categories = Array.from(document.querySelectorAll('.faq-category'));
  const totalQuestions = document.querySelectorAll('.faq-item').length;

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function runSearch() {
    const q = normalize(input.value);
    if (clearBtn) clearBtn.classList.toggle('visible', q.length > 0);

    // Restaurer les titres d'origine
    document.querySelectorAll('.faq-question .faq-q-text').forEach((el) => {
      if (el.dataset.original) el.textContent = el.dataset.original;
    });

    if (!q) {
      document.querySelectorAll('.faq-item').forEach((item) => {
        item.classList.remove('faq-hidden');
        const btn = item.querySelector('.faq-question');
        const ans = item.querySelector('.faq-answer');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        if (ans) ans.classList.remove('open');
      });
      categories.forEach((cat) => cat.classList.remove('faq-cat-hidden'));
      if (noResults) noResults.classList.remove('visible');
      if (statusEl) statusEl.textContent = `${totalQuestions} questions disponibles.`;
      return;
    }

    let totalVisible = 0;

    categories.forEach((cat) => {
      let catVisible = 0;
      cat.querySelectorAll('.faq-item').forEach((item) => {
        const qEl = item.querySelector('.faq-q-text');
        const aEl = item.querySelector('.faq-answer-inner');
        const qText = qEl ? qEl.textContent : '';
        const aText = aEl ? aEl.textContent : '';
        const combined = normalize(qText + ' ' + aText);
        const btn = item.querySelector('.faq-question');
        const ans = item.querySelector('.faq-answer');

        const tokens = q.split(/\s+/).filter(Boolean);
        const matches = tokens.every((tok) => combined.includes(tok));

        if (matches) {
          item.classList.remove('faq-hidden');
          catVisible++;
          totalVisible++;
          if (btn) btn.setAttribute('aria-expanded', 'true');
          if (ans) ans.classList.add('open');

          if (qEl) {
            if (!qEl.dataset.original) qEl.dataset.original = qText;
            const normQ = normalize(qText);
            const matchTok = tokens.find((tok) => normQ.includes(tok));
            const idx = matchTok ? normQ.indexOf(matchTok) : -1;
            if (idx !== -1) {
              const before = document.createTextNode(qText.slice(0, idx));
              const mark = document.createElement('mark');
              mark.className = 'faq-search-highlight';
              mark.textContent = qText.slice(idx, idx + matchTok.length);
              const after = document.createTextNode(qText.slice(idx + matchTok.length));
              qEl.textContent = '';
              qEl.append(before, mark, after);
            }
          }
        } else {
          item.classList.add('faq-hidden');
          if (btn) btn.setAttribute('aria-expanded', 'false');
          if (ans) ans.classList.remove('open');
        }
      });
      cat.classList.toggle('faq-cat-hidden', catVisible === 0);
    });

    if (noResults) noResults.classList.toggle('visible', totalVisible === 0);
    if (statusEl) {
      statusEl.textContent =
        totalVisible === 0
          ? 'Aucun résultat pour cette recherche.'
          : totalVisible === 1
          ? '1 question correspond à votre recherche.'
          : `${totalVisible} questions correspondent à votre recherche.`;
    }
  }

  // Mémoriser les textes initiaux
  document.querySelectorAll('.faq-question .faq-q-text').forEach((el) => {
    el.dataset.original = el.textContent;
  });

  input.addEventListener('input', runSearch);

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      runSearch();
      input.focus();
    });
  }
})();
