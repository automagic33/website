/* ============================================================
   AUTOMAGIC 33 — Onglets Tarifs accessibles (WAI-ARIA Tabs)
   ============================================================ */

(function () {
  'use strict';

  const tablist = document.querySelector('[role="tablist"]');
  if (!tablist) return;

  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const validIds = tabs.map((tab) => tab.dataset.tab);

  function activateTab(id, options = {}) {
    const { focus = false, updateUrl = false } = options;
    const index = validIds.indexOf(id);
    if (index === -1) return;

    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
      if (panels[i]) {
        panels[i].classList.toggle('active', selected);
        panels[i].hidden = !selected;
      }
    });

    if (tablist.scrollWidth > tablist.clientWidth) {
      const activeTab = tabs[index];
      const targetLeft = activeTab.offsetLeft - tablist.clientWidth / 2 + activeTab.clientWidth / 2;
      tablist.scrollTo({ left: Math.max(0, targetLeft), behavior: updateUrl ? 'smooth' : 'auto' });
    }

    if (focus) tabs[index].focus();
    if (updateUrl && history.replaceState) {
      history.replaceState(null, '', '#' + id);
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      activateTab(tab.dataset.tab, { updateUrl: true });
      if (window.AM33Stats && typeof window.AM33Stats.trackEvent === 'function') {
        window.AM33Stats.trackEvent('tarif_tab', { tab: tab.dataset.tab });
      }
    });

    tab.addEventListener('keydown', (e) => {
      let nextIndex = null;
      if (e.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIndex = 0;
      else if (e.key === 'End') nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        e.preventDefault();
        activateTab(tabs[nextIndex].dataset.tab, { focus: true, updateUrl: true });
      }
    });
  });

  function syncFromUrl() {
    const hash = window.location.hash.replace('#', '');
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    const target = validIds.includes(hash) ? hash : validIds.includes(tabParam) ? tabParam : validIds[0];
    activateTab(target, { updateUrl: false });
  }

  syncFromUrl();
  window.addEventListener('hashchange', syncFromUrl);
})();
