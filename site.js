/* Shared behaviour for every page: app hand-off links, nav drawer, scroll reveals.
   Loaded with `defer`; replaces the reveal and nav-toggle snippets that used to be
   pasted into each page by hand. */
(function () {
  'use strict';

  /* The one place the product app lives. Every CTA also ships a working absolute
     href in markup, so this file only has to be right for param decoration — if it
     fails to load, the links still go to the right place. */
  var APP_ORIGIN = 'https://app.legisly.ai';
  var APP_PATHS = { register: '/auth/register', login: '/auth/login' };
  /* The app's API, which says whether a sale for everyone is live. */
  var API_ORIGIN = 'https://api.legisly.ai';
  /* How long the page waits for that answer before keeping today's prices. */
  var SALE_WAIT_MS = 1500;

  var CARRY = /^(utm_[a-z_]+|gclid|fbclid|msclkid)$/;

  function pageRef() {
    var name = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    return name || 'index';
  }

  /* Params from the ad or referrer that brought the visitor here beat our own
     defaults — they name the real acquisition source and we are only a hop. */
  function attribution() {
    var carried = {};
    new URLSearchParams(location.search).forEach(function (value, key) {
      if (CARRY.test(key) && value) carried[key] = value;
    });
    if (!carried.utm_source) {
      carried.utm_source = 'legisly.ai';
      carried.utm_medium = 'landing';
    }
    /* An offer link (?offer=holiday-sale) rides along to the app's sign-up. */
    var offer = (new URLSearchParams(location.search).get('offer') || '').toLowerCase();
    if (/^[a-z0-9-]{1,80}$/.test(offer)) carried.offer = offer;
    carried.ref = pageRef();
    return carried;
  }

  function appUrl(target, params) {
    var url = new URL(APP_PATHS[target] || APP_PATHS.register, APP_ORIGIN);
    Object.keys(params).forEach(function (key) {
      url.searchParams.set(key, params[key]);
    });
    return url.href;
  }

  function connectApp() {
    var params = attribution();

    document.querySelectorAll('[data-app]').forEach(function (link) {
      var withPlan = Object.assign({}, params);
      if (link.dataset.plan) withPlan.plan = link.dataset.plan;
      if (link.dataset.cycle) withPlan.cycle = link.dataset.cycle;
      if (link.dataset.seats) withPlan.seats = link.dataset.seats;
      link.href = appUrl(link.dataset.app, withPlan);
    });

    /* A GET form serialises its own fields and throws away the action's query
       string, so attribution has to ride along as hidden inputs instead. */
    document.querySelectorAll('[data-app-form]').forEach(function (form) {
      form.action = appUrl(form.dataset.appForm, {});
      Object.keys(params).forEach(function (key) {
        var field = form.querySelector('input[name="' + key + '"]');
        if (!field) {
          field = document.createElement('input');
          field.type = 'hidden';
          field.name = key;
          form.appendChild(field);
        }
        field.value = params[key];
      });
    });
  }

  function navDrawer() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.nav-in');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      toggle.setAttribute('aria-expanded', nav.classList.toggle('open'));
    });
    nav.querySelectorAll('.nav-links a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* Cards that arrive together come in one after another. The .js class is what hides them
     beforehand, so without this file they are simply there. */
  function reveals() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      var turn = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty('--d', Math.min(turn++, 5) * 0.08 + 's');
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: .08 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* A sale for everyone, when one is live: the bar says it, and the pricing page
     strikes through today's prices (it listens for legisly:sale). Until the API
     answers, and if it fails or takes longer than SALE_WAIT_MS, the page keeps
     today's prices and no bar. */
  function liveSale() {
    var bars = document.querySelectorAll('[data-sale]');
    if (!bars.length || !window.fetch) return;
    var stop = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (stop) stop.abort(); }, SALE_WAIT_MS);
    fetch(API_ORIGIN + '/api/v1/billing/offers/current', {
      credentials: 'omit',
      signal: stop ? stop.signal : undefined
    })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (body) {
        clearTimeout(timer);
        var sale = body && body.offer;
        if (!sale) return;
        bars.forEach(function (bar) {
          bar.querySelector('[data-sale-name]').textContent = sale.name + ':';
          bar.querySelector('[data-sale-sentence]').textContent = sale.sentence + '.';
          bar.hidden = false;
        });
        document.dispatchEvent(new CustomEvent('legisly:sale', { detail: sale }));
      })
      .catch(function () { clearTimeout(timer); });
  }

  connectApp();
  navDrawer();
  reveals();
  liveSale();

  /* Pages that mutate data-plan / data-cycle after load re-run the decoration
     by dispatching this on document. */
  document.addEventListener('legisly:relink', connectApp);
})();
