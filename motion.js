/* Motion for every page: the dot orb and dome (WebGL), the colliding grid behind page
   headers, scroll-driven scenes, headings that arrive a word at a time, and pointer light
   on cards. Loaded with `defer` after site.js. Nothing here carries content: if it fails,
   or the visitor asks for less motion, the pages read the same standing still. */
(function () {
  'use strict';

  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;

  var COLORS = {
    primary: [242, 100, 25], amber: [255, 179, 71], teal: [6, 182, 164], ink: [42, 29, 20], border: [240, 222, 201]
  };

  function all(selector, within) { return [].slice.call((within || document).querySelectorAll(selector)); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function ease(x) { return x * x * (3 - 2 * x); }

  /* ---- one clock for everything that draws ----
     A scene only runs while it is on or near the screen and the tab is in front. */
  var scenes = [], ticking = false, last = 0;
  var sight = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      scenes.forEach(function (scene) { if (scene.el === entry.target) scene.seen = entry.isIntersecting; });
    });
    wake();
  }, { rootMargin: '120px 0px' });

  function scene(el, frame) {
    var one = { el: el, frame: frame, seen: false };
    scenes.push(one);
    sight.observe(el);
    return one;
  }
  function wake() {
    if (ticking || document.hidden) return;
    ticking = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  function tick(now) {
    var dt = Math.min(.05, (now - last) / 1000), busy = false;
    last = now;
    scenes.forEach(function (one) {
      if (one.seen && one.frame(now / 1000, dt) !== false) busy = true;
    });
    if (busy && !document.hidden) requestAnimationFrame(tick);
    else ticking = false;
  }
  document.addEventListener('visibilitychange', wake);

  /* The canvas' own pixels, at most twice the layout's, redone when its box changes. */
  function fit(canvas, done) {
    var size = { w: 0, h: 0, dpr: 1 };
    new ResizeObserver(function () {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || (w === size.w && h === size.h)) return;
      size.w = w; size.h = h; size.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * size.dpr);
      canvas.height = Math.round(h * size.dpr);
      done();
    }).observe(canvas);
    return size;
  }

  /* Where the mouse is over an element, eased, with how strongly it counts (0 when away). */
  function follow(el) {
    var p = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 };
    if (fine) {
      addEventListener('pointermove', function (event) {
        var box = el.getBoundingClientRect();
        p.tx = event.clientX - box.left;
        p.ty = event.clientY - box.top;
        p.want = p.tx > -80 && p.ty > -80 && p.tx < box.width + 80 && p.ty < box.height + 80 ? 1 : 0;
      }, { passive: true });
      document.addEventListener('pointerleave', function () { p.want = 0; });
    }
    p.step = function (dt) {
      var k = 1 - Math.exp(-dt * 9);
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.on += (p.want - p.on) * k;
    };
    return p;
  }

  /* ---- scroll scenes ----
     data-scrub="a b": --p goes 0 to 1 while the element's top travels from a to b
     (fractions of the window's height). "pin": while a tall section passes a sticky child.
     "through": while the middle of the window travels down the element. */
  var progress = new WeakMap();
  function scrub(el) {
    var rule = el.dataset.scrub, range = rule.split(' ').map(Number), now = null;
    function goal() {
      var box = el.getBoundingClientRect(), vh = innerHeight;
      if (rule === 'pin') return clamp(-box.top / Math.max(1, box.height - vh), 0, 1);
      if (rule === 'through') return clamp((vh * .56 - box.top) / box.height, 0, 1);
      return clamp((range[0] * vh - box.top) / ((range[0] - range[1]) * vh), 0, 1);
    }
    function put(v) {
      progress.set(el, v);
      el.style.setProperty('--p', v.toFixed(4));
      el.dispatchEvent(new CustomEvent('legisly:scrub', { detail: v }));
    }
    if (still) { put(1); return; }
    scene(el, function (t, dt) {
      var to = goal();
      if (now === null) { now = to; put(now); return; }
      if (Math.abs(to - now) < .0004) { if (now !== to) { now = to; put(now); } return false; }
      now += (to - now) * (1 - Math.exp(-dt * 10));
      put(now);
    });
  }

  /* ---- dots ----
     One WebGL point cloud that can turn from one shape into another. "orb" gathers into a
     sphere as it loads. "dome" is scrubbed by its section: loose pages become the Capitol's
     dome, the same dotted dome as the logo. */
  var TAU = Math.PI * 2;

  function sphere(n) {
    var out = [], golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) {
      var far = i % 17 === 0 ? 1.07 + Math.random() * .26 : 1;
      var y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = golden * i;
      out.push([Math.cos(a) * r * far, y * far, Math.sin(a) * r * far, far > 1 ? (i % 34 ? 1 : 2) : 0]);
    }
    return out;
  }

  /* A shield with a check in it, as a sheet of dots that bulges toward the reader. */
  function shield(n) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), out = [], k = 10;
    c.width = c.height = 24 * k;
    x.scale(k, k);
    function inside(draw) { x.clearRect(0, 0, 24, 24); draw(); return x.getImageData(0, 0, 24 * k, 24 * k).data; }
    var body = new Path2D('M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z');
    var fill = inside(function () { x.fill(body); });
    var edge = inside(function () { x.lineWidth = .5; x.stroke(body); });
    var check = inside(function () { x.lineWidth = 1.5; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('m8.6 12 2.4 2.4 4.6-4.8')); });
    function put(px, py, lift, color) { var u = px / k / 12 - 1, v = 1 - py / k / 12; out.push([u * 1.12, v * 1.12, .3 * Math.cos(u * 1.6) * Math.cos(v * 1.2) + lift, color]); }
    for (var py = 0; py < 24 * k; py += 4) for (var px = (py / 4 % 2) * 2; px < 24 * k; px += 4) {
      var at = (py * 24 * k + px) * 4 + 3;
      if (check[at] > 90) { put(px, py, .12, 2); put(px + 2, py, .12, 2); } else if (edge[at] > 60) { put(px, py, 0, 0); put(px, py, -.14, 1); } else if (fill[at] > 120 && (px + py) % 8 === 0) put(px, py, 0, 1);
    }
    var base = out.length;
    for (var i = 0; out.length < n; i++) { var m = out[i % base]; out.push([m[0], m[1], m[2] - .02, m[3]]); }
    return out.slice(0, n);
  }

  function scatter(n, wide) {
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push([(Math.random() - .5) * wide, (Math.random() - .5) * 3.1, (Math.random() - .5) * 1.8, 0]);
    }
    return out;
  }

  /* The dome as a builder would list it, bottom to top: steps, colonnade, upper drum,
     ribs, lantern, finial. Each line of it is a row of dots. */
  function dome(n) {
    var out = [];
    function ring(y, r, count, color) {
      for (var i = 0; i < count; i++) { var a = i / count * TAU; out.push([Math.cos(a) * r, y, Math.sin(a) * r, color || 0]); }
    }
    function columns(y0, y1, r, count, dots, color) {
      for (var c = 0; c < count; c++) for (var d = 0; d < dots; d++) {
        var a = c / count * TAU; out.push([Math.cos(a) * r, y0 + (y1 - y0) * d / (dots - 1), Math.sin(a) * r, color || 0]);
      }
    }
    ring(-1.16, 1.02, 150); ring(-1.10, 1.02, 150); ring(-1.04, .95, 140);
    columns(-.98, -.50, .87, 28, 15); ring(-.98, .87, 130); ring(-.46, .90, 140); ring(-.41, .93, 140, 1);
    columns(-.35, -.06, .70, 24, 10); ring(-.36, .72, 110); ring(-.02, .73, 120); ring(.03, .75, 120, 1);
    for (var rib = 0; rib < 32; rib++) for (var s = 0; s < 24; s++) {
      var up = s / 23 * 1.33, a = rib / 32 * TAU, r = .67 * Math.cos(up);
      out.push([Math.cos(a) * r, .07 + .70 * Math.sin(up), Math.sin(a) * r, rib % 8 === 0 ? 1 : 0]);
    }
    [.3, .6, .9].forEach(function (u) { ring(.07 + .70 * Math.sin(u), .67 * Math.cos(u), 96); });
    ring(.77, .20, 44, 1); columns(.79, .98, .135, 10, 8); ring(1.0, .165, 40, 1);
    for (var k = 0; k < 10; k++) for (var q = 0; q < 8; q++) {
      var w = q / 7 * 1.5, b = k / 10 * TAU; out.push([Math.cos(b) * .13 * Math.cos(w), 1.02 + .14 * Math.sin(w), Math.sin(b) * .13 * Math.cos(w), 0]);
    }
    for (var g = 0; g < 70; g++) { var y = 1 - (g + .5) / 70 * 2, h = Math.sqrt(1 - y * y), f = 2.39996 * g; out.push([Math.cos(f) * h * .05, 1.24 + y * .05, Math.sin(f) * h * .05, 2]); }
    while (out.length < n) { var m = out[Math.floor(Math.random() * out.length)]; out.push([m[0] * 1.004, m[1] + (Math.random() - .5) * .012, m[2] * 1.004, m[3]]); }
    return out.slice(0, n);
  }

  var VERTEX = 'attribute vec4 aFrom,aTo,aSeed;uniform float uMix,uTime,uTurn,uTilt,uSize,uDpr,uLimb,uPage,uScale,uPush,uBreath,uLeft;' +
    'uniform vec2 uRes,uAt,uPtr;varying float vAlpha,vPage,vSpin;varying vec3 vColor;' +
    'uniform vec3 uC0,uC1,uC2;' +
    'void main(){' +
    'float lag=.55;float m=clamp(uMix*(1.+lag)-aSeed.w*lag,0.,1.);m=m*m*(3.-2.*m);' +
    'vec3 a=aFrom.xyz;a.y+=sin(uTime*.35+aSeed.x*6.28)*.06;a.x+=cos(uTime*.28+aSeed.y*6.28)*.06;' +
    'float ct=cos(uTurn),st=sin(uTurn);vec3 b=aTo.xyz;b*=1.+uBreath*sin(uTime*.9+aSeed.x*6.28);' +
    'b=vec3(b.x*ct+b.z*st,b.y,-b.x*st+b.z*ct);float cx=cos(uTilt),sx=sin(uTilt);b=vec3(b.x,b.y*cx-b.z*sx,b.y*sx+b.z*cx);' +
    'vec3 p=mix(a,b,m);float mid=sin(m*3.14159);p.x+=mid*.22*sin(aSeed.y*6.28+uTime*.4);p.y+=mid*.16*cos(aSeed.x*6.28);' +
    'float s=3.4/(3.4-p.z);vec2 q=p.xy*s;' +
    'vec2 d=q-uPtr;float l=length(d)+.0001;q+=d/l*uPush*.17*exp(-l*l*11.);' +
    'gl_Position=vec4((q*uScale+uAt)/uRes*2.-1.,0.,1.);' +
    'float page=uPage*(1.-m);gl_PointSize=uSize*uDpr*s*(.55+aSeed.y*.75)*(1.+page*(2.4+aSeed.x*3.2));' +
    'float depth=smoothstep(-1.05,.95,p.z);vAlpha=mix(.2,1.,depth)*mix(1.,smoothstep(.5,1.02,length(p.xy)),uLimb*m);' +
    'vAlpha*=mix(1.,(.5+.5*aSeed.z)*mix(uLeft,1.,smoothstep(-2.3,-.5,p.x)),page);' +
    'float c=aTo.w;vColor=c<.5?uC0:(c<1.5?uC1:uC2);vPage=page;vSpin=aSeed.x*6.28+uTime*(aSeed.y-.5)*.5;}';

  var FRAGMENT = 'precision mediump float;varying float vAlpha,vPage,vSpin;varying vec3 vColor;' +
    'void main(){vec2 p=gl_PointCoord-.5;float dotShape=smoothstep(.5,.36,length(p));' +
    'float c=cos(vSpin),s=sin(vSpin);vec2 r=vec2(p.x*c+p.y*s,-p.x*s+p.y*c);vec2 e=abs(r)-vec2(.24,.33);' +
    'float sheet=smoothstep(.03,-.01,max(e.x,e.y));float a=mix(dotShape,sheet*.62,smoothstep(.02,.3,vPage))*vAlpha;' +
    'gl_FragColor=vec4(vColor*a,a);}';

  function dots(canvas) {
    var kind = canvas.dataset.dots;
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;
    var shape = kind === 'dome' ? dome : kind === 'shield' ? shield : sphere;
    var small = innerWidth < 760, count = kind === 'dome' ? (small ? 3000 : 3800) : (small ? 1900 : 3600);

    function shader(type, source) { var s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; }
    var program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    function attribute(name, rows) {
      var data = new Float32Array(rows.length * 4);
      rows.forEach(function (row, i) { data.set(row, i * 4); });
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0);
    }
    attribute('aFrom', scatter(count, kind === 'dome' ? 5.6 : 4.4));
    attribute('aTo', shape(count));
    attribute('aSeed', Array.apply(null, Array(count)).map(function () { return [Math.random(), Math.random(), Math.random(), Math.random()]; }));

    var at = {};
    function set(name, a, b, c) {
      var where = at[name] || (at[name] = gl.getUniformLocation(program, name));
      if (c !== undefined) gl.uniform3f(where, a, b, c); else if (b !== undefined) gl.uniform2f(where, a, b); else gl.uniform1f(where, a);
    }
    [['uC0', 'primary'], ['uC1', 'amber'], ['uC2', 'teal']].forEach(function (pair) {
      var c = COLORS[pair[1]]; set(pair[0], c[0] / 255, c[1] / 255, c[2] / 255);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    var section = canvas.closest('[data-scrub]'), pointer = follow(canvas), born = null, turn = 0;
    var size = fit(canvas, function () { gl.viewport(0, 0, canvas.width, canvas.height); if (still) draw(0, 0); });

    function draw(t, dt) {
      if (!size.w) return;
      if (born === null) born = t;
      var mix, scale, x, y;
      if (kind === 'dome') {
        mix = still ? 1 : ease(clamp(((progress.get(section) || 0) - .04) / .66, 0, 1));
        var stacked = size.w < 921;
        scale = Math.min(size.h * (stacked ? .132 : .3), size.w * (stacked ? .34 : .2));
        x = size.w * (stacked ? .5 : .74); y = size.h * (stacked ? .735 : .47);
      } else {
        mix = still ? 1 : 1 - Math.pow(1 - clamp((t - born) / 2.6, 0, 1), 3);
        scale = Math.min(size.w, size.h) * .37; x = size.w / 2; y = size.h / 2;
      }
      if (kind === 'shield') turn = still ? 0 : Math.sin((t - born) * .5) * .38 + (size.w ? (pointer.x / size.w - .5) * .5 * pointer.on : 0);
      else turn += dt * (kind === 'dome' ? .16 : .13);
      pointer.step(dt);
      set('uMix', mix); set('uTime', still ? 0 : t % 1000); set('uTurn', turn); set('uTilt', kind === 'dome' ? .1 : kind === 'shield' ? 0 : -.32);
      set('uSize', kind === 'dome' ? (small ? 2.7 : 3.3) : (small ? 2.6 : 3.5)); set('uDpr', size.dpr);
      set('uLimb', kind === 'orb' ? .93 : 0); set('uPage', kind === 'dome' ? 1 : 0);
      set('uBreath', kind === 'dome' ? .003 : .012); set('uLeft', size.w < 921 ? 1 : .22);
      set('uScale', scale); set('uRes', size.w, size.h); set('uAt', x, y);
      set('uPtr', (pointer.x - x) / scale, (size.h - pointer.y - y) / scale); set('uPush', pointer.on);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    }
    if (!still) scene(canvas, draw);
  }

  /* ---- grid ----
     The squares behind page headers. Sparks run along the lines; when two meet they burst
     and light the squares around them. The square under the pointer lights too. */
  function grid(host) {
    var canvas = document.createElement('canvas');
    canvas.className = 'grid-fx';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d'), CELL = innerWidth < 760 ? 44 : 60, cols = 0, rows = 0, heat = {}, runners = [], bits = [];
    var tints = [COLORS.primary, COLORS.teal, COLORS.amber];
    var size = fit(canvas, function () {
      cols = Math.ceil(size.w / CELL) + 1; rows = Math.ceil(size.h / CELL) + 1;
      heat = {};
      runners = [];
      for (var i = 0; i < clamp(Math.round(size.w / 170), 4, 9); i++) runners.push(spawn(i));
      if (still) draw(0, 0);
    });
    var pointer = follow(canvas);

    function spawn(i) {
      var side = Math.random() < .5;
      return { x: side ? 0 : Math.floor(Math.random() * cols), y: side ? Math.floor(Math.random() * rows) : 0, dx: side ? 1 : 0, dy: side ? 0 : 1, done: 0, tint: tints[i % 3], speed: 2.1 + Math.random() * 1.6, trail: [] };
    }
    function warm(c, r, amount, tint) {
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      var key = c + ',' + r, was = heat[key];
      if (!was || was.v < amount) heat[key] = { c: c, r: r, v: amount, tint: tint };
    }
    function burst(x, y, tint) {
      for (var c = -2; c < 2; c++) for (var r = -2; r < 2; r++) warm(Math.round(x) + c, Math.round(y) + r, Math.hypot(c + .5, r + .5) < 1 ? 1 : .45, tint);
      for (var i = 0; i < 12; i++) { var a = Math.random() * TAU, v = 30 + Math.random() * 90; bits.push({ x: x * CELL, y: y * CELL, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, tint: tint }); }
    }
    /* At a crossing, mostly keep going; otherwise turn toward the nearest other spark. */
    function steer(one) {
      if (Math.random() < .45) return;
      var near = null, best = 1e9;
      runners.forEach(function (o) { if (o !== one) { var d = Math.abs(o.x - one.x) + Math.abs(o.y - one.y); if (d < best) { best = d; near = o; } } });
      if (!near) return;
      var ax = near.x - one.x, ay = near.y - one.y, dx = 0, dy = 0;
      if (Math.abs(ax) > Math.abs(ay)) dx = Math.sign(ax); else dy = Math.sign(ay);
      if ((dx || dy) && !(dx === -one.dx && dy === -one.dy)) { one.dx = dx; one.dy = dy; }
    }
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

    function draw(t, dt) {
      if (!size.w) return;
      pointer.step(dt);
      ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      if (pointer.on > .3) {
        var pc = Math.floor(pointer.tx / CELL), pr = Math.floor(pointer.ty / CELL);
        warm(pc, pr, .8, COLORS.primary);
      }
      Object.keys(heat).forEach(function (key) {
        var h = heat[key];
        h.v -= dt * .85;
        if (h.v <= 0) { delete heat[key]; return; }
        ctx.fillStyle = rgba(h.tint, h.v * .2);
        ctx.fillRect(h.c * CELL + 1, h.r * CELL + 1, CELL - 1, CELL - 1);
      });
      ctx.strokeStyle = rgba(COLORS.border, .95);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var c = 0; c <= cols; c++) { ctx.moveTo(c * CELL + .5, 0); ctx.lineTo(c * CELL + .5, size.h); }
      for (var r = 0; r <= rows; r++) { ctx.moveTo(0, r * CELL + .5); ctx.lineTo(size.w, r * CELL + .5); }
      ctx.stroke();
      if (still) return;

      runners.forEach(function (one, i) {
        one.done += dt * one.speed;
        while (one.done >= 1) {
          one.done -= 1; one.x += one.dx; one.y += one.dy;
          if (one.x < -1 || one.y < -1 || one.x > cols || one.y > rows) { runners[i] = spawn(i); return; }
          steer(one);
        }
        var x = (one.x + one.dx * one.done), y = (one.y + one.dy * one.done);
        one.at = [x, y];
        one.trail.unshift([x, y]);
        if (one.trail.length > 26) one.trail.pop();
        for (var k = 1; k < one.trail.length; k++) {
          ctx.strokeStyle = rgba(one.tint, (1 - k / one.trail.length) * .75);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(one.trail[k - 1][0] * CELL, one.trail[k - 1][1] * CELL); ctx.lineTo(one.trail[k][0] * CELL, one.trail[k][1] * CELL); ctx.stroke();
        }
        ctx.fillStyle = rgba(one.tint, 1);
        ctx.beginPath(); ctx.arc(x * CELL, y * CELL, 3.2, 0, TAU); ctx.fill();
      });
      for (var a = 0; a < runners.length; a++) for (var b = a + 1; b < runners.length; b++) {
        var p = runners[a].at, q = runners[b].at;
        if (p && q && Math.hypot(p[0] - q[0], p[1] - q[1]) < .16) { burst(p[0], p[1], runners[a].tint); runners[a] = spawn(a); runners[b] = spawn(b); }
      }
      bits = bits.filter(function (bit) {
        bit.life -= dt * 1.5; bit.x += bit.vx * dt; bit.y += bit.vy * dt; bit.vx *= .96; bit.vy *= .96;
        if (bit.life <= 0) return false;
        ctx.fillStyle = rgba(bit.tint, bit.life);
        ctx.beginPath(); ctx.arc(bit.x, bit.y, 2.4 * bit.life + .4, 0, TAU); ctx.fill();
        return true;
      });
    }
    if (!still) scene(canvas, draw);
  }

  /* ---- headings a word at a time ---- */
  function words(el) {
    var n = 0;
    (function split(node) {
      [].slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) { split(child); return; }
        if (child.nodeType !== 3 || !child.textContent.trim()) return;
        var parts = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { parts.appendChild(document.createTextNode(' ')); return; }
          var word = document.createElement('span');
          word.className = 'w';
          word.style.setProperty('--i', n++);
          word.textContent = part;
          parts.appendChild(word);
        });
        node.replaceChild(parts, child);
      });
    })(el);
  }
  function once(els, name, margin) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add(name);
        io.unobserve(entry.target);
      });
    }, { rootMargin: margin || '0px 0px -7% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* Copy that inks in as a pinned section is scrolled: each word takes its turn. */
  function inked(section) {
    var els = all('[data-ink]', section);
    els.forEach(words);
    /* a paragraph this large would visibly re-wrap when its font lands, so it waits for it,
       a second at most */
    var font = "700 40px 'Bricolage Grotesque'";
    if (document.fonts && !document.fonts.check(font)) {
      var show = function () { section.style.visibility = ''; };
      section.style.visibility = 'hidden';
      document.fonts.load(font).then(show, show);
      setTimeout(show, 1000);
    }
    var list = all('.w', section);
    section.addEventListener('legisly:scrub', function (event) {
      var upto = clamp(event.detail / .8, 0, 1) * (list.length + 6);
      list.forEach(function (word, i) { word.style.setProperty('--ink', clamp((upto - i) / 6, 0, 1).toFixed(2)); });
      section.classList.toggle('read', event.detail > .56);
    });
  }

  /* ---- lines from each source into the mark ---- */
  function beams(box) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'beams');
    svg.setAttribute('aria-hidden', 'true');
    box.insertBefore(svg, box.firstChild);
    var hub = box.querySelector('[data-hub]'), from = all('[data-beam]', box);
    new ResizeObserver(function () {
      var b = box.getBoundingClientRect(), h = hub.getBoundingClientRect(), hx = h.left + h.width / 2 - b.left, hy = h.top - b.top + 4;
      svg.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
      svg.innerHTML = from.map(function (el, i) {
        var r = el.getBoundingClientRect(), x = r.left + r.width / 2 - b.left, y = r.bottom - b.top, mid = y + (hy - y) * .55;
        var d = 'M' + x + ' ' + y + 'C' + x + ' ' + mid + ' ' + hx + ' ' + mid + ' ' + hx + ' ' + hy;
        return '<path class="line" d="' + d + '"/><path class="beam" pathLength="1" style="--n:' + i + '" d="' + d + '"/>';
      }).join('');
    }).observe(box);
  }

  /* ---- pointer light on cards, and the pull of the main buttons ---- */
  function light() {
    var CARDS = '.feat,.fcard,.scard,.icard,.prac,.vcard,.tcard,.stat-card,.hcard,.ty-step,.post,.feature,.fact,.tier,.role';
    var target = null, x = 0, y = 0, queued = false;
    document.addEventListener('pointermove', function (event) {
      target = event.target.closest && event.target.closest(CARDS);
      if (!target) return;
      x = event.clientX; y = event.clientY;
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        if (!target) return;
        var box = target.getBoundingClientRect();
        target.style.setProperty('--mx', x - box.left + 'px');
        target.style.setProperty('--my', y - box.top + 'px');
      });
    }, { passive: true });
  }
  function magnets() {
    all('.btn.primary,.nav-cta').forEach(function (button) {
      button.addEventListener('pointermove', function (event) {
        var box = button.getBoundingClientRect();
        button.style.transform = 'translate(' + (event.clientX - box.left - box.width / 2) * .12 + 'px,' + (event.clientY - box.top - box.height / 2) * .22 + 'px)';
      });
      button.addEventListener('pointerleave', function () { button.style.transform = ''; });
      button.addEventListener('pointerdown', function () { button.style.transform = ''; });
    });
  }

  /* ---- a thumb that slides under the chosen button of a group ---- */
  function slider(group) {
    var thumb = document.createElement('span');
    thumb.className = 'thumb';
    thumb.setAttribute('aria-hidden', 'true');
    group.insertBefore(thumb, group.firstChild);
    group.classList.add('slides');
    function place() {
      var on = group.querySelector('[aria-pressed="true"],.active,.on');
      if (!on) { thumb.style.opacity = 0; return; }
      thumb.style.cssText = 'opacity:1;width:' + on.offsetWidth + 'px;height:' + on.offsetHeight + 'px;transform:translate(' + on.offsetLeft + 'px,' + on.offsetTop + 'px)';
    }
    new MutationObserver(place).observe(group, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'class'] });
    new ResizeObserver(place).observe(group);
    if (document.fonts) document.fonts.ready.then(place);
    place();
  }

  /* Numbers that change (a plan's price) drop in. */
  function ticker(el) {
    var was = el.textContent;
    new MutationObserver(function () {
      if (el.textContent === was) return;
      was = el.textContent;
      el.classList.remove('tick');
      void el.offsetWidth;
      el.classList.add('tick');
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  /* Marks the jump link of the part being read. */
  function spy(nav) {
    var links = all('a[href^="#"]', nav), parts = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    function mark() {
      var at = 0;
      parts.forEach(function (part, i) { if (part && part.getBoundingClientRect().top < innerHeight * .4) at = i; });
      if (links[at].classList.contains('active')) return;
      links.forEach(function (a, i) { a.classList.toggle('active', i === at); });
      /* on a phone the row scrolls sideways: keep the marked link in view */
      nav.scrollTo({ left: links[at].offsetLeft - (nav.clientWidth - links[at].offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    }
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  function scrolled() { root.classList.toggle('scrolled', scrollY > 24); }
  addEventListener('scroll', function () { scrolled(); wake(); }, { passive: true });
  addEventListener('resize', wake);
  scrolled();

  all('[data-scrub]').forEach(scrub);
  all('[data-dots]').forEach(dots);
  all('.page-head,[data-grid]').forEach(grid);
  all('[data-beams]').forEach(beams);
  all('[data-slider]').forEach(slider);
  all('[data-spy]').forEach(spy);
  all('.price > span:first-child').forEach(ticker);
  once(all('[data-play]'), 'play');
  if (!still) {
    all('[data-ink-scene]').forEach(inked);
    var heads = all('.big,[data-words]').filter(function (el) { return !el.closest('[data-ink-scene]'); });
    heads.forEach(words);
    once(heads, 'words-in');
  }
  if (fine && !still) { light(); magnets(); }
})();
