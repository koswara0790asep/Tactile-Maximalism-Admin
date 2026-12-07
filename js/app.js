/* app.js — inisialisasi aplikasi: sidebar, pencarian global, aksi global, pintasan keyboard. */
(() => {
  'use strict';
  const TM = window.TM;
  const { $, $$, esc, store, debounce } = TM.utils;
  let tooltips = [];

  /* ---------- Sidebar (collapse + tooltip saat collapsed + navigasi panah) ---------- */
  const setSidebar = (collapsed, { silent = false } = {}) => {
    document.body.classList.toggle('is-collapsed', collapsed);
    const btn = $('#sidebarToggle');
    if (btn) { btn.setAttribute('aria-expanded', String(!collapsed)); btn.setAttribute('aria-label', collapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'); btn.innerHTML = `<i class="bi ${collapsed ? 'bi-layout-sidebar-inset-reverse' : 'bi-layout-sidebar-inset'}" aria-hidden="true"></i>`; }
    tooltips.forEach((t) => (collapsed ? t.enable() : t.disable()));
    if (!silent) store.set('tm-sidebar', collapsed);
  };

  const initSidebar = () => {
    tooltips = $$('.tm-nav__link').map((a) => new bootstrap.Tooltip(a, { title: a.dataset.label, placement: 'right', trigger: 'hover focus', container: 'body' }));
    const btn = $('#sidebarToggle');
    if (btn) btn.addEventListener('click', () => setSidebar(!document.body.classList.contains('is-collapsed')));
    setSidebar(store.get('tm-sidebar', false) === true, { silent: true });
    const nav = $('#sidebarNav');
    nav.addEventListener('keydown', (e) => {
      const links = $$('.tm-nav__link', nav); const i = links.indexOf(document.activeElement);
      if (i < 0) return;
      const map = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: links.length - 1 };
      if (e.key in map) { e.preventDefault(); links[(map[e.key] + links.length) % links.length].focus(); }
    });
  };

  const refreshUser = () => {
    const u = TM.data.user;
    $$('[data-user-name-slot]').forEach((el) => { el.textContent = u.name; });
    $$('[data-user-role-slot]').forEach((el) => { el.textContent = u.role; });
    $$('[data-user-initials-slot]').forEach((el) => { el.textContent = TM.utils.initials(u.name); });
  };

  /* ---------- Pencarian global ---------- */
  const initSearch = () => {
    const input = $('#globalSearch'); const box = $('#searchResults'); if (!input) return;
    let items = []; let active = -1;
    const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; };
    const build = (q) => {
      const s = q.trim().toLowerCase(); if (!s) return [];
      const D = TM.data; const out = [];
      Object.entries(TM.nav.routes).forEach(([k, r]) => { if (r.title.toLowerCase().includes(s)) out.push({ g: 'Halaman', t: r.title, sub: r.trail[0], icon: 'bi-window', go: () => TM.nav.go(k) }); });
      D.orders.filter((o) => `${o.id} ${o.customer}`.toLowerCase().includes(s)).slice(0, 3).forEach((o) => out.push({ g: 'Pesanan', t: `#${o.id}`, sub: `${o.customer} • ${o.product}`, icon: 'bi-bag-fill', go: () => TM.nav.go('orders', { q: o.id }) }));
      D.products.filter((p) => p.name.toLowerCase().includes(s)).slice(0, 3).forEach((p) => out.push({ g: 'Produk', t: p.name, sub: p.category, icon: 'bi-box-seam-fill', go: () => TM.nav.go('products', { q: p.name }) }));
      D.customers.filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(s)).slice(0, 3).forEach((c) => out.push({ g: 'Pelanggan', t: c.name, sub: c.email, icon: 'bi-person-fill', go: () => TM.nav.go('customers', { q: c.name }) }));
      return out;
    };
    const render = () => {
      if (!input.value.trim()) { close(); return; }
      items = build(input.value);
      let last = '';
      box.innerHTML = items.length ? items.map((it, i) => { const h = it.g !== last ? `<div class="tm-search__group" role="presentation">${esc(it.g)}</div>` : ''; last = it.g; return `${h}<button type="button" class="tm-search__item" role="option" id="sr-${i}" data-i="${i}" aria-selected="false"><i class="bi ${esc(it.icon)}" aria-hidden="true"></i><span><strong>${esc(it.t)}</strong><small>${esc(it.sub)}</small></span></button>`; }).join('') : '<div class="tm-search__empty">Tidak ada hasil untuk pencarian ini.</div>';
      box.hidden = false; input.setAttribute('aria-expanded', 'true'); active = -1;
    };
    const mark = () => { $$('.tm-search__item', box).forEach((b, i) => { b.setAttribute('aria-selected', String(i === active)); if (i === active) { input.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); } }); };
    const choose = (i) => { const it = items[i]; if (!it) return; it.go(); input.value = ''; close(); input.blur(); };
    input.addEventListener('input', debounce(render, 120));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (box.hidden) render(); e.preventDefault(); if (!items.length) return; active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(active >= 0 ? active : 0); }
      else if (e.key === 'Escape') { if (!box.hidden) { close(); e.stopPropagation(); } else input.blur(); }
    });
    box.addEventListener('mousedown', (e) => e.preventDefault());
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) choose(Number(b.dataset.i)); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.tm-search')) close(); });
    input.addEventListener('focus', () => { if (input.value.trim()) render(); });
  };

  /* ---------- Aksi global (event delegation: data-tm-action) ---------- */
  const initActions = () => {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-tm-action]'); if (!el) return;
      const fn = TM.actions[el.dataset.tmAction];
      if (fn) { e.preventDefault(); fn(el, e); } else console.warn('Aksi tidak terdaftar:', el.dataset.tmAction);
    });
    Object.assign(TM.actions, {
      'go-reports': () => TM.nav.go('reports'),
      'go-orders': () => TM.nav.go('orders'),
      'toggle-theme': () => TM.theme.toggle(),
      'toggle-sidebar': () => setSidebar(!document.body.classList.contains('is-collapsed')),
      'show-shortcuts': () => TM.modals.shortcuts(),
      'logout': async () => { if (await TM.modals.confirm({ title: 'Keluar dari akun?', message: 'Ini adalah template demo — sesi tidak benar-benar berakhir.', confirmLabel: 'Keluar', icon: 'bi-box-arrow-right' })) TM.notify.toast('Anda telah keluar (demo). Sampai jumpa!', { type: 'info' }); },
      'mark-all-read': () => TM.notify.markAll(),
      'refresh-data': (el) => { const h = el.innerHTML; el.disabled = true; el.innerHTML = '<span class="spinner-border" aria-hidden="true"></span> Memuat…'; setTimeout(() => { el.disabled = false; el.innerHTML = h; TM.nav.reload(); TM.notify.toast('Data dashboard diperbarui.', { type: 'success', timeout: 2000 }); }, 700); },
      'dismiss-announce': (el) => { const b = el.closest('[data-announce]'); if (b) b.remove(); },
    });
    document.addEventListener('tm:data', () => TM.notify.updateIndicators());
  };

  /* ---------- Pintasan keyboard ---------- */
  const initKeys = () => {
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase(); const typing = ['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable;
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); $('#globalSearch').focus(); return; }
      if (e.key === '?' && !typing) { e.preventDefault(); TM.modals.shortcuts(); return; }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const map = { n: 'new-order', p: 'add-product', t: 'toggle-theme', b: 'toggle-sidebar' };
        const a = map[e.key.toLowerCase()]; if (a) { e.preventDefault(); TM.actions[a](document.body); }
      }
    });
  };

  const init = () => {
    if (store.get('tm-reduce-motion', false)) document.documentElement.classList.add('tm-reduce-motion');
    TM.notify.init(); TM.theme.init(); TM.forms.init(); TM.tables.init(); TM.charts.init();
    initSidebar(); initSearch(); initActions(); initKeys(); refreshUser();
    TM.nav.start();
  };

  TM.app = { init, setSidebar, refreshUser };
  init();
})();
