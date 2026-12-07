/* pages-commerce.js — controller: Orders, Products, Customers, Inventory, Transactions. */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, $, $$, fmtMoney, fmtNum, fmtDate, fmtCompact, debounce } = TM.utils;
  const D = () => TM.data;
  const toast = (m, o) => TM.notify.toast(m, o);
  const changed = (what) => document.dispatchEvent(new CustomEvent('tm:data', { detail: what }));

  /* =====================================================================
     ORDERS — preset tabel dipakai di Dashboard dan halaman Orders
     ===================================================================== */
  TM.tables.presets.orders = (mount, opts = {}) => {
    const sm = () => D().statusMap;
    return TM.tables.create({
      mount, data: () => D().orders, pageSize: opts.pageSize || 8, caption: opts.caption || 'Daftar pesanan',
      search: ['id', 'customer', 'product', 'payment'], placeholder: 'Cari ID, pelanggan, atau produk…',
      filter: opts.withFilter ? { key: 'status', allLabel: 'Semua status', label: 'Filter status', options: Object.entries(sm()).map(([value, v]) => ({ value, label: v.label })) } : null,
      dateKey: opts.withDate ? 'date' : null, query: opts.query || '', from: opts.from || '', to: opts.to || '',
      columns: [
        { key: 'id', label: 'Order ID', sortable: true, className: 'tm-cell-id', render: (r) => `#${esc(r.id)}` },
        { key: 'customer', label: 'Pelanggan', sortable: true, render: (r) => `<div class="tm-cell-person">${TM.ui.avatar(r.customer, { size: 'sm', color: D().colors[r.customer.length % 5] })}<div><strong>${esc(r.customer)}</strong><small>${esc(r.city)}</small></div></div>` },
        { key: 'product', label: 'Produk', render: (r) => `${esc(r.product)} <small class="tm-muted">×${r.qty}</small>` },
        { key: 'date', label: 'Tanggal', sortable: true, render: (r) => esc(fmtDate(r.date)) },
        { key: 'amount', label: 'Jumlah', sortable: true, className: 'tm-num tm-nowrap', render: (r) => esc(fmtMoney(r.amount)) },
        { key: 'payment', label: 'Pembayaran', render: (r) => esc(r.payment) },
        { key: 'status', label: 'Status', sortable: true, sortValue: (r) => sm()[r.status].label, render: (r) => TM.ui.statusBadge(r.status) },
      ],
      actions: (r) => [{ id: 'view', label: 'Lihat detail', icon: 'bi-eye-fill' }, { id: 'status', label: 'Ubah status', icon: 'bi-pencil-fill' }, { id: 'copy', label: 'Salin Order ID', icon: 'bi-clipboard' }, 'divider',
        ...(r.status === 'pending' || r.status === 'processing' ? [{ id: 'cancel', label: 'Batalkan pesanan', icon: 'bi-x-circle', danger: true }] : []), { id: 'delete', label: 'Hapus', icon: 'bi-trash3-fill', danger: true }],
      onAction: async (id, row) => {
        if (id === 'view' || id === 'status') TM.modals.orderDetail(row);
        else if (id === 'copy') { const ok = await TM.utils.copyText(row.id); toast(ok ? `${row.id} disalin.` : 'Gagal menyalin.', { type: ok ? 'success' : 'danger', timeout: 2000 }); }
        else if (id === 'cancel') { if (await TM.modals.confirm({ title: 'Batalkan pesanan?', message: `Pesanan ${row.id} atas nama ${row.customer} akan dibatalkan.`, confirmLabel: 'Ya, batalkan', danger: true, icon: 'bi-x-circle-fill' })) { row.status = 'cancelled'; changed('orders'); toast(`Pesanan ${row.id} dibatalkan.`, { type: 'warning' }); } }
        else if (id === 'delete') { if (await TM.modals.confirmDelete(`Pesanan ${row.id}`)) { const i = D().orders.indexOf(row); if (i > -1) D().orders.splice(i, 1); changed('orders'); toast(`Pesanan ${row.id} dihapus.`, { type: 'danger', title: 'Terhapus' }); } }
      },
    });
  };

  TM.pages.orders = {
    init(root, ctx) {
      const q = ctx.query || {};
      const table = TM.tables.presets.orders($('[data-table="orders"]', root), { pageSize: 10, withDate: true, caption: 'Semua pesanan', query: q.q || '', from: q.date || '', to: q.date || '' });
      this._table = table; let active = '';
      const tabs = $('[data-order-tabs]', root);
      const renderTabs = () => {
        const all = [['', 'Semua', 'bi-collection-fill'], ...Object.entries(D().statusMap).map(([k, v]) => [k, v.label, v.icon])];
        tabs.innerHTML = all.map(([k, label, icon]) => `<li class="nav-item" role="presentation"><button type="button" class="nav-link ${k === active ? 'active' : ''}" role="tab" aria-selected="${k === active}" data-status="${k}"><i class="bi ${icon}" aria-hidden="true"></i>${esc(label)}<span class="tm-count">${k ? D().orders.filter((o) => o.status === k).length : D().orders.length}</span></button></li>`).join('');
      };
      renderTabs();
      tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-status]'); if (!b) return; active = b.dataset.status; table.setFilter(active); renderTabs(); });
      this._onData = () => renderTabs(); document.addEventListener('tm:data', this._onData);
      if (q.date) toast(`Menampilkan pesanan tanggal ${fmtDate(q.date)}.`, { type: 'info', timeout: 2500 });
    },
    destroy() { document.removeEventListener('tm:data', this._onData); this._table = null; },
  };

  TM.actions['export-orders'] = () => {
    const t = TM.pages.orders._table; const rows = t ? t.getFiltered() : D().orders;
    if (!rows.length) { toast('Tidak ada data untuk diekspor.', { type: 'warning' }); return; }
    const csv = TM.utils.toCSV(rows, [{ label: 'Order ID', key: 'id' }, { label: 'Pelanggan', key: 'customer' }, { label: 'Produk', key: 'product' }, { label: 'Qty', key: 'qty' }, { label: 'Tanggal', key: 'date' }, { label: 'Jumlah', key: 'amount' }, { label: 'Pembayaran', key: 'payment' }, { label: 'Status', value: (r) => D().statusMap[r.status].label }]);
    toast(TM.utils.download('pesanan-tactile.csv', csv, 'text/csv;charset=utf-8') ? `${rows.length} pesanan diekspor ke CSV.` : 'Ekspor gagal.', { type: 'success' });
  };

  /* =====================================================================
     PRODUCTS
     ===================================================================== */
  const productForm = (product) => {
    const edit = !!product; const p = product || { name: '', category: D().categories[0], price: '', stock: '', min: 20, description: '' };
    const cats = D().categories.map((c) => `<option ${c === p.category ? 'selected' : ''}>${esc(c)}</option>`).join('');
    return TM.modals.create({
      title: edit ? 'Edit produk' : 'Tambah produk', icon: edit ? 'bi-pencil-fill' : 'bi-plus-circle-fill', size: 'lg',
      body: `<form id="productForm" class="row g-3" novalidate>
        <div class="col-md-8"><label class="form-label" for="pf-name">Nama produk</label><input id="pf-name" name="name" class="form-control" required minlength="3" maxlength="60" value="${esc(p.name)}" placeholder="Contoh: Sticker Pack Doodle"><div class="invalid-feedback">Nama produk minimal 3 karakter.</div></div>
        <div class="col-md-4"><label class="form-label" for="pf-cat">Kategori</label><select id="pf-cat" name="category" class="form-select" required>${cats}</select></div>
        <div class="col-6 col-md-4"><label class="form-label" for="pf-price">Harga (Rp)</label><input id="pf-price" name="price" type="number" min="1000" step="500" class="form-control" required value="${esc(p.price)}"><div class="invalid-feedback">Harga minimal Rp 1.000.</div></div>
        <div class="col-6 col-md-4"><label class="form-label" for="pf-stock">Stok</label><input id="pf-stock" name="stock" type="number" min="0" class="form-control" required value="${esc(p.stock)}"><div class="invalid-feedback">Isi stok (0 atau lebih).</div></div>
        <div class="col-12 col-md-4"><label class="form-label" for="pf-min">Batas stok minimum</label><input id="pf-min" name="min" type="number" min="0" class="form-control" required value="${esc(p.min)}"><div class="invalid-feedback">Isi batas minimum.</div></div>
        <div class="col-12"><label class="form-label" for="pf-desc">Deskripsi</label><textarea id="pf-desc" name="description" class="form-control" rows="2" maxlength="240">${esc(p.description || '')}</textarea></div>
        <div class="col-12"><label class="form-label" for="pf-img">Foto produk (opsional)</label><input id="pf-img" name="image" type="file" class="form-control" accept="image/*" data-preview="#pf-preview"><div class="form-text">PNG, JPG, SVG, atau WebP — maks. 5 MB.</div>
          <div id="pf-preview" class="tm-preview"><img src="" alt="Pratinjau foto produk"><span data-file-name class="tm-small"></span></div></div>
      </form>`,
      footer: [{ label: 'Batal', cls: 'tm-btn--outline' }, { label: edit ? 'Simpan perubahan' : 'Tambah produk', icon: 'bi-check2', cls: 'tm-btn--primary', onClick: (ctx) => {
        const form = $('#productForm', ctx.el);
        if (!TM.forms.validate(form)) return false;
        const d = TM.forms.data(form); const file = $('#pf-img', form).files[0];
        const target = edit ? product : { id: `P-${String(D().products.length + 1).padStart(3, '0')}`, sold: 0, rating: 5, color: D().colors[D().products.length % 5], icon: 'bi-box2-heart-fill', badge: 'Baru' };
        Object.assign(target, { name: d.name.trim(), category: d.category, price: Number(d.price), stock: Number(d.stock), min: Number(d.min), description: d.description });
        if (file) target.image = URL.createObjectURL(file);
        if (!edit) D().products.unshift(target);
        toast(`Produk “${target.name}” ${edit ? 'diperbarui' : 'ditambahkan'}.`, { type: 'success' });
        changed('products');
      } }],
    });
  };

  TM.pages.products = {
    init(root, ctx) {
      const st = { cat: '', q: (ctx.query && ctx.query.q) || '', sort: 'popular' };
      const grid = $('[data-product-grid]', root); const tabs = $('[data-cat-tabs]', root); const count = $('[data-product-count]', root);
      const search = $('[data-product-search]', root); search.value = st.q;
      const sorters = { popular: (a, b) => b.sold - a.sold, price_asc: (a, b) => a.price - b.price, price_desc: (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name, 'id'), stock: (a, b) => a.stock - b.stock };
      const render = () => {
        const q = st.q.trim().toLowerCase();
        const list = D().products.filter((p) => (!st.cat || p.category === st.cat) && (!q || `${p.name} ${p.category}`.toLowerCase().includes(q))).sort(sorters[st.sort]);
        count.textContent = `${list.length} produk`;
        grid.innerHTML = list.length ? list.map((p) => {
          const tone = p.stock === 0 ? 'danger' : p.stock <= p.min ? 'warning' : 'success';
          return `<div class="col-sm-6 col-xl-4 col-xxl-3"><article class="tm-card tm-card--hover tm-product" data-id="${esc(p.id)}">
            <div class="tm-product__media tm-bg-${esc(p.color)}">${p.badge ? `<span class="tm-sticker tm-sticker--${p.badge === 'Habis' ? 'coral' : p.badge === 'Stok tipis' ? 'pink' : ''}">${esc(p.badge)}</span>` : ''}${p.image ? `<img src="${esc(p.image)}" alt="Foto ${esc(p.name)}" loading="lazy">` : `<i class="bi ${esc(p.icon)}" aria-hidden="true"></i>`}</div>
            <div class="tm-product__body"><span class="tm-muted tm-xs tm-upper">${esc(p.category)}</span><h3 class="tm-product__name">${esc(p.name)}</h3>
              <div class="tm-product__meta"><span><i class="bi bi-star-fill" style="color:#E3A700" aria-hidden="true"></i> ${p.rating.toLocaleString('id-ID')} • ${fmtNum(p.sold)} terjual</span></div>
              <div class="d-flex justify-content-between align-items-center"><span class="tm-product__price">${esc(fmtMoney(p.price))}</span>${TM.ui.badge(p.stock === 0 ? 'Habis' : `Stok ${p.stock}`, tone, p.stock === 0 ? 'bi-x-octagon-fill' : p.stock <= p.min ? 'bi-exclamation-triangle-fill' : 'bi-check-circle-fill')}</div>
              <div class="tm-product__actions"><button type="button" class="btn tm-btn tm-btn--outline tm-btn--sm flex-grow-1" data-p-act="edit" data-id="${esc(p.id)}"><i class="bi bi-pencil-fill" aria-hidden="true"></i>Edit</button><button type="button" class="btn tm-btn tm-btn--ghost tm-btn--sm tm-btn--icon" data-p-act="delete" data-id="${esc(p.id)}" aria-label="Hapus ${esc(p.name)}"><i class="bi bi-trash3-fill" aria-hidden="true"></i></button></div></div></article></div>`;
        }).join('') : `<div class="col-12"><div class="tm-card">${TM.ui.emptyState({ title: 'Produk tidak ditemukan', text: 'Ubah kata kunci atau pilih kategori lain.', action: '<button type="button" class="btn tm-btn tm-btn--outline tm-btn--sm" data-p-reset>Reset filter</button>' })}</div></div>`;
      };
      const renderTabs = () => {
        const cats = [['', 'Semua'], ...D().categories.map((c) => [c, c])];
        tabs.innerHTML = cats.map(([k, label]) => `<li class="nav-item" role="presentation"><button type="button" class="nav-link ${k === st.cat ? 'active' : ''}" role="tab" aria-selected="${k === st.cat}" data-cat="${esc(k)}">${esc(label)}<span class="tm-count">${k ? D().products.filter((p) => p.category === k).length : D().products.length}</span></button></li>`).join('');
      };
      tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { st.cat = b.dataset.cat; renderTabs(); render(); } });
      search.addEventListener('input', debounce(() => { st.q = search.value; render(); }, 150));
      $('[data-product-sort]', root).addEventListener('change', (e) => { st.sort = e.target.value; render(); });
      root.addEventListener('click', async (e) => {
        if (e.target.closest('[data-p-reset]')) { st.cat = ''; st.q = ''; search.value = ''; renderTabs(); render(); return; }
        const b = e.target.closest('[data-p-act]'); if (!b) return;
        const p = D().products.find((x) => x.id === b.dataset.id); if (!p) return;
        if (b.dataset.pAct === 'edit') productForm(p);
        else if (await TM.modals.confirmDelete(`Produk “${p.name}”`)) { D().products.splice(D().products.indexOf(p), 1); changed('products'); toast(`Produk “${p.name}” dihapus.`, { type: 'danger', title: 'Terhapus' }); }
      });
      this._onData = () => { renderTabs(); render(); }; document.addEventListener('tm:data', this._onData);
      renderTabs(); render();
    },
    destroy() { document.removeEventListener('tm:data', this._onData); },
  };

  /* =====================================================================
     CUSTOMERS
     ===================================================================== */
  const customerForm = () => TM.modals.create({
    title: 'Tambah pelanggan', icon: 'bi-person-plus-fill',
    body: `<form id="customerForm" class="row g-3" novalidate>
      <div class="col-12"><label class="form-label" for="cf-name">Nama lengkap</label><input id="cf-name" name="name" class="form-control" required minlength="3" maxlength="50"><div class="invalid-feedback">Nama minimal 3 karakter.</div></div>
      <div class="col-md-6"><label class="form-label" for="cf-email">Email</label><div class="tm-input-icon"><i class="bi bi-envelope tm-input-icon__lead" aria-hidden="true"></i><input id="cf-email" name="email" type="email" class="form-control" required></div><div class="invalid-feedback d-block-if-invalid">Masukkan email yang valid.</div></div>
      <div class="col-md-6"><label class="form-label" for="cf-phone">Telepon</label><input id="cf-phone" name="phone" type="tel" class="form-control" pattern="[0-9+\\- ]{8,16}" required placeholder="0812-0000-0000"><div class="invalid-feedback">Nomor telepon 8–16 digit.</div></div>
      <div class="col-md-6"><label class="form-label" for="cf-city">Kota</label><input id="cf-city" name="city" class="form-control" required></div>
      <div class="col-md-6"><label class="form-label" for="cf-seg">Segmen</label><select id="cf-seg" name="segment" class="form-select"><option>Baru</option><option>Reguler</option><option>VIP</option></select></div></form>`,
    footer: [{ label: 'Batal', cls: 'tm-btn--outline' }, { label: 'Simpan pelanggan', icon: 'bi-check2', cls: 'tm-btn--primary', onClick: (ctx) => {
      const form = $('#customerForm', ctx.el); if (!TM.forms.validate(form)) return false;
      const d = TM.forms.data(form);
      D().customers.unshift({ id: `C-${String(D().customers.length + 1).padStart(2, '0')}${Math.floor(Math.random() * 90)}`, name: d.name.trim(), email: d.email, phone: d.phone, city: d.city, segment: d.segment, orders: 0, spent: 0, joined: TM.utils.toISODate(new Date()), color: D().colors[D().customers.length % 5] });
      toast(`Pelanggan ${d.name} ditambahkan.`, { type: 'success' }); changed('customers');
    } }],
  });

  TM.pages.customers = {
    init(root, ctx) {
      const profile = $('[data-customer-profile]', root); let selected = D().customers[0];
      const renderProfile = () => {
        const c = selected; if (!c) { profile.innerHTML = TM.ui.emptyState({ title: 'Pilih pelanggan', text: 'Klik “Lihat profil” pada tabel.' }); return; }
        const recent = D().orders.filter((o) => o.customerId === c.id).slice(0, 3);
        profile.innerHTML = `<div class="tm-profile"><div class="tm-profile__cover" role="presentation"></div>${TM.ui.avatar(c.name, { size: 'xl', color: c.color })}
          <h3 class="tm-h-md mb-1">${esc(c.name)}</h3><p class="tm-muted mb-2">${esc(c.email)}<br>${esc(c.phone)} • ${esc(c.city)}</p>${TM.ui.badge(c.segment, c.segment === 'VIP' ? 'warning' : c.segment === 'Baru' ? 'pink' : 'neutral', c.segment === 'VIP' ? 'bi-star-fill' : '')}
          <div class="tm-profile__stats"><div><strong>${c.orders}</strong><span>Pesanan</span></div><div><strong>${esc(fmtCompact(c.spent))}</strong><span>Belanja</span></div><div><strong>${esc(fmtDate(c.joined, { month: 'short', year: '2-digit' }))}</strong><span>Gabung</span></div></div>
          <div class="text-start mt-3"><h4 class="tm-h-sm">Pesanan terakhir</h4>${recent.length ? `<ul class="tm-list">${recent.map((o) => `<li><span class="tm-list__main"><strong>#${esc(o.id)}</strong><small>${esc(o.product)}</small></span>${TM.ui.statusBadge(o.status)}</li>`).join('')}</ul>` : '<p class="tm-muted tm-small mb-0">Belum ada pesanan tercatat.</p>'}</div>
          <button type="button" class="btn tm-btn tm-btn--primary w-100 mt-3" data-tm-action="message-customer" data-id="${esc(c.id)}"><i class="bi bi-chat-heart-fill" aria-hidden="true"></i>Kirim pesan</button></div>`;
      };
      TM.tables.create({
        mount: $('[data-table="customers"]', root), data: () => D().customers, pageSize: 7, caption: 'Daftar pelanggan', query: (ctx.query && ctx.query.q) || '',
        search: ['name', 'email', 'city'], placeholder: 'Cari nama, email, atau kota…',
        filter: { key: 'segment', allLabel: 'Semua segmen', label: 'Filter segmen', options: ['VIP', 'Reguler', 'Baru'].map((s) => ({ value: s, label: s })) },
        columns: [
          { key: 'name', label: 'Pelanggan', sortable: true, render: (r) => `<div class="tm-cell-person">${TM.ui.avatar(r.name, { color: r.color })}<div><strong>${esc(r.name)}</strong><small>${esc(r.email)}</small></div></div>` },
          { key: 'city', label: 'Kota', sortable: true, render: (r) => esc(r.city) },
          { key: 'segment', label: 'Segmen', sortable: true, render: (r) => TM.ui.badge(r.segment, r.segment === 'VIP' ? 'warning' : r.segment === 'Baru' ? 'pink' : 'neutral', r.segment === 'VIP' ? 'bi-star-fill' : '') },
          { key: 'orders', label: 'Pesanan', sortable: true, className: 'tm-num', render: (r) => esc(r.orders) },
          { key: 'spent', label: 'Total belanja', sortable: true, className: 'tm-num tm-nowrap', render: (r) => esc(fmtMoney(r.spent)) },
        ],
        actions: () => [{ id: 'profile', label: 'Lihat profil', icon: 'bi-person-vcard-fill' }, { id: 'message', label: 'Kirim pesan', icon: 'bi-chat-dots-fill' }, 'divider', { id: 'delete', label: 'Hapus', icon: 'bi-trash3-fill', danger: true }],
        onAction: async (id, row) => {
          if (id === 'profile') { selected = row; renderProfile(); if (window.innerWidth < 1200) profile.scrollIntoView({ behavior: TM.utils.prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
          else if (id === 'message') TM.general.compose(row);
          else if (await TM.modals.confirmDelete(`Pelanggan ${row.name}`)) { D().customers.splice(D().customers.indexOf(row), 1); if (selected === row) selected = D().customers[0]; renderProfile(); changed('customers'); toast(`${row.name} dihapus.`, { type: 'danger', title: 'Terhapus' }); }
        },
      });
      renderProfile();
    },
  };
  TM.actions['message-customer'] = (el) => { const c = D().customers.find((x) => x.id === el.dataset.id); if (c) TM.general.compose(c); };

  /* =====================================================================
     INVENTORY
     ===================================================================== */
  const stockState = (p) => (p.stock === 0 ? { key: 'out', label: 'Habis', cls: 'danger', icon: 'bi-x-octagon-fill' } : p.stock <= p.min ? { key: 'low', label: 'Menipis', cls: 'warning', icon: 'bi-exclamation-triangle-fill' } : { key: 'ok', label: 'Aman', cls: 'success', icon: 'bi-check-circle-fill' });

  const stockForm = (p, mode) => TM.modals.create({
    title: mode === 'add' ? `Restock — ${p.name}` : `Sesuaikan stok — ${p.name}`, icon: mode === 'add' ? 'bi-box-arrow-in-down' : 'bi-sliders', size: 'sm', tone: 'mint',
    body: `<form id="stockForm" novalidate><p class="tm-small tm-muted">Stok saat ini: <strong class="tm-num">${p.stock}</strong> pcs (minimum ${p.min}).</p>
      <label class="form-label" for="sf-qty">${mode === 'add' ? 'Jumlah tambahan' : 'Stok baru'}</label><input id="sf-qty" name="qty" type="number" class="form-control" min="${mode === 'add' ? 1 : 0}" max="99999" required value="${mode === 'add' ? Math.max(p.min * 2 - p.stock, 10) : p.stock}"><div class="invalid-feedback">Masukkan angka yang valid.</div></form>`,
    footer: [{ label: 'Batal', cls: 'tm-btn--outline' }, { label: 'Simpan', icon: 'bi-check2', cls: 'tm-btn--primary', onClick: (ctx) => {
      const f = $('#stockForm', ctx.el); if (!TM.forms.validate(f)) return false;
      const n = parseInt($('#sf-qty', f).value, 10);
      p.stock = mode === 'add' ? p.stock + n : n; changed('inventory');
      toast(mode === 'add' ? `${p.name} +${n} pcs. Stok sekarang ${p.stock}.` : `Stok ${p.name} disesuaikan menjadi ${p.stock}.`, { type: 'success' });
    } }],
  });

  TM.pages.inventory = {
    init(root) {
      const stats = $('[data-stats="inventory"]', root); const alertEl = $('[data-stock-alert]', root);
      const renderTop = () => {
        const prods = D().products; const low = prods.filter((p) => stockState(p).key === 'low').length; const out = prods.filter((p) => p.stock === 0).length;
        const value = prods.reduce((a, p) => a + p.stock * p.price * 0.55, 0);
        stats.innerHTML = [
          { label: 'Total SKU', value: String(prods.length), delta: 3.4, vs: 'vs bulan lalu', icon: 'bi-upc-scan', color: 'sky' },
          { label: 'Stok Menipis', value: String(low), delta: -1.2, vs: 'butuh restock', icon: 'bi-exclamation-triangle-fill', color: 'butter' },
          { label: 'Stok Habis', value: String(out), delta: 0, vs: 'tidak tersedia', icon: 'bi-x-octagon-fill', color: 'coral' },
          { label: 'Nilai Persediaan', value: fmtCompact(value), delta: 6.8, vs: 'estimasi modal', icon: 'bi-safe2-fill', color: 'mint' },
        ].map((s) => `<div class="col-6 col-xl-3">${TM.ui.statCard(s)}</div>`).join('');
        const need = prods.filter((p) => p.stock <= p.min).length;
        alertEl.hidden = need === 0;
        alertEl.querySelector('[data-stock-alert-text]').textContent = `${need} produk berada di bawah batas stok minimum.`;
      };
      TM.tables.create({
        mount: $('[data-table="inventory"]', root), data: () => D().products, pageSize: 8, caption: 'Daftar persediaan',
        search: ['name', 'category', 'id'], placeholder: 'Cari produk atau SKU…',
        filter: { key: '_state', get: (r) => stockState(r).key, allLabel: 'Semua status stok', label: 'Filter status stok', options: [{ value: 'ok', label: 'Aman' }, { value: 'low', label: 'Menipis' }, { value: 'out', label: 'Habis' }] },
        columns: [
          { key: 'name', label: 'Produk', sortable: true, render: (r) => `<div class="tm-cell-person"><span class="tm-thumb tm-bg-${esc(r.color)}"><i class="bi ${esc(r.icon)}" aria-hidden="true"></i></span><div><strong>${esc(r.name)}</strong><small>SKU ${esc(r.id)}</small></div></div>` },
          { key: 'category', label: 'Kategori', sortable: true, render: (r) => esc(r.category) },
          { key: 'stock', label: 'Stok', sortable: true, render: (r) => `<div style="min-width:130px"><div class="tm-num mb-1">${r.stock} <small class="tm-muted">/ min ${r.min}</small></div>${TM.ui.progress(Math.min(100, (r.stock / (r.min * 2)) * 100), { tone: stockState(r).key === 'ok' ? 'mint' : stockState(r).key === 'low' ? 'butter' : '', small: true, label: `Stok ${r.name}` })}</div>` },
          { key: '_state', label: 'Status', sortable: true, sortValue: (r) => stockState(r).label, render: (r) => { const s = stockState(r); return TM.ui.badge(s.label, s.cls, s.icon); } },
          { key: 'price', label: 'Harga', sortable: true, className: 'tm-num tm-nowrap', render: (r) => esc(fmtMoney(r.price)) },
        ],
        actions: () => [{ id: 'add', label: 'Restock', icon: 'bi-box-arrow-in-down' }, { id: 'set', label: 'Sesuaikan stok', icon: 'bi-sliders' }, { id: 'view', label: 'Lihat di produk', icon: 'bi-box-seam' }],
        onAction: (id, row) => { if (id === 'view') TM.nav.go('products', { q: row.name }); else stockForm(row, id); },
      });
      renderTop();
      this._onData = () => renderTop(); document.addEventListener('tm:data', this._onData);
      alertEl.addEventListener('click', async (e) => {
        if (!e.target.closest('[data-restock-all]')) return;
        if (await TM.modals.confirm({ title: 'Restock semua?', message: 'Stok produk yang menipis atau habis akan diisi hingga 2× batas minimum.', confirmLabel: 'Ya, restock', icon: 'bi-box-arrow-in-down' })) {
          D().products.filter((p) => p.stock <= p.min).forEach((p) => { p.stock = p.min * 2; }); changed('inventory'); toast('Semua produk menipis telah di-restock.', { type: 'success' });
        }
      });
    },
    destroy() { document.removeEventListener('tm:data', this._onData); },
  };

  /* =====================================================================
     TRANSACTIONS
     ===================================================================== */
  const trxType = { income: { label: 'Pemasukan', cls: 'success', icon: 'bi-arrow-down-left-circle-fill', sign: '+' }, expense: { label: 'Pengeluaran', cls: 'danger', icon: 'bi-arrow-up-right-circle-fill', sign: '−' }, refund: { label: 'Refund', cls: 'warning', icon: 'bi-arrow-counterclockwise', sign: '−' } };
  const trxStatus = { success: { label: 'Berhasil', cls: 'success', icon: 'bi-check-circle-fill' }, pending: { label: 'Tertunda', cls: 'warning', icon: 'bi-hourglass-split' }, failed: { label: 'Gagal', cls: 'danger', icon: 'bi-x-circle-fill' } };

  TM.pages.transactions = {
    init(root) {
      const sum = (t) => D().transactions.filter((x) => x.type === t && x.status === 'success').reduce((a, x) => a + x.amount, 0);
      const inc = sum('income'); const exp = sum('expense'); const ref = sum('refund');
      $('[data-stats="transactions"]', root).innerHTML = [
        { label: 'Pemasukan', value: fmtCompact(inc), delta: 14.2, vs: 'transaksi berhasil', icon: 'bi-arrow-down-left-circle-fill', color: 'mint' },
        { label: 'Pengeluaran', value: fmtCompact(exp), delta: -3.5, vs: 'operasional', icon: 'bi-arrow-up-right-circle-fill', color: 'pink' },
        { label: 'Refund', value: fmtCompact(ref), delta: -8.0, vs: 'pesanan batal', icon: 'bi-arrow-counterclockwise', color: 'butter' },
        { label: 'Saldo Bersih', value: fmtCompact(inc - exp - ref), delta: 9.6, vs: 'periode ini', icon: 'bi-wallet2', color: 'sky' },
      ].map((s) => `<div class="col-6 col-xl-3">${TM.ui.statCard(s)}</div>`).join('');
      const table = TM.tables.create({
        mount: $('[data-table="transactions"]', root), data: () => D().transactions, pageSize: 9, caption: 'Riwayat transaksi',
        search: ['id', 'description', 'party', 'method'], placeholder: 'Cari ID, deskripsi, atau pihak…', dateKey: 'date',
        filter: { key: 'type', allLabel: 'Semua tipe', label: 'Filter tipe', options: Object.entries(trxType).map(([value, v]) => ({ value, label: v.label })) },
        columns: [
          { key: 'id', label: 'ID', sortable: true, className: 'tm-cell-id', render: (r) => esc(r.id) },
          { key: 'date', label: 'Tanggal', sortable: true, render: (r) => esc(fmtDate(r.date)) },
          { key: 'description', label: 'Deskripsi', render: (r) => `<strong class="d-block">${esc(r.description)}</strong><small class="tm-muted">${esc(r.party)}</small>` },
          { key: 'type', label: 'Tipe', sortable: true, render: (r) => TM.ui.badge(trxType[r.type].label, trxType[r.type].cls, trxType[r.type].icon) },
          { key: 'method', label: 'Metode', render: (r) => esc(r.method) },
          { key: 'amount', label: 'Jumlah', sortable: true, className: 'tm-num tm-nowrap', render: (r) => `${trxType[r.type].sign}${esc(fmtMoney(r.amount))}` },
          { key: 'status', label: 'Status', sortable: true, render: (r) => TM.ui.badge(trxStatus[r.status].label, trxStatus[r.status].cls, trxStatus[r.status].icon) },
        ],
        actions: () => [{ id: 'view', label: 'Lihat detail', icon: 'bi-eye-fill' }, { id: 'copy', label: 'Salin ID', icon: 'bi-clipboard' }],
        onAction: async (id, row) => {
          if (id === 'copy') { const ok = await TM.utils.copyText(row.id); toast(ok ? `${row.id} disalin.` : 'Gagal menyalin.', { type: ok ? 'success' : 'danger', timeout: 2000 }); return; }
          TM.modals.create({ title: `Transaksi ${row.id}`, icon: 'bi-receipt', size: 'md', tone: 'sky', body: `<dl class="tm-dl"><dt>Tanggal</dt><dd>${esc(fmtDate(row.date))}</dd><dt>Deskripsi</dt><dd>${esc(row.description)}</dd><dt>Pihak</dt><dd>${esc(row.party)}</dd><dt>Tipe</dt><dd>${esc(trxType[row.type].label)}</dd><dt>Metode</dt><dd>${esc(row.method)}</dd><dt>Jumlah</dt><dd class="tm-num">${trxType[row.type].sign}${esc(fmtMoney(row.amount))}</dd><dt>Status</dt><dd>${esc(trxStatus[row.status].label)}</dd></dl>`, footer: [{ label: 'Tutup', cls: 'tm-btn--primary' }] });
        },
      });
      this._table = table;
    },
    destroy() { this._table = null; },
  };
  TM.actions['export-transactions'] = () => {
    const t = TM.pages.transactions._table; const rows = t ? t.getFiltered() : D().transactions;
    if (!rows.length) { toast('Tidak ada data untuk diekspor.', { type: 'warning' }); return; }
    const csv = TM.utils.toCSV(rows, [{ label: 'ID', key: 'id' }, { label: 'Tanggal', key: 'date' }, { label: 'Deskripsi', key: 'description' }, { label: 'Pihak', key: 'party' }, { label: 'Tipe', value: (r) => trxType[r.type].label }, { label: 'Metode', key: 'method' }, { label: 'Jumlah', key: 'amount' }, { label: 'Status', value: (r) => trxStatus[r.status].label }]);
    toast(TM.utils.download('transaksi-tactile.csv', csv, 'text/csv;charset=utf-8') ? `${rows.length} transaksi diekspor.` : 'Ekspor gagal.', { type: 'success' });
  };

  /* Aksi global yang membuka form */
  TM.actions['new-order'] = () => TM.modals.orderForm();
  TM.actions['add-product'] = () => productForm();
  TM.actions['add-customer'] = () => customerForm();

  TM.commerce = { productForm, customerForm, stockForm };
})();
