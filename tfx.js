/* =====================================================================
   TFX: visual effects for the public portfolio (tanyamall.is-a.dev)
   - Hero: 3D data analyst working at her desk (chair, computer with a
     live dashboard). She glances at the visitor when the mouse moves.
   - A small themed 3D model beside every section heading
   - Headings that rise word by word on scroll
   - Circle cursor + magnetic buttons (mouse devices only)
   One WebGL renderer draws every scene (light on phones and laptops).
   Runs only on the public site (never inside Studio) and respects
   "reduce motion". The site works exactly as before if this file fails.
   ===================================================================== */
(function () {
  'use strict';
  if (window.TFX) return;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

  /* ---------------- styles ---------------- */
  var css = [
    /* word-by-word headings */
    '.site .tfx-split .sw{display:inline-block;overflow:hidden;vertical-align:top;padding:0 .02em .12em;margin:0 -.02em -.12em}',
    '.site .tfx-split .sw>i{display:inline-block;font-style:normal;will-change:transform}',
    '.site.anim .tfx-split .sw>i{transform:translateY(108%) rotate(4deg);transition:transform .95s cubic-bezier(.19,1,.22,1);transition-delay:calc(var(--i) * 60ms + 80ms)}',
    '.site.anim .reveal.in .tfx-split .sw>i,.site.anim .tfx-split.reveal.in .sw>i{transform:none}',
    '.site em.tfx-em{background:none;color:inherit;-webkit-text-fill-color:currentColor}',
    '.site em.tfx-em .sw>i{background:linear-gradient(100deg,var(--primary),var(--accent));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}',
    /* hero stage: the 3D scene on top, the stat chips in a row underneath (never on the model) */
    '.hero-grid.tfx-grid{grid-template-columns:1fr 1.05fr}',
    '.hero-vis.tfx-on{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:10px;padding:0}',
    '.hero-vis.tfx-on>:not(.tfx-stage):not(.float-chip):not(.tfx-dock){display:none}',
    '.tfx-stage{position:relative;flex:0 0 100%;height:470px;opacity:0;transition:opacity 1s ease}',
    '.tfx-stage canvas,.tfx-mini canvas{display:block;width:100%;height:100%}',
    '.hero-vis.tfx-ready .tfx-stage{opacity:1}',
    '.hero-vis.tfx-on .float-chip{position:static;animation:none;padding:8px 14px}',
    '.hero-vis.tfx-on .float-chip strong{font-size:17px}',
    /* 3D view controls */
    '.tfx-stage{touch-action:pan-y;cursor:grab}.tfx-stage:active{cursor:grabbing}',
    '.tfx-dock{flex:0 0 100%;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:-6px 0 6px}',
    '.tfx-seg{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;border:1px solid var(--border);background:color-mix(in srgb,var(--surface) 85%,transparent)}',
    '.tfx-seg button{border:0;background:none;color:var(--muted);font:600 12.5px/1 var(--fb,Inter),sans-serif;padding:8px 12px;border-radius:999px;transition:background .2s,color .2s;white-space:nowrap}',
    '.tfx-seg button:hover{color:var(--text);background:var(--soft)}',
    '.tfx-seg button[aria-pressed="true"]{color:#fff;background:linear-gradient(135deg,var(--primary),color-mix(in srgb,var(--primary) 55%,var(--accent)))}',
    '.tfx-seg button[data-z]{width:32px;padding:7px 0;font-size:16px}',
    '.tfx-hd{font:700 11px/1 var(--fb,Inter),sans-serif;letter-spacing:.06em;padding:6px 9px;margin-left:2px;border-radius:999px;color:var(--muted);border:1px solid var(--border)}',
    '.tfx-hd.on{color:var(--accent);border-color:color-mix(in srgb,var(--accent) 60%,transparent)}',
    '.tfx-hint{flex:0 0 100%;margin:0;text-align:center;font-size:12px;color:var(--muted)}',
    /* section models */
    '.sec-head.tfx-has{display:flex;align-items:center;gap:28px;max-width:none}',
    '.sec-head.tfx-has>.tfx-ht{flex:1 1 auto;min-width:0;max-width:720px}',
    '.tfx-mini{flex:none;order:2;width:230px;height:165px;margin-left:auto;opacity:0;transition:opacity .9s ease}',
    '.tfx-mini.on{opacity:1}',
    '.sec-head.center.tfx-has{flex-direction:column;gap:4px}',
    '.sec-head.center.tfx-has>.tfx-ht{margin:0 auto}',
    '.sec-head.center.tfx-has .tfx-mini{order:-1;margin:0 auto}',
    '@container site (max-width:960px){.hero-grid.tfx-grid{grid-template-columns:1fr}}',
    '@container site (max-width:760px){.tfx-stage{height:350px}.sec-head.tfx-has{flex-direction:column;align-items:flex-start;gap:2px}',
    '.tfx-mini{order:-1;width:170px;height:120px;margin:0 0 0 -14px}.sec-head.center.tfx-has{align-items:center}.sec-head.center.tfx-has .tfx-mini{margin:0 auto}}',
    /* cursor */
    '.tfx-cur,.tfx-ring{position:fixed;left:0;top:0;pointer-events:none;z-index:9998;border-radius:50%;opacity:0;transition:opacity .3s}',
    '.tfx-cur{width:6px;height:6px;margin:-3px 0 0 -3px;background:var(--tfx-p,#7c5cff)}',
    '.tfx-ring{width:38px;height:38px;margin:-19px 0 0 -19px;border:1.5px solid color-mix(in srgb,var(--tfx-p,#7c5cff) 70%,transparent);',
    'transition:opacity .3s,width .3s,height .3s,margin .3s,background .3s,border-color .3s}',
    '.tfx-ring.big{width:64px;height:64px;margin:-32px 0 0 -32px;background:color-mix(in srgb,var(--tfx-p,#7c5cff) 14%,transparent);border-color:var(--tfx-a,#22d3ee)}',
    'body.tfx-mouse .tfx-cur,body.tfx-mouse .tfx-ring{opacity:1}',
    'body.tfx-mouse.tfx-out .tfx-cur,body.tfx-mouse.tfx-out .tfx-ring{opacity:0}',
    '.site .btn.tfx-mag{transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .2s,background .2s}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'tfx-css';
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------------- helpers ---------------- */
  function siteOf(root) {
    var s = root && (root.classList && root.classList.contains('site') ? root : root.querySelector && root.querySelector('.site'));
    return s && !s.classList.contains('is-admin') ? s : null;
  }
  function cssVar(el, name, fallback) {
    var v = getComputedStyle(el).getPropertyValue(name).trim();
    return v || fallback;
  }

  /* ---------------- word-by-word headings ---------------- */
  function splitEl(el) {
    if (el.dataset.tfxSplit) return;
    el.dataset.tfxSplit = '1';
    el.classList.add('tfx-split');
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var parts = c.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'), i = document.createElement('i');
            w.className = 'sw';
            i.textContent = p;
            i.style.setProperty('--i', n++);
            w.appendChild(i);
            frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && !/^(BR|SVG|IMG)$/i.test(c.tagName)) {
          if (c.tagName === 'EM') c.classList.add('tfx-em');
          walk(c);
        }
      });
    })(el);
  }
  function splitHeadings(site) {
    if (!site.classList.contains('anim') || reduce) return;
    site.querySelectorAll('.sec-hero .hero-copy h1, .sec-head h2, .pp-hero h1').forEach(splitEl);
  }

  /* ---------------- cursor + magnetic buttons ---------------- */
  var cursor = null;
  function initCursor() {
    if (cursor || !finePointer || reduce) return;
    var dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'tfx-cur'; ring.className = 'tfx-ring';
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx = -100, my = -100, rx = -100, ry = -100, run = false;
    function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.2) requestAnimationFrame(loop); else run = false;
    }
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      document.body.classList.add('tfx-mouse');
      document.body.classList.remove('tfx-out');
      mx = e.clientX; my = e.clientY;
      if (!run) { run = true; requestAnimationFrame(loop); }
      var t = e.target.closest && e.target.closest('a,button,[role="button"],[data-go],[data-open-project],input,textarea,select,.pcard');
      ring.classList.toggle('big', !!t);
      var b = e.target.closest && e.target.closest('.site:not(.is-admin) .btn');
      if (b) {
        var r = b.getBoundingClientRect();
        b.classList.add('tfx-mag');
        b.style.transform = 'translate(' + ((mx - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((my - r.top - r.height / 2) * 0.28).toFixed(1) + 'px)';
      }
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      if (!e.relatedTarget) document.body.classList.add('tfx-out');
      var b = e.target.closest && e.target.closest('.btn.tfx-mag');
      if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) b.style.transform = '';
    }, { passive: true });
    cursor = { dot: dot, ring: ring };
  }
  function themeCursor(site) {
    document.documentElement.style.setProperty('--tfx-p', cssVar(site, '--primary', '#7c5cff'));
    document.documentElement.style.setProperty('--tfx-a', cssVar(site, '--accent', '#22d3ee'));
  }

  /* =====================================================================
     3D ENGINE: one renderer, many small "views" (each a 2D canvas on the page)
     ===================================================================== */
  function webgl() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }

  function createEngine(THREE) {
    var mobile = innerWidth < 768;
    var DPR = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    var glW = 0, glH = 0;
    var views = [];
    var mouse = { x: 0, y: 0, moved: -10 };
    var clock = new THREE.Clock();
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; mouse.moved = clock.getElapsedTime();
    }, { passive: true });

    /* shared materials (theme colours are applied to these) */
    function std(color, rough, extra) {
      var o = { color: color, roughness: rough == null ? 0.6 : rough, metalness: 0 };
      for (var k in extra) o[k] = extra[k];
      return new THREE.MeshStandardMaterial(o);
    }
    var MAT = {
      skin: std(0xd59a78, 0.55), hair: std(0x21140f, 0.45), blazer: std(0x1d1b45, 0.75), pants: std(0x1a1d2e, 0.8),
      shirt: std(0xf2f4fb, 0.7), white: std(0xffffff, 0.25), iris: std(0x3a2216, 0.3), dark: std(0x120a08, 0.4),
      lip: std(0xb4546a, 0.4), gold: std(0xf0c75e, 0.35, { metalness: 0.35, emissive: 0x3a2a00 }), metal: std(0xa3abbf, 0.4, { metalness: 0.4 }),
      black: std(0x15171f, 0.5), wood: std(0xb98a5e, 0.55), chair: std(0x23263a, 0.6), seat: std(0x2d2a5e, 0.7),
      plastic: std(0xdfe3ee, 0.45), green: std(0x3fa463, 0.6), pot: std(0xe9e4dc, 0.6), paper: std(0xf6f7fb, 0.8),
      glowP: new THREE.MeshStandardMaterial({ color: 0x7c5cff, emissive: 0x7c5cff, emissiveIntensity: 1.2, roughness: 0.3 }),
      glowA: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1.1, roughness: 0.3 }),
      glowPink: new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xf472b6, emissiveIntensity: 1.0, roughness: 0.3 }),
      glowY: new THREE.MeshStandardMaterial({ color: 0xf2c811, emissive: 0xf2c811, emissiveIntensity: 0.8, roughness: 0.3 }),
      glowG: new THREE.MeshStandardMaterial({ color: 0x21a366, emissive: 0x21a366, emissiveIntensity: 0.8, roughness: 0.3 }),
      glowB: new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.9, roughness: 0.3 }),
      glass: new THREE.MeshStandardMaterial({ color: 0xcfd8ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false }),
      panel: new THREE.MeshBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }),
      edge: new THREE.LineBasicMaterial({ color: 0x9d8bff, transparent: true, opacity: 0.6 })
    };
    var lightsP = [], lightsA = [];
    function setTheme(p, a) {
      try {
        var P = new THREE.Color(p), A = new THREE.Color(a), dk = new THREE.Color(0x0b0b22);
        MAT.glowP.color.copy(P); MAT.glowP.emissive.copy(P);
        MAT.glowA.color.copy(A); MAT.glowA.emissive.copy(A);
        MAT.panel.color.copy(P); MAT.edge.color.copy(P).lerp(new THREE.Color(0xffffff), 0.3);
        MAT.blazer.color.copy(P).lerp(dk, 0.8); MAT.seat.color.copy(P).lerp(dk, 0.7);
        lightsP.forEach(function (l) { l.color.copy(P); });
        lightsA.forEach(function (l) { l.color.copy(A); });
        views.forEach(function (v) { if (v.theme) v.theme(P, A); });
      } catch (e) { /* unknown colour format: keep defaults */ }
    }
    function lights(scene, strength) {
      var s = strength || 1;
      scene.add(new THREE.HemisphereLight(0xe4e8ff, 0x1b1236, 0.95));
      var key = new THREE.DirectionalLight(0xfff1e6, 2.3 * s); key.position.set(2.5, 4, 4.5); scene.add(key);
      var fill = new THREE.DirectionalLight(0xbfd0ff, 0.6); fill.position.set(-3, 1.5, 3); scene.add(fill);
      var rp = new THREE.DirectionalLight(0x7c5cff, 2.6 * s); rp.position.set(-3.5, 2.6, -2.5); scene.add(rp); lightsP.push(rp);
      var ra = new THREE.DirectionalLight(0x22d3ee, 2.2 * s); ra.position.set(3.5, 1.8, -2.5); scene.add(ra); lightsA.push(ra);
    }
    function mesh(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); return m; }
    var UP = new THREE.Vector3(0, 1, 0);
    function limb(a, b, r, mat) {
      var A = new THREE.Vector3().fromArray(a), B = new THREE.Vector3().fromArray(b), d = B.clone().sub(A), len = d.length();
      var m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14), mat);
      m.position.copy(A).add(B).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(UP, d.normalize());
      return m;
    }
    function panel(w, h) {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), MAT.panel));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), MAT.edge));
      return g;
    }
    // fit a camera (looking from `dir`) around an object's bounding box
    function fit(camera, obj, aspect, dir, pad, extra) {
      var box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      var t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      var w = Math.hypot(size.x, size.z * 0.6), h = size.y;
      var dist = Math.max(h / 2 / t, w / 2 / (t * aspect)) * (pad || 1.12) + Math.max(size.x, size.z) * (extra == null ? 0.35 : extra);
      camera.aspect = aspect;
      camera.position.copy(c).add(dir.clone().normalize().multiplyScalar(dist));
      camera.lookAt(c);
      camera.updateProjectionMatrix();
      return c;
    }

    /* ---- the render loop: draw each visible view into its own canvas ---- */
    var running = false;
    function frame() {
      var live = views.filter(function (v) { return v.el.isConnected; });
      views = live;
      var t = clock.getElapsedTime(), any = false;
      for (var i = 0; i < live.length; i++) {
        var v = live[i];
        if (!v.visible) continue;
        any = true;
        var cw = v.el.clientWidth, ch = v.el.clientHeight;
        if (!cw || !ch) continue;
        var q = Math.min(3, DPR * (v.boost || 1)), w = Math.round(cw * q), h = Math.round(ch * q);
        if (v.cv.width !== w || v.cv.height !== h) { v.cv.width = w; v.cv.height = h; v.fit(cw / ch); }
        if (w > glW || h > glH) { glW = Math.max(glW, w); glH = Math.max(glH, h); renderer.setSize(glW, glH, false); }
        v.tick(t, mouse);
        renderer.setScissorTest(true);
        renderer.setViewport(0, 0, w, h);
        renderer.setScissor(0, 0, w, h);
        renderer.clear();
        renderer.render(v.scene, v.camera);
        v.ctx.clearRect(0, 0, w, h);
        v.ctx.drawImage(renderer.domElement, 0, glH - h, w, h, 0, 0, w, h);
        if (!v.shown) { v.shown = true; v.onShow && v.onShow(); }
      }
      if (any && !document.hidden) requestAnimationFrame(frame); else running = false;
    }
    function kick() { if (!running && !document.hidden) { running = true; requestAnimationFrame(frame); } }
    document.addEventListener('visibilitychange', kick);
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
      es.forEach(function (en) { var v = en.target.__tfx; if (v) v.visible = en.isIntersecting; });
      kick();
    }, { rootMargin: '120px' }) : null;

    function addView(el, v) {
      var cv = document.createElement('canvas');
      el.appendChild(cv);
      v.el = el; v.cv = cv; v.ctx = cv.getContext('2d'); v.visible = !io;
      el.__tfx = v;
      views.push(v);
      if (io) io.observe(el);
      kick();
      return v;
    }

    return { THREE: THREE, MAT: MAT, lights: lights, mesh: mesh, limb: limb, panel: panel, fit: fit, addView: addView, setTheme: setTheme, mobile: mobile };
  }

  /* =====================================================================
     HERO: data analyst at her desk
     ===================================================================== */
  function buildHead(E) {
    var THREE = E.THREE, M = E.MAT, mesh = E.mesh;
    var head = new THREE.Group();
    var face = mesh(new THREE.SphereGeometry(0.36, 48, 36), M.skin, 0, 0.3, 0); face.scale.set(0.86, 1.1, 0.94); head.add(face);
    [-1, 1].forEach(function (s) {
      var ear = mesh(new THREE.SphereGeometry(0.065, 16, 12), M.skin, s * 0.31, 0.28, -0.01); ear.scale.set(0.5, 1, 0.75); head.add(ear);
      head.add(mesh(new THREE.SphereGeometry(0.024, 10, 8), M.gold, s * 0.315, 0.2, 0));
    });
    var cap = mesh(new THREE.SphereGeometry(0.385, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.56), M.hair, 0, 0.34, -0.015);
    cap.scale.set(0.93, 1.13, 0.99); cap.rotation.x = -0.32; head.add(cap);
    var back = mesh(new THREE.SphereGeometry(0.4, 32, 24), M.hair, 0, 0.27, -0.08); back.scale.set(0.98, 1.12, 0.85); head.add(back);
    [-1, 1].forEach(function (s) {
      var lock = mesh(new THREE.CapsuleGeometry(0.075, 0.55, 6, 12), M.hair, s * 0.3, 0.02, 0.06);
      lock.rotation.set(0.12, 0, s * -0.12); lock.scale.set(1.2, 1, 0.8); head.add(lock);
    });
    var eyes = new THREE.Group(); eyes.position.set(0, 0.32, 0); head.add(eyes);
    var irises = [];
    [-1, 1].forEach(function (s) {
      var g = new THREE.Group(); g.position.set(s * 0.115, 0, 0.29); eyes.add(g);
      var w = mesh(new THREE.SphereGeometry(0.052, 20, 14), M.white); w.scale.set(1.15, 0.78, 0.5); g.add(w);
      var ir = new THREE.Group(); g.add(ir); irises.push(ir);
      ir.add(mesh(new THREE.SphereGeometry(0.03, 16, 12), M.iris, 0, 0, 0.02));
      ir.add(mesh(new THREE.SphereGeometry(0.016, 10, 8), M.dark, 0, 0, 0.034));
      ir.add(mesh(new THREE.SphereGeometry(0.007, 8, 6), M.white, 0.01, 0.011, 0.045));
      var lid = mesh(new THREE.TorusGeometry(0.058, 0.009, 6, 18, Math.PI), M.dark, 0, 0.004, 0.012); lid.scale.set(1.1, 0.85, 1); g.add(lid);
      var brow = mesh(new THREE.CapsuleGeometry(0.011, 0.085, 4, 8), M.hair, s * 0.01, 0.07, 0.03);
      brow.rotation.z = Math.PI / 2 + s * 0.16; g.add(brow);
    });
    var nose = mesh(new THREE.SphereGeometry(0.034, 16, 12), M.skin, 0, 0.23, 0.335); nose.scale.set(0.85, 1.1, 0.9); head.add(nose);
    var smile = mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 20, Math.PI), M.lip, 0, 0.145, 0.3); smile.rotation.z = Math.PI; smile.scale.set(1, 0.55, 1); head.add(smile);
    return { head: head, eyes: eyes, irises: irises };
  }

  // the live dashboard on her monitor
  function makeScreen(THREE) {
    var c = document.createElement('canvas'); c.width = 1280; c.height = 744;   // drawn at 2x for HD close-ups
    var g = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    var P = '#7c5cff', A = '#22d3ee', last = -1;
    function rr(x, y, w, h, r, fill) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); }
    function draw(t) {
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.fillStyle = '#0e1430'; g.fillRect(0, 0, 640, 372);
      g.fillStyle = '#151d42'; g.fillRect(0, 0, 640, 40);
      g.fillStyle = P; g.fillRect(16, 14, 12, 12);
      g.fillStyle = '#e8ecf8'; g.font = '600 17px Inter, Arial, sans-serif'; g.fillText('Survey Insights  ·  Power BI', 38, 27);
      g.fillStyle = '#22c55e'; g.beginPath(); g.arc(612, 20, 5, 0, 7); g.fill();
      var kp = [['Responses', (12480 + Math.floor(t * 7) % 900).toLocaleString('en-IN')], ['CSAT', (4.5 + 0.1 * Math.sin(t * 0.7)).toFixed(1)], ['Completion', Math.round(91 + 3 * Math.sin(t * 0.5)) + '%']];
      kp.forEach(function (k, i) {
        var x = 16 + i * 206; rr(x, 52, 196, 70, 10, '#1a2350');
        g.fillStyle = '#93a0c3'; g.font = '500 14px Inter, Arial, sans-serif'; g.fillText(k[0], x + 14, 76);
        g.fillStyle = i === 1 ? A : '#ffffff'; g.font = '700 26px Inter, Arial, sans-serif'; g.fillText(k[1], x + 14, 108);
      });
      rr(16, 134, 300, 222, 10, '#1a2350');
      for (var i = 0; i < 8; i++) {
        var hgt = 40 + 130 * (0.5 + 0.45 * Math.sin(t * 1.3 + i * 0.9));
        g.fillStyle = i % 2 ? A : P; g.fillRect(34 + i * 34, 340 - hgt, 22, hgt);
      }
      rr(326, 134, 298, 222, 10, '#1a2350');
      g.strokeStyle = A; g.lineWidth = 4; g.beginPath();
      for (var x = 0; x <= 270; x += 6) {
        var y = 280 - 60 * Math.sin((x + t * 60) / 45) * 0.6 - x * 0.28;
        if (x === 0) g.moveTo(340 + x, y); else g.lineTo(340 + x, y);
      }
      g.stroke();
      g.strokeStyle = P; g.lineWidth = 3; g.globalAlpha = 0.6; g.beginPath();
      for (x = 0; x <= 270; x += 6) { y = 300 - 30 * Math.cos((x + t * 40) / 35) - x * 0.15; if (x === 0) g.moveTo(340 + x, y); else g.lineTo(340 + x, y); }
      g.stroke(); g.globalAlpha = 1;
      tex.needsUpdate = true;
    }
    return {
      tex: tex,
      update: function (t) { var k = Math.floor(t * 8); if (k !== last) { last = k; draw(t); } },
      theme: function (p, a) { P = '#' + p.getHexString(); A = '#' + a.getHexString(); last = -1; }
    };
  }

  // SQL code on the laptop screen
  function makeCode(THREE) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 652;   // drawn at 2x for HD close-ups
    var g = c.getContext('2d'), tex = new THREE.CanvasTexture(c), last = -1;
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    var L = [['#c084fc', 'SELECT', ' region, COUNT(*) AS responses,'], ['#e8ecf8', '', '       ROUND(AVG(csat), 1) AS avg_csat'], ['#c084fc', 'FROM', ' survey_responses'], ['#c084fc', 'WHERE', ' wave = \'2026-Q4\''], ['#c084fc', 'GROUP BY', ' region'], ['#c084fc', 'ORDER BY', ' responses DESC;']];
    function draw(t) {
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.fillStyle = '#0f1222'; g.fillRect(0, 0, 512, 326);
      g.fillStyle = '#1a1f38'; g.fillRect(0, 0, 512, 30);
      ['#ff5f57', '#febc2e', '#28c840'].forEach(function (col, i) { g.fillStyle = col; g.beginPath(); g.arc(18 + i * 18, 15, 5, 0, 7); g.fill(); });
      g.fillStyle = '#93a0c3'; g.font = '500 13px Menlo, Consolas, monospace'; g.fillText('survey_analysis.sql', 80, 20);
      g.font = '15px Menlo, Consolas, monospace';
      var shown = Math.floor(t * 1.2) % (L.length + 3);
      L.forEach(function (l, i) {
        if (i > shown) return;
        var y = 62 + i * 26; g.fillStyle = '#4b5578'; g.fillText(String(i + 1), 12, y);
        g.fillStyle = l[0]; g.fillText(l[1], 40, y);
        g.fillStyle = '#e8ecf8'; g.fillText(l[2], 40 + g.measureText(l[1]).width, y);
      });
      if (Math.floor(t * 2) % 2) { g.fillStyle = '#22d3ee'; g.fillRect(40, 50 + Math.min(shown, L.length - 1) * 26 + 18, 8, 3); }
      g.fillStyle = '#151a33'; g.fillRect(0, 228, 512, 98);
      g.fillStyle = '#22c55e'; g.font = '600 13px Menlo, Consolas, monospace'; g.fillText('\u2713 6 rows  \u00b7  0.08 s', 14, 250);
      [['North', 4210, 4.6], ['West', 3880, 4.5], ['South', 2970, 4.4]].forEach(function (r, i) {
        g.fillStyle = '#cbd2ea'; g.font = '13px Menlo, Consolas, monospace';
        g.fillText(r[0], 14, 274 + i * 18); g.fillText(String(r[1]), 150, 274 + i * 18); g.fillText(String(r[2]), 260, 274 + i * 18);
      });
      tex.needsUpdate = true;
    }
    return { tex: tex, update: function (t) { var k = Math.floor(t * 4); if (k !== last) { last = k; draw(t); } } };
  }

  function heroView(E, stage, onReady) {
    var THREE = E.THREE, M = E.MAT, mesh = E.mesh, limb = E.limb;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
    E.lights(scene);
    var world = new THREE.Group(); scene.add(world);
    var rig = new THREE.Group(); world.add(rig);   // she faces +z inside the rig

    /* chair */
    var chair = new THREE.Group(); rig.add(chair);
    chair.add(mesh(new THREE.BoxGeometry(0.5, 0.07, 0.48), M.seat, 0, 0.405, 0.02));
    var backrest = mesh(new THREE.BoxGeometry(0.46, 0.56, 0.06), M.seat, 0, 0.78, -0.27); backrest.rotation.x = -0.12; chair.add(backrest);
    chair.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 12), M.metal, 0, 0.22, 0));
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2, leg = mesh(new THREE.BoxGeometry(0.04, 0.03, 0.3), M.chair, Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15);
      leg.rotation.y = a; chair.add(leg);
      chair.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), M.black, Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3));
    }
    [-1, 1].forEach(function (s) {
      chair.add(mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), M.chair, s * 0.27, 0.52, -0.02));
      chair.add(mesh(new THREE.BoxGeometry(0.07, 0.03, 0.3), M.chair, s * 0.27, 0.63, 0.02));
    });

    /* her */
    var body = new THREE.Group(); rig.add(body);
    var pel = mesh(new THREE.SphereGeometry(0.15, 20, 14), M.pants, 0, 0.52, 0); pel.scale.set(1.12, 0.7, 1); body.add(pel);
    var torso = mesh(new THREE.CapsuleGeometry(0.15, 0.26, 8, 20), M.blazer, 0, 0.82, -0.01); torso.scale.set(1.2, 1, 0.72); body.add(torso);
    var vs = new THREE.Shape(); vs.moveTo(-0.07, 1.06); vs.lineTo(0.07, 1.06); vs.lineTo(0, 0.86); vs.closePath();
    body.add(mesh(new THREE.ShapeGeometry(vs), M.shirt, 0, 0, 0.1));
    body.add(mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.15, 14), M.skin, 0, 1.15, 0));
    var hairBack = mesh(new THREE.CapsuleGeometry(0.1, 0.16, 6, 14), M.hair, 0, 1.15, -0.075); hairBack.scale.set(1.25, 1, 0.6); body.add(hairBack);
    var H = buildHead(E); H.head.position.set(0, 1.19, 0); H.head.scale.setScalar(0.3); body.add(H.head);
    var hands = [];
    [-1, 1].forEach(function (s) {
      // both hands typing on the MacBook keyboard
      var sh = [s * 0.17, 1.05, 0], el = [s * 0.24, 0.84, 0.2], wr = [s * 0.1, 0.805, 0.58];
      body.add(limb(sh, el, 0.042, M.blazer));
      body.add(limb(el, wr, 0.035, M.blazer));
      var cuff = mesh(new THREE.SphereGeometry(0.03, 12, 8), M.shirt); cuff.position.fromArray(wr); body.add(cuff);
      var hand = mesh(new THREE.SphereGeometry(0.04, 14, 10), M.skin, s * 0.08, 0.795, 0.635); hand.scale.set(0.9, 0.5, 1.25);
      var thumb = mesh(new THREE.CapsuleGeometry(0.012, 0.03, 4, 8), M.skin, -s * 0.032, 0.01, -0.005); thumb.rotation.set(1.3, 0, -s * 0.5); hand.add(thumb);
      hand.userData.y = hand.position.y; body.add(hand); hands.push(hand);
      body.add(limb([s * 0.085, 0.5, 0.02], [s * 0.095, 0.5, 0.42], 0.06, M.pants));
      body.add(limb([s * 0.095, 0.5, 0.42], [s * 0.095, 0.09, 0.46], 0.045, M.pants));
      body.add(mesh(new THREE.BoxGeometry(0.09, 0.06, 0.2), M.black, s * 0.1, 0.035, 0.5));
    });

    /* desk + things on it */
    var desk = new THREE.Group(); rig.add(desk);
    desk.add(mesh(new THREE.BoxGeometry(1.5, 0.05, 0.7), M.wood, 0, 0.74, 0.8));
    [[-0.7, 0.5], [0.7, 0.5], [-0.7, 1.1], [0.7, 1.1]].forEach(function (p) { desk.add(mesh(new THREE.BoxGeometry(0.045, 0.715, 0.045), M.black, p[0], 0.3575, p[1])); });
    var alu = new THREE.MeshStandardMaterial({ color: 0xd3d6dd, roughness: 0.32, metalness: 0.55 });   // Mac aluminium
    var macBack = new THREE.MeshStandardMaterial({ color: 0xb9a6ec, roughness: 0.4, metalness: 0.3 }); // iMac colour (lilac)
    var bezel = new THREE.MeshStandardMaterial({ color: 0xf4f5f8, roughness: 0.5 });
    var keysMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.7 });

    /* iMac-style desktop: straight at the back of the desk, screen facing her */
    var mon = new THREE.Group(); mon.position.set(0, 0.765, 1.0); mon.rotation.y = Math.PI; desk.add(mon);
    mon.add(mesh(new THREE.BoxGeometry(0.22, 0.012, 0.18), alu, 0, 0.006, 0.02));          // foot
    var neck = mesh(new THREE.BoxGeometry(0.2, 0.44, 0.014), alu, 0, 0.23, -0.05); neck.rotation.x = 0.16; mon.add(neck);  // angled stand
    mon.add(mesh(new THREE.BoxGeometry(0.86, 0.56, 0.022), macBack, 0, 0.58, -0.005));       // thin body
    mon.add(mesh(new THREE.BoxGeometry(0.86, 0.1, 0.004), macBack, 0, 0.35, 0.008));        // coloured chin
    mon.add(mesh(new THREE.BoxGeometry(0.86, 0.46, 0.004), bezel, 0, 0.63, 0.008));         // white bezel
    var scr = makeScreen(THREE);
    var screen = mesh(new THREE.PlaneGeometry(0.82, 0.432), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false }), 0, 0.635, 0.0105);
    mon.add(screen);
    mon.add(mesh(new THREE.SphereGeometry(0.004, 6, 6), keysMat, 0, 0.85, 0.011));          // camera dot
    var glow = new THREE.PointLight(0x9fb4ff, 1.1, 2.2); glow.position.set(0, 0.63, 0.3); mon.add(glow);

    /* MacBook-style laptop in front of her, lid open toward the iMac */
    var lap = new THREE.Group(); lap.position.set(0, 0.765, 0.62); desk.add(lap);
    lap.add(mesh(new THREE.BoxGeometry(0.34, 0.012, 0.24), alu, 0, 0.006, 0));
    var kb = mesh(new THREE.PlaneGeometry(0.29, 0.1), keysMat, 0, 0.0125, 0.045); kb.rotation.x = -Math.PI / 2; lap.add(kb);
    var pad = mesh(new THREE.PlaneGeometry(0.12, 0.07), new THREE.MeshStandardMaterial({ color: 0xc4c8d0, roughness: 0.3, metalness: 0.4 }), 0, 0.0125, -0.07);
    pad.rotation.x = -Math.PI / 2; lap.add(pad);
    var hinge = new THREE.Group(); hinge.position.set(0, 0.012, 0.12); hinge.rotation.x = 0.3; lap.add(hinge);
    hinge.add(mesh(new THREE.BoxGeometry(0.34, 0.23, 0.007), alu, 0, 0.115, 0));
    hinge.add(mesh(new THREE.BoxGeometry(0.335, 0.225, 0.002), keysMat, 0, 0.115, -0.0045));   // black bezel
    var lapScr = makeCode(THREE);
    var lapScreen = mesh(new THREE.PlaneGeometry(0.315, 0.2), new THREE.MeshBasicMaterial({ map: lapScr.tex, toneMapped: false }), 0, 0.118, -0.006);
    lapScreen.rotation.y = Math.PI; hinge.add(lapScreen);

    /* desk props */
    var mug = mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 18), M.white, 0.45, 0.815, 0.62); desk.add(mug);
    var handle = mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 14), M.white, 0.495, 0.815, 0.62); handle.rotation.y = Math.PI / 2; desk.add(handle);
    var mmouse = mesh(new THREE.SphereGeometry(0.03, 14, 10), bezel, -0.3, 0.772, 0.62); mmouse.scale.set(0.9, 0.3, 1.6); desk.add(mmouse);  // Magic Mouse style
    var note = mesh(new THREE.BoxGeometry(0.2, 0.012, 0.26), M.glowP, -0.48, 0.771, 0.68); note.rotation.y = 0.2; desk.add(note);
    desk.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 16), M.pot, 0.58, 0.82, 1.0));
    [[0, 0.95, 0], [0.04, 0.92, 0.03], [-0.04, 0.93, -0.02], [0.01, 1.0, -0.03]].forEach(function (l) {
      desk.add(mesh(new THREE.SphereGeometry(0.06, 12, 10), M.green, 0.58 + l[0], l[1], 1.0 + l[2]));
    });
    // soft glow on the floor
    var gc = document.createElement('canvas'); gc.width = gc.height = 128;
    var gg = gc.getContext('2d'), grad = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(124,92,255,0.55)'); grad.addColorStop(1, 'rgba(124,92,255,0)');
    gg.fillStyle = grad; gg.fillRect(0, 0, 128, 128);
    var rugMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false });
    var rug = mesh(new THREE.PlaneGeometry(2.8, 2.8), rugMat, 0.1, 0.002, 0.45); rug.rotation.x = -Math.PI / 2;

    rig.rotation.y = 3.05;   // same framing as the riteshsingh.is-a.dev hero: over her shoulder, both screens readable
    // centre the set
    var b0 = new THREE.Box3().setFromObject(rig), c0 = b0.getCenter(new THREE.Vector3());
    rig.position.x -= c0.x; rig.position.z -= c0.z;
    rig.updateMatrixWorld(true); rig.localToWorld(rug.position); scene.add(rug);

    /* floating data above the desk */
    var data = new THREE.Group(); world.add(data);
    var donut = new THREE.Group(); data.add(donut);
    [[0, 2.4, M.glowP], [2.5, 1.9, M.glowA], [4.5, 1.7, M.glowPink]].forEach(function (a) {
      var t = mesh(new THREE.TorusGeometry(0.15, 0.04, 10, 40, a[1]), a[2]); t.rotation.z = a[0]; donut.add(t);
    });
    var barsG = E.panel(0.5, 0.36); data.add(barsG);
    var bars = [0.5, 0.75, 0.42, 0.95].map(function (h, i) {
      var b = mesh(new THREE.BoxGeometry(0.065, 1, 0.03), i % 2 ? M.glowA : M.glowP, -0.15 + i * 0.1, -0.15, 0.03);
      b.userData.h = h; barsG.add(b); return b;
    });
    var N = E.mobile ? 140 : 260, pos = new Float32Array(N * 3);
    for (i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 4.4; pos[i * 3 + 1] = Math.random() * 2.4; pos[i * 3 + 2] = (Math.random() - 0.5) * 3 - 0.6; }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var dustMat = new THREE.PointsMaterial({ size: 0.014, color: 0x9d8bff, transparent: true, opacity: 0.7, depthWrite: false });
    var dust = new THREE.Points(pg, dustMat); scene.add(dust);

    var viewerYaw = -1, centre = new THREE.Vector3();
    var dir = new THREE.Vector3(1, 0.42, 0.62);
    /* camera controller: 360 orbit + desktop / laptop close-ups + zoom (HD) */
    var ctl = { mode: 'desk', zoom: 1, az: 0, pol: 1, user: false, dist: 3, drag: false };
    var focus = { monitor: { c: new THREE.Vector3(), n: new THREE.Vector3(), d: 1 }, laptop: { c: new THREE.Vector3(), n: new THREE.Vector3(), d: 1 } };
    var camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3(), lookNow = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
    var aspectNow = 1;
    var headPos = new THREE.Vector3();
    function screenFit(m, w, h, f) {
      m.getWorldPosition(f.c);
      f.n.set(0, 0, 1).applyQuaternion(m.getWorldQuaternion(tmpQ)).normalize();
      var t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      f.d = Math.max(h / 2 / t, w / 2 / (t * aspectNow)) * 1.08;
    }
    function place(aspect) {
      aspectNow = aspect;
      // floating charts sit in the open space above-left of her, facing the camera
      var k = aspect < 1.15 ? 0.8 : 1;
      barsG.position.set(-0.5 * k, 1.55, 0.8 * k); barsG.rotation.y = 1.02;
      donut.position.set(-0.05 * k, 1.82, 0.5 * k); donut.rotation.x = 0;
      data.visible = true;
      centre = E.fit(camera, world, aspect, dir, aspect < 1.15 ? 1.16 : 1.0, 0.08);
      var off = camera.position.clone().sub(centre);
      ctl.dist = off.length();
      if (!ctl.user) { ctl.az = Math.atan2(off.x, off.z); ctl.pol = Math.acos(off.y / ctl.dist); }
      world.updateMatrixWorld(true);
      screenFit(screen, 0.82, 0.432, focus.monitor);
      screenFit(lapScreen, 0.315, 0.2, focus.laptop);
      if (!lookNow.lengthSq()) lookNow.copy(centre);
    }
    function deskPos(out, zoomMul) {
      var d = ctl.dist / zoomMul;
      return out.set(Math.sin(ctl.pol) * Math.sin(ctl.az), Math.cos(ctl.pol), Math.sin(ctl.pol) * Math.cos(ctl.az)).multiplyScalar(d).add(centre);
    }

    var att = 0, nextGlance = 4, glanceUntil = 0, nextBlink = 2, lastT = 0, snapped = false, onMode = null;
    var v = {
      scene: scene, camera: camera, boost: 1,
      fit: function (aspect) {
        var keep = snapped ? camera.position.clone() : null;
        place(aspect);
        if (!snapped) { snapped = true; deskPos(camera.position, ctl.zoom); lookNow.copy(centre); }
        else camera.position.copy(keep);   // a resize never makes the camera jump
        camera.lookAt(lookNow);
      },
      onShow: onReady,
      theme: function (P, A) { scr.theme(P, A); dustMat.color.copy(P).lerp(new THREE.Color(0xffffff), 0.3); rugMat.color.copy(P).lerp(new THREE.Color(0xffffff), 0.4); },
      tick: function (t, mouse) {
        var dt = Math.min(0.05, t - lastT); lastT = t;
        scr.update(t); lapScr.update(t);
        // which way is the visitor (the camera), seen from her chair?
        var camLocal = rig.worldToLocal(camera.position.clone());
        viewerYaw = Math.max(-1.25, Math.min(1.25, Math.atan2(camLocal.x, camLocal.z)));
        // she notices the visitor when the mouse moves (and now and then on her own) - only in the desk view
        if (t > nextGlance) { glanceUntil = t + 1.8; nextGlance = t + 7 + Math.random() * 4; }
        var want = ctl.mode === 'desk' && !ctl.drag && (t - mouse.moved < 1.4 || t < glanceUntil) ? 1 : 0;
        att += (want - att) * 0.06;
        var my = t - mouse.moved < 1.4 ? mouse.y : 0, mx = t - mouse.moved < 1.4 ? mouse.x : 0;
        H.head.rotation.y = viewerYaw * att * 0.85 + mx * 0.12 * att;
        H.head.rotation.x = 0.12 * (1 - att) + my * 0.15 * att;
        H.head.rotation.z = Math.sin(t * 0.7) * 0.02;
        body.rotation.y = viewerYaw * att * 0.12;
        H.irises.forEach(function (ir) { ir.position.x = (viewerYaw > 0 ? 1 : -1) * 0.012 * att; ir.position.y = -0.006 * (1 - att); });
        // typing
        hands.forEach(function (h, k) { h.position.y = h.userData.y + Math.max(0, Math.sin(t * 13 + k * 2.3)) * 0.011 * (1 - att); });
        torso.scale.y = 1 + Math.sin(t * 1.7) * 0.01;
        if (t > nextBlink) { var k = (t - nextBlink) / 0.14; H.eyes.scale.y = k < 1 ? Math.max(0.08, Math.abs(1 - 2 * k)) : 1; if (k >= 1) nextBlink = t + 2.2 + Math.random() * 3; }
        // data
        bars.forEach(function (b, i) { var h = b.userData.h * (0.75 + 0.25 * Math.sin(t * 1.6 + i)); b.scale.y = h * 0.28; b.position.y = -0.16 + h * 0.14; });
        donut.rotation.z = t * 0.5; donut.rotation.y = 1.02 + Math.sin(t * 0.6) * 0.3;
        data.position.y = Math.sin(t * 1.1) * 0.03;
        data.visible = ctl.mode === 'desk';
        dust.rotation.y = Math.sin(t * 0.05) * 0.3;
        // camera: glide toward the chosen view
        if (ctl.mode === 'desk') {
          deskPos(camGoal, ctl.zoom);
          if (!ctl.user && !ctl.drag) { camGoal.x += mouse.x * 0.2; camGoal.y -= mouse.y * 0.1; }   // gentle parallax until the visitor takes control
          lookGoal.copy(centre);
        } else {
          var f = focus[ctl.mode];
          camGoal.copy(f.c).addScaledVector(f.n, f.d / ctl.zoom);
          lookGoal.copy(f.c);
        }
        var a = ctl.drag ? 1 : 1 - Math.exp(-6 * dt);
        camera.position.lerp(camGoal, a);
        lookNow.lerp(lookGoal, a);
        // in the screen close-ups she would block the view, so (like the riteshsingh.is-a.dev hero) she is hidden while the camera is near her
        H.head.getWorldPosition(headPos);
        body.visible = ctl.mode === 'desk' || camera.position.distanceTo(headPos) > 0.75;
        camera.lookAt(lookNow);
      }
    };
    E.addView(stage, v);

    /* ---- controls: drag = 360 orbit, Ctrl+wheel / pinch = zoom, buttons ---- */
    function setBoost() {
      var b = ctl.zoom > 1.12 || ctl.mode !== 'desk' ? 1.6 : 1;
      if (b !== v.boost) { v.boost = b; if (v.cv) v.cv.width = 0; }   // forces a redraw at the new resolution
      if (onMode) onMode(ctl.mode, ctl.zoom, b > 1);
    }
    function setZoom(z) {
      var lo = ctl.mode === 'desk' ? 0.7 : 1, hi = 3.2;
      ctl.zoom = Math.max(lo, Math.min(hi, z)); setBoost();
    }
    function setMode(m) {
      ctl.mode = m; ctl.zoom = 1;
      if (m === 'desk') { ctl.user = false; place(aspectNow); }
      setBoost();
    }
    var pts = {}, pinch = 0, armed = false;
    function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    stage.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      armed = true;
      var all = list();
      if (all.length === 2) { ctl.drag = false; pinch = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y); }
      else if (ctl.mode === 'desk') { ctl.drag = true; try { stage.setPointerCapture(e.pointerId); } catch (x) {} }
    });
    stage.addEventListener('pointermove', function (e) {
      var p0 = pts[e.pointerId]; if (!p0) return;
      var dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      p0.x = e.clientX; p0.y = e.clientY;
      var all = list();
      if (all.length === 2) {
        var d = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y);
        if (pinch) setZoom(ctl.zoom * d / pinch);
        pinch = d; return;
      }
      if (ctl.drag) {
        ctl.user = true;
        ctl.az -= dx * 0.008;                                   // full 360 turn
        ctl.pol = Math.max(0.25, Math.min(1.5, ctl.pol - dy * 0.006));
      }
    });
    function up(e) { delete pts[e.pointerId]; if (list().length < 2) pinch = 0; if (!list().length) ctl.drag = false; }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', function () { armed = false; });
    stage.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey || armed)) return;           // plain scrolling still scrolls the page
      e.preventDefault();
      setZoom(ctl.zoom * Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });

    return {
      setMode: setMode,
      zoomBy: function (k) { setZoom(ctl.zoom * k); },
      onChange: function (fn) { onMode = fn; setBoost(); }
    };
  }

  /* =====================================================================
     SECTION MODELS (one per section, picked from its type and title)
     ===================================================================== */
  var MAKERS = {
    bulb: function (E, g) {        // about: an idea / insight
      var T = E.THREE, M = E.MAT, m = E.mesh;
      g.add(m(new T.SphereGeometry(0.55, 32, 24), M.glass, 0, 0.35, 0));
      g.add(m(new T.CylinderGeometry(0.22, 0.26, 0.4, 24), M.metal, 0, -0.32, 0));
      [-0.2, -0.3, -0.4].forEach(function (y) { var rg = m(new T.TorusGeometry(0.25, 0.025, 8, 24), M.metal, 0, y, 0); rg.rotation.x = Math.PI / 2; g.add(rg); });
      var fil = m(new T.TorusKnotGeometry(0.14, 0.025, 64, 8, 2, 3), M.glowY, 0, 0.32, 0); g.add(fil);
      var rays = new T.Group(); g.add(rays); rays.position.y = 0.35;
      for (var i = 0; i < 8; i++) { var r = m(new T.BoxGeometry(0.05, 0.22, 0.05), M.glowA, 0, 0.85, 0); var p = new T.Group(); p.rotation.z = i / 8 * Math.PI * 2; p.add(r); rays.add(p); }
      return function (t) { fil.rotation.y = t * 1.5; rays.children.forEach(function (p, i) { p.children[0].scale.y = 0.6 + 0.4 * Math.abs(Math.sin(t * 2 + i)); }); };
    },
    bars: function (E, g) {        // projects: 3D bar chart
      var T = E.THREE, M = E.MAT, m = E.mesh, bs = [];
      g.add(m(new T.BoxGeometry(1.7, 0.06, 1.1), M.chair, 0, -0.5, 0));
      for (var x = 0; x < 4; x++) for (var z = 0; z < 2; z++) {
        var b = m(new T.BoxGeometry(0.26, 1, 0.26), (x + z) % 2 ? M.glowA : M.glowP, -0.6 + x * 0.4, 0, -0.22 + z * 0.44);
        b.userData.k = x * 1.3 + z * 2.1; g.add(b); bs.push(b);
      }
      return function (t) { bs.forEach(function (b) { var h = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.2 + b.userData.k)); b.scale.y = h; b.position.y = -0.47 + h / 2; }); };
    },
    atom: function (E, g) {        // skills: tools orbiting the core
      var T = E.THREE, M = E.MAT, m = E.mesh, orbs = [];
      g.add(m(new T.IcosahedronGeometry(0.32, 1), M.glowP));
      [[M.glowY, 0], [M.glowG, 1.05], [M.glowB, 2.1], [M.glowA, 0.5]].forEach(function (o, i) {
        var ring = new T.Group(); ring.rotation.set(1.1 + i * 0.25, o[1], 0); g.add(ring);
        var tr = m(new T.TorusGeometry(0.85, 0.008, 6, 80), M.metal); ring.add(tr);
        var ball = m(new T.SphereGeometry(0.12, 16, 12), o[0]); ring.add(ball);
        orbs.push({ ball: ball, sp: 0.8 + i * 0.25, ph: i * 1.6 });
      });
      return function (t) { orbs.forEach(function (o) { var a = t * o.sp + o.ph; o.ball.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0); }); };
    },
    stairs: function (E, g) {      // experience: growing career steps
      var T = E.THREE, M = E.MAT, m = E.mesh;
      for (var i = 0; i < 4; i++) g.add(m(new T.BoxGeometry(0.38, 0.22 + i * 0.25, 0.5), i % 2 ? M.glowA : M.glowP, -0.6 + i * 0.4, -0.5 + (0.22 + i * 0.25) / 2, 0));
      var arrow = new T.Group(); g.add(arrow);
      arrow.add(E.limb([-0.8, -0.05, 0.35], [0.55, 0.75, 0.35], 0.035, M.gold));
      var tip = m(new T.ConeGeometry(0.1, 0.22, 16), M.gold, 0.62, 0.8, 0.35); tip.rotation.z = -1.03; arrow.add(tip);
      var flag = m(new T.BoxGeometry(0.02, 0.45, 0.02), M.metal, 0.6, 0.68, 0); g.add(flag);
      var cloth = m(new T.BoxGeometry(0.25, 0.15, 0.01), M.glowPink, 0.73, 0.82, 0); g.add(cloth);
      return function (t) { arrow.position.y = Math.sin(t * 2) * 0.04; cloth.rotation.y = Math.sin(t * 3) * 0.3; };
    },
    cap: function (E, g) {         // education: graduation cap
      var T = E.THREE, M = E.MAT, m = E.mesh;
      var board = m(new T.BoxGeometry(1.2, 0.06, 1.2), M.black, 0, 0.2, 0); board.rotation.y = Math.PI / 4; g.add(board);
      g.add(m(new T.CylinderGeometry(0.42, 0.46, 0.38, 32), M.black, 0, -0.02, 0));
      g.add(m(new T.SphereGeometry(0.05, 10, 8), M.gold, 0, 0.25, 0));
      var tassel = new T.Group(); tassel.position.set(0, 0.25, 0); g.add(tassel);
      tassel.add(E.limb([0, 0, 0], [0.55, -0.05, 0.25], 0.012, M.gold));
      tassel.add(E.limb([0.55, -0.05, 0.25], [0.55, -0.45, 0.25], 0.014, M.gold));
      tassel.add(m(new T.ConeGeometry(0.05, 0.16, 10), M.gold, 0.55, -0.5, 0.25));
      var book = m(new T.BoxGeometry(0.9, 0.12, 0.62), M.glowP, 0, -0.32, 0); book.rotation.y = 0.2; g.add(book);
      var pages = m(new T.BoxGeometry(0.86, 0.09, 0.6), M.paper, 0.02, -0.32, 0); pages.rotation.y = 0.2; g.add(pages);
      return function (t) { tassel.rotation.y = Math.sin(t * 1.5) * 0.25; };
    },
    medal: function (E, g) {       // certifications / honours
      var T = E.THREE, M = E.MAT, m = E.mesh;
      [-1, 1].forEach(function (s) { var r = m(new T.BoxGeometry(0.22, 0.75, 0.03), s < 0 ? M.glowP : M.glowA, s * 0.15, 0.45, -0.05); r.rotation.z = s * 0.35; g.add(r); });
      var disc = m(new T.CylinderGeometry(0.42, 0.42, 0.08, 40), M.gold, 0, -0.2, 0); disc.rotation.x = Math.PI / 2; g.add(disc);
      var sh = new T.Shape();
      for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.25; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      var star = m(new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), M.white, 0, -0.2, 0.04); g.add(star);
      return function (t) { disc.rotation.y = Math.sin(t) * 0.25; star.rotation.y = Math.sin(t) * 0.25; };
    },
    doc: function (E, g) {         // résumé: document + magnifier
      var T = E.THREE, M = E.MAT, m = E.mesh;
      var page = new T.Group(); page.rotation.set(-0.15, 0.25, 0.05); g.add(page);
      page.add(m(new T.BoxGeometry(0.9, 1.2, 0.03), M.paper));
      page.add(m(new T.BoxGeometry(0.3, 0.3, 0.01), M.glowP, -0.22, 0.38, 0.02));
      [0.42, 0.34, 0.26].forEach(function (y) { page.add(m(new T.BoxGeometry(0.3, 0.04, 0.01), M.chair, 0.18, y, 0.02)); });
      for (var i = 0; i < 6; i++) page.add(m(new T.BoxGeometry(0.7 - (i % 3) * 0.12, 0.035, 0.01), i === 2 ? M.glowA : M.metal, -0.03, 0.08 - i * 0.12, 0.02));
      var lens = new T.Group(); g.add(lens);
      lens.add(m(new T.TorusGeometry(0.2, 0.035, 10, 32), M.gold));
      lens.add(m(new T.CircleGeometry(0.2, 32), M.glass));
      lens.add(E.limb([0.14, -0.14, 0], [0.38, -0.38, 0], 0.035, M.black));
      return function (t) { lens.position.set(0.3 + Math.sin(t * 0.9) * 0.2, -0.05 + Math.cos(t * 1.2) * 0.2, 0.25); };
    },
    plane: function (E, g) {       // contact: paper plane
      var T = E.THREE, M = E.MAT, m = E.mesh;
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.6, -0.45, 0.02, -0.4, 0, -0.08, -0.25, 0, 0, 0.6, 0, -0.08, -0.25, 0.45, 0.02, -0.4, 0, 0, 0.6, 0, -0.08, -0.25, 0, -0.22, -0.35], 3));
      geo.computeVertexNormals();
      var mat = new T.MeshStandardMaterial({ color: 0xf6f7fb, roughness: 0.6, side: T.DoubleSide });
      var pl = new T.Mesh(geo, mat); g.add(pl);
      var trail = [];
      for (var i = 0; i < 7; i++) { var d = m(new T.SphereGeometry(0.035 - i * 0.003, 8, 6), i % 2 ? M.glowA : M.glowP); g.add(d); trail.push(d); }
      var env = m(new T.BoxGeometry(0.6, 0.38, 0.04), M.glowP, -0.55, -0.4, -0.3); env.rotation.y = 0.3; g.add(env);
      return function (t) {
        var p = function (k) { return new T.Vector3(Math.sin(k) * 0.55, Math.sin(k * 2) * 0.18 + 0.15, Math.cos(k) * 0.35); };
        var a = t * 1.1, c = p(a), n = p(a + 0.05);
        pl.position.copy(c); pl.lookAt(n);
        trail.forEach(function (d, i) { d.position.copy(p(a - 0.25 - i * 0.18)); });
      };
    },
    pie: function (E, g) {         // featured: pie chart with a slice popping out
      var T = E.THREE, M = E.MAT, m = E.mesh, sl = [];
      [[0, 2.2, M.glowP], [2.2, 1.6, M.glowA], [3.8, 1.3, M.glowPink], [5.1, 1.183, M.glowY]].forEach(function (a, i) {
        var s = m(new T.CylinderGeometry(0.75, 0.75, 0.22 + i * 0.05, 40, 1, false, a[0], a[1]), a[2]); s.userData.mid = a[0] + a[1] / 2; g.add(s); sl.push(s);
      });
      g.rotation.x = 0;
      var tilt = new T.Group(); g.add(tilt);
      sl.forEach(function (s) { g.remove(s); tilt.add(s); }); tilt.rotation.x = 0.5;
      return function (t) { var k = Math.floor(t / 2) % sl.length; sl.forEach(function (s, i) { var o = i === k ? 0.18 * Math.min(1, (t % 2) * 3) : 0; s.position.set(Math.sin(s.userData.mid) * o, 0, Math.cos(s.userData.mid) * o); }); tilt.rotation.y = t * 0.3; };
    },
    books: function (E, g) {       // courses: a stack of books + play button
      var T = E.THREE, M = E.MAT, m = E.mesh;
      [[M.glowP, 0, 0.1], [M.glowA, -0.26, -0.12], [M.glowPink, -0.52, 0.18]].forEach(function (b, i) {
        var bk = m(new T.BoxGeometry(1.1, 0.24, 0.75), b[0], 0, b[1], 0); bk.rotation.y = b[2]; g.add(bk);
        var pg = m(new T.BoxGeometry(1.06, 0.18, 0.7), M.paper, 0.03, b[1], 0); pg.rotation.y = b[2]; g.add(pg);
      });
      var play = new T.Group(); play.position.set(0, 0.55, 0); g.add(play);
      play.add(m(new T.CylinderGeometry(0.3, 0.3, 0.06, 32), M.white)).children[0].rotation.x = Math.PI / 2;
      var tri = new T.Shape(); tri.moveTo(-0.08, -0.12); tri.lineTo(0.14, 0); tri.lineTo(-0.08, 0.12); tri.closePath();
      play.add(m(new T.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: false }), M.glowP, 0, 0, 0.03));
      return function (t) { play.position.y = 0.55 + Math.sin(t * 2) * 0.06; play.rotation.y = Math.sin(t) * 0.4; };
    },
    gauge: function (E, g) {       // numbers / stats
      var T = E.THREE, M = E.MAT, m = E.mesh;
      g.add(m(new T.TorusGeometry(0.7, 0.08, 12, 60, Math.PI), M.metal));
      var fill = m(new T.TorusGeometry(0.7, 0.1, 12, 60, Math.PI * 0.7), M.glowP); fill.rotation.z = Math.PI * 0.3; g.add(fill);
      var needle = new T.Group(); g.add(needle);
      needle.add(E.limb([0, 0, 0.05], [0.55, 0, 0.05], 0.025, M.glowA));
      g.add(m(new T.SphereGeometry(0.08, 14, 10), M.white, 0, 0, 0.05));
      return function (t) { needle.rotation.z = Math.PI * (0.55 + 0.35 * Math.sin(t * 0.9)); };
    },
    globe: function (E, g) {       // languages / volunteering / causes
      var T = E.THREE, M = E.MAT, m = E.mesh;
      var s = m(new T.SphereGeometry(0.6, 24, 16), new T.MeshStandardMaterial({ color: 0x7c5cff, wireframe: true, transparent: true, opacity: 0.6 })); g.add(s);
      g.add(m(new T.SphereGeometry(0.56, 24, 16), M.glass));
      var ring = m(new T.TorusGeometry(0.85, 0.02, 8, 60), M.glowA); ring.rotation.x = 1.2; g.add(ring);
      var moon = m(new T.SphereGeometry(0.08, 12, 10), M.glowPink); g.add(moon);
      return function (t) { s.rotation.y = t * 0.4; moon.position.set(Math.cos(t) * 0.85, Math.sin(t) * 0.85 * Math.cos(1.2), Math.sin(t) * 0.85 * Math.sin(1.2)); };
    },
    bubble: function (E, g) {      // testimonials / recommendations
      var T = E.THREE, M = E.MAT, m = E.mesh;
      var b = m(new T.SphereGeometry(0.6, 32, 20), M.glowP, 0, 0.1, 0); b.scale.set(1.3, 0.85, 0.5); g.add(b);
      var tail = m(new T.ConeGeometry(0.15, 0.35, 12), M.glowP, -0.45, -0.38, 0); tail.rotation.z = 0.7; g.add(tail);
      var dots = [-0.28, 0, 0.28].map(function (x) { var d = m(new T.SphereGeometry(0.08, 12, 10), M.white, x, 0.1, 0.3); g.add(d); return d; });
      return function (t) { dots.forEach(function (d, i) { d.position.y = 0.1 + Math.max(0, Math.sin(t * 4 - i)) * 0.08; }); };
    },
    cube: function (E, g) {        // anything else: a data cube
      var T = E.THREE, M = E.MAT, m = E.mesh;
      var c = m(new T.BoxGeometry(0.7, 0.7, 0.7), M.glass); g.add(c);
      c.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(0.7, 0.7, 0.7)), M.edge));
      var core = m(new T.BoxGeometry(0.3, 0.3, 0.3), M.glowP); g.add(core);
      var sats = [M.glowA, M.glowPink, M.glowP].map(function (mt) { var s = m(new T.BoxGeometry(0.12, 0.12, 0.12), mt); g.add(s); return s; });
      return function (t) { core.rotation.set(t, t * 0.7, 0); sats.forEach(function (s, i) { var a = t * 1.2 + i * 2.1; s.position.set(Math.cos(a) * 0.75, Math.sin(a * 1.3) * 0.3, Math.sin(a) * 0.75); s.rotation.set(t, t, 0); }); };
    }
  };
  function pickKind(sec, title) {
    var type = ((sec.className.match(/\bsec-([a-z]+)/) || [])[1] || '');
    var x = (title || '').toLowerCase();
    if (type === 'courses' || /course|training|learning/.test(x)) return 'books';
    if (/educat|academ|school|degree/.test(x) || type === 'testscores') return 'cap';
    if (type === 'featured' || /featured|highlight/.test(x)) return 'pie';
    if (/experien|career|work hist|journey/.test(x)) return 'stairs';
    if (/certif|award|honou?r|achiev|badge/.test(x) || type === 'certifications' || type === 'honors') return 'medal';
    if (/r[eé]sum[eé]|\bcv\b/.test(x) || type === 'resume') return 'doc';
    if (/contact|touch|hire|talk/.test(x) || type === 'contact') return 'plane';
    if (/skill|tool|stack|tech/.test(x) || type === 'skills') return 'atom';
    if (/project|work|case|featured|portfolio/.test(x) || type === 'projects' || type === 'featured') return 'bars';
    if (/about|me\b|profile|story/.test(x) || type === 'about') return 'bulb';
    if (type === 'stats' || /number|impact|glance/.test(x)) return 'gauge';
    if (type === 'testimonials' || /recommend|testimon|said/.test(x)) return 'bubble';
    if (type === 'languages' || type === 'volunteering' || type === 'causes' || /language|volunt/.test(x)) return 'globe';
    if (type === 'timeline') return 'stairs';
    return 'cube';
  }
  function miniView(E, el, kind) {
    var T = E.THREE;
    var scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, 0.05, 40);
    E.lights(scene, 0.9);
    var g = new T.Group(); scene.add(g);
    var tick = (MAKERS[kind] || MAKERS.cube)(E, g);
    var hover = 0, spin = 0, lastT = 0, base = 0;
    el.addEventListener('pointerenter', function () { hover = 1; });
    el.addEventListener('pointerleave', function () { hover = 0; });
    return E.addView(el, {
      scene: scene, camera: camera,
      fit: function (aspect) { g.rotation.set(0, 0, 0); g.position.y = 0; tick(1.2); E.fit(camera, g, aspect, new T.Vector3(0.35, 0.3, 1), kind === 'plane' ? 1.3 : 1.14, 0.12); },
      onShow: function () { el.classList.add('on'); },
      tick: function (t, mouse) {
        var dt = Math.min(0.05, t - lastT); lastT = t;
        spin += dt * (0.25 + hover * 2.2);
        base += (mouse.x * 0.5 - base) * 0.05;
        g.rotation.y = Math.sin(spin) * 0.45 + base;
        g.rotation.x = mouse.y * 0.12;
        g.position.y = Math.sin(t * 1.3) * 0.04;
        tick(t);
      }
    });
  }

  /* ---------------- wire-up ---------------- */
  var engine = null, loading = null;
  function getEngine() {
    if (!loading) loading = import(THREE_URL).then(function (THREE) { engine = createEngine(THREE); return engine; });
    return loading;
  }

  function scenes(site) {
    if (reduce || !webgl()) return;
    var p = cssVar(site, '--primary', '#7c5cff'), a = cssVar(site, '--accent', '#22d3ee');
    var jobs = [];
    // hero
    var vis = site.querySelector('.sec-hero .hero-vis');
    if (vis && !vis.querySelector('.tfx-stage')) {
      var stage = document.createElement('div');
      stage.className = 'tfx-stage';
      stage.setAttribute('aria-hidden', 'true');
      vis.classList.add('tfx-on');
      var grid = vis.closest('.hero-grid'); if (grid) grid.classList.add('tfx-grid');
      vis.insertBefore(stage, vis.firstChild);
      jobs.push(function (E) {
        var c = heroView(E, stage, function () { vis.classList.add('tfx-ready'); });
        // view controls under the scene (like the riteshsingh.is-a.dev hero)
        var dock = document.createElement('div');
        dock.className = 'tfx-dock';
        dock.innerHTML =
          '<div class="tfx-seg" role="group" aria-label="3D view">' +
          '<button type="button" data-v="desk" title="Drag to rotate 360°">⟲ 360° View</button>' +
          '<button type="button" data-v="monitor" title="Zoom into the desktop screen">🖥 Desktop</button>' +
          '<button type="button" data-v="laptop" title="Zoom into the laptop screen">💻 Laptop</button></div>' +
          '<div class="tfx-seg" role="group" aria-label="Zoom">' +
          '<button type="button" data-z="out" title="Zoom out" aria-label="Zoom out">−</button>' +
          '<button type="button" data-z="in" title="Zoom in" aria-label="Zoom in">+</button>' +
          '<span class="tfx-hd" title="High-definition rendering">HD</span></div>' +
          '<p class="tfx-hint"></p>';
        stage.after(dock);
        var hint = dock.querySelector('.tfx-hint'), hd = dock.querySelector('.tfx-hd');
        dock.addEventListener('click', function (e) {
          var b = e.target.closest('button'); if (!b) return;
          if (b.dataset.v) c.setMode(b.dataset.v);
          if (b.dataset.z) c.zoomBy(b.dataset.z === 'in' ? 1.25 : 0.8);
        });
        c.onChange(function (mode, zoom, isHd) {
          dock.querySelectorAll('[data-v]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === mode)); });
          hd.classList.toggle('on', isHd);
          hd.textContent = isHd ? 'HD ' + zoom.toFixed(1) + '×' : 'HD';
          hint.textContent = mode === 'desk'
            ? (finePointer ? 'Drag to rotate 360° · Ctrl + scroll to zoom' : 'Swipe sideways to rotate 360° · Pinch to zoom')
            : (mode === 'monitor' ? 'Power BI dashboard on the desktop' : 'SQL query on the laptop') + ' · use + / − to zoom in HD';
        });
      });
    }
    // every section heading
    site.querySelectorAll('section.sec:not(.sec-hero) .sec-head').forEach(function (head) {
      if (head.querySelector('.tfx-mini')) return;
      var sec = head.closest('section.sec'), h2 = head.querySelector('h2');
      var inner = document.createElement('div'); inner.className = 'tfx-ht';
      while (head.firstChild) inner.appendChild(head.firstChild);
      head.appendChild(inner);
      var box = document.createElement('div'); box.className = 'tfx-mini'; box.setAttribute('aria-hidden', 'true');
      head.appendChild(box); head.classList.add('tfx-has');
      var kind = pickKind(sec, h2 ? h2.textContent : '');
      jobs.push(function (E) { miniView(E, box, kind); });
    });
    if (!jobs.length) return;
    getEngine().then(function (E) {
      jobs.forEach(function (j) { try { j(E); } catch (e) { if (window.console) console.warn('TFX', e); } });
      E.setTheme(p, a);
    }).catch(function () {
      // Three.js could not load: put the page back exactly as it was
      if (vis) { vis.classList.remove('tfx-on'); var s = vis.querySelector('.tfx-stage'); if (s) s.remove(); }
      site.querySelectorAll('.tfx-mini').forEach(function (b) { b.remove(); });
    });
  }

  /* ---------------- entry point (called by afterRender) ---------------- */
  function apply(root) {
    var site = siteOf(root);
    if (!site) return;
    try { splitHeadings(site); } catch (e) {}
    try { themeCursor(site); initCursor(); } catch (e) {}
    try { scenes(site); } catch (e) { if (window.console) console.warn('TFX', e); }
  }

  window.TFX = { apply: apply };
  // If the site was drawn before this file arrived, enhance it now
  var app = document.getElementById('app');
  if (app && app.querySelector('.site')) apply(app);
})();
