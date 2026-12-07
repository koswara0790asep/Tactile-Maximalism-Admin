/* theme.js — pergantian tema Light / Dark + warna aksen. Preferensi disimpan di localStorage. */
(() => {
  'use strict';
  const TM = window.TM;
  const root = document.documentElement;

  const current = () => (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  const syncButton = () => {
    const btn = TM.utils.$('#themeToggle');
    if (!btn) return;
    const dark = current() === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
    btn.innerHTML = `<i class="bi ${dark ? 'bi-sun-fill' : 'bi-moon-stars-fill'}" aria-hidden="true"></i>`;
    TM.utils.$$('input[name="themeChoice"]').forEach((r) => { r.checked = r.value === current(); });
  };

  const set = (theme, { silent = false } = {}) => {
    const t = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', t);
    root.setAttribute('data-bs-theme', t);
    TM.utils.store.set('tm-theme', t);
    syncButton();
    if (!silent) document.dispatchEvent(new CustomEvent('tm:theme', { detail: { theme: t } }));
  };

  const toggle = () => { set(current() === 'dark' ? 'light' : 'dark'); TM.notify.toast(`Tema ${current() === 'dark' ? 'gelap' : 'terang'} aktif.`, { type: 'info', timeout: 2200 }); };

  const setAccent = (hex) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    root.style.setProperty('--color-primary', hex);
    TM.utils.store.set('tm-accent', hex);
    document.dispatchEvent(new CustomEvent('tm:theme', { detail: { accent: hex } }));
  };
  const resetAccent = () => { root.style.removeProperty('--color-primary'); try { localStorage.removeItem('tm-accent'); } catch (e) { /* abaikan */ } document.dispatchEvent(new CustomEvent('tm:theme')); };

  const init = () => {
    syncButton();
    const btn = TM.utils.$('#themeToggle');
    if (btn) btn.addEventListener('click', toggle);
  };

  TM.theme = { init, set, toggle, current, setAccent, resetAccent, syncButton };
})();
