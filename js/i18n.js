/*
 * Язык интерфейса: русский и английский.
 * Порядок выбора: ?lang=en в адресе → сохранённый выбор → язык браузера.
 * Тексты разметки помечены data-i18n="ключ" (текст) и data-i18n-attr="атрибут:ключ" (атрибуты).
 */
(() => {
  'use strict';

  const KEY = 'tminus.lang.v1';
  const LOCALES = { ru: 'ru-RU', en: 'en-US' };

  const DICT = {
    ru: {
      'meta.title': 'T-MINUS — отсчёт до игровых релизов',
      'meta.description': 'Таймеры обратного отсчёта до выхода GTA VI, обновлений Genshin Impact и других ожидаемых игр.',
      'skip': 'Перейти к списку релизов',
      'brand.label': 'T-MINUS, наверх',
      'nav.label': 'Разделы',
      'nav.calendar': 'Календарь',
      'nav.releases': 'Релизы',
      'nav.mine': 'Мои таймеры',
      'clock.title': 'Ваше время — по нему считаются все таймеры',
      'lang.label': 'Язык',
      'hero.label': 'Главный релиз',
      'calendar.title': 'Календарь',
      'calendar.lede': 'Все даты на одной линии. Нажмите на релиз, чтобы открыть его таймер.',
      'calendar.label': 'Шкала релизов, прокручивается по горизонтали',
      'releases.title': 'Все релизы',
      'tabs.label': 'Тип релиза',
      'search.label': 'Поиск',
      'search.placeholder': 'Найти игру или платформу',
      'mine.title': 'Мои таймеры',
      'mine.lede': 'Добавьте свою дату — таймер сохранится в этом браузере.',
      'mine.add': 'Новый таймер',
      'footer.disclaimer': 'Фанатский проект. Не связан с Rockstar Games, HoYoverse и другими издателями; названия игр и арты принадлежат правообладателям.',
      'footer.checkedDefault': 'Даты могут измениться — сверяйтесь с официальными анонсами.',
      'footer.checked': 'Даты проверены {date} года и могут измениться — сверяйтесь с официальными анонсами.',
      'footer.zone': 'Все таймеры идут по вашему часовому поясу: {zone}.',
      'form.title': 'Новый таймер',
      'form.name': 'Название',
      'form.namePlaceholder': 'Например, отпуск или день рождения',
      'form.date': 'Дата',
      'form.time': 'Время',
      'form.scene': 'Пейзаж',
      'form.cancel': 'Отмена',
      'form.submit': 'Создать таймер',

      'kicker.pinned': 'Закреплено вами',
      'kicker.featured': 'Главный релиз',
      'kicker.featuredEvent': 'Главное событие',
      'kicker.next': 'Ближайший релиз',
      'kicker.last': 'Последний релиз',
      'kicker.estimated': ', дата — прогноз',
      'kicker.tba': ', дата не объявлена',
      'tba.label': 'Дата не объявлена',
      'tba.when': 'Выход: {window}',
      'tba.note': 'Точная дата не объявлена — таймер запустится, когда её назовут.',
      'tba.dateline': 'Точная дата не объявлена',
      'tag.tba': 'Без даты',
      'btn.ics': 'В календарь',
      'btn.share': 'Поделиться',
      'btn.open': 'На весь экран',
      'btn.pin': 'Закрепить на главной',
      'btn.unpin': 'Открепить с главной',
      'btn.remove': 'Удалить таймер',
      'btn.close': 'Закрыть',
      'btn.site': 'Сайт',
      'toast.copied': 'Ссылка скопирована',
      'toast.copyFail': 'Не удалось скопировать ссылку: {url}',
      'toast.ics': 'Файл календаря сохранён — откройте его, чтобы добавить напоминание',
      'toast.unpinned': 'Откреплено. На главном экране снова ближайший большой релиз',
      'toast.pinFail': 'Браузер не даёт сохранять настройки — закрепить не получится',
      'toast.pinned': '«{title}» теперь на главном экране',
      'toast.released': '{title}: {done}!',
      'toast.created': 'Таймер создан',
      'toast.createdNoSave': 'Таймер создан, но браузер не дал его сохранить — после перезагрузки он пропадёт',
      'toast.removed': 'Таймер «{title}» удалён',
      'toast.undo': 'Вернуть',
      'about.delays': 'Переносы:',
      'about.credit': 'Арт: © {credit}',
      'about.music': 'Музыка: {track}',
      'ost.label': 'Главная тема: {track}',
      'ost.play': 'Включить главную тему',
      'ost.pause': 'Пауза',
      'ost.wait': 'Музыка начнётся, как только вы нажмёте что-нибудь на странице',
      'ost.error': 'Тема не загрузилась — открыть на YouTube',
      'ost.retry': 'Тема не загрузилась — попробовать ещё раз',
      'ost.youtube': 'Открыть на YouTube: {track}',
      'ost.muteLabel': 'Без звука',
      'ost.mute': 'Выключить звук',
      'ost.unmute': 'Включить звук',
      'ost.muted': 'без звука',
      'ost.volume': 'Громкость',
      'tabs.all': 'Все',
      'tabs.game': 'Игры',
      'tabs.update': 'Обновления',
      'tabs.event': 'События',
      'tabs.out': 'Вышли',
      'tag.est': 'Прогноз',
      'tag.moved': 'Перенос',
      'tile.remove': 'Удалить',
      'tile.removeLabel': 'Удалить таймер «{title}»',
      'tile.today': 'сегодня',
      'empty.query': 'По запросу «{q}» ничего нет.',
      'empty.section': 'В этом разделе пока пусто.',
      'empty.reset': 'Показать все релизы',
      'tl.today': 'Сегодня',
      'tl.estimate': ', прогноз',
      'custom.timeNote': 'Ваш таймер, по вашему времени',
      'scene.coast': 'Закат',
      'scene.peaks': 'Горы',
      'scene.orbit': 'Космос',
      'scene.metro': 'Город',
      'scene.wilds': 'Лес',
      'note.ownTz': 'Время по вашему часовому поясу',
      'note.local': 'Это {time} по вашему времени ({zone}).',
      'note.estimate': 'Дата — прогноз и может сдвинуться.',
      'err.noName': 'Напишите название — так таймер будет проще найти.',
      'err.noDate': 'Укажите дату.',
      'err.badDate': 'Не получилось прочитать дату. Проверьте день и время.',
      'err.past': 'Этот момент уже прошёл. Выберите дату в будущем.',
      'ics.platforms': 'Платформы: ',
      'ics.estimate': 'Дата — прогноз, может измениться.',
      'rel.soon': 'меньше чем через минуту',
      'rel.now': 'только что',
      'rel.in': 'через {x}',
      'rel.ago': '{x} назад'
    },

    en: {
      'meta.title': 'T-MINUS — countdowns to game releases',
      'meta.description': 'Countdown timers to GTA VI, Genshin Impact updates and other upcoming games.',
      'skip': 'Skip to the release list',
      'brand.label': 'T-MINUS, back to top',
      'nav.label': 'Sections',
      'nav.calendar': 'Calendar',
      'nav.releases': 'Releases',
      'nav.mine': 'My timers',
      'clock.title': 'Your local time — every timer counts by it',
      'lang.label': 'Language',
      'hero.label': 'Featured release',
      'calendar.title': 'Calendar',
      'calendar.lede': 'Every date on one line. Click a release to open its timer.',
      'calendar.label': 'Release timeline, scrolls horizontally',
      'releases.title': 'All releases',
      'tabs.label': 'Release type',
      'search.label': 'Search',
      'search.placeholder': 'Find a game or platform',
      'mine.title': 'My timers',
      'mine.lede': 'Add your own date — the timer is saved in this browser.',
      'mine.add': 'New timer',
      'footer.disclaimer': 'A fan project, not affiliated with Rockstar Games, HoYoverse or any other publisher. Game titles and artwork belong to their owners.',
      'footer.checkedDefault': 'Dates may change — follow the official announcements.',
      'footer.checked': 'Dates checked on {date} and may change — follow the official announcements.',
      'footer.zone': 'All timers run on your time zone: {zone}.',
      'form.title': 'New timer',
      'form.name': 'Name',
      'form.namePlaceholder': 'For example, a vacation or a birthday',
      'form.date': 'Date',
      'form.time': 'Time',
      'form.scene': 'Scene',
      'form.cancel': 'Cancel',
      'form.submit': 'Create timer',

      'kicker.pinned': 'Pinned by you',
      'kicker.featured': 'Featured release',
      'kicker.featuredEvent': 'Featured event',
      'kicker.next': 'Up next',
      'kicker.last': 'Latest release',
      'kicker.estimated': ', estimated date',
      'kicker.tba': ', date TBA',
      'tba.label': 'Release date TBA',
      'tba.when': 'Coming {window}',
      'tba.note': 'No exact date yet — the timer will start once it’s announced.',
      'tba.dateline': 'Exact date not announced',
      'tag.tba': 'TBA',
      'btn.ics': 'Add to calendar',
      'btn.share': 'Share',
      'btn.open': 'Full screen',
      'btn.pin': 'Pin to main screen',
      'btn.unpin': 'Unpin from main screen',
      'btn.remove': 'Delete timer',
      'btn.close': 'Close',
      'btn.site': 'Website',
      'toast.copied': 'Link copied',
      'toast.copyFail': 'Couldn’t copy the link: {url}',
      'toast.ics': 'Calendar file saved — open it to add a reminder',
      'toast.unpinned': 'Unpinned. The main screen shows the next big release again',
      'toast.pinFail': 'Your browser blocks saving settings, so pinning won’t work',
      'toast.pinned': '{title} is now on the main screen',
      'toast.released': '{title}: {done}!',
      'toast.created': 'Timer created',
      'toast.createdNoSave': 'Timer created, but your browser blocked saving it — it will disappear after a reload',
      'toast.removed': 'Timer “{title}” deleted',
      'toast.undo': 'Undo',
      'about.delays': 'Delays:',
      'about.credit': 'Art: © {credit}',
      'about.music': 'Music: {track}',
      'ost.label': 'Main theme: {track}',
      'ost.play': 'Play the main theme',
      'ost.pause': 'Pause',
      'ost.wait': 'The music starts as soon as you click anything on the page',
      'ost.error': 'The theme didn’t load — open on YouTube',
      'ost.retry': 'The theme didn’t load — try again',
      'ost.youtube': 'Open on YouTube: {track}',
      'ost.muteLabel': 'Mute',
      'ost.mute': 'Mute',
      'ost.unmute': 'Unmute',
      'ost.muted': 'muted',
      'ost.volume': 'Volume',
      'tabs.all': 'All',
      'tabs.game': 'Games',
      'tabs.update': 'Updates',
      'tabs.event': 'Events',
      'tabs.out': 'Released',
      'tag.est': 'Estimate',
      'tag.moved': 'Delayed',
      'tile.remove': 'Delete',
      'tile.removeLabel': 'Delete timer “{title}”',
      'tile.today': 'today',
      'empty.query': 'Nothing found for “{q}”.',
      'empty.section': 'Nothing here yet.',
      'empty.reset': 'Show all releases',
      'tl.today': 'Today',
      'tl.estimate': ', estimate',
      'custom.timeNote': 'Your timer, on your local time',
      'scene.coast': 'Sunset',
      'scene.peaks': 'Mountains',
      'scene.orbit': 'Space',
      'scene.metro': 'City',
      'scene.wilds': 'Forest',
      'note.ownTz': 'Shown in your time zone',
      'note.local': 'That’s {time} your time ({zone}).',
      'note.estimate': 'The date is an estimate and may change.',
      'err.noName': 'Add a name so the timer is easy to find.',
      'err.noDate': 'Pick a date.',
      'err.badDate': 'Couldn’t read the date. Check the day and time.',
      'err.past': 'That moment has passed. Pick a future date.',
      'ics.platforms': 'Platforms: ',
      'ics.estimate': 'Estimated date, may change.',
      'rel.soon': 'in under a minute',
      'rel.now': 'just now',
      'rel.in': 'in {x}',
      'rel.ago': '{x} ago'
    }
  };

  function detect() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (Object.hasOwn(DICT, q)) return q;   // только собственные ключи: ?lang=constructor — не язык
    } catch { /* без параметра */ }
    try {
      const saved = localStorage.getItem(KEY);
      if (Object.hasOwn(DICT, saved)) return saved;
    } catch { /* хранилище недоступно */ }
    const nav = navigator.languages?.[0] || navigator.language || 'ru';
    return /^ru\b/i.test(nav) ? 'ru' : 'en';
  }

  let lang = detect();
  const listeners = [];

  function t(key, vars) {
    let s = DICT[lang][key] ?? DICT.ru[key];
    if (s == null) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(vars, k) ? vars[k] : m));
    return s;
  }

  /* Тексты разметки: data-i18n — содержимое, data-i18n-attr="placeholder:ключ; aria-label:ключ" — атрибуты */
  function apply(root) {
    const scope = root || document;
    for (const n of scope.querySelectorAll('[data-i18n]')) n.textContent = t(n.dataset.i18n);
    for (const n of scope.querySelectorAll('[data-i18n-attr]')) {
      for (const pair of n.dataset.i18nAttr.split(';')) {
        const [attr, key] = pair.split(':').map((x) => x.trim());
        if (attr && key) n.setAttribute(attr, t(key));
      }
    }
    if (!root) {
      document.documentElement.lang = lang;
      document.title = t('meta.title');
      const meta = document.querySelector('meta[name="description"]');
      meta?.setAttribute('content', t('meta.description'));
      for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    }
  }

  function setLang(next) {
    if (!Object.hasOwn(DICT, next) || next === lang) return;
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch { /* выбор не сохранится — не страшно */ }
    // если язык был задан в адресе, убираем параметр, чтобы ссылка не спорила с выбором
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.delete('lang');
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      }
    } catch { /* адрес не меняем */ }
    apply();
    for (const fn of listeners) fn(lang);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (b) setLang(b.dataset.lang);
  });

  window.TMI18N = {
    get lang() { return lang; },
    get locale() { return LOCALES[lang]; },
    t,
    apply,
    setLang,
    onChange(fn) { listeners.push(fn); }
  };

  apply();
})();
