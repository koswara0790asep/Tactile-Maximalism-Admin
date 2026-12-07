/* notifications.js — toast + panel notifikasi (offcanvas) + indikator. */
(() => {
  'use strict';
  const TM = window.TM;
  const { esc, $, timeAgo } = TM.utils;

  const icons = { success: 'bi-check-lg', info: 'bi-info-lg', warning: 'bi-exclamation-lg', danger: 'bi-x-lg' };
  const titles = { success: 'Berhasil', info: 'Informasi', warning: 'Perhatian', danger: 'Terjadi kesalahan' };

  /** Tampilkan toast. type: success | info | warning | danger */
  const toast = (message, { type = 'info', title = '', timeout = 4500 } = {}) => {
    const host = $('#toastHost');
    if (!host || !window.bootstrap) return null;
    const el = document.createElement('div');
    el.className = `toast tm-toast tm-toast--${type}`;
    el.setAttribute('role', type === 'danger' ? 'alert' : 'status');
    el.setAttribute('aria-live', type === 'danger' ? 'assertive' : 'polite');
    el.setAttribute('aria-atomic', 'true');
    el.style.setProperty('--tm-toast-dur', `${timeout}ms`);
    el.innerHTML = `<div class="tm-toast__inner"><span class="tm-toast__icon"><i class="bi ${icons[type] || icons.info}" aria-hidden="true"></i></span>
      <div class="tm-toast__body"><p class="tm-toast__title">${esc(title || titles[type] || titles.info)}</p><p class="tm-toast__text">${esc(message)}</p></div>
      <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Tutup notifikasi"></button></div><div class="tm-toast__bar"></div>`;
    host.appendChild(el);
    const t = new bootstrap.Toast(el, { delay: timeout });
    el.addEventListener('hidden.bs.toast', () => { t.dispose(); el.remove(); });
    t.show();
    return t;
  };

  const unread = () => TM.data.notifications.filter((n) => !n.read).length;

  const updateIndicators = () => {
    const n = unread();
    const dot = $('#notifBadge');
    if (dot) { dot.textContent = n > 9 ? '9+' : String(n); dot.hidden = n === 0; }
    const btn = $('#notifBtn');
    if (btn) btn.setAttribute('aria-label', n ? `Notifikasi, ${n} belum dibaca` : 'Notifikasi, semua sudah dibaca');
    const msgs = TM.data.threads.filter((t) => t.unread).length;
    const mb = $('#navBadgeMessages'); if (mb) { mb.textContent = msgs; mb.hidden = msgs === 0; }
    const ob = $('#navBadgeOrders'); if (ob) { const p = TM.data.orders.filter((o) => o.status === 'pending' || o.status === 'processing').length; ob.textContent = p; ob.hidden = p === 0; }
    document.dispatchEvent(new CustomEvent('tm:notifications'));
  };

  const renderPanel = () => {
    const list = $('#notifList');
    if (!list) return;
    if (!TM.data.notifications.length) { list.innerHTML = TM.ui.emptyState({ title: 'Tidak ada notifikasi', text: 'Semua beres. Nikmati harimu!' }); return; }
    list.innerHTML = TM.data.notifications.map((n) => `
      <button type="button" class="tm-notif-item ${n.read ? '' : 'is-unread'}" data-notif="${esc(n.id)}">
        <span class="tm-thumb tm-bg-${esc(n.color)}"><i class="bi ${esc(n.icon)}" aria-hidden="true"></i></span>
        <span class="flex-grow-1"><p class="tm-notif-item__title">${esc(n.title)}${n.read ? '' : ' <span class="tm-badge tm-badge--pink">Baru</span>'}</p><p class="tm-notif-item__text">${esc(n.text)}</p><small class="tm-muted">${esc(timeAgo(n.minutes))}</small></span>
      </button>`).join('');
  };

  const markAll = () => { TM.data.notifications.forEach((n) => { n.read = true; }); renderPanel(); updateIndicators(); toast('Semua notifikasi ditandai sudah dibaca.', { type: 'success' }); };

  const init = () => {
    renderPanel(); updateIndicators();
    const panel = $('#notifPanel');
    if (panel) {
      panel.addEventListener('click', (e) => {
        const item = e.target.closest('[data-notif]');
        if (item) {
          const n = TM.data.notifications.find((x) => x.id === item.dataset.notif);
          if (n && !n.read) { n.read = true; renderPanel(); updateIndicators(); }
          return;
        }
        if (e.target.closest('[data-notif-markall]')) markAll();
        if (e.target.closest('[data-notif-clear]')) { TM.data.notifications.length = 0; renderPanel(); updateIndicators(); toast('Semua notifikasi dihapus.', { type: 'info' }); }
      });
    }
  };

  TM.notify = { toast, init, renderPanel, updateIndicators, unread, markAll };
})();
