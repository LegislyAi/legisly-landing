/* What moves on the site: the bar, the sky, the product window, the small scenes.
   Every page is complete without this file, and stands still for anyone who asks for less motion. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (sel, fn, root) {
    Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn);
  };
  var clamp = function (n, a, b) {
    return Math.min(b, Math.max(a, n));
  };
  var seen = 'IntersectionObserver' in window;

  /* Calls back with true while the element is on screen, false when it leaves. */
  function watch(el, fn, margin) {
    if (!seen) {
      fn(true);
      return;
    }
    new IntersectionObserver(
      function (list) {
        fn(list[list.length - 1].isIntersecting);
      },
      { rootMargin: margin || '0px' }
    ).observe(el);
  }
  function wait(ms) {
    return new Promise(function (done) {
      setTimeout(done, ms);
    });
  }

  /* how much of the way still to go one frame covers: the same glide on a fast screen and on a slow one */
  function share(passed, pace) {
    return 1 - Math.exp(-clamp(passed, 0, 100) / pace);
  }

  /* ---- scroll: one reader, one writer ---- */
  var scrubs = [],
    arch = null,
    queued = false;
  function frame() {
    queued = false;
    var y = window.scrollY,
      vh = window.innerHeight;
    document.body.classList.toggle('moved', y > 24);
    if (still) return;
    if (arch && y < vh * 1.4) arch.style.setProperty('--sy', Math.round(y));
    scrubs.forEach(function (s) {
      if (!s.on) return;
      var r = s.box.getBoundingClientRect();
      /* tilt: done by the time the window's middle meets the screen's; the rest: 0 entering, 1 leaving */
      var p = s.tilt
        ? clamp((s.from - r.top) / (s.from - vh * 0.14), 0, 1)
        : clamp((vh - r.top) / (vh + r.height), 0, 1);
      s.el.style.setProperty('--p', p.toFixed(3));
    });
  }
  function ask() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(frame);
    }
  }
  function scrolling() {
    if (!still)
      each('[data-scrub]', function (el) {
        var s = { el: el, box: el.parentNode, tilt: el.dataset.scrub === 'tilt', on: true, from: 0 };
        if (!s.tilt) s.box = el;
        s.from = Math.max(s.box.getBoundingClientRect().top + window.scrollY, innerHeight * 0.5);
        scrubs.push(s);
        watch(
          el,
          function (on) {
            s.on = on;
            if (on) ask();
          },
          '120px'
        );
      });
    arch = document.querySelector('[data-arch]');
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    frame();
  }

  /* ---- a heading that has arrived drops its wipe, so its shadow isn't cut at the edges ---- */
  function arrived() {
    document.addEventListener('transitionend', function (e) {
      if (/mask-position/.test(e.propertyName)) e.target.style.mask = e.target.style.webkitMask = 'none';
    });
  }

  /* ---- the pointer leans the spheres and the hearing board a little ---- */
  function lean() {
    if (still || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var to = { x: 0, y: 0 },
      at = { x: 0, y: 0 },
      then = 0,
      run = false;
    var boards = [];
    each('[data-lean]', function (el) {
      var b = { el: el, on: false };
      boards.push(b);
      watch(el, function (on) {
        b.on = on;
      });
    });
    function step(now) {
      var k = share(now - then, 177);
      then = now;
      at.x += (to.x - at.x) * k;
      at.y += (to.y - at.y) * k;
      if (arch && scrollY < innerHeight) arch.style.setProperty('--mx', (-at.x).toFixed(3));
      boards.forEach(function (b) {
        if (b.on) {
          b.el.style.setProperty('--tx', (at.x * 2.4).toFixed(2));
          b.el.style.setProperty('--ty', (at.y * -2.4).toFixed(2));
        }
      });
      if (Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.004) requestAnimationFrame(step);
      else run = false;
    }
    addEventListener(
      'pointermove',
      function (e) {
        to.x = (e.clientX / innerWidth) * 2 - 1;
        to.y = (e.clientY / innerHeight) * 2 - 1;
        if (!run) {
          run = true;
          then = performance.now();
          requestAnimationFrame(step);
        }
      },
      { passive: true }
    );
  }

  /* ---- loops run only while they can be seen ---- */
  function live() {
    each('[data-live]', function (el) {
      if (!still)
        watch(el, function (on) {
          el.classList.toggle('on', on);
        });
    });
  }

  /* ---- Avery, answering ---- */
  function avery() {
    var app = document.querySelector('[data-avery]');
    if (!app || still || !seen) return;
    var log = app.querySelector('.av-log'),
      box = app.querySelector('.av-in'),
      line = app.querySelector('[data-type]');
    var hint = line.textContent,
      says = app.querySelectorAll('[data-say]'),
      tells = app.querySelectorAll('[data-tell]'),
      card = app.querySelector('[data-card]');
    var awake = false,
      resume = [];
    watch(app, function (on) {
      awake = on;
      if (on)
        resume.splice(0).forEach(function (f) {
          f();
        });
    });
    /* a pause that also waits for the window to be back on screen */
    function rest(ms) {
      return wait(ms).then(function () {
        return awake && !document.hidden
          ? 0
          : new Promise(function (r) {
              resume.push(r);
            });
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && awake)
        resume.splice(0).forEach(function (f) {
          f();
        });
    });

    /* every word gets its own span, so an answer can arrive the way it does in the app */
    function words(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var bits = document.createDocumentFragment();
          n.data.split(/(\s+)/).forEach(function (w) {
            if (!w.trim()) {
              bits.appendChild(document.createTextNode(w));
              return;
            }
            var s = document.createElement('span');
            s.className = 'w';
            s.textContent = w;
            bits.appendChild(s);
          });
          node.replaceChild(bits, n);
        } else if (n.nodeName === 'U') n.classList.add('w');
        else if (n.nodeType === 1) words(n);
      });
    }
    Array.prototype.forEach.call(tells, function (t) {
      each('p', words, t);
    });
    var dots = document.createElement('div');
    dots.className = 'av-b av-wait';
    dots.innerHTML = '<i style="--i:0"></i><i style="--i:1"></i><i style="--i:2"></i>';

    function show(el) {
      el.classList.remove('off');
      el.classList.add('come');
    }
    function clear() {
      each(
        '[data-say],[data-tell],[data-card]',
        function (el) {
          el.classList.add('off');
          el.classList.remove('come');
        },
        log
      );
      each(
        '.w.on',
        function (w) {
          w.classList.remove('on');
        },
        log
      );
      each(
        '[data-tell] p',
        function (p) {
          p.classList.add('off');
        },
        log
      );
    }
    async function typed(text) {
      box.classList.add('typing');
      line.textContent = '';
      await rest(350);
      for (var i = 1; i <= text.length; i++) {
        line.textContent = text.slice(0, i);
        await wait(text[i] === ' ' ? 62 : 24 + Math.random() * 34);
      }
      await rest(420);
      box.classList.remove('typing');
      line.textContent = hint;
    }
    async function told(el) {
      var bubble = el.querySelector('.av-b'),
        paras = el.querySelectorAll('p');
      bubble.classList.add('off');
      bubble.parentNode.appendChild(dots);
      show(el);
      await rest(1250);
      dots.remove();
      bubble.classList.remove('off');
      for (var k = 0; k < paras.length; k++) {
        paras[k].classList.remove('off');
        var ws = paras[k].querySelectorAll('.w');
        for (var i = 0; i < ws.length; i++) {
          ws[i].classList.add('on');
          if (i % 2) await wait(44);
        }
        await rest(120);
      }
    }
    async function play() {
      for (var asked = true; ; asked = false) {
        for (var n = 0; n < says.length; n++) {
          if (n || !asked) {
            await typed(says[n].querySelector('span').textContent);
            show(says[n]);
          }
          await rest(380);
          await told(tells[n]);
          await rest(n ? 350 : 2600);
        }
        show(card);
        await rest(7000);
        log.style.transition = 'opacity .5s';
        log.style.opacity = 0;
        await wait(520);
        clear();
        log.style.opacity = 1;
        await rest(500);
      }
    }
    /* the first question is already asked when the window arrives */
    clear();
    says[0].classList.remove('off');
    rest(document.documentElement.classList.contains('seen') ? 500 : 1300).then(play);
  }

  /* ---- the lines of a panel warm up around the pointer ---- */
  function glow() {
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    each('.cells', function (el) {
      el.addEventListener(
        'pointermove',
        function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty('--gx', e.clientX - r.left + 'px');
          el.style.setProperty('--gy', e.clientY - r.top + 'px');
        },
        { passive: true }
      );
      el.addEventListener('pointerleave', function () {
        el.style.removeProperty('--gx');
        el.style.removeProperty('--gy');
      });
    });
  }

  /* ---- a scene starts over each time it comes into view ---- */
  function plays() {
    if (still || !seen) return;
    each('[data-play]', function (el) {
      el.classList.remove('now');
      watch(
        el,
        function (on) {
          el.classList.toggle('now', on);
        },
        '-18% 0px'
      );
    });
  }

  /* ---- the marks on a path light up once the ball has passed them ---- */
  function path() {
    if (!seen) {
      each('[data-mark]', function (el) {
        el.classList.add('lit');
      });
      return;
    }
    each('[data-mark]', function (el) {
      new IntersectionObserver(
        function (l) {
          el.classList.toggle('lit', l[l.length - 1].isIntersecting);
        },
        { rootMargin: '99999px 0px -50% 0px' }
      ).observe(el);
    });
  }

  /* ---- pricing: a ball on the Team card for every seat, and one that hops down the price steps ---- */
  function crew() {
    var shelf = document.querySelector('[data-crew]'),
      link = document.querySelector('[data-plan="team"][data-cycle]');
    if (!shelf || !link) return;
    var rows = Array.prototype.slice.call(document.querySelectorAll('.bands [data-from]')),
      hop = document.createElement('div'),
      at = -1;
    hop.className = 'hop';
    hop.setAttribute('aria-hidden', 'true');
    hop.innerHTML = '<img src="img/sphere-teal.webp" width="420" height="420" alt="">';
    if (rows.length) rows[0].closest('table').appendChild(hop);
    function stack(seats) {
      /* three rows, then four, then five, widest at the bottom; past 48 the pile stays as it is */
      var n = Math.min(seats, 48),
        rows = n > 26 ? 5 : n > 12 ? 4 : 3,
        k = 1,
        wide = shelf.clientWidth - 40;
      function holds(k) {
        for (var sum = 0, r = 0; r < rows && k > r; r++) sum += k - r;
        return sum;
      }
      while (holds(k) < n) k++;
      var b = Math.min(64, wide / k),
        balls = shelf.querySelectorAll('.b'),
        i = 0,
        row = 0,
        left = n;
      while (balls.length > n) {
        balls[balls.length - 1].remove();
        balls = shelf.querySelectorAll('.b');
      }
      while (left > 0) {
        var many = Math.min(k - row, left),
          from =
            Math.floor((k - row - many) / 2) - (k - row - 1) / 2; /* each ball rests between two below it */
        for (var q = 0; q < many; q++, i++) {
          var el = balls[i];
          if (!el) {
            el = document.createElement('span');
            el.className = 'b new';
            el.innerHTML =
              '<img src="img/sphere' + (i % 7 === 6 ? '-teal' : '') + '.webp" width="420" height="420" alt="">';
            shelf.appendChild(el);
          }
          el.style.setProperty('--b', b.toFixed(1) + 'px');
          el.style.setProperty('--x', ((from + q) * b).toFixed(1) + 'px');
          el.style.setProperty('--y', (row * b * 0.87).toFixed(1) + 'px');
        }
        left -= many;
        row++;
      }
    }
    function show() {
      stack(+link.dataset.seats || 2);
      var now = rows.findIndex(function (r) {
        return r.hasAttribute('aria-current');
      });
      if (now < 0) now = 0;
      if (!rows.length) return;
      hop.style.setProperty('--i', now);
      hop.style.setProperty('--top', rows[now].offsetHeight - 66 + 'px');
      if (now !== at && at >= 0 && !still) {
        hop.classList.remove('go');
        void hop.offsetWidth;
        hop.classList.add('go');
      }
      at = now;
    }
    document.addEventListener('legisly:relink', show);
    addEventListener('resize', show);
    show();
  }

  /* ---- a paragraph that lights up word by word as it is read ---- */
  function reading() {
    if (still) return;
    each('[data-words]', function (el) {
      var n = 0;
      (function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 1) {
            split(c);
            return;
          }
          var bits = document.createDocumentFragment();
          c.data.split(/(\s+)/).forEach(function (w) {
            if (!w.trim()) {
              bits.appendChild(document.createTextNode(w));
              return;
            }
            var s = document.createElement('span');
            s.className = 'w';
            s.style.setProperty('--i', n++);
            s.textContent = w;
            bits.appendChild(s);
          });
          node.replaceChild(bits, c);
        });
      })(el);
      el.style.setProperty('--n', n);
    });
  }

  /* ---- then and now: one handle between two pictures. It slides in once, to show that it can ---- */
  function compare() {
    each('[data-compare]', function (root) {
      var field = root.querySelector('input'),
        shown = 50,
        aim = 50,
        then = 0,
        run = false,
        touched = false;
      function step(now) {
        shown += (aim - shown) * share(now - then, 96);
        then = now;
        root.style.setProperty('--x', shown.toFixed(2) + '%');
        if (Math.abs(aim - shown) > 0.05) requestAnimationFrame(step);
        else run = false;
      }
      function to(v) {
        aim = v;
        if (still) {
          root.style.setProperty('--x', v + '%');
          return;
        }
        if (!run) {
          run = true;
          then = performance.now();
          requestAnimationFrame(step);
        }
      }
      field.addEventListener('input', function () {
        touched = true;
        to(+field.value);
      });
      if (still || !seen) return;
      shown = 94;
      root.style.setProperty('--x', '94%');
      var io = new IntersectionObserver(
        function (l) {
          if (!l[0].isIntersecting) return;
          io.disconnect();
          wait(500)
            .then(function () {
              if (!touched) {
                to(26);
                return wait(1100);
              }
            })
            .then(function () {
              if (!touched) {
                field.value = 50;
                to(50);
              }
            });
        },
        { threshold: 0.5 }
      );
      io.observe(root);
    });
  }

  /* ---- a side list that follows the reader ---- */
  function spy() {
    each('[data-spy]', function (nav) {
      var links = Array.prototype.slice.call(nav.querySelectorAll('a')),
        parts = links.map(function (a) {
          return document.querySelector(a.getAttribute('href'));
        });
      function mark() {
        var n = 0;
        parts.forEach(function (p, i) {
          if (p.getBoundingClientRect().top < 200) n = i;
        });
        links.forEach(function (a, i) {
          a.classList.toggle('on', i === n);
        });
        nav.style.setProperty('--at', n);
      }
      addEventListener(
        'scroll',
        function () {
          requestAnimationFrame(mark);
        },
        { passive: true }
      );
      mark();
    });
  }

  /* ---- steps that take turns: the tour, the bills. The bar that fills is the clock ---- */
  function steps() {
    each('[data-steps]', function (root) {
      var heads = root.querySelectorAll('.step, .bills button'),
        views = root.querySelectorAll('.act, .page'),
        skies = root.querySelectorAll('.scenes > img'),
        at = 0;
      function go(n) {
        at = (n + heads.length) % heads.length;
        [heads, views, skies].forEach(function (set) {
          Array.prototype.forEach.call(set, function (el, i) {
            el.classList.toggle('now', i === at);
          });
        });
        Array.prototype.forEach.call(heads, function (h, i) {
          (h.matches('button') ? h : h.querySelector('button')).setAttribute('aria-expanded', i === at);
        });
      }
      Array.prototype.forEach.call(heads, function (h, i) {
        (h.matches('button') ? h : h.querySelector('button')).addEventListener('click', function () {
          if (i !== at) go(i);
        });
        h.addEventListener('animationend', function (e) {
          if (/turnring|runbar/.test(e.animationName)) go(at + 1);
        });
      });
      watch(root, function (on) {
        root.classList.toggle('held', !on);
      });
    });
  }

  /* ---- the row of features ---- */
  function rail() {
    each('[data-rail]', function (root) {
      var row = root.querySelector('.rail'),
        cards = row.children,
        bars = root.querySelector('[data-bars]'),
        prev = root.querySelector('[data-prev]'),
        next = root.querySelector('[data-next]');
      var stops = [];
      function pad() {
        return parseFloat(getComputedStyle(row).paddingLeft);
      }
      function measure() {
        var end = row.scrollWidth - row.clientWidth;
        stops = [];
        Array.prototype.forEach.call(cards, function (c) {
          var x = Math.min(c.offsetLeft - row.offsetLeft - pad(), end);
          if (!stops.length || x > stops[stops.length - 1] + 8) stops.push(x);
        });
        bars.innerHTML = '';
        stops.forEach(function (x, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', 'Go to feature ' + (i + 1));
          b.addEventListener('click', function () {
            to(i);
          });
          bars.appendChild(b);
        });
        mark();
      }
      function now() {
        var best = 0;
        stops.forEach(function (x, i) {
          if (Math.abs(x - row.scrollLeft) < Math.abs(stops[best] - row.scrollLeft)) best = i;
        });
        return best;
      }
      function to(i) {
        row.scrollTo({ left: stops[clamp(i, 0, stops.length - 1)], behavior: still ? 'auto' : 'smooth' });
      }
      function mark() {
        var n = now();
        Array.prototype.forEach.call(bars.children, function (b, i) {
          b.classList.toggle('now', i === n);
        });
        prev.disabled = n === 0;
        next.disabled = n === stops.length - 1;
      }
      prev.addEventListener('click', function () {
        to(now() - 1);
      });
      next.addEventListener('click', function () {
        to(now() + 1);
      });
      row.addEventListener(
        'scroll',
        function () {
          requestAnimationFrame(mark);
        },
        { passive: true }
      );
      addEventListener('resize', measure);
      measure();
      /* a mouse can drag the row, the way a finger can */
      var from = null;
      row.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && !e.button)
          from = { x: e.clientX, left: row.scrollLeft, id: e.pointerId };
      });
      row.addEventListener('pointermove', function (e) {
        if (!from || Math.abs(e.clientX - from.x) < 4) return;
        row.setPointerCapture(from.id);
        row.style.scrollSnapType = 'none';
        row.style.cursor = 'grabbing';
        row.scrollLeft = from.left - (e.clientX - from.x);
      });
      ['pointerup', 'pointercancel'].forEach(function (n) {
        row.addEventListener(n, function (e) {
          if (!from) return;
          var moved = e.clientX - from.x;
          from = null;
          row.style.cursor = '';
          if (Math.abs(moved) > 4) {
            to(now());
            setTimeout(function () {
              row.style.scrollSnapType = '';
            }, 500);
          }
        });
      });
    });
  }

  /* ---- numbers count up once ---- */
  function counts() {
    if (still || !seen) return;
    each('[data-count]', function (el) {
      var end = +el.dataset.count,
        tail = el.dataset.tail || '',
        said = el.textContent;
      var io = new IntersectionObserver(
        function (list) {
          if (!list[0].isIntersecting) return;
          io.disconnect();
          var t0 = performance.now();
          (function tick(t) {
            var k = clamp((t - t0) / 1700, 0, 1),
              e = 1 - Math.pow(1 - k, 4);
            el.textContent = k < 1 ? Math.round(end * e).toLocaleString('en-US') + tail : said;
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        },
        { threshold: 0.6 }
      );
      io.observe(el);
    });
  }

  /* ---- the vault turns shut ---- */
  function vault() {
    each('[data-vault]', function (el) {
      if (still || !seen) return;
      el.style.setProperty('--a', '0deg');
      var io = new IntersectionObserver(
        function (list) {
          if (!list[0].isIntersecting) return;
          io.disconnect();
          var t0 = performance.now();
          /* right, back a little, and home: the way a lock is turned */
          (function tick(t) {
            var k = clamp((t - t0) / 2600, 0, 1),
              s = function (a, b) {
                var x = clamp((k - a) / (b - a), 0, 1);
                return x * x * (3 - 2 * x);
              };
            el.style.setProperty(
              '--a',
              (220 * s(0, 0.42) - 72 * s(0.46, 0.64) + 212 * s(0.68, 1)).toFixed(1) + 'deg'
            );
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        },
        { threshold: 0.55 }
      );
      io.observe(el);
    });
  }

  /* ---- the assistant, as a ball of dots: it turns, becomes a page or the mark, and reaches for what it can do ---- */
  function mind() {
    var root = document.querySelector('[data-mind]');
    if (!root) return;
    var c = root.querySelector('canvas'),
      g = c.getContext('2d'),
      acts = Array.prototype.slice.call(root.querySelectorAll('li'));
    var orb = root.querySelector('img'),
      N = 1500,
      dots = [],
      sparks = [],
      w = 0,
      h = 0,
      d = 1,
      R = 170,
      on = false,
      running = false,
      t0 = performance.now(),
      last = 0,
      turn = 0,
      pointer = { x: -999, y: -999 };
    /* three shapes, each a list of places between -1 and 1 */
    function ball(i) {
      var y = 1 - ((i + 0.5) / N) * 2,
        r = Math.sqrt(1 - y * y),
        a = i * 2.399963;
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    }
    function sheet(i) {
      var u = (i * 0.618034) % 1,
        v = (i * 0.754878) % 1;
      if (i % 5 < 2) {
        var e = u * 5.2,
          x,
          y;
        if (e < 1.2) {
          x = e / 0.6 - 1;
          y = -1;
        } else if (e < 2.8) {
          x = 1;
          y = (e - 1.2) / 0.8 - 1;
        } else if (e < 4) {
          x = 1 - (e - 2.8) / 0.6;
          y = 1;
        } else {
          x = -1;
          y = 1 - (e - 4) / 0.6;
        }
        return [x * 0.68, Math.max(-1, y) * 0.9, 0];
      }
      var row = Math.floor(v * 7),
        long = [0.5, 1, 0.94, 1, 0.6, 0.9, 0.7][row];
      return [(u * long * 2 - 1) * 0.5, -0.66 + row * 0.22, 0];
    }
    function mark(i) {
      var k = i % 11,
        n = Math.floor(i / 11),
        many = N / 11;
      if (k > 7) return [(((i * 0.618034) % 1) * 2 - 1) * 0.98, 0.52 + (((i * 0.754878) % 1) - 0.5) * 0.085, 0];
      var top = k === 0 || k === 7,
        b = top
          ? [0, -0.62, 0.2]
          : [
              [-0.19, -0.24],
              [0.19, -0.24],
              [-0.53, -0.08],
              [0.53, -0.08],
              [-0.76, 0.21],
              [0.76, 0.21]
            ][k - 1].concat(0.148);
      if (top) {
        n = n * 2 + (k ? 1 : 0);
        many *= 2;
      }
      var r = Math.sqrt((n + 0.5) / many) * b[2],
        a = n * 2.399963;
      return [b[0] + Math.cos(a) * r, b[1] + Math.sin(a) * r, 0, top];
    }
    for (var i = 0; i < N; i++)
      dots.push({
        s: [ball(i), sheet(i), mark(i)],
        dx: 0,
        dy: 0,
        o: (i * 0.37) % 1,
        size: 1 + ((i * 0.618034) % 1) * 1.15
      });
    var tones = [];
    for (var q = 0; q < 12; q++) {
      var k = q / 11;
      tones.push(
        k < 0.28
          ? [4, 150 + k * 40, 136 + k * 40]
          : k < 0.5
            ? [255, 176, 72]
            : [248 - 22 * ((k - 0.5) * 2), 124 - 52 * ((k - 0.5) * 2), 36 - 26 * ((k - 0.5) * 2)]
      );
    }
    function size() {
      w = c.clientWidth;
      h = c.clientHeight;
      d = Math.min(devicePixelRatio || 1, 2);
      c.width = w * d;
      c.height = h * d;
      R = Math.min(h * 0.37, w * 0.4, 206);
    }
    function ease(x) {
      x = clamp(x, 0, 1);
      return x * x * x * (x * (x * 6 - 15) + 10);
    }
    /* ball 5s, page 3s, ball 5s, mark 3s, with 1.4s between each */
    var plan = [
        [0, 5],
        [1, 3],
        [0, 5],
        [2, 3]
      ],
      round = plan.reduce(function (n, p) {
        return n + p[1] + 1.4;
      }, 0);
    function shape(t) {
      t %= round;
      for (var i = 0; i < plan.length; i++) {
        if (t < plan[i][1]) return [plan[i][0], plan[i][0], 0];
        t -= plan[i][1];
        if (t < 1.4) return [plan[i][0], plan[(i + 1) % plan.length][0], t / 1.4];
        t -= 1.4;
      }
      return [0, 0, 0];
    }
    function draw(now) {
      var t = (now - t0) / 1000,
        sh = still ? [0, 0, 0] : shape(t),
        cx = w / 2,
        cy = h / 2,
        a = t * 0.42,
        sway = Math.sin(t * 0.9) * 0.34,
        tilt = -0.38,
        pull = share(now - last, 96);
      last = now;
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      var bins = tones.map(function () {
        return [];
      });
      dots.forEach(function (p) {
        var k = ease(clamp(sh[2] * 1.5 - p.o * 0.5, 0, 1));
        function place(n) {
          var v = p.s[n],
            flat = n > 0,
            an = flat ? sway : a,
            ca = Math.cos(an),
            sa = Math.sin(an),
            x = v[0] * ca + v[2] * sa,
            z = v[2] * ca - v[0] * sa,
            y = v[1];
          if (flat) return [x, y, z];
          var ct = Math.cos(tilt),
            st = Math.sin(tilt);
          return [x, y * ct - z * st, z * ct + y * st];
        }
        var A = place(sh[0]),
          B = k ? place(sh[1]) : A,
          x = A[0] + (B[0] - A[0]) * k,
          y = A[1] + (B[1] - A[1]) * k,
          z = A[2] + (B[2] - A[2]) * k;
        var puff = 1 + Math.sin(k * Math.PI) * 0.35 * (p.o - 0.3) + Math.sin(t * 1.6 + p.o * 6.3) * 0.012,
          near = (1 / (1.9 - z * 0.55)) * 1.9;
        var X = cx + x * R * near * puff,
          Y = cy + y * R * near * puff,
          ax = X - pointer.x,
          ay = Y - pointer.y,
          far = ax * ax + ay * ay,
          tx = 0,
          ty = 0;
        if (far < 6400) {
          var f = Math.sqrt(far) || 1;
          tx = (ax / f) * (80 - f) * 0.5;
          ty = (ay / f) * (80 - f) * 0.5;
        }
        p.dx += (tx - p.dx) * pull;
        p.dy += (ty - p.dy) * pull;
        var tone =
          p.s[2][3] && (sh[0] === 2 || sh[1] === 2) && k > 0.5
            ? 0
            : clamp(Math.round((y * 0.5 + 0.5) * 8.5 + p.o * 3 - 0.4), 0, 11);
        bins[tone].push(X + p.dx, Y + p.dy, p.size * (1.05 + z * 0.55) * near, clamp(0.58 + z * 0.5, 0.1, 1));
      });
      /* the glass ball at the heart of it steps aside while the dots spell something */
      orb.style.setProperty(
        '--c',
        (1 - ease(sh[0] && sh[1] ? 1 : sh[0] ? 1 - sh[2] * 1.4 : sh[1] ? sh[2] * 1.4 : 0)).toFixed(3)
      );
      bins.forEach(function (b, n) {
        var tone = tones[n].map(Math.round).join(',');
        for (var i = 0; i < b.length; i += 4) {
          g.fillStyle = 'rgba(' + tone + ',' + b[i + 3].toFixed(2) + ')';
          g.beginPath();
          g.arc(b[i], b[i + 1], Math.max(0.5, b[i + 2]), 0, 6.3);
          g.fill();
        }
      });
      /* what flies from the ball to the action it takes */
      sparks = sparks.filter(function (s) {
        var k = (now - s.t) / s.ms;
        if (k < 0) return true;
        if (k >= 1) return false;
        var e = k * k * (3 - 2 * k),
          u = 1 - e,
          x = u * u * s.x0 + 2 * u * e * s.x1 + e * e * s.x2,
          y = u * u * s.y0 + 2 * u * e * s.y1 + e * e * s.y2;
        g.fillStyle = 'rgba(6,182,164,' + (Math.sin(k * Math.PI) * 0.9).toFixed(2) + ')';
        g.beginPath();
        g.arc(x, y, s.r, 0, 6.3);
        g.fill();
        return true;
      });
      if (!still && now - turn > 1500) {
        turn = now;
        reach(now);
      }
    }
    /* thirty pictures a second are plenty for a slow turn, and half the work for the visitor's machine */
    function frame(now) {
      if (now - last > 30) draw(now);
      if (on) requestAnimationFrame(frame);
      else running = false;
    }
    var order = [0, 10, 4, 15, 7, 12, 2, 17, 5, 9, 1, 14, 8, 11, 3, 16, 6, 13],
      at = 0;
    function reach(now) {
      var li = acts[order[at++ % order.length]];
      if (!li) return;
      var r = li.getBoundingClientRect(),
        o = c.getBoundingClientRect(),
        mid = r.left + r.width / 2 - o.left,
        side = mid < w / 2 ? 1 : -1,
        below = r.top - o.top > h * 0.9;
      var x2 = below ? mid : side > 0 ? r.right - o.left : r.left - o.left,
        y2 = r.top - o.top + (below ? 0 : r.height / 2),
        cx = w / 2,
        cy = h / 2;
      for (var i = 0; i < 18; i++) {
        var an = Math.atan2(y2 - cy, x2 - cx) + (Math.random() - 0.5) * 1.1;
        sparks.push({
          t: now + Math.random() * 260,
          ms: 620 + Math.random() * 260,
          x0: cx + Math.cos(an) * R * 0.96,
          y0: cy + Math.sin(an) * R * 0.96,
          x1: (cx + x2) / 2 + (Math.random() - 0.5) * 70,
          y1: (cy + y2) / 2 - 46 + (Math.random() - 0.5) * 70,
          x2: x2,
          y2: y2,
          r: 1.2 + Math.random() * 1.7
        });
      }
      setTimeout(function () {
        li.classList.add('hot');
        setTimeout(function () {
          li.classList.remove('hot');
        }, 2300);
      }, 760);
    }
    size();
    addEventListener('resize', function () {
      size();
      if (still) draw(t0);
    });
    if (still) {
      draw(t0);
      return;
    }
    root.addEventListener(
      'pointermove',
      function (e) {
        var r = c.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
      },
      { passive: true }
    );
    root.addEventListener('pointerleave', function () {
      pointer.x = pointer.y = -999;
    });
    watch(c, function (v) {
      on = v;
      if (v && !running) {
        running = true;
        requestAnimationFrame(frame);
      }
    });
  }

  /* ---- questions, one group at a time ---- */
  function tabs() {
    each('[data-tabs]', function (root) {
      var all = Array.prototype.slice.call(root.querySelectorAll('[role=tab]')),
        groups = root.querySelectorAll('[role=tabpanel]');
      function pick(n, focus) {
        all.forEach(function (t, i) {
          t.setAttribute('aria-selected', i === n);
          t.tabIndex = i === n ? 0 : -1;
          groups[i].hidden = i !== n;
        });
        if (focus) all[n].focus();
      }
      all.forEach(function (t, i) {
        t.addEventListener('click', function () {
          pick(i);
        });
        t.addEventListener('keydown', function (e) {
          var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (d) {
            e.preventDefault();
            pick((i + d + all.length) % all.length, true);
          }
        });
      });
      pick(0);
    });
  }

  /* ---- the name at the foot of the page, set in dots that make way for the pointer ---- */
  function wordmark() {
    var c = document.querySelector('[data-wordmark]');
    if (!c || !c.getContext) return;
    var g = c.getContext('2d'),
      dots = [],
      w = 0,
      h = 0,
      d = Math.min(devicePixelRatio || 1, 2),
      mouse = { x: -999, y: -999 },
      on = false,
      running = false,
      born = 0;
    function build() {
      w = c.clientWidth;
      h = c.clientHeight;
      if (!w || !h) return;
      c.width = w * d;
      c.height = h * d;
      var o = document.createElement('canvas'),
        q = o.getContext('2d', { willReadFrequently: true });
      o.width = w;
      o.height = h;
      var size = h * 1.02;
      q.font = '700 ' + size + 'px "Bricolage Grotesque",sans-serif';
      q.textBaseline = 'alphabetic';
      var wide = q.measureText('legisly').width;
      if (wide > w) {
        size *= w / wide;
        q.font = '700 ' + size + 'px "Bricolage Grotesque",sans-serif';
        wide = w;
      }
      q.fillText('legisly', (w - wide) / 2, h * 0.74);
      var px = q.getImageData(0, 0, w, h).data,
        gap = clamp(w / 190, 4.6, 7);
      dots = [];
      for (var y = gap / 2; y < h; y += gap)
        for (var x = gap / 2; x < w; x += gap)
          if (px[((y | 0) * w + (x | 0)) * 4 + 3] > 120)
            dots.push({ x: x, y: y, dx: 0, dy: 0, r: gap * 0.34, t: x / w });
    }
    function draw(t) {
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      var age = still ? 9 : (t - born) / 1000,
        busy = age < 2.2;
      dots.forEach(function (p) {
        var ax = p.x - mouse.x,
          ay = p.y - mouse.y,
          far = ax * ax + ay * ay,
          reach = 8100,
          tx = 0,
          ty = 0;
        if (far < reach) {
          var f = Math.sqrt(far) || 1,
            push = (1 - f / 90) * 26;
          tx = (ax / f) * push;
          ty = (ay / f) * push;
        }
        p.dx += (tx - p.dx) * 0.14;
        p.dy += (ty - p.dy) * 0.14;
        if (Math.abs(tx - p.dx) + Math.abs(ty - p.dy) > 0.08) busy = true;
        var k = clamp((age - p.t * 0.9) / 0.8, 0, 1);
        k = k * k * (3 - 2 * k);
        var warm = far < reach * 2 ? 1 - far / (reach * 2) : 0;
        g.fillStyle =
          'rgba(255,' +
          Math.round(190 - warm * 60 - p.t * 40) +
          ',' +
          Math.round(130 - warm * 60 - p.t * 50) +
          ',' +
          (k * (0.66 + warm * 0.34)).toFixed(2) +
          ')';
        g.beginPath();
        g.arc(p.x + p.dx, p.y + p.dy + (1 - k) * 22, p.r * (1 + warm * 0.5), 0, 6.3);
        g.fill();
      });
      if (busy && on && !still) requestAnimationFrame(draw);
      else running = false;
    }
    function go() {
      if (!running) {
        running = true;
        requestAnimationFrame(draw);
      }
    }
    function start() {
      build();
      watch(c, function (v) {
        on = v;
        if (v) {
          if (!born) born = performance.now();
          go();
        }
      });
      go();
    }
    if (document.fonts && document.fonts.load)
      document.fonts.load('700 80px "Bricolage Grotesque"').then(start, start);
    else start();
    if (still) {
      addEventListener('resize', function () {
        build();
        go();
      });
      return;
    }
    c.parentNode.addEventListener(
      'pointermove',
      function (e) {
        var r = c.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
        go();
      },
      { passive: true }
    );
    c.parentNode.addEventListener('pointerleave', function () {
      mouse.x = mouse.y = -999;
      go();
    });
    addEventListener('resize', function () {
      build();
      go();
    });
  }

  [
    scrolling,
    arrived,
    lean,
    live,
    avery,
    glow,
    plays,
    path,
    crew,
    reading,
    compare,
    spy,
    steps,
    rail,
    counts,
    vault,
    mind,
    tabs,
    wordmark
  ].forEach(function (f) {
    try {
      f();
    } catch (e) {
      if (window.console) console.error(e);
    }
  });
})();
