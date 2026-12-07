/* ui.js — pembangun HTML komponen reusable (badge, avatar, stat card, empty state, context menu). */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, sparkline, fmtPct } = TM.utils;

  const statusBadge = (status) => {
    const s = TM.data.statusMap[status] || { label: status, cls: 'neutral', icon: 'bi-dot' };
    return `<span class="tm-badge tm-badge--${s.cls}"><i class="bi ${s.icon}" aria-hidden="true"></i>${esc(s.label)}</span>`;
  };

  const badge = (text, cls = 'neutral', icon = '') => `<span class="tm-badge tm-badge--${esc(cls)}">${icon ? `<i class="bi ${esc(icon)}" aria-hidden="true"></i>` : ''}${esc(text)}</span>`;

  const avatar = (name, { color = 'pink', size = '' } = {}) =>
    `<span class="tm-avatar tm-avatar--${esc(color)} ${size ? `tm-avatar--${esc(size)}` : ''}" aria-hidden="true">${esc(TM.utils.initials(name))}</span>`;

  const progress = (value, { tone = '', label = '', small = false } = {}) => {
    const v = TM.utils.clamp(Math.round(value), 0, 100);
    return `<div class="tm-progress ${tone ? `tm-progress--${esc(tone)}` : ''} ${small ? 'tm-progress--sm' : ''} progress" role="progressbar" aria-label="${esc(label || 'Progres')}" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar" style="width:${v}%"></div></div>`;
  };

  const statCard = (s) => {
    const up = s.delta >= 0;
    return `<article class="tm-stat tm-stat--${esc(s.color)}" aria-label="${esc(s.label)}">
      <div class="tm-stat__top"><span class="tm-stat__icon"><i class="bi ${esc(s.icon)}" aria-hidden="true"></i></span><span class="tm-stat__label">${esc(s.label)}</span></div>
      <p class="tm-stat__value">${esc(s.value)}</p>
      <div class="tm-stat__foot">
        <span class="tm-trend"><i class="bi ${up ? 'bi-arrow-up-right' : 'bi-arrow-down-right'}" aria-hidden="true"></i><span class="visually-hidden">${up ? 'Naik' : 'Turun'} </span>${up ? '+' : '−'}${fmtPct(Math.abs(s.delta))}</span>
        <span class="tm-stat__vs">${esc(s.vs)}</span>
      </div>
      ${s.series ? `<div class="tm-stat__spark">${sparkline(s.series)}</div>` : ''}
    </article>`;
  };

  const emptyState = ({ title = 'Belum ada data', text = 'Coba ubah kata kunci atau filter.', action = '' } = {}) =>
    `<div class="tm-empty"><img src="assets/illustrations/empty.svg" alt="" width="180" height="144" loading="lazy"><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;

  const skeleton = (lines = 3) => Array.from({ length: lines }, (_, i) => `<span class="tm-skeleton mb-2" style="height:${i === 0 ? 22 : 14}px;width:${i === 0 ? 55 : 90 - i * 12}%"></span>`).join('');

  const pageSkeleton = () => `<div class="tm-view-enter" aria-busy="true" aria-label="Memuat halaman">
    <span class="tm-skeleton mb-3" style="height:44px;width:min(320px,70%)"></span><span class="tm-skeleton mb-4" style="height:16px;width:min(460px,90%)"></span>
    <div class="row g-3 mb-3">${Array.from({ length: 4 }, () => '<div class="col-6 col-xl-3"><div class="tm-skeleton" style="height:150px;border-radius:20px"></div></div>').join('')}</div>
    <div class="row g-3"><div class="col-xl-8"><div class="tm-skeleton" style="height:340px;border-radius:20px"></div></div><div class="col-xl-4"><div class="tm-skeleton" style="height:340px;border-radius:20px"></div></div></div></div>`;

  /* ---------- Context menu ---------- */
  let ctx = null;
  const closeContext = () => {
    if (!ctx) return;
    const { el, off, returnFocus } = ctx;
    off(); el.remove(); ctx = null;
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
  };
  /** items: [{id,label,icon,danger}] | 'divider' */
  const showContextMenu = (x, y, items, onSelect, returnFocus) => {
    closeContext();
    const el = document.createElement('ul');
    el.className = 'tm-context'; el.setAttribute('role', 'menu');
    el.innerHTML = items.map((it) => (it === 'divider' ? '<hr role="separator">' :
      `<li role="none"><button type="button" role="menuitem" data-id="${esc(it.id)}" class="${it.danger ? 'is-danger' : ''}"><i class="bi ${esc(it.icon || 'bi-dot')}" aria-hidden="true"></i>${esc(it.label)}</button></li>`)).join('');
    document.body.appendChild(el);
    const r = el.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(x, window.innerWidth - r.width - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(y, window.innerHeight - r.height - 8))}px`;
    const btns = Array.from(el.querySelectorAll('button'));
    const onDoc = (e) => { if (!el.contains(e.target)) closeContext(); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeContext(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = btns.indexOf(document.activeElement);
        btns[(i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length].focus();
      }
    };
    const onClick = (e) => {
      const b = e.target.closest('button[data-id]');
      if (!b) return;
      const id = b.dataset.id; closeContext(); onSelect(id);
    };
    el.addEventListener('click', onClick);
    document.addEventListener('mousedown', onDoc, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', closeContext, { passive: true, once: true });
    window.addEventListener('resize', closeContext, { once: true });
    const off = () => { document.removeEventListener('mousedown', onDoc, true); document.removeEventListener('keydown', onKey, true); };
    ctx = { el, off, returnFocus };
    if (btns[0]) btns[0].focus({ preventScroll: true });
  };

  TM.ui = { statusBadge, badge, avatar, progress, statCard, emptyState, skeleton, pageSkeleton, showContextMenu, closeContext };
})();
