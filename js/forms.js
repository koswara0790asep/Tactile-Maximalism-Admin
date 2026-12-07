/* forms.js — validasi, toggle password, preview file, meter kekuatan sandi. Semua lewat event delegation. */
(() => {
  'use strict';
  const TM = window.TM;
  const { $, $$ } = TM.utils;

  /** Validasi form Bootstrap + aturan kustom (data-match). Mengembalikan true bila valid. */
  const validate = (form) => {
    $$('[data-match]', form).forEach((input) => {
      const other = $(input.dataset.match, form);
      input.setCustomValidity(other && input.value !== other.value ? 'Tidak cocok' : '');
    });
    form.classList.add('was-validated');
    if (form.checkValidity()) return true;
    const firstBad = form.querySelector(':invalid');
    if (firstBad) firstBad.focus({ preventScroll: false });
    return false;
  };

  const reset = (form) => {
    form.reset(); form.classList.remove('was-validated');
    $$('.tm-preview', form).forEach((p) => p.classList.remove('is-visible'));
  };

  const data = (form) => Object.fromEntries(new FormData(form).entries());

  const strength = (value) => {
    let s = 0;
    if (value.length >= 8) s++;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) s++;
    if (/\d/.test(value)) s++;
    if (/[^A-Za-z0-9]/.test(value) && value.length >= 10) s++;
    return value ? Math.max(1, s) : 0;
  };

  const init = () => {
    // Toggle visibilitas password
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toggle-password]');
      if (!btn) return;
      const input = $(btn.dataset.togglePassword);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      btn.innerHTML = `<i class="bi ${show ? 'bi-eye-slash-fill' : 'bi-eye-fill'}" aria-hidden="true"></i>`;
    });

    // Preview file upload
    document.addEventListener('change', (e) => {
      const input = e.target.closest('input[type="file"][data-preview]');
      if (!input) return;
      const box = $(input.dataset.preview);
      if (!box) return;
      const file = input.files && input.files[0];
      const img = $('img', box); const name = $('[data-file-name]', box);
      if (img && img.dataset.objectUrl) URL.revokeObjectURL(img.dataset.objectUrl);
      if (!file) { box.classList.remove('is-visible'); return; }
      if (!file.type.startsWith('image/')) { input.value = ''; box.classList.remove('is-visible'); TM.notify.toast('Pilih berkas gambar (PNG, JPG, SVG, WebP).', { type: 'warning' }); return; }
      if (file.size > 5 * 1024 * 1024) { input.value = ''; box.classList.remove('is-visible'); TM.notify.toast('Ukuran gambar maksimal 5 MB.', { type: 'warning' }); return; }
      const url = URL.createObjectURL(file);
      if (img) { img.src = url; img.dataset.objectUrl = url; }
      if (name) name.textContent = `${file.name} • ${(file.size / 1024).toFixed(0)} KB`;
      box.classList.add('is-visible');
    });

    // Meter kekuatan password + cocokkan konfirmasi
    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches('[data-strength-target]')) {
        const meter = $(t.dataset.strengthTarget);
        if (meter) meter.dataset.level = String(strength(t.value));
      }
      if (t.matches('[data-match], [data-match-source]')) {
        const form = t.closest('form'); if (!form) return;
        $$('[data-match]', form).forEach((m) => {
          const other = $(m.dataset.match, form);
          m.setCustomValidity(other && m.value !== other.value ? 'Tidak cocok' : '');
        });
      }
    });

    // Form dengan data-tm-form: validasi otomatis lalu panggil handler
    document.addEventListener('submit', (e) => {
      const anyForm = e.target.closest('form');
      if (anyForm && !anyForm.hasAttribute('action')) e.preventDefault();
      const modalEl = anyForm && anyForm.closest('.modal');
      if (modalEl && !anyForm.hasAttribute('data-tm-form')) {          // Enter di dalam modal = tombol utama
        const primary = modalEl.querySelector('.modal-footer .tm-btn--primary');
        if (primary) primary.click();
        return;
      }
      const form = e.target.closest('form[data-tm-form]');
      if (!form) return;
      if (!validate(form)) { TM.notify.toast('Periksa kembali kolom yang ditandai.', { type: 'warning' }); return; }
      const handler = TM.forms.handlers[form.dataset.tmForm];
      if (handler) handler(form, data(form));
    });
  };

  TM.forms = { init, validate, reset, data, strength, handlers: {} };
})();
