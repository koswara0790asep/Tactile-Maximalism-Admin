/* utils.js — fungsi bantu murni (format, DOM, storage). Semua di bawah namespace TM. */
(() => {
  'use strict';
  const TM = (window.TM = window.TM || {});

  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const pad = (n) => String(n).padStart(2, '0');

  /** Escape teks tidak tepercaya sebelum disisipkan ke string HTML. */
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDate = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (iso, opts) => parseDate(iso).toLocaleDateString('id-ID', opts || { day: '2-digit', month: 'short', year: 'numeric' });
  const fmtMoney = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
  const fmtNum = (n) => Number(n).toLocaleString('id-ID');
  const fmtPct = (n, digits = 1) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + '%';
  const fmtCompact = (n) => {
    const a = Math.abs(n);
    if (a >= 1e9) return 'Rp ' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
    if (a >= 1e6) return 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
    if (a >= 1e3) return 'Rp ' + Math.round(n / 1e3) + ' rb';
    return fmtMoney(n);
  };
  const initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const debounce = (fn, wait = 200) => {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  };

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* penyimpanan tidak tersedia */ }
    },
  };

  const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  const timeAgo = (minutes) => {
    if (minutes < 1) return 'Baru saja';
    if (minutes < 60) return `${minutes} menit lalu`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} jam lalu`;
    return `${Math.floor(minutes / 1440)} hari lalu`;
  };

  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('tm-reduce-motion');

  /** Unduh teks sebagai berkas. */
  const download = (filename, content, mime = 'text/plain;charset=utf-8') => {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch (e) { return false; }
  };

  /** rows: array objek; columns: [{key,label}] */
  const toCSV = (rows, columns) => {
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = columns.map((c) => cell(c.label)).join(',');
    const body = rows.map((r) => columns.map((c) => cell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','));
    return '﻿' + [head, ...body].join('\r\n');
  };

  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove(); return ok;
      } catch (err) { return false; }
    }
  };

  /** Sparkline SVG kecil dari array angka. */
  const sparkline = (values, { width = 120, height = 38 } = {}) => {
    if (!values || values.length < 2) return '';
    const min = Math.min(...values); const max = Math.max(...values);
    const span = max - min || 1; const step = width / (values.length - 1);
    const pts = values.map((v, i) => [i * step, height - 5 - ((v - min) / span) * (height - 12)]);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const last = pts[pts.length - 1];
    return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${line}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="#FFFEFA" stroke="currentColor" stroke-width="2.5"/></svg>`;
  };

  TM.utils = { MONTHS, pad, esc, $, $$, toISODate, parseDate, fmtDate, fmtMoney, fmtNum, fmtPct, fmtCompact, initials, debounce, store, uid, clamp, timeAgo, prefersReducedMotion, download, toCSV, copyText, sparkline };
  TM.pages = TM.pages || {};
  TM.actions = TM.actions || {};
})();
