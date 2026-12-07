/* navigation.js — router SPA sederhana berbasis hash (#/halaman?query). Memuat fragmen HTML dari pages/. */
(() => {
  'use strict';
  const TM = window.TM;
  const { $, $$, esc } = TM.utils;

  const routes = {
    dashboard: { title: 'Dashboard', trail: ['Beranda', 'Dashboard'] },
    analytics: { title: 'Analytics', trail: ['Beranda', 'Analytics'] },
    orders: { title: 'Pesanan', trail: ['Toko', 'Pesanan'] },
    products: { title: 'Produk', trail: ['Toko', 'Produk'] },
    customers: { title: 'Pelanggan', trail: ['Toko', 'Pelanggan'] },
    inventory: { title: 'Inventori', trail: ['Toko', 'Inventori'] },
    transactions: { title: 'Transaksi', trail: ['Keuangan', 'Transaksi'] },
    reports: { title: 'Laporan', trail: ['Keuangan', 'Laporan'] },
    messages: { title: 'Pesan', trail: ['Komunikasi', 'Pesan'] },
    settings: { title: 'Pengaturan', trail: ['Akun', 'Pengaturan'] },
    profile: { title: 'Profil', trail: ['Akun', 'Profil'] },
    components: { title: 'Komponen UI', trail: ['Sistem Desain', 'Komponen UI'] },
  };

  const cache = new Map();
  let current = { name: null, query: {} };
  let token = 0;
  let enhanced = [];

  const parse = () => {
    const raw = location.hash.replace(/^#\/?/, '');
    const [name, qs] = raw.split('?');
    return { name: name || 'dashboard', query: Object.fromEntries(new URLSearchParams(qs || '').entries()) };
  };

  const go = (name, query) => {
    const qs = query && Object.keys(query).length ? `?${new URLSearchParams(query).toString()}` : '';
    const target = `#/${name}${qs}`;
    if (location.hash === target) load(); else location.hash = target;
  };

  const fetchPage = async (name) => {
    if (cache.has(name)) return cache.get(name);
    const res = await fetch(`pages/${name}.html`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    cache.set(name, html);
    return html;
  };

  const updateChrome = (name) => {
    const r = routes[name];
    $$('.tm-nav__link').forEach((a) => { if (a.dataset.route === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const bc = $('#breadcrumbList');
    if (bc && r) bc.innerHTML = r.trail.map((t, i) => (i === r.trail.length - 1 ? `<li aria-current="page">${esc(t)}</li>` : `<li>${i === 0 ? '<a href="#/dashboard">' + esc(t) + '</a>' : esc(t)}</li>`)).join('');
    document.title = `${r ? r.title : 'Tidak ditemukan'} • Tactile Admin`;
  };

  const teardown = () => {
    const page = TM.pages[current.name];
    if (page && page.destroy) { try { page.destroy(); } catch (e) { console.error(e); } }
    TM.charts.destroyAll(); TM.tables.destroyAll(); TM.ui.closeContext();
    enhanced.forEach((i) => { try { i.dispose(); } catch (e) { /* sudah dibuang */ } }); enhanced = [];
  };

  const enhance = (root) => {
    $$('[data-bs-toggle="tooltip"]', root).forEach((el) => enhanced.push(new bootstrap.Tooltip(el)));
    $$('[data-bs-toggle="popover"]', root).forEach((el) => enhanced.push(new bootstrap.Popover(el)));
  };

  const notFound = (view) => {
    view.innerHTML = `<div class="tm-view-enter tm-card">${TM.ui.emptyState({ title: 'Halaman tidak ditemukan', text: 'Alamat yang Anda tuju tidak tersedia di template ini.', action: '<a class="btn tm-btn tm-btn--primary" href="#/dashboard"><i class="bi bi-house-fill" aria-hidden="true"></i>Ke Dashboard</a>' })}</div>`;
  };

  const load = async () => {
    const view = $('#view'); const { name, query } = parse(); const my = ++token;
    teardown();
    current = { name, query };
    updateChrome(name);
    if (!routes[name]) { notFound(view); return; }
    view.setAttribute('aria-busy', 'true');
    view.innerHTML = TM.ui.pageSkeleton();
    try {
      const html = await fetchPage(name);
      if (my !== token) return;
      view.innerHTML = `<div class="tm-view-enter">${html}</div>`;
      enhance(view);
      const page = TM.pages[name];
      if (page && page.init) page.init(view, { query });
      TM.utils.$$('[data-user-first]', view).forEach((el) => { el.textContent = TM.data.user.first; });
    } catch (err) {
      if (my !== token) return;
      console.error(err);
      view.innerHTML = `<div class="tm-card">${TM.ui.emptyState({ title: 'Halaman gagal dimuat', text: location.protocol === 'file:' ? 'Jalankan proyek melalui local server (mis. npx serve) — browser memblokir fetch dari file://.' : 'Periksa koneksi atau berkas pages/ lalu coba lagi.', action: '<button type="button" class="btn tm-btn tm-btn--primary" data-tm-action="reload-page"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i>Coba lagi</button>' })}</div>`;
    } finally {
      if (my === token) {
        view.removeAttribute('aria-busy');
        window.scrollTo({ top: 0, behavior: 'auto' });
        view.focus({ preventScroll: true });
        const sidebar = $('#sidebar');
        if (sidebar && sidebar.classList.contains('show')) bootstrap.Offcanvas.getOrCreateInstance(sidebar).hide();
      }
    }
  };

  const start = () => {
    window.addEventListener('hashchange', load);
    if (!location.hash) history.replaceState(null, '', '#/dashboard');
    load();
  };

  TM.actions['reload-page'] = () => load();
  TM.nav = { routes, go, start, reload: load, query: () => current.query, name: () => current.name };
})();
