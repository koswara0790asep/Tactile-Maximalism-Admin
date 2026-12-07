/* tables.js — mesin DataTable generik: search, filter, rentang tanggal, sorting, pagination, aksi, context menu. */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, $, $$, debounce, fmtNum } = TM.utils;

  const registry = new Set();

  /**
   * cfg: {
   *  mount, id, data(() => rows | rows), idKey='id', pageSize=8,
   *  columns:[{key,label,sortable,className,render(row)->html,sortValue(row)}],
   *  search:[keys], placeholder, filter:{key,label,options:[{value,label}]}, dateKey, query,
   *  actions(row)->[{id,label,icon,danger}|'divider'], onAction(id,row,api), caption, empty:{title,text}, loading
   * }
   */
  const create = (cfg) => {
    const rows = () => (typeof cfg.data === 'function' ? cfg.data() : cfg.data);
    const uid = TM.utils.uid('dt');
    const state = { q: cfg.query || '', filter: cfg.filter ? cfg.filter.initial || '' : '', sortKey: cfg.sort ? cfg.sort.key : null, sortDir: cfg.sort ? cfg.sort.dir : 'asc', page: 1, from: cfg.from || '', to: cfg.to || '' };
    const root = cfg.mount;
    const pageSize = cfg.pageSize || 8;
    let timer = null; let destroyed = false;
    const idKey = cfg.idKey || 'id';

    const hasToolbar = cfg.search || cfg.filter || cfg.dateKey;
    root.innerHTML = `
      ${hasToolbar ? `<div class="tm-table-toolbar" role="search">
        ${cfg.search ? `<div class="tm-search-field tm-input-icon"><i class="bi bi-search tm-input-icon__lead" aria-hidden="true"></i><label class="visually-hidden" for="${uid}-q">Cari di tabel</label><input id="${uid}-q" class="form-control" type="search" placeholder="${esc(cfg.placeholder || 'Cari…')}" value="${esc(state.q)}" autocomplete="off"></div>` : ''}
        ${cfg.filter ? `<div class="tm-field-sm"><label class="visually-hidden" for="${uid}-f">${esc(cfg.filter.label || 'Filter')}</label><select id="${uid}-f" class="form-select"><option value="">${esc(cfg.filter.allLabel || 'Semua')}</option>${cfg.filter.options.map((o) => `<option value="${esc(o.value)}" ${o.value === state.filter ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></div>` : ''}
        ${cfg.dateKey ? `<div class="tm-field-sm"><label class="visually-hidden" for="${uid}-d1">Dari tanggal</label><input id="${uid}-d1" class="form-control" type="date" value="${esc(state.from)}" title="Dari tanggal"></div><div class="tm-field-sm"><label class="visually-hidden" for="${uid}-d2">Sampai tanggal</label><input id="${uid}-d2" class="form-control" type="date" value="${esc(state.to)}" title="Sampai tanggal"></div>` : ''}
        ${cfg.toolbarExtra || ''}
      </div>` : ''}
      <div class="tm-table-wrap" data-dt-wrap><table class="table tm-table tm-table--cards" data-dt-table><caption class="visually-hidden">${esc(cfg.caption || 'Tabel data')}</caption>
        <thead><tr>${cfg.columns.map((c) => `<th scope="col" class="${esc(c.className || '')}" ${c.sortable ? 'aria-sort="none"' : ''} data-key="${esc(c.key)}">${c.sortable ? `<button type="button" class="tm-sort-btn" data-sort="${esc(c.key)}">${esc(c.label)}<i class="bi bi-arrow-down-up tm-sort" aria-hidden="true"></i></button>` : esc(c.label)}</th>`).join('')}${cfg.actions ? '<th scope="col" class="text-end"><span class="visually-hidden">Aksi</span></th>' : ''}</tr></thead>
        <tbody data-dt-body></tbody></table></div>
      <div data-dt-empty hidden></div>
      <div class="tm-table-foot"><span data-dt-info aria-live="polite"></span><nav aria-label="Navigasi halaman tabel"><ul class="pagination" data-dt-pages></ul></nav></div>`;

    const body = $('[data-dt-body]', root); const info = $('[data-dt-info]', root);
    const pagesEl = $('[data-dt-pages]', root); const emptyEl = $('[data-dt-empty]', root); const wrap = $('[data-dt-wrap]', root);

    const getFiltered = () => {
      const q = state.q.trim().toLowerCase();
      let list = rows().filter((r) => {
        if (q && !(cfg.search || []).some((k) => String(typeof k === 'function' ? k(r) : r[k]).toLowerCase().includes(q))) return false;
        if (cfg.filter && state.filter && String(cfg.filter.get ? cfg.filter.get(r) : r[cfg.filter.key]) !== state.filter) return false;
        if (cfg.dateKey) { const d = r[cfg.dateKey]; if (state.from && d < state.from) return false; if (state.to && d > state.to) return false; }
        return true;
      });
      if (state.sortKey) {
        const col = cfg.columns.find((c) => c.key === state.sortKey);
        const val = (r) => (col && col.sortValue ? col.sortValue(r) : r[state.sortKey]);
        const dir = state.sortDir === 'asc' ? 1 : -1;
        list = list.slice().sort((a, b) => {
          const x = val(a); const y = val(b);
          if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
          return String(x).localeCompare(String(y), 'id', { numeric: true }) * dir;
        });
      }
      return list;
    };

    const rowHtml = (r) => `<tr data-id="${esc(r[idKey])}">${cfg.columns.map((c) => `<td data-label="${esc(c.label)}" class="${esc(c.className || '')}">${c.render ? c.render(r) : esc(r[c.key])}</td>`).join('')}${cfg.actions ? `<td class="text-end" data-label="Aksi">${actionMenu(r)}</td>` : ''}</tr>`;

    const actionMenu = (r) => {
      const items = cfg.actions(r);
      return `<div class="dropdown"><button type="button" class="btn tm-btn tm-btn--ghost tm-btn--sm tm-btn--icon" data-bs-toggle="dropdown" data-bs-config='{"popperConfig":{"strategy":"fixed"}}' aria-expanded="false" aria-label="Aksi untuk ${esc(r[idKey])}"><i class="bi bi-three-dots-vertical" aria-hidden="true"></i></button>
        <ul class="dropdown-menu dropdown-menu-end">${items.map((it) => (it === 'divider' ? '<li><hr class="dropdown-divider"></li>' : `<li><button type="button" class="dropdown-item ${it.danger ? 'text-danger' : ''}" data-act="${esc(it.id)}" data-row="${esc(r[idKey])}"><i class="bi ${esc(it.icon || 'bi-dot')}" aria-hidden="true"></i>${esc(it.label)}</button></li>`)).join('')}</ul></div>`;
    };

    const pageButtons = (total) => {
      const items = []; const add = (p) => items.push(p);
      for (let p = 1; p <= total; p++) { if (p === 1 || p === total || Math.abs(p - state.page) <= 1) add(p); else if (items[items.length - 1] !== '…') add('…'); }
      const li = (label, page, { disabled = false, active = false, aria = '' } = {}) => `<li class="page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}"><button type="button" class="page-link" data-page="${page}" ${disabled ? 'disabled' : ''} ${active ? 'aria-current="page"' : ''} ${aria ? `aria-label="${esc(aria)}"` : ''}>${label}</button></li>`;
      return li('<i class="bi bi-chevron-left" aria-hidden="true"></i>', state.page - 1, { disabled: state.page === 1, aria: 'Halaman sebelumnya' })
        + items.map((p) => (p === '…' ? '<li class="page-item disabled"><span class="page-link">…</span></li>' : li(p, p, { active: p === state.page, aria: `Halaman ${p}` }))).join('')
        + li('<i class="bi bi-chevron-right" aria-hidden="true"></i>', state.page + 1, { disabled: state.page === total, aria: 'Halaman berikutnya' });
    };

    const render = () => {
      if (destroyed) return;
      const list = getFiltered();
      const total = Math.max(1, Math.ceil(list.length / pageSize));
      state.page = TM.utils.clamp(state.page, 1, total);
      const start = (state.page - 1) * pageSize;
      const slice = list.slice(start, start + pageSize);
      body.removeAttribute('aria-busy');
      body.innerHTML = slice.map(rowHtml).join('');
      const none = list.length === 0;
      wrap.hidden = none; emptyEl.hidden = !none;
      if (none) emptyEl.innerHTML = TM.ui.emptyState({ ...(cfg.empty || { title: 'Data tidak ditemukan', text: 'Tidak ada hasil yang cocok dengan pencarian atau filter Anda.' }), action: '<button type="button" class="btn tm-btn tm-btn--outline tm-btn--sm" data-dt-reset><i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>Reset filter</button>' });
      info.textContent = none ? 'Tidak ada data' : `Menampilkan ${fmtNum(start + 1)}–${fmtNum(start + slice.length)} dari ${fmtNum(list.length)} data`;
      pagesEl.innerHTML = none ? '' : pageButtons(total);
      $$('th[data-key]', root).forEach((th) => {
        if (!th.hasAttribute('aria-sort')) return;
        const on = th.dataset.key === state.sortKey;
        th.setAttribute('aria-sort', on ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
        const ic = $('.tm-sort', th); if (ic) ic.className = `bi ${on ? (state.sortDir === 'asc' ? 'bi-sort-up' : 'bi-sort-down') : 'bi-arrow-down-up'} tm-sort`;
      });
    };

    const renderSkeleton = () => {
      body.setAttribute('aria-busy', 'true');
      body.innerHTML = Array.from({ length: Math.min(5, pageSize) }, () => `<tr>${cfg.columns.concat(cfg.actions ? [{}] : []).map(() => '<td><span class="tm-skeleton" style="height:16px;width:80%"></span></td>').join('')}</tr>`).join('');
      info.textContent = 'Memuat data…'; pagesEl.innerHTML = '';
    };

    // Event handlers (delegasi, dipasang sekali per instance)
    const api = {
      refresh: render,
      getFiltered,
      getState: () => ({ ...state }),
      setFilter(v) { state.filter = v || ''; state.page = 1; const s = $(`#${uid}-f`, root); if (s) s.value = state.filter; render(); },
      setQuery(v) { state.q = v || ''; state.page = 1; const i = $(`#${uid}-q`, root); if (i) i.value = state.q; render(); },
      setDateRange(from, to) { state.from = from || ''; state.to = to || ''; state.page = 1; const a = $(`#${uid}-d1`, root); const b = $(`#${uid}-d2`, root); if (a) a.value = state.from; if (b) b.value = state.to; render(); },
      reset() { state.q = ''; state.filter = ''; state.from = ''; state.to = ''; state.page = 1; $$('input, select', $('.tm-table-toolbar', root) || document.createElement('div')).forEach((el) => { el.value = ''; }); render(); if (cfg.onReset) cfg.onReset(api); },
      destroy() { destroyed = true; clearTimeout(timer); registry.delete(api); root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onChange); root.removeEventListener('contextmenu', onContext); },
    };

    const findRow = (id) => rows().find((r) => String(r[idKey]) === String(id));
    const onClick = (e) => {
      const sortBtn = e.target.closest('[data-sort]');
      if (sortBtn) { const k = sortBtn.dataset.sort; if (state.sortKey === k) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc'; else { state.sortKey = k; state.sortDir = 'asc'; } state.page = 1; render(); return; }
      const pg = e.target.closest('[data-page]');
      if (pg && !pg.disabled) { state.page = parseInt(pg.dataset.page, 10); render(); const top = root.getBoundingClientRect().top; if (top < 0) root.scrollIntoView({ block: 'start', behavior: TM.utils.prefersReducedMotion() ? 'auto' : 'smooth' }); return; }
      if (e.target.closest('[data-dt-reset]')) { api.reset(); return; }
      const act = e.target.closest('[data-act]');
      if (act && cfg.onAction) { const row = findRow(act.dataset.row); if (row) cfg.onAction(act.dataset.act, row, api); }
    };
    const onInput = debounce((e) => { if (e.target.matches(`#${uid}-q`)) { state.q = e.target.value; state.page = 1; render(); } }, 160);
    const onChange = (e) => {
      if (e.target.matches(`#${uid}-f`)) { state.filter = e.target.value; state.page = 1; if (cfg.filter.onChange) cfg.filter.onChange(state.filter); render(); }
      if (e.target.matches(`#${uid}-d1`) || e.target.matches(`#${uid}-d2`)) { state.from = $(`#${uid}-d1`, root).value; state.to = $(`#${uid}-d2`, root).value; state.page = 1; render(); }
    };
    const onContext = (e) => {
      if (!cfg.actions) return;
      const tr = e.target.closest('tbody tr[data-id]'); if (!tr) return;
      e.preventDefault();
      const row = findRow(tr.dataset.id); if (!row) return;
      TM.ui.showContextMenu(e.clientX, e.clientY, cfg.actions(row), (id) => cfg.onAction && cfg.onAction(id, row, api), tr);
    };
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    root.addEventListener('contextmenu', onContext);

    registry.add(api);
    if (cfg.loading !== false && !TM.utils.prefersReducedMotion()) { renderSkeleton(); timer = setTimeout(render, 380); } else render();
    return api;
  };

  const refreshAll = () => registry.forEach((t) => t.refresh());
  const destroyAll = () => Array.from(registry).forEach((t) => t.destroy());
  const init = () => document.addEventListener('tm:data', refreshAll);

  TM.tables = { create, refreshAll, destroyAll, init, presets: {} };
})();
