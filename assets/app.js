/*
 * JoySDK docs SPA.
 *
 * Content lives in content/<lang>/<tab>.md. To add a language or a tab,
 * add the Markdown files and an entry below — no other code changes needed.
 *
 * URL format: #<lang>/<tab>/<section>   e.g. #vi/android/payment
 * Section ids come from headings written as:  ## Payment {#payment}
 */
var CONFIG = {
  defaultLang: 'en',
  langs: {
    en: { label: 'EN', title: 'Integration Guide', copy: 'Copy', copied: 'Copied', loadError: 'Could not load content.' },
    vi: { label: 'VI', title: 'Hướng dẫn tích hợp', copy: 'Copy', copied: 'Đã copy', loadError: 'Không tải được nội dung.' }
  },
  tabs: {
    android: 'Android',
    ios: 'iOS'
  }
};

(function () {
  var LANGS = Object.keys(CONFIG.langs);
  var TABS = Object.keys(CONFIG.tabs);
  var STORAGE_KEY = 'joysdk-docs-lang';

  var els = {
    title: document.getElementById('title'),
    langs: document.getElementById('langs'),
    tabs: document.getElementById('tabs'),
    toc: document.getElementById('toc'),
    content: document.getElementById('content')
  };

  var cache = {};       // "<lang>/<tab>" -> rendered HTML
  var loaded = null;    // "<lang>/<tab>" currently in the DOM

  function savedLang() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function saveLang(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  }

  function preferredLang() {
    var saved = savedLang();
    if (LANGS.indexOf(saved) >= 0) return saved;
    var browser = (navigator.language || '').slice(0, 2);
    return LANGS.indexOf(browser) >= 0 ? browser : CONFIG.defaultLang;
  }

  function parseRoute() {
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    var lang = LANGS.indexOf(parts[0]) >= 0 ? parts.shift() : preferredLang();
    var tab = TABS.indexOf(parts[0]) >= 0 ? parts.shift() : TABS[0];
    return { lang: lang, tab: tab, section: parts[0] || '' };
  }

  function href(lang, tab, section) {
    return '#' + lang + '/' + tab + (section ? '/' + section : '');
  }

  // Header: language switch + tabs
  function renderHeader(r) {
    var t = CONFIG.langs[r.lang];
    els.title.textContent = t.title;
    document.documentElement.lang = r.lang;

    els.langs.innerHTML = '';
    LANGS.forEach(function (lang) {
      var b = document.createElement('button');
      b.textContent = CONFIG.langs[lang].label;
      b.className = lang === r.lang ? 'active' : '';
      b.addEventListener('click', function () {
        saveLang(lang);
        location.hash = href(lang, r.tab, r.section);
      });
      els.langs.appendChild(b);
    });

    els.tabs.innerHTML = '';
    TABS.forEach(function (tab) {
      var a = document.createElement('a');
      a.className = 'tab' + (tab === r.tab ? ' active' : '');
      a.href = href(r.lang, tab);
      a.textContent = CONFIG.tabs[tab];
      els.tabs.appendChild(a);
    });
  }

  // Markdown -> HTML, turning "## Heading {#id}" into <h2 id="id">
  function renderMarkdown(md) {
    var html = marked.parse(md);
    return html.replace(/<(h[1-6])>([\s\S]*?)\s*\{#([\w-]+)\}<\/\1>/g, '<$1 id="$3">$2</$1>');
  }

  function load(lang, tab) {
    var key = lang + '/' + tab;
    if (cache[key]) return Promise.resolve(cache[key]);
    return fetch('content/' + key + '.md')
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.text();
      })
      .then(function (md) { return (cache[key] = renderMarkdown(md)); });
  }

  function decorate(r) {
    var t = CONFIG.langs[r.lang];

    els.content.querySelectorAll('pre code').forEach(function (code) {
      if (window.hljs) hljs.highlightElement(code);
      var btn = document.createElement('button');
      btn.className = 'copy';
      btn.textContent = t.copy;
      btn.addEventListener('click', function () {
        navigator.clipboard.writeText(code.innerText).then(function () {
          btn.textContent = t.copied;
          setTimeout(function () { btn.textContent = t.copy; }, 1500);
        });
      });
      code.parentNode.appendChild(btn);
    });

    els.toc.innerHTML = '';
    els.content.querySelectorAll('h2[id]').forEach(function (h) {
      var a = document.createElement('a');
      a.href = href(r.lang, r.tab, h.id);
      a.textContent = h.textContent;
      a.dataset.target = h.id;
      els.toc.appendChild(a);
    });
  }

  function scrollToSection(r) {
    var target = r.section && document.getElementById(r.section);
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    spy();
  }

  function render() {
    var r = parseRoute();
    renderHeader(r);

    var key = r.lang + '/' + r.tab;
    if (key === loaded) return scrollToSection(r);

    load(r.lang, r.tab).then(function (html) {
      els.content.innerHTML = html;
      loaded = key;
      decorate(r);
      scrollToSection(r);
    }).catch(function () {
      var hint = location.protocol === 'file:'
        ? '<br>Open via a web server, e.g. <code>python3 -m http.server 8000</code> → http://localhost:8000'
        : '';
      els.content.innerHTML = '<p class="error">' + CONFIG.langs[r.lang].loadError + hint + '</p>';
      els.toc.innerHTML = '';
      loaded = null;
    });
  }

  // Highlight the TOC entry for the section in view
  function spy() {
    var links = els.toc.querySelectorAll('a');
    var active = null;
    links.forEach(function (a) {
      var h = document.getElementById(a.dataset.target);
      if (h && h.getBoundingClientRect().top < 140) active = a;
    });
    links.forEach(function (a) { a.classList.toggle('current', a === active); });
  }

  window.addEventListener('hashchange', render);
  window.addEventListener('scroll', spy, { passive: true });
  render();
})();
