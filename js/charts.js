/* charts.js — konfigurasi Chart.js bertema Tactile. Instans dicatat agar dapat dihancurkan (anti memory leak) dan dibangun ulang saat tema berganti. */
(() => {
  'use strict';
  const TM = window.TM;
  const { fmtNum, esc } = TM.utils;
  const registry = new Map();

  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const palette = () => ({
    coral: css('--chart-1') || '#F0645B', navy: css('--chart-2') || '#182B4D', butter: css('--chart-3') || '#F5D76E',
    mint: css('--chart-4') || '#A9D8BD', sky: css('--chart-5') || '#A9CDE0', pink: css('--chart-6') || '#F4B5C5',
    ink: css('--tm-ink') || '#242321', text: css('--color-text') || '#242321', muted: css('--color-muted') || '#66645F',
    grid: css('--chart-grid') || 'rgba(36,35,33,.1)', surface: css('--color-surface') || '#FFFEFA',
  });
  const jt = (v) => `Rp ${fmtNum(v)} jt`;

  const base = (p, { legend = true } = {}) => ({
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    animation: TM.utils.prefersReducedMotion() ? false : { duration: 700, easing: 'easeOutQuart' },
    plugins: {
      legend: { display: legend, position: 'bottom', labels: { usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 12, boxHeight: 12, padding: 16, color: p.text, font: { family: "'DM Sans', sans-serif", size: 12, weight: '600' } } },
      tooltip: { backgroundColor: p.ink, titleColor: '#FFFEFA', bodyColor: '#F4EFE4', borderColor: '#F4EFE4', borderWidth: 2, cornerRadius: 12, padding: 12, boxPadding: 6, usePointStyle: true, titleFont: { family: "'Space Grotesk', sans-serif", weight: '700', size: 13 }, bodyFont: { family: "'DM Sans', sans-serif", size: 12 } },
    },
  });

  const axes = (p, { y = {}, x = {}, horizontal = false } = {}) => {
    const tick = { color: p.muted, font: { family: "'DM Sans', sans-serif", size: 11, weight: '600' } };
    const grid = { color: p.grid };
    const noGrid = { display: false };
    return {
      x: { ticks: tick, grid: horizontal ? grid : noGrid, border: { color: p.grid }, ...x },
      y: { beginAtZero: true, ticks: tick, grid: horizontal ? noGrid : grid, border: { display: false }, ...y },
    };
  };

  const configs = {
    revenue(range = 'monthly') {
      const p = palette(); const d = TM.data.chartData.revenue[range];
      return { type: 'line', data: { labels: d.labels, datasets: [
        { label: 'Periode ini', data: d.current, borderColor: p.coral, backgroundColor: `${p.coral}2E`, fill: true, borderWidth: 4, tension: .38, pointRadius: 5, pointHoverRadius: 8, pointBackgroundColor: p.surface, pointBorderColor: p.ink, pointBorderWidth: 2.5 },
        { label: 'Periode sebelumnya', data: d.previous, borderColor: p.navy, borderDash: [7, 6], borderWidth: 3, tension: .38, pointRadius: 0, pointHoverRadius: 6, pointBackgroundColor: p.navy, fill: false },
      ] }, options: { ...base(p), plugins: { ...base(p).plugins, tooltip: { ...base(p).plugins.tooltip, callbacks: { label: (c) => ` ${c.dataset.label}: ${jt(c.parsed.y)}` } } }, scales: axes(p, { y: { ticks: { color: p.muted, font: { size: 11, weight: '600' }, callback: (v) => `${v} jt` } } }) } };
    },
    sales() {
      const p = palette(); const d = TM.data.chartData.sales;
      return { type: 'bar', data: { labels: d.labels, datasets: [
        { label: '2025', data: d.previous, backgroundColor: p.sky, borderColor: p.ink, borderWidth: 2, borderRadius: 10, borderSkipped: false },
        { label: '2026', data: d.current, backgroundColor: p.coral, borderColor: p.ink, borderWidth: 2, borderRadius: 10, borderSkipped: false },
      ] }, options: { ...base(p), plugins: { ...base(p).plugins, tooltip: { ...base(p).plugins.tooltip, callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtNum(c.parsed.y)} unit terjual` } } }, scales: axes(p) } };
    },
    orderStatus() {
      const p = palette(); const map = TM.data.statusMap;
      const keys = ['completed', 'shipped', 'processing', 'pending', 'cancelled'];
      const counts = keys.map((k) => TM.data.orders.filter((o) => o.status === k).length);
      const total = counts.reduce((a, b) => a + b, 0);
      const colors = [p.mint, p.sky, p.butter, p.pink, p.coral];
      const center = { id: 'centerText', afterDraw(chart) {
        const { ctx, chartArea: a } = chart; if (!a) return;
        const cx = (a.left + a.right) / 2; const cy = (a.top + a.bottom) / 2;
        ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = p.text;
        ctx.font = "700 30px 'Space Grotesk', sans-serif"; ctx.fillText(String(total), cx, cy + 4);
        ctx.font = "600 11px 'DM Sans', sans-serif"; ctx.fillStyle = p.muted; ctx.fillText('PESANAN', cx, cy + 22); ctx.restore();
      } };
      return { type: 'doughnut', plugins: [center], data: { labels: keys.map((k) => map[k].label), datasets: [{ data: counts, backgroundColor: colors, borderColor: p.ink, borderWidth: 2.5, hoverOffset: 10 }] },
        options: { ...base(p), interaction: { mode: 'nearest', intersect: true }, cutout: '64%', plugins: { ...base(p).plugins, tooltip: { ...base(p).plugins.tooltip, callbacks: { label: (c) => ` ${c.label}: ${c.parsed} pesanan (${Math.round((c.parsed / total) * 100)}%)` } } } } };
    },
    acquisition(months = 12) {
      const p = palette(); const d = TM.data.chartData;
      const labels = d.months.slice(-months);
      return { type: 'line', data: { labels, datasets: [
        { label: 'Pelanggan baru', data: d.acquisition.new.slice(-months), borderColor: p.coral, backgroundColor: `${p.coral}40`, fill: true, borderWidth: 4, tension: .4, pointStyle: 'circle', pointRadius: 5, pointBackgroundColor: p.surface, pointBorderColor: p.ink, pointBorderWidth: 2.5 },
        { label: 'Pelanggan kembali', data: d.acquisition.returning.slice(-months), borderColor: p.navy, backgroundColor: `${p.sky}55`, fill: true, borderWidth: 3, borderDash: [7, 6], tension: .4, pointStyle: 'rectRot', pointRadius: 5, pointBackgroundColor: p.navy, pointBorderColor: p.navy },
      ] }, options: { ...base(p), plugins: { ...base(p).plugins, tooltip: { ...base(p).plugins.tooltip, callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtNum(c.parsed.y)} orang` } } }, scales: axes(p) } };
    },
    categories() {
      const p = palette(); const d = TM.data.chartData.categories;
      return { type: 'bar', data: { labels: d.labels, datasets: [{ label: 'Pendapatan', data: d.values, backgroundColor: [p.coral, p.butter, p.mint, p.sky, p.pink], borderColor: p.ink, borderWidth: 2, borderRadius: 10, borderSkipped: false }] },
        options: { ...base(p, { legend: false }), indexAxis: 'y', plugins: { ...base(p, { legend: false }).plugins, tooltip: { ...base(p).plugins.tooltip, callbacks: { label: (c) => ` ${jt(c.parsed.x)}` } } }, scales: axes(p, { horizontal: true, x: { ticks: { color: p.muted, font: { size: 11, weight: '600' }, callback: (v) => `${v} jt` } } }) } };
    },
  };

  const available = () => typeof window.Chart !== 'undefined';

  const applyDefaults = () => {
    const p = palette();
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.color = p.muted;
  };

  /** Pasang chart pada canvas. build() harus mengembalikan konfigurasi baru setiap dipanggil. */
  const mount = (id, canvas, build, label = '') => {
    destroy(id);
    if (!canvas) return null;
    if (!available()) {
      const holder = canvas.closest('.tm-chart');
      if (holder) holder.insertAdjacentHTML('beforeend', '<div class="tm-chart__fallback"><p>Chart tidak dapat dimuat.<br>Periksa koneksi internet untuk CDN Chart.js.</p></div>');
      return null;
    }
    applyDefaults();
    if (label) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); }
    try {
      const chart = new Chart(canvas.getContext('2d'), build());
      registry.set(id, { chart, canvas, build });
      return chart;
    } catch (err) { console.error('Gagal membuat chart', id, err); return null; }
  };

  const destroy = (id) => { const e = registry.get(id); if (e) { e.chart.destroy(); registry.delete(id); } };
  const destroyAll = () => { Array.from(registry.keys()).forEach(destroy); };

  /** Perbarui data chart di tempat (tanpa membuat instans baru). */
  const refresh = (id) => {
    const e = registry.get(id); if (!e) return;
    const cfg = e.build();
    e.chart.data.labels = cfg.data.labels;
    e.chart.data.datasets = cfg.data.datasets;
    e.chart.update();
  };

  const rebuildAll = () => {
    if (!available()) return;
    applyDefaults();
    registry.forEach((e, id) => { e.chart.destroy(); e.chart = new Chart(e.canvas.getContext('2d'), e.build()); registry.set(id, e); });
  };

  const init = () => { document.addEventListener('tm:theme', rebuildAll); };

  TM.charts = { configs, mount, destroy, destroyAll, refresh, rebuildAll, init, summary: (title, desc) => `${esc(title)}. ${esc(desc)}` };
})();
