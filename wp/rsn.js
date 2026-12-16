document.addEventListener("DOMContentLoaded",function(){(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- menu: glass Menu button and drop-down; on desktop a drop of glass under the hovered item ---- */
  var btn = document.querySelector(".rsn .menu-btn"), nav = document.getElementById("site-nav");
  if (btn && nav) {
    btn.innerHTML = '<i aria-hidden="true"></i><span>Menu</span>';
    var label = btn.querySelector("span");
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      label.textContent = open ? "Close" : "Menu";
    };
    btn.addEventListener("click", function (e) { e.stopPropagation(); setOpen(!nav.classList.contains("open")); });
    document.addEventListener("click", function (e) { if (nav.classList.contains("open") && !nav.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); btn.focus(); } });
    var ul = nav.querySelector("ul");
    if (ul) {
      var lens = document.createElement("span"); lens.className = "lens"; lens.setAttribute("aria-hidden", "true"); ul.insertBefore(lens, ul.firstChild);
      var moveTo = function (a) {
        if (!a || !a.offsetWidth) { lens.style.opacity = 0; return; }
        var r = a.getBoundingClientRect(), u = ul.getBoundingClientRect();
        lens.style.width = r.width + "px"; lens.style.transform = "translateX(" + (r.left - u.left - 1) + "px)"; lens.style.opacity = 1;
      };
      var current = function () { return ul.querySelector('a[aria-current="page"]'); };
      ul.addEventListener("pointerover", function (e) { var a = e.target.closest("a"); if (a) moveTo(a); });
      ul.addEventListener("focusin", function (e) { moveTo(e.target.closest("a")); });
      ul.addEventListener("pointerleave", function () { moveTo(current()); });
      window.addEventListener("resize", function () { moveTo(current()); });
      document.querySelectorAll(".rsn .lang-switch button").forEach(function (b) { b.addEventListener("click", function () { setTimeout(function () { moveTo(current()); }, 30); }); });
      setTimeout(function () { moveTo(current()); }, 60);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveTo(current()); });
    }
  }

  /* ---- tambura strings ---- */
  var strings = Array.prototype.slice.call(document.querySelectorAll(".string"));
  if (strings.length) {
    var ctx = null, soundOn = false, master = null;
    var state = strings.map(function (s) {
      var p = s.querySelector("path");
      return { el: s, path: p, amp: 0, t: 0, freq: parseFloat(s.getAttribute("data-freq")) || 138.59 };
    });
    function draw(st) {
      var off = st.amp * Math.sin(st.t * 0.9);
      st.path.setAttribute("d", "M22 0 Q" + (22 + off * 2).toFixed(2) + " 500 22 1000");
    }
    var running = false;
    function loop() {
      var any = false;
      state.forEach(function (st) {
        if (st.amp > 0.05) { st.t += 1; st.amp *= 0.955; draw(st); any = true; }
        else if (st.amp !== 0) { st.amp = 0; draw(st); }
      });
      if (any) requestAnimationFrame(loop); else running = false;
    }
    function pluck(i, strength) {
      var st = state[i];
      if (!reduce) { st.amp = Math.max(st.amp, strength); st.t = 0; if (!running) { running = true; requestAnimationFrame(loop); } }
      if (soundOn && ctx) tone(st.freq);
    }
    function tone(f) {
      var now = ctx.currentTime;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 6;
      lp.frequency.setValueAtTime(f * 14, now); lp.frequency.exponentialRampToValueAtTime(f * 2.5, now + 2.4);
      [0, 2.5, -2].forEach(function (cents, k) {
        var o = ctx.createOscillator(); o.type = k === 0 ? "sawtooth" : "triangle";
        o.frequency.value = f * Math.pow(2, cents / 1200);
        var og = ctx.createGain(); og.gain.value = k === 0 ? 0.55 : 0.3;
        o.connect(og); og.connect(lp); o.start(now); o.stop(now + 3.3);
      });
      lp.connect(g); g.connect(master);
    }
    strings.forEach(function (s, i) {
      s.addEventListener("pointerenter", function () { pluck(i, 9); });
      s.addEventListener("focus", function () { pluck(i, 6); });
    });
    // the tambura cycle: pa, sa, sa, mandra sa, played softly while the page is in view
    var toggle = document.querySelector(".sound-toggle");
    var idx = 0, timer = null, visible = true;
    function cycle() {
      if (!visible) return;
      pluck(idx, soundOn ? 6 : 3.2);
      idx = (idx + 1) % state.length;
    }
    function startCycle(ms) { stopCycle(); timer = setInterval(cycle, ms); }
    function stopCycle() { if (timer) clearInterval(timer); timer = null; }
    if (!reduce) startCycle(1300);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(document.querySelector(".instrument"));
    }
    if (toggle) {
      toggle.addEventListener("click", function () {
        soundOn = !soundOn;
        toggle.setAttribute("aria-pressed", soundOn ? "true" : "false");
        toggle.querySelector(".label").textContent = soundOn ? "Stop the tambura" : "Play the tambura";
        if (soundOn) {
          try {
            if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination); }
            if (ctx.state === "suspended") ctx.resume();
          } catch (e) { soundOn = false; }
          startCycle(1100);
        } else {
          if (reduce) stopCycle(); else startCycle(1300);
        }
      });
    }
  }

  /* ---- copy buttons ---- */
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy"), old = b.textContent;
      function done(msg) { b.textContent = msg; setTimeout(function () { b.textContent = old; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done("Copied"); }, function () { done("Select and copy"); });
      } else done("Select and copy");
    });
  });

  /* ---- living portrait pause ---- */
  document.querySelectorAll(".living").forEach(function (box) {
    var v = box.querySelector("video"), b = box.querySelector(".pause");
    if (!v || !b) return;
    if (reduce) { v.pause(); v.removeAttribute("autoplay"); b.textContent = "Play"; }
    b.addEventListener("click", function () {
      if (v.paused) { v.play(); b.textContent = "Pause"; } else { v.pause(); b.textContent = "Play"; }
    });
  });

  /* ---- gallery filters + lightbox ---- */
  var filters = document.querySelector(".filters");
  if (filters) {
    var figs = document.querySelectorAll(".masonry figure");
    filters.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      filters.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var k = b.getAttribute("data-filter");
      figs.forEach(function (f) { f.hidden = !(k === "all" || f.getAttribute("data-cat") === k); });
    });
  }
  var dlg = document.querySelector("dialog.lightbox");
  if (dlg && dlg.showModal) {
    var dImg = dlg.querySelector("img"), dCap = dlg.querySelector("p");
    document.querySelectorAll("[data-zoom]").forEach(function (b) {
      b.addEventListener("click", function () {
        var img = b.querySelector("img");
        dImg.src = img.currentSrc || img.src; dImg.alt = img.alt;
        dCap.textContent = b.getAttribute("data-zoom") || img.alt;
        dlg.showModal();
      });
    });
    dlg.querySelector(".close").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---- contact letter: composes an email in the visitor's mail app ---- */
  var form = document.querySelector("form.letter");
  if (form) {
    var to = form.getAttribute("data-to");
    var sel = form.querySelector("#subject");
    var m = (location.hash || "").replace("#", "");
    if (sel && m) {
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === m) sel.selectedIndex = i;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var name = form.querySelector("#name").value.trim();
      var email = form.querySelector("#email").value.trim();
      var subj = sel.options[sel.selectedIndex].text;
      var msg = form.querySelector("#message").value.trim();
      var body = msg + "\n\n" + name + "\n" + email;
      var href = "mailto:" + to + "?subject=" + encodeURIComponent("[rsnandakumar.in] " + subj) + "&body=" + encodeURIComponent(body);
      var out = form.querySelector(".form-result");
      out.hidden = false;
      out.innerHTML = "";
      var p = document.createElement("p");
      p.textContent = "Your email app should open with this letter ready to send. If it does not, copy the letter below and send it to " + to + ".";
      var pre = document.createElement("textarea"); pre.readOnly = true; pre.rows = 6; pre.value = "To: " + to + "\nSubject: " + subj + "\n\n" + body;
      pre.setAttribute("aria-label", "Your letter");
      out.appendChild(p); out.appendChild(pre);
      window.location.href = href;
    });
  }
})();

document.querySelectorAll(".rsn .nav a").forEach(function(a){var p=location.pathname.replace(/\/+$/,"")+"/";var h=a.getAttribute("href");if(h===p)a.setAttribute("aria-current","page");});
});
/* ===== menu language, downloads ribbon, float-in motion ===== */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- menu language: English or Kannada, remembered per visitor ---- */
  var sw = document.querySelector(".lang-switch");
  if (sw) {
    var btns = sw.querySelectorAll("button[data-lang]");
    var setLang = function (l, save) {
      if (l === "kn") root.setAttribute("data-menu-lang", "kn"); else root.removeAttribute("data-menu-lang");
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-lang") === l ? "true" : "false"); });
      if (save) { try { localStorage.setItem("rsn-menu-lang", l); } catch (e) {} }
    };
    setLang(root.getAttribute("data-menu-lang") === "kn" ? "kn" : "en", false);
    btns.forEach(function (b) { b.addEventListener("click", function () { setLang(b.getAttribute("data-lang"), true); }); });
  }

  /* ---- downloads ribbon ---- */
  var dl = document.querySelector(".dl");
  if (dl) {
    var tab = dl.querySelector(".dl-tab"), panel = dl.querySelector(".dl-panel"), scrim = dl.querySelector(".dl-scrim");
    var isOpen = function () { return dl.classList.contains("open"); };
    var open = function (viaKey) {
      dl.classList.add("open"); tab.setAttribute("aria-expanded", "true"); panel.removeAttribute("inert");
      if (viaKey) { var first = panel.querySelector("a"); if (first) setTimeout(function () { first.focus(); }, 60); }
    };
    var close = function (refocus) {
      dl.classList.remove("open"); tab.setAttribute("aria-expanded", "false"); panel.setAttribute("inert", "");
      if (refocus) tab.focus();
    };
    panel.setAttribute("inert", "");
    tab.addEventListener("click", function (e) { if (isOpen()) close(false); else open(e.detail === 0); });
    if (scrim) scrim.addEventListener("click", function () { close(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) close(true); });
    document.addEventListener("pointerdown", function (e) { if (isOpen() && !dl.contains(e.target)) close(false); });
    panel.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      var links = Array.prototype.slice.call(panel.querySelectorAll("a")), i = links.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault();
      links[(i + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length].focus();
    });
  }

  if (reduce || !("IntersectionObserver" in window)) return;

  /* ---- float in and settle: blocks below the fold rise as they arrive ---- */
  var main = document.querySelector(".rsn main") || document.querySelector("main");
  if (main) {
    var sel = [
      "h1", "h2", "h3", ".eyebrow", ".invocation", "p", "blockquote", "figure", ".emblem", ".doorway",
      ".btn", ".row", ".door", ".leaf", ".pothi", ".notice", ".event", ".video", ".chain", ".living",
      ".quad > div", ".paths > div", ".mala > li", ".srii > li", ".timeline li", ".masonry figure",
      "ul:not([class])", "ol:not([class])", "table", "form", "dl"
    ].join(",");
    var picked = Array.prototype.filter.call(main.querySelectorAll(sel), function (el) {
      var a = el.parentElement;
      while (a && a !== main) { if (a.matches(sel)) return false; a = a.parentElement; }
      return true;
    });
    var vh = window.innerHeight;
    var later = picked.filter(function (el) { return el.getBoundingClientRect().top > vh * 0.92; });
    later.forEach(function (el) { el.classList.add("rise"); });
    var io = new IntersectionObserver(function (entries) {
      var arriving = entries.filter(function (en) { return en.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; });
      arriving.forEach(function (en, i) {
        var el = en.target;
        el.style.setProperty("--rise-d", Math.min(i, 6) * 0.09 + "s");
        el.classList.add("in");
        io.unobserve(el);
        setTimeout(function () { el.classList.remove("rise", "in"); el.style.removeProperty("--rise-d"); }, 2200 + Math.min(i, 6) * 90);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    later.forEach(function (el) { io.observe(el); });
  }

  /* ---- footer painting: rises from the dusk and settles into colour with the scroll ---- */
  var paint = document.querySelector(".rsn .site-foot .painting");
  if (paint) {
    var ticking = false, live = false;
    var update = function () {
      ticking = false;
      var r = paint.getBoundingClientRect(), h = window.innerHeight;
      // 0 as the painting's top edge enters the screen, 1 once the whole painting is in view
      var p = (h - r.top - r.height * 0.15) / Math.max(1, r.height * 0.95);
      p = Math.max(0, Math.min(1, p));
      p = 1 - Math.pow(1 - p, 2);
      paint.style.setProperty("--p", p.toFixed(3));
    };
    var onScroll = function () { if (live && !ticking) { ticking = true; requestAnimationFrame(update); } };
    new IntersectionObserver(function (es) { live = es[0].isIntersecting; if (live) onScroll(); }, { rootMargin: "120px 0px" }).observe(paint);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    paint.style.setProperty("--p", "0");
    update();
  }
});

/* ===== swara trail: sa ri ga ma pa dha ni follow the pointer ===== */
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var f = document.createElement("link"); f.rel = "stylesheet";
  f.href = "https://fonts.googleapis.com/css2?family=Kalam:wght@300&display=swap&text=" + encodeURIComponent("सरिगमपधनि");
  document.head.appendChild(f);

  var start = function () {
    var SW = ["स", "रि", "ग", "म", "प", "ध", "नि"];
    var layer = document.createElement("div"); layer.className = "rsn-swara-layer"; layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    // keep the trail out of the header bar: clip the layer to below the header
    var head = document.querySelector(".rsn .site-head");
    var clipTop = function () {
      var b = head ? Math.max(0, head.getBoundingClientRect().bottom) : 0;
      layer.style.clipPath = "inset(" + b.toFixed(1) + "px 0 0 0)";
    };
    clipTop();
    window.addEventListener("scroll", clipTop, { passive: true });
    window.addEventListener("resize", clipTop);
    var notes = SW.map(function (s) { var el = document.createElement("span"); el.className = "rsn-swara"; el.textContent = s; layer.appendChild(el); return { el: el, x: -99, y: -99, lit: 0 }; });
    var path = [], lastMove = 0, live = false, raf = 0;
    // sa always follows right behind the pointer, so a click lights the sa there.
    // arohana (moving right), from the pointer back: sa ri ga ma pa dha ni.
    // avarohana (moving left), from the pointer back: sa ni dha pa ma ga ri.
    var dir = 1, vx = 0, GAP = 34, LEAD = 24, AMP = 9;

    var addPoint = function (x, y) {
      if (path.length) { vx = vx * 0.8 + (x - path[0].x) * 0.2; if (vx > 1.2) dir = 1; else if (vx < -1.2) dir = -1; }
      if (!path.length || Math.hypot(x - path[0].x, y - path[0].y) > 2) path.unshift({ x: x, y: y });
      if (path.length > 160) path.length = 160;
      if (!live) { vx = 0; notes.forEach(function (n) { n.x = x; n.y = y; }); }
      lastMove = performance.now(); live = true;
      if (!raf) { clipTop(); raf = requestAnimationFrame(tick); }
    };
    var along = function (d) {
      var acc = 0;
      for (var i = 0; i < path.length - 1; i++) {
        var a = path[i], b = path[i + 1], seg = Math.hypot(b.x - a.x, b.y - a.y);
        if (acc + seg >= d) { var t = (d - acc) / seg; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (a.x - b.x) / seg, dy: (a.y - b.y) / seg }; }
        acc += seg;
      }
      var p = path[path.length - 1], q = path[path.length - 2] || p, L = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      return { x: p.x, y: p.y, dx: (q.x - p.x) / L, dy: (q.y - p.y) / L };
    };
    var tick = function (now) {
      raf = 0;
      var idle = now - lastMove, fade = idle < 700 ? 1 : Math.max(0, 1 - (idle - 700) / 600), t = now / 1000;
      notes.forEach(function (n, k) {
        var i = k === 0 ? 0 : (dir > 0 ? k : notes.length - k);   // slot: 0 is next to the pointer
        var p = along(LEAD + i * GAP);
        var wave = Math.sin(t * 5.5 - i * 0.9) * AMP * (0.5 + 0.5 * fade);
        var tx = p.x - p.dy * wave, ty = p.y + p.dx * wave;
        n.x += (tx - n.x) * 0.32; n.y += (ty - n.y) * 0.32;
        var o = fade * (1 - i * 0.07), sc = 1;
        if (n.lit) {
          var a = (now - n.lit) / 1200;
          if (a >= 1) { n.lit = 0; n.el.classList.remove("lit"); }
          else { sc = 1 + 0.9 * Math.sin(Math.PI * Math.min(1, a * 1.6)) * (1 - a * 0.4); o = 1; }
        }
        n.el.style.opacity = o.toFixed(3);
        n.el.style.transform = "translate(" + n.x.toFixed(1) + "px," + n.y.toFixed(1) + "px) translate(-50%,-50%) rotate(" + (Math.sin(t * 3 - i) * 6).toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
      });
      if (fade > 0) raf = requestAnimationFrame(tick); else { live = false; path.length = 0; }
    };
    var lightSa = function () {
      var now = performance.now();
      notes[0].lit = now; notes[0].el.classList.add("lit");
      lastMove = now + 600;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", function (e) { addPoint(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) addPoint(t.clientX, t.clientY); }, { passive: true });
    window.addEventListener("pointerdown", function (e) { addPoint(e.clientX, e.clientY); lightSa(); }, { passive: true });
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
