/* dashboard.js — controller halaman Dashboard & Analytics, serta widget (kalender, timeline, dll). */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, $, $$, fmtMoney, fmtNum, fmtCompact, fmtDate, timeAgo, toISODate } = TM.utils;
  const D = () => TM.data;

  /* ---------- Widget renderers ---------- */
  const widgets = {
    timeline(el) {
      el.innerHTML = D().activities.map((a) => `<li><span class="tm-timeline__dot tm-timeline__dot--${esc(a.color)}"><i class="bi ${esc(a.icon)}" aria-hidden="true"></i></span>
        <div class="tm-timeline__body"><p class="tm-timeline__title">${esc(a.title)}</p><p class="tm-timeline__text">${esc(a.text)}</p><span class="tm-timeline__time">${esc(timeAgo(a.minutes))}</span></div></li>`).join('');
    },
    topProducts(el) {
      const top = D().products.slice().sort((a, b) => b.sold - a.sold).slice(0, 5);
      el.innerHTML = top.map((p, i) => `<li><span class="tm-rank">${i + 1}</span><span class="tm-thumb tm-bg-${esc(p.color)}"><i class="bi ${esc(p.icon)}" aria-hidden="true"></i></span>
        <span class="tm-list__main"><strong>${esc(p.name)}</strong><small>${fmtNum(p.sold)} terjual • ${esc(p.category)}</small></span><span class="tm-num">${fmtCompact(p.price * p.sold)}</span></li>`).join('');
    },
    recentCustomers(el) {
      const list = D().customers.slice().sort((a, b) => (a.joined < b.joined ? 1 : -1)).slice(0, 5);
      el.innerHTML = list.map((c) => `<li>${TM.ui.avatar(c.name, { color: c.color })}<span class="tm-list__main"><strong>${esc(c.name)}</strong><small>${esc(c.city)} • bergabung ${esc(fmtDate(c.joined, { day: 'numeric', month: 'short' }))}</small></span>${TM.ui.badge(c.segment, c.segment === 'VIP' ? 'warning' : c.segment === 'Baru' ? 'pink' : 'neutral', c.segment === 'VIP' ? 'bi-star-fill' : '')}</li>`).join('');
    },
    lowStock(el) {
      const low = D().products.filter((p) => p.stock <= p.min).sort((a, b) => a.stock - b.stock).slice(0, 4);
      el.innerHTML = low.length ? low.map((p) => `<div class="tm-lowstock__item"><span class="tm-thumb tm-bg-${esc(p.color)}"><i class="bi ${esc(p.icon)}" aria-hidden="true"></i></span>
        <div class="min-w-0"><strong class="d-block tm-truncate tm-small">${esc(p.name)}</strong>${TM.ui.progress((p.stock / p.min) * 100, { tone: p.stock === 0 ? '' : 'butter', small: true, label: `Stok ${p.name}` })}</div>
        <span class="tm-badge ${p.stock === 0 ? 'tm-badge--danger' : 'tm-badge--warning'}"><i class="bi ${p.stock === 0 ? 'bi-x-octagon-fill' : 'bi-exclamation-triangle-fill'}" aria-hidden="true"></i>${p.stock === 0 ? 'Habis' : `${p.stock} pcs`}</span></div>`).join('') : TM.ui.emptyState({ title: 'Stok aman', text: 'Tidak ada produk di bawah batas minimum.' });
    },
    notifSummary(el) {
      const groups = [['order', 'Pesanan', 'bi-bag-fill', 'butter'], ['payment', 'Pembayaran', 'bi-credit-card-fill', 'mint'], ['stock', 'Stok', 'bi-box-seam-fill', 'coral'], ['system', 'Sistem', 'bi-gear-fill', 'sky']];
      el.innerHTML = groups.map(([k, label, icon, color]) => {
        const all = D().notifications.filter((n) => n.type === k); const un = all.filter((n) => !n.read).length;
        return `<div class="tm-notif-summary__row"><span class="tm-thumb tm-bg-${color}" style="width:34px;height:34px;font-size:1rem"><i class="bi ${icon}" aria-hidden="true"></i></span>
          <div><div class="d-flex justify-content-between tm-small"><strong>${label}</strong><span class="tm-muted">${un} baru / ${all.length}</span></div>${TM.ui.progress(all.length ? ((all.length - un) / all.length) * 100 : 100, { tone: color === 'coral' ? '' : color, small: true, label: `${label}: ${un} belum dibaca` })}</div>
          <span class="tm-badge ${un ? 'tm-badge--pink' : 'tm-badge--success'}">${un ? un : '<i class="bi bi-check-lg" aria-hidden="true"></i>'}<span class="visually-hidden"> ${un ? 'belum dibaca' : 'semua dibaca'}</span></span></div>`;
      }).join('');
    },
    target(el) {
      const { target, achieved } = D().revenueTarget; const pct = Math.round((achieved / target) * 100);
      el.innerHTML = `<div class="tm-ring" style="--p:${pct}" role="img" aria-label="Pencapaian target ${pct} persen"><div><strong>${pct}%</strong><span>tercapai</span></div></div>
        <div><p class="tm-num mb-0" style="font-size:1.35rem">${fmtCompact(achieved)}</p><p class="mb-0 tm-small">dari target ${fmtCompact(target)}</p></div>
        <p class="tm-small mb-0"><i class="bi bi-flag-fill" aria-hidden="true"></i> Sisa ${fmtCompact(target - achieved)} — tinggal ${new Date(new Date().getFullYear(), 11, 31).getDate() - new Date().getDate()} hari lagi!</p>`;
    },
  };

  /* ---------- Kalender ---------- */
  const calendar = (root) => {
    const today = new Date();
    const state = { y: today.getFullYear(), m: today.getMonth(), sel: toISODate(today) };
    const dow = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    const eventsFor = (iso) => {
      const d = TM.utils.parseDate(iso);
      const custom = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() ? D().events.filter((e) => e.day === d.getDate()) : [];
      return { custom, orders: D().orders.filter((o) => o.date === iso).length };
    };
    const render = () => {
      const first = new Date(state.y, state.m, 1); const offset = (first.getDay() + 6) % 7;
      const days = new Date(state.y, state.m + 1, 0).getDate(); const prevDays = new Date(state.y, state.m, 0).getDate();
      const cells = [];
      for (let i = offset - 1; i >= 0; i--) cells.push({ d: prevDays - i, out: true });
      for (let d = 1; d <= days; d++) cells.push({ d, iso: toISODate(new Date(state.y, state.m, d)) });
      while (cells.length % 7) cells.push({ d: cells.length - offset - days + 1, out: true });
      const label = new Date(state.y, state.m, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
      root.innerHTML = `<div class="tm-cal__head"><button type="button" class="btn-icon-ghost" data-cal="-1" aria-label="Bulan sebelumnya"><i class="bi bi-chevron-left"></i></button><h3 class="tm-cal__title" aria-live="polite">${esc(label)}</h3><button type="button" class="btn-icon-ghost" data-cal="1" aria-label="Bulan berikutnya"><i class="bi bi-chevron-right"></i></button></div>
        <div class="tm-cal__grid" role="group" aria-label="Kalender ${esc(label)}">${dow.map((d) => `<span class="tm-cal__dow" aria-hidden="true">${d}</span>`).join('')}${cells.map((c) => {
          if (c.out) return `<span class="tm-cal__day is-out" aria-hidden="true">${c.d}</span>`;
          const ev = eventsFor(c.iso); const has = ev.custom.length || ev.orders;
          return `<button type="button" class="tm-cal__day ${c.iso === toISODate(today) ? 'is-today' : ''} ${has ? 'has-event' : ''}" data-date="${c.iso}" aria-pressed="${c.iso === state.sel}" aria-label="${esc(fmtDate(c.iso, { weekday: 'long', day: 'numeric', month: 'long' }))}${has ? ', ada agenda' : ''}">${c.d}</button>`;
        }).join('')}</div><div class="tm-cal__agenda" data-agenda aria-live="polite"></div>`;
      agenda();
    };
    const agenda = () => {
      const el = $('[data-agenda]', root); if (!el) return;
      const ev = eventsFor(state.sel);
      el.innerHTML = `<strong class="d-block mb-2 tm-small">${esc(fmtDate(state.sel, { weekday: 'long', day: 'numeric', month: 'long' }))}</strong>
        ${ev.custom.map((e) => `<p class="mb-1 d-flex gap-2 align-items-center"><span class="tm-badge tm-badge--${esc(e.color === 'coral' ? 'danger' : e.color === 'butter' ? 'warning' : e.color === 'sky' ? 'info' : e.color)}"><i class="bi bi-calendar-event" aria-hidden="true"></i></span>${esc(e.title)}</p>`).join('')}
        ${ev.orders ? `<p class="mb-1">${ev.orders} pesanan masuk • <a href="#/orders?date=${state.sel}">lihat pesanan</a></p>` : ''}
        ${!ev.custom.length && !ev.orders ? '<p class="tm-muted mb-0">Tidak ada agenda.</p>' : ''}`;
    };
    root.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-cal]');
      if (nav) { const m = state.m + parseInt(nav.dataset.cal, 10); const d = new Date(state.y, m, 1); state.y = d.getFullYear(); state.m = d.getMonth(); render(); const b = $(`[data-cal="${nav.dataset.cal}"]`, root); if (b) b.focus(); return; }
      const day = e.target.closest('[data-date]');
      if (day) { state.sel = day.dataset.date; $$('[data-date]', root).forEach((b) => b.setAttribute('aria-pressed', String(b === day))); agenda(); }
    });
    render();
  };

  /* ---------- Util chart + filter ---------- */
  const bindSeg = (root, selector, onChange) => {
    const seg = $(selector, root); if (!seg) return;
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-value]'); if (!b) return;
      $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      onChange(b.dataset.value);
    });
  };

  const greeting = (root) => {
    const h = new Date().getHours();
    const g = h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
    $$('[data-greeting]', root).forEach((el) => { el.textContent = g; });
    $$('[data-user-first]', root).forEach((el) => { el.textContent = D().user.first; });
    $$('[data-today]', root).forEach((el) => { el.textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); });
  };

  /* ---------- Dashboard ---------- */
  TM.pages.dashboard = {
    init(root) {
      greeting(root);
      $('[data-stats="dashboard"]', root).innerHTML = Object.values(D().stats).map((s) => `<div class="col-6 col-xl-3">${TM.ui.statCard(s)}</div>`).join('');

      const rev = { range: 'monthly' };
      const caption = $('[data-revenue-caption]', root);
      TM.charts.mount('revenue', $('#chartRevenue', root), () => TM.charts.configs.revenue(rev.range), 'Grafik garis pendapatan: periode ini dibanding periode sebelumnya.');
      bindSeg(root, '[data-revenue-seg]', (v) => { rev.range = v; if (caption) caption.textContent = D().chartData.revenue[v].caption; TM.charts.refresh('revenue'); TM.notify.toast(`Grafik pendapatan: ${v === 'weekly' ? 'mingguan' : v === 'monthly' ? 'bulanan' : 'tahunan'}.`, { type: 'info', timeout: 1800 }); });
      TM.charts.mount('sales', $('#chartSales', root), () => TM.charts.configs.sales(), 'Grafik batang penjualan per kuartal, 2025 dibanding 2026.');
      TM.charts.mount('status', $('#chartStatus', root), () => TM.charts.configs.orderStatus(), 'Grafik donat distribusi status pesanan.');

      widgets.target($('[data-target]', root));
      widgets.timeline($('[data-timeline]', root));
      widgets.topProducts($('[data-top-products]', root));
      widgets.recentCustomers($('[data-recent-customers]', root));
      widgets.lowStock($('[data-low-stock]', root));
      widgets.notifSummary($('[data-notif-summary]', root));
      calendar($('[data-calendar]', root));
      TM.tables.presets.orders($('[data-table="recent-orders"]', root), { pageSize: 6, withFilter: true, caption: 'Pesanan terbaru' });

      this._onNotif = () => { const el = $('[data-notif-summary]', root); if (el) widgets.notifSummary(el); };
      document.addEventListener('tm:notifications', this._onNotif);
    },
    destroy() { document.removeEventListener('tm:notifications', this._onNotif); },
  };

  /* ---------- Analytics ---------- */
  TM.pages.analytics = {
    init(root) {
      const kpis = [
        { label: 'Conversion Rate', value: '3,8%', delta: 0.6, vs: 'vs 3,2% bulan lalu', icon: 'bi-bullseye', color: 'butter', series: [2.9, 3.0, 3.1, 3.0, 3.3, 3.4, 3.6, 3.8] },
        { label: 'Rata-rata Order', value: 'Rp 162 rb', delta: 5.1, vs: 'vs Rp 154 rb', icon: 'bi-receipt-cutoff', color: 'mint', series: [148, 151, 150, 154, 156, 159, 160, 162] },
        { label: 'Repeat Purchase', value: '41,2%', delta: 2.3, vs: 'vs 38,9%', icon: 'bi-arrow-repeat', color: 'pink', series: [35, 36, 37, 38, 38, 39, 40, 41] },
        { label: 'Rating Toko', value: '4,8 / 5', delta: 0.1, vs: 'dari 2.140 ulasan', icon: 'bi-star-fill', color: 'sky', series: [4.6, 4.6, 4.7, 4.7, 4.7, 4.8, 4.8, 4.8] },
      ];
      $('[data-stats="analytics"]', root).innerHTML = kpis.map((k) => `<div class="col-6 col-xl-3">${TM.ui.statCard(k)}</div>`).join('');

      const st = { months: 12 };
      const slice = (cfg) => { cfg.data.labels = cfg.data.labels.slice(-st.months); cfg.data.datasets.forEach((d) => { d.data = d.data.slice(-st.months); }); return cfg; };
      TM.charts.mount('a-revenue', $('#chartRevenue', root), () => slice(TM.charts.configs.revenue('monthly')), 'Grafik garis pendapatan bulanan.');
      TM.charts.mount('a-sales', $('#chartSales', root), () => TM.charts.configs.sales(), 'Grafik batang penjualan per kuartal.');
      TM.charts.mount('a-status', $('#chartStatus', root), () => TM.charts.configs.orderStatus(), 'Grafik donat status pesanan.');
      TM.charts.mount('a-acq', $('#chartAcq', root), () => TM.charts.configs.acquisition(st.months), 'Grafik area akuisisi pelanggan baru dan pelanggan kembali.');
      TM.charts.mount('a-cat', $('#chartCat', root), () => TM.charts.configs.categories(), 'Grafik batang horizontal pendapatan per kategori produk.');

      bindSeg(root, '[data-range-seg]', (v) => {
        st.months = parseInt(v, 10);
        ['a-revenue', 'a-acq'].forEach((id) => TM.charts.refresh(id));
        const label = $('[data-range-label]', root); if (label) label.textContent = `${v} bulan terakhir`;
        TM.notify.toast(`Rentang data diperbarui: ${v} bulan terakhir.`, { type: 'info', timeout: 1800 });
      });

      $('[data-traffic]', root).innerHTML = D().chartData.traffic.map((t) => `<li><span class="tm-list__main"><strong>${esc(t.label)}</strong>${TM.ui.progress(t.value * 2.2, { tone: t.color === 'coral' ? '' : t.color, small: true, label: t.label })}</span><span class="tm-num">${t.value}%</span></li>`).join('');
      $('[data-regions]', root).innerHTML = D().chartData.regions.map(([n, v]) => `<div class="tm-region"><span class="tm-truncate">${esc(n)}</span>${TM.ui.progress(v * 2.4, { tone: 'sky', small: true, label: n })}<strong class="tm-num">${v}%</strong></div>`).join('');
    },
  };

  TM.widgets = widgets;
})();
