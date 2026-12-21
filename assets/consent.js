/* Colgo · consenso e Google Analytics 4.
   Due proprietà, caricate SOLO dopo "Accetta" (senza scelta o con "Rifiuta" non parte nulla):
     - G-4JCQ1EGSR9  Colgo, con il tracciamento esteso (eventi sotto);
     - G-BM0NCWES0B  Effepi, unica per tutti i siti Effepi (stesso schema di effepi.app/assets/consent.js).
   Il linker tiene lo stesso visitatore quando passa da un sito Effepi all'altro.
   "Preferenze cookie" nel piede ([data-consent-open]) riapre il banner. */
(function () {
  var COLGO_ID = 'G-4JCQ1EGSR9';
  var EFFEPI_ID = 'G-BM0NCWES0B';
  var KEY = 'effepi-consent';
  var LINKER = { domains: ['effepi.app', 'colgo.app', 'stockamo.com', 'ildieci.eu', 'ilcinque.eu', 'gustav.it'], accept_incoming: true };
  var loaded = false;

  var pageLang = (document.documentElement.lang || 'it').slice(0, 2);
  var TXT = {
    it: ['Usiamo Google Analytics, solo se acconsenti, per capire come vengono usati i siti Effepi e delle sue app. Nessuna pubblicità.', 'Rifiuta', 'Accetta', 'Dettagli', 'Preferenze cookie'],
    en: ["With your consent, we use Google Analytics to understand how Effepi's sites and apps are used. No advertising.", 'Reject', 'Accept', 'Details', 'Cookie preferences'],
    fr: ['Avec votre accord, nous utilisons Google Analytics pour comprendre comment les sites Effepi et de ses apps sont utilisés. Aucune publicité.', 'Refuser', 'Accepter', 'Détails', 'Préférences cookies'],
    de: ['Mit deiner Zustimmung nutzen wir Google Analytics, um zu verstehen, wie die Seiten von Effepi und seinen Apps genutzt werden. Keine Werbung.', 'Ablehnen', 'Akzeptieren', 'Details', 'Cookie-Einstellungen'],
    es: ['Con tu consentimiento usamos Google Analytics para entender cómo se usan los sitios de Effepi y de sus apps. Sin publicidad.', 'Rechazar', 'Aceptar', 'Detalles', 'Preferencias de cookies']
  };
  var T = TXT[pageLang] || TXT.it;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function loadGA() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());

    // Lingua scelta dall'utente e nome pulito della pagina (home, prezzi, hotel...)
    var lang = 'it';
    try { lang = localStorage.getItem('colgo_lang') || document.documentElement.lang || 'it'; } catch (e) {}
    var slug = location.pathname.replace(/\/+$/, '').split('/').pop() || 'home';
    slug = slug.replace(/\.html$/, '') || 'home';

    gtag('config', COLGO_ID, { colgo_lang: lang, colgo_page: slug, linker: LINKER });
    gtag('config', EFFEPI_ID, { linker: LINKER });

    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + COLGO_ID;
    document.head.appendChild(s);

    tracking(gtag, lang, slug);
  }

  // Tracciamento esteso di Colgo: gli eventi vanno solo alla proprietà Colgo,
  // la proprietà Effepi riceve le visite di pagina standard.
  function tracking(gtag, lang, slug) {
    var t0 = Date.now(), maxScroll = 0, sent = {};
    function ev(name, params) { params = params || {}; params.colgo_lang = lang; params.colgo_page = slug; params.send_to = COLGO_ID; gtag('event', name, params); }
    function secs() { return Math.round((Date.now() - t0) / 1000); }

    // 1. PROFONDITÀ DI LETTURA — quanto scende nella pagina
    function onScroll() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (h <= 0) return;
      var pct = Math.min(100, Math.round((window.scrollY / h) * 100));
      if (pct > maxScroll) maxScroll = pct;
      [25, 50, 75, 90, 100].forEach(function (s) {
        if (pct >= s && !sent['s' + s]) { sent['s' + s] = 1; ev('scroll_depth', { percent: s, seconds: secs() }); }
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 2. TEMPO SULLA PAGINA — soglie progressive (contate dal consenso)
    [10, 30, 60, 120, 300].forEach(function (s) {
      setTimeout(function () { if (!document.hidden) ev('time_on_page', { seconds: s }); }, s * 1000);
    });

    // 3. SEZIONI EFFETTIVAMENTE VISTE — dove si è fermato a leggere
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          var name = el.id || (el.querySelector('h1,h2,h3') ? el.querySelector('h1,h2,h3').textContent.trim().slice(0, 40) : '');
          if (!name || sent['sec_' + name]) return;
          sent['sec_' + name] = 1;
          ev('section_view', { section: name, seconds: secs() });
        });
      }, { threshold: 0.5 });
      document.querySelectorAll('section, header, footer').forEach(function (el) { io.observe(el); });
    }

    // 4. CLIC — CTA, navigazione, link esterni, email
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a || !a.href || a.hasAttribute('data-consent-open')) return;
      var href = a.href, label = (a.textContent || '').trim().slice(0, 50);
      if (href.indexOf('mailto:') === 0)             ev('click_email',   { link: href });
      else if (href.indexOf('/demo') > -1)           ev('cta_demo',      { link: href, label: label });
      else if (href.indexOf('/registrati') > -1)     ev('cta_signup',    { link: href, label: label });
      else if (href.indexOf(location.hostname) > -1) ev('nav_click',     { link: href, label: label });
      else                                           ev('click_esterno', { link: href, label: label });
    }, true);

    // 5. CAMBIO LINGUA
    if (typeof window.setLang === 'function') {
      var orig = window.setLang;
      window.setLang = function (l) { var r = orig.apply(this, arguments); lang = l; ev('lang_switch', { nuova_lingua: l }); return r; };
    }

    // 6. USCITA — durata reale e punto massimo raggiunto
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && !sent.exit) {
        sent.exit = 1;
        ev('page_exit', { seconds: secs(), max_scroll: maxScroll });
      }
    });
  }

  function clearCookies() {
    var host = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n === '_ga' || n.indexOf('_ga_') === 0) {
        document.cookie = n + '=; Max-Age=0; path=/';
        document.cookie = n + '=; Max-Age=0; path=/; domain=.' + host;
      }
    });
  }

  function closeBanner() {
    var b = document.getElementById('consent-banner');
    if (b) b.remove();
  }

  function choose(v) {
    write(v);
    closeBanner();
    if (v === 'granted') loadGA();
    else {
      // Prima si ferma gtag (altrimenti riscrive _ga_* uscendo dalla pagina), poi si cancella.
      if (loaded) window.gtag('consent', 'update', { analytics_storage: 'denied' });
      clearCookies();
      if (loaded) location.reload();
    }
  }

  function addStyle() {
    if (document.getElementById('consent-style')) return;
    var st = document.createElement('style');
    st.id = 'consent-style';
    st.textContent =
      '#consent-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:760px;margin:0 auto;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:16px 18px;background:#10231F;border:1px solid rgba(200,146,42,.35);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.45);color:rgba(245,241,232,.85);font-size:15px;line-height:1.5;text-align:left}' +
      '#consent-banner p{margin:0;flex:1 1 320px;font-size:15px}' +
      '#consent-banner a{color:#C8922A;text-decoration:underline}' +
      '#consent-banner .consent-actions{display:flex;gap:10px}' +
      '#consent-banner button{font:inherit;font-size:15px;font-weight:600;padding:9px 16px;border-radius:10px;border:1px solid rgba(245,241,232,.25);background:transparent;color:#F5F1E8;cursor:pointer}' +
      '#consent-banner button.primary{background:#C8922A;color:#0A100E;border-color:#C8922A}';
    document.head.appendChild(st);
  }

  function openBanner() {
    if (document.getElementById('consent-banner')) return;
    addStyle();
    var details = (pageLang === 'it' ? '' : '/' + pageLang) + '/privacy.html#cookie';
    var b = document.createElement('div');
    b.id = 'consent-banner';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', T[4]);
    b.innerHTML =
      '<p>' + T[0] + ' <a href="' + details + '">' + T[3] + '</a></p>' +
      '<div class="consent-actions">' +
      '<button type="button" data-choice="denied">' + T[1] + '</button>' +
      '<button type="button" class="primary" data-choice="granted">' + T[2] + '</button>' +
      '</div>';
    b.addEventListener('click', function (e) {
      var c = e.target && e.target.getAttribute && e.target.getAttribute('data-choice');
      if (c) choose(c);
    });
    document.body.appendChild(b);
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-consent-open]');
    if (t) { e.preventDefault(); openBanner(); }
  });

  var saved = read();
  if (saved === 'granted') loadGA();
  else if (saved !== 'denied') openBanner();
})();
