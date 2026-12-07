/* modals.js — pabrik modal dinamis (Bootstrap Modal), konfirmasi, modal detail & form pesanan. */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, $, fmtMoney, fmtDate } = TM.utils;

  /**
   * Buat & tampilkan modal.
   * footer: [{label, cls, dismiss, onClick(ctx) -> false | Promise | void}]
   */
  const create = ({ title, body = '', footer = [], size = '', tone = '', icon = '', onShown, onHidden, staticBackdrop = false, scrollable = true } = {}) => {
    const host = $('#modalHost');
    const el = document.createElement('div');
    const id = TM.utils.uid('modal');
    el.className = 'modal fade'; el.id = id; el.tabIndex = -1;
    el.setAttribute('aria-labelledby', `${id}-title`); el.setAttribute('aria-hidden', 'true');
    if (staticBackdrop) { el.setAttribute('data-bs-backdrop', 'static'); }
    el.innerHTML = `<div class="modal-dialog modal-dialog-centered ${scrollable ? 'modal-dialog-scrollable' : ''} ${size ? `modal-${esc(size)}` : ''}"><div class="modal-content">
      <div class="modal-header ${tone ? `modal-header--${esc(tone)}` : ''}"><h2 class="modal-title" id="${id}-title">${icon ? `<i class="bi ${esc(icon)} me-2" aria-hidden="true"></i>` : ''}${esc(title)}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div>
      <div class="modal-body"></div>${footer.length ? '<div class="modal-footer"></div>' : ''}</div></div>`;
    const bodyEl = $('.modal-body', el);
    if (typeof body === 'string') bodyEl.innerHTML = body; else bodyEl.appendChild(body);
    host.appendChild(el);

    const modal = new bootstrap.Modal(el, { backdrop: staticBackdrop ? 'static' : true });
    const ctx = { el, modal, body: bodyEl, hide: () => modal.hide() };

    const footerEl = $('.modal-footer', el);
    footer.forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `btn tm-btn ${f.cls || 'tm-btn--outline'}`;
      b.textContent = f.label;
      if (f.icon) { const i = document.createElement('i'); i.className = `bi ${f.icon}`; i.setAttribute('aria-hidden', 'true'); b.prepend(i); }
      b.addEventListener('click', async () => {
        if (f.onClick) {
          b.disabled = true; const prev = b.innerHTML;
          b.innerHTML = '<span class="spinner-border" aria-hidden="true"></span><span class="visually-hidden">Memproses</span>';
          let result;
          try { result = await f.onClick(ctx); } catch (err) { result = false; TM.notify.toast('Aksi gagal diproses.', { type: 'danger' }); }
          b.disabled = false; b.innerHTML = prev;
          if (result === false) return;
        }
        if (f.dismiss !== false) modal.hide();
      });
      footerEl.appendChild(b);
    });

    el.addEventListener('shown.bs.modal', () => {
      const auto = $('[autofocus], input:not([type=hidden]), select, textarea', bodyEl);
      if (auto && !footer.length) auto.focus(); else if (auto && el.querySelector('form')) auto.focus();
      if (onShown) onShown(ctx);
    });
    el.addEventListener('hidden.bs.modal', () => { if (onHidden) onHidden(ctx); modal.dispose(); el.remove(); });
    modal.show();
    return ctx;
  };

  /** Dialog konfirmasi. Mengembalikan Promise<boolean>. */
  const confirm = ({ title = 'Konfirmasi', message = 'Lanjutkan tindakan ini?', confirmLabel = 'Ya, lanjutkan', cancelLabel = 'Batal', tone = '', danger = false, icon = 'bi-question-circle-fill' } = {}) =>
    new Promise((resolve) => {
      let answer = false;
      create({
        title, size: 'sm', tone: danger ? 'danger' : tone || 'butter', icon,
        body: `<p class="mb-0">${esc(message)}</p>`,
        footer: [
          { label: cancelLabel, cls: 'tm-btn--outline', onClick: () => { answer = false; } },
          { label: confirmLabel, cls: danger ? 'tm-btn--danger' : 'tm-btn--primary', onClick: () => { answer = true; } },
        ],
        onHidden: () => resolve(answer),
      });
    });

  const confirmDelete = (what) => confirm({ title: 'Hapus data?', message: `${what} akan dihapus permanen dan tidak dapat dikembalikan.`, confirmLabel: 'Ya, hapus', danger: true, icon: 'bi-trash3-fill' });

  /* ---------- Detail pesanan ---------- */
  const steps = [['pending', 'Pesanan dibuat', 'bi-bag-plus-fill'], ['processing', 'Sedang dikemas', 'bi-box-seam-fill'], ['shipped', 'Dalam pengiriman', 'bi-truck'], ['completed', 'Pesanan selesai', 'bi-check2-circle']];

  const orderDetail = (order) => {
    const idx = steps.findIndex((s) => s[0] === order.status);
    const cancelled = order.status === 'cancelled';
    const opts = Object.entries(TM.data.statusMap).map(([k, v]) => `<option value="${k}" ${k === order.status ? 'selected' : ''}>${esc(v.label)}</option>`).join('');
    const body = `<div class="row g-4">
      <div class="col-md-7">
        <h3 class="tm-h-sm">Ringkasan pesanan</h3>
        <dl class="tm-dl mb-3">
          <dt>Order ID</dt><dd>${esc(order.id)}</dd><dt>Tanggal</dt><dd>${esc(fmtDate(order.date))} • ${esc(order.time)}</dd>
          <dt>Pelanggan</dt><dd>${esc(order.customer)}</dd><dt>Email</dt><dd>${esc(order.email)}</dd>
          <dt>Pembayaran</dt><dd>${esc(order.payment)}</dd><dt>Alamat</dt><dd>${esc(order.address)}</dd>
        </dl>
        <div class="tm-table-wrap"><table class="table tm-table mb-0" style="min-width:0"><thead><tr><th>Item</th><th class="text-end">Qty</th><th class="text-end">Subtotal</th></tr></thead>
          <tbody><tr><td>${esc(order.product)}<br><small class="tm-muted">${fmtMoney(order.price)} / pcs</small></td><td class="text-end">${order.qty}</td><td class="text-end tm-num">${fmtMoney(order.price * order.qty)}</td></tr>
          <tr><td colspan="2">Ongkos kirim</td><td class="text-end tm-num">${fmtMoney(order.shipping)}</td></tr>
          <tr><td colspan="2"><strong>Total</strong></td><td class="text-end tm-num"><strong>${fmtMoney(order.amount)}</strong></td></tr></tbody></table></div>
      </div>
      <div class="col-md-5">
        <h3 class="tm-h-sm">Status pesanan</h3>
        ${cancelled ? `<div class="tm-alert alert alert-dismissible-none tm-alert--danger" role="status"><i class="bi bi-x-octagon-fill tm-alert__icon" aria-hidden="true"></i><div><strong>Dibatalkan</strong><br>Pesanan ini tidak diproses lebih lanjut.</div></div>` :
        `<ol class="tm-timeline mb-3">${steps.map((s, i) => `<li><span class="tm-timeline__dot ${i <= idx ? 'tm-timeline__dot--mint' : 'tm-timeline__dot--off'}"><i class="bi ${i <= idx ? 'bi-check-lg' : s[2]}" aria-hidden="true"></i></span><div class="tm-timeline__body"><p class="tm-timeline__title">${s[1]}</p><p class="tm-timeline__time mb-0">${i <= idx ? 'Selesai' : 'Menunggu'}</p></div></li>`).join('')}</ol>`}
        <label class="form-label" for="orderStatusSel">Ubah status</label>
        <select id="orderStatusSel" class="form-select">${opts}</select>
      </div></div>`;
    return create({
      title: `Pesanan ${order.id}`, size: 'lg', body, icon: 'bi-receipt',
      footer: [
        { label: 'Salin ID', icon: 'bi-clipboard', cls: 'tm-btn--ghost', dismiss: false, onClick: async () => { const ok = await TM.utils.copyText(order.id); TM.notify.toast(ok ? `${order.id} disalin ke clipboard.` : 'Gagal menyalin.', { type: ok ? 'success' : 'danger', timeout: 2200 }); return false; } },
        { label: 'Tutup', cls: 'tm-btn--outline' },
        { label: 'Simpan status', icon: 'bi-check2', cls: 'tm-btn--primary', onClick: (ctx) => {
          const val = $('#orderStatusSel', ctx.el).value;
          if (val !== order.status) { order.status = val; TM.notify.toast(`Status ${order.id} diubah menjadi ${TM.data.statusMap[val].label}.`, { type: 'success' }); document.dispatchEvent(new CustomEvent('tm:data', { detail: 'orders' })); }
        } },
      ],
    });
  };

  /* ---------- Form pesanan baru ---------- */
  const orderForm = () => {
    const customers = TM.data.customers.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    const prods = TM.data.products.filter((p) => p.stock > 0).map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${fmtMoney(p.price)}</option>`).join('');
    const pays = TM.data.payments.map((p) => `<option>${esc(p)}</option>`).join('');
    const today = TM.utils.toISODate(new Date());
    return create({
      title: 'Buat pesanan baru', icon: 'bi-bag-plus-fill', size: 'lg',
      body: `<form id="orderForm" class="row g-3" novalidate>
        <div class="col-md-6"><label class="form-label" for="of-customer">Pelanggan</label><select id="of-customer" name="customer" class="form-select" required><option value="">Pilih pelanggan…</option>${customers}</select><div class="invalid-feedback">Pilih pelanggan terlebih dahulu.</div></div>
        <div class="col-md-6"><label class="form-label" for="of-product">Produk</label><select id="of-product" name="product" class="form-select" required><option value="">Pilih produk…</option>${prods}</select><div class="invalid-feedback">Pilih produk.</div></div>
        <div class="col-6 col-md-3"><label class="form-label" for="of-qty">Jumlah</label><input id="of-qty" name="qty" type="number" class="form-control" min="1" max="99" value="1" required><div class="invalid-feedback">1–99.</div></div>
        <div class="col-6 col-md-4"><label class="form-label" for="of-date">Tanggal</label><input id="of-date" name="date" type="date" class="form-control" value="${today}" max="${today}" required><div class="invalid-feedback">Tanggal wajib diisi.</div></div>
        <div class="col-md-5"><label class="form-label" for="of-pay">Metode pembayaran</label><select id="of-pay" name="payment" class="form-select" required>${pays}</select></div>
        <div class="col-12"><label class="form-label" for="of-note">Catatan (opsional)</label><textarea id="of-note" name="note" class="form-control" rows="2" maxlength="200" placeholder="Contoh: bungkus kado, kirim sebelum Jumat"></textarea></div>
      </form>`,
      footer: [
        { label: 'Batal', cls: 'tm-btn--outline' },
        { label: 'Simpan pesanan', icon: 'bi-check2', cls: 'tm-btn--primary', onClick: (ctx) => {
          const form = $('#orderForm', ctx.el);
          if (!TM.forms.validate(form)) return false;
          const d = TM.forms.data(form);
          const product = TM.data.products.find((p) => p.id === d.product);
          const customer = TM.data.customers.find((c) => c.id === d.customer);
          const qty = TM.utils.clamp(parseInt(d.qty, 10) || 1, 1, 99);
          const num = Math.max(...TM.data.orders.map((o) => parseInt(o.id.slice(3), 10))) + 1;
          TM.data.orders.unshift({ id: `TM-${num}`, customerId: customer.id, customer: customer.name, email: customer.email, city: customer.city, productId: product.id, product: product.name, qty, price: product.price, amount: product.price * qty + 18000, shipping: 18000, date: d.date, time: new Date().toTimeString().slice(0, 5), payment: d.payment, status: 'pending', address: `Alamat tersimpan • ${customer.city}` });
          TM.notify.toast(`Pesanan TM-${num} untuk ${customer.name} berhasil dibuat.`, { type: 'success' });
          document.dispatchEvent(new CustomEvent('tm:data', { detail: 'orders' }));
        } },
      ],
    });
  };

  const shortcuts = () => create({
    title: 'Pintasan keyboard', icon: 'bi-keyboard-fill', size: 'md', tone: 'sky',
    body: `<dl class="tm-dl">${[['/', 'Fokus ke pencarian'], ['Alt + N', 'Pesanan baru'], ['Alt + P', 'Tambah produk'], ['Alt + T', 'Ganti tema terang / gelap'], ['Alt + B', 'Ciutkan / lebarkan sidebar'], ['?', 'Tampilkan pintasan ini'], ['Esc', 'Tutup modal, menu, atau panel']].map(([k, v]) => `<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(v)}</dd>`).join('')}</dl>`,
    footer: [{ label: 'Mengerti', cls: 'tm-btn--primary' }],
  });

  TM.modals = { create, confirm, confirmDelete, orderDetail, orderForm, shortcuts };
})();
