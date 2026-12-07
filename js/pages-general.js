/* pages-general.js — controller: Reports, Messages, Settings, Profile, Components + compose pesan. */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, $, $$, fmtDate, fmtMoney, timeAgo, store, debounce } = TM.utils;
  const D = () => TM.data;
  const toast = (m, o) => TM.notify.toast(m, o);

  /* =====================================================================
     MESSAGES
     ===================================================================== */
  const compose = (customer) => TM.modals.create({
    title: customer ? `Pesan untuk ${customer.name}` : 'Pesan baru', icon: 'bi-chat-heart-fill', tone: 'pink',
    body: `<form id="composeForm" novalidate>
      <div class="mb-3"><label class="form-label" for="cm-to">Penerima</label><select id="cm-to" class="form-select" required>${D().customers.map((c) => `<option value="${esc(c.id)}" ${customer && customer.id === c.id ? 'selected' : ''}>${esc(c.name)} — ${esc(c.email)}</option>`).join('')}</select></div>
      <div class="mb-3"><label class="form-label" for="cm-sub">Subjek</label><input id="cm-sub" class="form-control" required maxlength="80"><div class="invalid-feedback">Subjek wajib diisi.</div></div>
      <div><label class="form-label" for="cm-msg">Pesan</label><textarea id="cm-msg" class="form-control" rows="4" required minlength="5" maxlength="500"></textarea><div class="invalid-feedback">Tulis pesan minimal 5 karakter.</div></div></form>`,
    footer: [{ label: 'Batal', cls: 'tm-btn--outline' }, { label: 'Kirim', icon: 'bi-send-fill', cls: 'tm-btn--primary', onClick: (ctx) => {
      const f = $('#composeForm', ctx.el); if (!TM.forms.validate(f)) return false;
      const c = D().customers.find((x) => x.id === $('#cm-to', f).value);
      const now = new Date().toTimeString().slice(0, 5);
      const existing = D().threads.find((t) => t.from === c.name);
      const msg = { me: true, text: $('#cm-msg', f).value.trim(), time: now };
      if (existing) { existing.messages.push(msg); existing.minutes = 0; existing.subject = $('#cm-sub', f).value.trim(); }
      else D().threads.unshift({ id: TM.utils.uid('m'), from: c.name, email: c.email, subject: $('#cm-sub', f).value.trim(), unread: false, minutes: 0, color: c.color, messages: [msg] });
      toast(`Pesan terkirim ke ${c.name}.`, { type: 'success' });
      document.dispatchEvent(new CustomEvent('tm:threads'));
      TM.notify.updateIndicators();
    } }],
  });
  TM.actions['new-message'] = () => compose();

  TM.pages.messages = {
    init(root) {
      const inbox = $('[data-inbox]', root); const list = $('[data-thread-list]', root); const view = $('[data-thread-view]', root);
      const st = { id: null, q: '' };
      const renderList = () => {
        const q = st.q.trim().toLowerCase();
        const items = D().threads.filter((t) => !q || `${t.from} ${t.subject}`.toLowerCase().includes(q));
        list.innerHTML = items.length ? items.map((t) => `<button type="button" class="tm-msg-item ${t.unread ? 'is-unread' : ''}" data-id="${esc(t.id)}" ${t.id === st.id ? 'aria-current="true"' : ''}>${TM.ui.avatar(t.from, { color: t.color })}
          <span class="flex-grow-1 min-w-0"><strong class="d-flex justify-content-between gap-2"><span class="tm-truncate">${esc(t.from)}</span><small class="tm-muted fw-normal tm-nowrap">${esc(timeAgo(t.minutes))}</small></strong><span class="d-block tm-truncate tm-small">${esc(t.subject)}</span></span></button>`).join('') : TM.ui.emptyState({ title: 'Tidak ada pesan', text: 'Coba kata kunci lain.' });
      };
      const renderThread = () => {
        const t = D().threads.find((x) => x.id === st.id);
        if (!t) { view.innerHTML = `<div class="m-auto">${TM.ui.emptyState({ title: 'Pilih percakapan', text: 'Klik salah satu pesan di sebelah kiri.' })}</div>`; return; }
        view.innerHTML = `<div class="d-flex align-items-center gap-3 p-3 border-bottom border-2" style="border-color:var(--color-line)!important"><button type="button" class="btn tm-btn tm-btn--ghost tm-btn--sm tm-btn--icon d-lg-none" data-back aria-label="Kembali ke daftar pesan"><i class="bi bi-arrow-left" aria-hidden="true"></i></button>${TM.ui.avatar(t.from, { color: t.color })}<div class="min-w-0"><h3 class="tm-h-sm mb-0 tm-truncate">${esc(t.subject)}</h3><small class="tm-muted">${esc(t.from)} • ${esc(t.email)}</small></div></div>
          <div class="tm-thread__body" data-body>${t.messages.map((m) => `<div class="tm-bubble ${m.me ? 'tm-bubble--me' : ''}">${esc(m.text)}<small>${m.me ? 'Anda' : esc(t.from)} • ${esc(m.time)}</small></div>`).join('')}</div>
          <form class="tm-thread__compose" data-reply novalidate><label class="visually-hidden" for="replyText">Balas pesan</label><input id="replyText" class="form-control" placeholder="Tulis balasan…" autocomplete="off" required maxlength="400"><button class="btn tm-btn tm-btn--primary" type="submit"><i class="bi bi-send-fill" aria-hidden="true"></i><span class="d-none d-sm-inline">Kirim</span></button></form>`;
        const b = $('[data-body]', view); b.scrollTop = b.scrollHeight;
      };
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-id]'); if (!b) return;
        st.id = b.dataset.id; const t = D().threads.find((x) => x.id === st.id);
        if (t.unread) { t.unread = false; TM.notify.updateIndicators(); }
        inbox.dataset.view = 'thread'; renderList(); renderThread();
      });
      view.addEventListener('click', (e) => { if (e.target.closest('[data-back]')) { inbox.dataset.view = 'list'; const cur = $('[aria-current="true"]', list); if (cur) cur.focus(); } });
      view.addEventListener('submit', (e) => {
        const f = e.target.closest('[data-reply]'); if (!f) return;
        e.preventDefault(); const inp = $('#replyText', f); const text = inp.value.trim();
        if (!text) { inp.focus(); toast('Tulis balasan terlebih dahulu.', { type: 'warning', timeout: 2000 }); return; }
        const t = D().threads.find((x) => x.id === st.id);
        t.messages.push({ me: true, text, time: new Date().toTimeString().slice(0, 5) }); t.minutes = 0;
        renderThread(); renderList(); $('#replyText', view).focus();
      });
      $('[data-msg-search]', root).addEventListener('input', debounce((e) => { st.q = e.target.value; renderList(); }, 150));
      this._onThreads = () => { renderList(); renderThread(); }; document.addEventListener('tm:threads', this._onThreads);
      inbox.dataset.view = 'list'; renderList();
      if (window.matchMedia('(min-width: 992px)').matches) { st.id = D().threads[0] && D().threads[0].id; inbox.dataset.view = 'thread'; renderList(); }
      renderThread();
    },
    destroy() { document.removeEventListener('tm:threads', this._onThreads); },
  };

  /* =====================================================================
     REPORTS
     ===================================================================== */
  const reportDefs = {
    sales: { name: 'Laporan Penjualan', icon: 'bi-graph-up-arrow', color: 'butter', build: () => ({ rows: D().orders, dateKey: 'date', cols: [{ label: 'Order ID', key: 'id' }, { label: 'Tanggal', key: 'date' }, { label: 'Pelanggan', key: 'customer' }, { label: 'Produk', key: 'product' }, { label: 'Qty', key: 'qty' }, { label: 'Jumlah', key: 'amount' }, { label: 'Status', value: (r) => D().statusMap[r.status].label }] }) },
    inventory: { name: 'Laporan Persediaan', icon: 'bi-boxes', color: 'mint', build: () => ({ rows: D().products, cols: [{ label: 'SKU', key: 'id' }, { label: 'Produk', key: 'name' }, { label: 'Kategori', key: 'category' }, { label: 'Stok', key: 'stock' }, { label: 'Minimum', key: 'min' }, { label: 'Harga', key: 'price' }] }) },
    customers: { name: 'Laporan Pelanggan', icon: 'bi-people-fill', color: 'pink', build: () => ({ rows: D().customers, dateKey: 'joined', cols: [{ label: 'Nama', key: 'name' }, { label: 'Email', key: 'email' }, { label: 'Kota', key: 'city' }, { label: 'Segmen', key: 'segment' }, { label: 'Pesanan', key: 'orders' }, { label: 'Total belanja', key: 'spent' }] }) },
    transactions: { name: 'Laporan Keuangan', icon: 'bi-wallet2', color: 'sky', build: () => ({ rows: D().transactions, dateKey: 'date', cols: [{ label: 'ID', key: 'id' }, { label: 'Tanggal', key: 'date' }, { label: 'Deskripsi', key: 'description' }, { label: 'Tipe', key: 'type' }, { label: 'Jumlah', key: 'amount' }, { label: 'Status', key: 'status' }] }) },
  };

  const buildReport = (type, from, to, format) => {
    const def = reportDefs[type]; const { rows, cols, dateKey } = def.build();
    const filtered = rows.filter((r) => !dateKey || ((!from || r[dateKey] >= from) && (!to || r[dateKey] <= to)));
    const stamp = TM.utils.toISODate(new Date());
    if (format === 'json') {
      const out = filtered.map((r) => Object.fromEntries(cols.map((c) => [c.label, typeof c.value === 'function' ? c.value(r) : r[c.key]])));
      return { count: filtered.length, file: `${type}-${stamp}.json`, content: JSON.stringify(out, null, 2), mime: 'application/json;charset=utf-8' };
    }
    return { count: filtered.length, file: `${type}-${stamp}.csv`, content: TM.utils.toCSV(filtered, cols), mime: 'text/csv;charset=utf-8' };
  };

  TM.pages.reports = {
    init(root) {
      const form = $('[data-report-form]', root); const hist = $('[data-report-history]', root);
      const key = 'tm-reports'; const today = TM.utils.toISODate(new Date());
      $('[name="to"]', form).value = today; $('[name="to"]', form).max = today;
      const first = new Date(); first.setDate(1); $('[name="from"]', form).value = TM.utils.toISODate(first);
      const renderHist = () => {
        const items = store.get(key, []);
        hist.innerHTML = items.length ? items.map((r, i) => `<div class="tm-report-row"><span class="tm-thumb tm-bg-${esc(reportDefs[r.type].color)}"><i class="bi ${esc(reportDefs[r.type].icon)}" aria-hidden="true"></i></span><div class="tm-list__main"><strong>${esc(reportDefs[r.type].name)}</strong><small>${esc(r.range)} • ${r.count} baris • ${esc(r.format.toUpperCase())} • ${esc(r.at)}</small></div><button type="button" class="btn tm-btn tm-btn--outline tm-btn--sm tm-btn--icon" data-dl="${i}" aria-label="Unduh ulang ${esc(reportDefs[r.type].name)}"><i class="bi bi-download" aria-hidden="true"></i></button></div>`).join('') : TM.ui.emptyState({ title: 'Belum ada laporan', text: 'Buat laporan pertama Anda melalui formulir di samping.' });
      };
      const download = (r) => { const out = buildReport(r.type, r.from, r.to, r.format); return TM.utils.download(out.file, out.content, out.mime) ? out : null; };
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!TM.forms.validate(form)) return;
        const d = TM.forms.data(form);
        if (d.from > d.to) { toast('Tanggal mulai tidak boleh setelah tanggal akhir.', { type: 'warning' }); $('[name="from"]', form).focus(); return; }
        const btn = $('[type="submit"]', form); const html = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner-border" aria-hidden="true"></span> Membuat laporan…';
        setTimeout(() => {
          btn.disabled = false; btn.innerHTML = html;
          const rec = { type: d.type, from: d.from, to: d.to, format: d.format, range: `${fmtDate(d.from, { day: 'numeric', month: 'short' })} – ${fmtDate(d.to, { day: 'numeric', month: 'short' })}`, at: new Date().toTimeString().slice(0, 5) };
          const out = download(rec);
          if (!out) { toast('Gagal membuat berkas laporan.', { type: 'danger' }); return; }
          rec.count = out.count; const items = store.get(key, []); items.unshift(rec); store.set(key, items.slice(0, 8)); renderHist();
          toast(`${reportDefs[d.type].name} (${out.count} baris) berhasil dibuat dan diunduh.`, { type: 'success' });
        }, 1100);
      });
      hist.addEventListener('click', (e) => { const b = e.target.closest('[data-dl]'); if (!b) return; const r = store.get(key, [])[Number(b.dataset.dl)]; if (r && download(r)) toast('Laporan diunduh ulang.', { type: 'success', timeout: 2000 }); });
      renderHist();
      // jadwal laporan (disimpan)
      const sched = store.get('tm-schedule', { weekly: true, monthly: false });
      $$('[data-schedule]', root).forEach((sw) => { sw.checked = !!sched[sw.dataset.schedule]; sw.addEventListener('change', () => { sched[sw.dataset.schedule] = sw.checked; store.set('tm-schedule', sched); toast(`Jadwal laporan ${sw.dataset.schedule === 'weekly' ? 'mingguan' : 'bulanan'} ${sw.checked ? 'diaktifkan' : 'dimatikan'}.`, { type: 'info', timeout: 2000 }); }); });
    },
  };

  /* =====================================================================
     SETTINGS
     ===================================================================== */
  TM.forms.handlers['settings-general'] = (form, d) => { store.set('tm-store', d); toast(`Pengaturan toko “${d.storeName}” disimpan.`, { type: 'success' }); };
  TM.forms.handlers['security-password'] = (form) => { TM.forms.reset(form); const m = $('#pwStrength'); if (m) m.dataset.level = '0'; toast('Kata sandi berhasil diperbarui.', { type: 'success' }); };

  TM.pages.settings = {
    init(root) {
      const saved = store.get('tm-store', null);
      if (saved) Object.entries(saved).forEach(([k, v]) => { const el = $(`[name="${k}"]`, root); if (el) el.value = v; });
      // Tampilan
      $$('input[name="themeChoice"]', root).forEach((r) => { r.checked = r.value === TM.theme.current(); r.addEventListener('change', () => TM.theme.set(r.value)); });
      const accent = (document.documentElement.style.getPropertyValue('--color-primary') || '#F0645B').trim().toUpperCase();
      $$('input[name="accent"]', root).forEach((r) => { r.checked = r.value.toUpperCase() === accent; r.addEventListener('change', () => { TM.theme.setAccent(r.value); toast('Warna utama diperbarui.', { type: 'success', timeout: 1800 }); }); });
      const rm = $('#optReduceMotion', root);
      rm.checked = document.documentElement.classList.contains('tm-reduce-motion');
      rm.addEventListener('change', () => { document.documentElement.classList.toggle('tm-reduce-motion', rm.checked); store.set('tm-reduce-motion', rm.checked); toast(rm.checked ? 'Animasi dikurangi.' : 'Animasi normal.', { type: 'info', timeout: 1800 }); });
      const sb = $('#optSidebar', root); sb.checked = document.body.classList.contains('is-collapsed');
      sb.addEventListener('change', () => TM.app.setSidebar(sb.checked));
      // Notifikasi
      const prefs = store.get('tm-notif-prefs', { order: true, payment: true, stock: true, marketing: false });
      $$('[data-pref]', root).forEach((sw) => { sw.checked = !!prefs[sw.dataset.pref]; sw.addEventListener('change', () => { prefs[sw.dataset.pref] = sw.checked; store.set('tm-notif-prefs', prefs); toast('Preferensi notifikasi disimpan.', { type: 'success', timeout: 1600 }); }); });
      // Zona bahaya
      $('[data-reset-data]', root).addEventListener('click', async () => {
        if (await TM.modals.confirm({ title: 'Reset preferensi?', message: 'Tema, warna utama, dan preferensi tersimpan akan dikembalikan ke bawaan.', confirmLabel: 'Ya, reset', danger: true, icon: 'bi-exclamation-triangle-fill' })) {
          ['tm-theme', 'tm-accent', 'tm-reduce-motion', 'tm-notif-prefs', 'tm-store', 'tm-reports', 'tm-schedule', 'tm-sidebar'].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } });
          TM.theme.resetAccent(); TM.theme.set('light'); document.documentElement.classList.remove('tm-reduce-motion'); TM.app.setSidebar(false);
          toast('Preferensi dikembalikan ke bawaan.', { type: 'success' }); TM.nav.reload();
        }
      });
    },
  };

  /* =====================================================================
     PROFILE
     ===================================================================== */
  TM.forms.handlers.profile = (form, d) => {
    Object.assign(D().user, { name: d.name.trim(), first: d.name.trim().split(/\s+/)[0], email: d.email, phone: d.phone, city: d.city, bio: d.bio });
    TM.app.refreshUser(); TM.nav.reload(); toast('Profil berhasil diperbarui.', { type: 'success' });
  };

  TM.pages.profile = {
    init(root) {
      const u = D().user;
      $$('[data-user-name]', root).forEach((el) => { el.textContent = u.name; });
      $$('[data-user-role]', root).forEach((el) => { el.textContent = u.role; });
      $$('[data-user-email]', root).forEach((el) => { el.textContent = u.email; });
      $$('[data-user-bio]', root).forEach((el) => { el.textContent = u.bio; });
      $$('[data-user-initials]', root).forEach((el) => { el.textContent = TM.utils.initials(u.name); });
      const f = $('#profileForm', root);
      ['name', 'email', 'phone', 'city', 'bio'].forEach((k) => { f.elements[k].value = u[k]; });
      $('[data-profile-activity]', root).innerHTML = D().activities.map((a) => `<li><span class="tm-timeline__dot tm-timeline__dot--${esc(a.color)}"><i class="bi ${esc(a.icon)}" aria-hidden="true"></i></span><div class="tm-timeline__body"><p class="tm-timeline__title">${esc(a.title)}</p><p class="tm-timeline__text">${esc(a.text)}</p><span class="tm-timeline__time">${esc(timeAgo(a.minutes))}</span></div></li>`).join('');
      const av = $('#avatarFile', root);
      av.addEventListener('change', () => {
        const file = av.files[0]; if (!file || !file.type.startsWith('image/')) return;
        const url = URL.createObjectURL(file); const holder = $('[data-avatar-big]', root);
        holder.innerHTML = `<img src="${url}" alt="Foto profil ${esc(u.name)}">`; toast('Foto profil diganti (pratinjau).', { type: 'success', timeout: 2000 });
      });
    },
  };

  /* =====================================================================
     COMPONENTS SHOWCASE
     ===================================================================== */
  TM.actions['demo-toast'] = (el) => toast(`Contoh notifikasi ${el.dataset.type}.`, { type: el.dataset.type });
  TM.actions['demo-loading'] = (el) => {
    const html = el.innerHTML; el.disabled = true; el.innerHTML = '<span class="spinner-border" aria-hidden="true"></span> Memproses…';
    setTimeout(() => { el.disabled = false; el.innerHTML = html; toast('Selesai diproses.', { type: 'success', timeout: 1800 }); }, 1500);
  };
  TM.actions['demo-modal'] = async (el) => {
    const k = el.dataset.kind;
    if (k === 'basic') TM.modals.create({ title: 'Modal dasar', body: '<p class="mb-0">Modal ini dibuat dari <code>TM.modals.create()</code>. Tekan <kbd>Esc</kbd> atau klik di luar untuk menutup.</p>', footer: [{ label: 'Tutup', cls: 'tm-btn--primary' }] });
    else if (k === 'confirm') { const ok = await TM.modals.confirm({ title: 'Publikasikan koleksi?', message: 'Koleksi akan langsung terlihat oleh semua pelanggan.', confirmLabel: 'Publikasikan' }); toast(ok ? 'Koleksi dipublikasikan.' : 'Dibatalkan.', { type: ok ? 'success' : 'info' }); }
    else if (k === 'delete') { const ok = await TM.modals.confirmDelete('Item contoh'); toast(ok ? 'Item contoh dihapus.' : 'Penghapusan dibatalkan.', { type: ok ? 'danger' : 'info' }); }
    else if (k === 'form') TM.modals.orderForm();
    else if (k === 'detail') TM.modals.orderDetail(D().orders[0]);
  };

  TM.pages.components = {
    init(root) {
      const zone = $('[data-context-zone]', root);
      zone.addEventListener('contextmenu', (e) => { e.preventDefault(); TM.ui.showContextMenu(e.clientX, e.clientY, [{ id: 'copy', label: 'Salin', icon: 'bi-clipboard' }, { id: 'dup', label: 'Duplikat', icon: 'bi-files' }, 'divider', { id: 'del', label: 'Hapus', icon: 'bi-trash3-fill', danger: true }], (id) => toast(`Menu konteks: ${id}`, { type: 'info', timeout: 1800 }), zone); });
      zone.addEventListener('keydown', (e) => { if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); const r = zone.getBoundingClientRect(); TM.ui.showContextMenu(r.left + 40, r.top + 40, [{ id: 'copy', label: 'Salin', icon: 'bi-clipboard' }, { id: 'dup', label: 'Duplikat', icon: 'bi-files' }], (id) => toast(`Menu konteks: ${id}`, { type: 'info', timeout: 1800 }), zone); } });
      const demoForm = $('#demoForm', root);
      demoForm.addEventListener('submit', (e) => { e.preventDefault(); if (TM.forms.validate(demoForm)) { toast('Formulir valid dan terkirim.', { type: 'success' }); TM.forms.reset(demoForm); } else toast('Periksa kolom yang ditandai.', { type: 'warning' }); });
      const sk = $('[data-skeleton-toggle]', root); const skBox = $('[data-skeleton-box]', root);
      const real = skBox.innerHTML; const skel = `<div class="d-flex gap-3"><span class="tm-skeleton" style="width:56px;height:56px;border-radius:50%"></span><div class="flex-grow-1">${TM.ui.skeleton(3)}</div></div>`;
      sk.addEventListener('change', () => { skBox.innerHTML = sk.checked ? skel : real; skBox.setAttribute('aria-busy', String(sk.checked)); });
      const mq = $('[data-marquee-toggle]', root); mq.addEventListener('click', () => { const m = $('.tm-marquee', root); const p = m.classList.toggle('is-paused'); mq.setAttribute('aria-pressed', String(p)); mq.querySelector('span').textContent = p ? 'Jalankan marquee' : 'Jeda marquee'; });
      $('[data-empty-demo]', root).innerHTML = TM.ui.emptyState({ title: 'Belum ada pesanan', text: 'Pesanan pertama akan muncul di sini.', action: '<button class="btn tm-btn tm-btn--primary tm-btn--sm" type="button" data-tm-action="new-order"><i class="bi bi-plus-lg" aria-hidden="true"></i>Buat pesanan</button>' });
      $('[data-demo-table]', root).innerHTML = D().orders.slice(0, 3).map((o) => `<tr><td class="tm-cell-id">#${esc(o.id)}</td><td>${esc(o.customer)}</td><td class="tm-num">${esc(fmtMoney(o.amount))}</td><td>${TM.ui.statusBadge(o.status)}</td></tr>`).join('');
    },
  };

  TM.general = { compose };
})();
