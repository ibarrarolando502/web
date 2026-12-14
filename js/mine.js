/*
 * Свои таймеры: форма создания, удаление с возможностью вернуть.
 */
(function () {
  'use strict';

  const TM = window.TM;
  const App = window.TMApp;
  const I18N = window.TMI18N;
  const T = I18N.t;
  const $ = (sel) => document.querySelector(sel);

  const sheet = $('#addTimer');
  const form = $('#addTimerForm');
  const error = $('#addTimerError');
  const picker = $('#scenePicker');
  const f = form.elements;   // поля формы: label, date, time, scene

  function renderPicker() {
    const current = (form.querySelector('input[name="scene"]:checked') || {}).value;
    picker.innerHTML = Object.keys(App.PRESETS).map((key, i) => {
      const p = App.PRESETS[key];
      const sky = p.palette.sky;
      const on = current ? key === current : i === 0;
      return `<label class="scene-option" style="--a:${sky[0]};--b:${sky[1]};--c:${sky[2]};--s:${p.palette.sun}">` +
        `<input type="radio" name="scene" value="${key}"${on ? ' checked' : ''}>` +
        `<span class="scene-swatch" aria-hidden="true"></span><span class="scene-name">${T(p.name)}</span></label>`;
    }).join('');
  }
  renderPicker();
  I18N.onChange(renderPicker);

  const iso = (d) => `${d.getFullYear()}-${TM.pad(d.getMonth() + 1)}-${TM.pad(d.getDate())}`;

  function open() {
    form.reset();
    error.textContent = '';
    const today = new Date(TM.now());
    const week = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
    f.date.min = iso(today);
    f.date.value = iso(week);
    f.time.value = '00:00';
    sheet.showModal();
    document.documentElement.classList.add('has-modal');
    f.label.focus();
  }

  function close() {
    if (sheet.open) sheet.close();
    document.documentElement.classList.remove('has-modal');
  }

  $('#addTimerBtn').addEventListener('click', open);
  sheet.addEventListener('close', close);
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); close(); });   // Esc
  sheet.querySelector('[data-close]').addEventListener('click', close);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = f.label.value.trim();
    const date = f.date.value;
    const time = f.time.value || '00:00';
    if (!title) {
      error.textContent = T('err.noName');
      f.label.focus();
      return;
    }
    if (!date) {
      error.textContent = T('err.noDate');
      f.date.focus();
      return;
    }
    const release = `${date}T${time}`;
    const at = TM.parseWhen(release);
    if (isNaN(at)) {
      error.textContent = T('err.badDate');
      return;
    }
    if (at <= TM.now()) {
      error.textContent = T('err.past');
      f.date.focus();
      return;
    }
    const entry = {
      id: 'my-' + Date.now().toString(36),
      title: title.slice(0, 60),
      release,
      scene: (form.querySelector('input[name="scene"]:checked') || {}).value || 'coast',
      created: TM.now()
    };
    const saved = App.addCustom(entry);
    close();
    App.toast(saved ? T('toast.created') : T('toast.createdNoSave'));
  });

  function remove(id) {
    const gone = App.removeCustom(id);
    if (!gone) return;
    App.toast(T('toast.removed', { title: gone.entry.title }), {
      label: T('toast.undo'),
      run: () => App.restoreCustom(gone.entry, gone.index)
    });
  }

  $('#mineGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (b) remove(b.dataset.remove);
  });

  window.TMMine = { remove, open };
})();
