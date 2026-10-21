document.addEventListener("DOMContentLoaded",function(){(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- mobile menu ---- */
  var btn = document.querySelector(".menu-btn"), nav = document.getElementById("site-nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Close" : "Menu";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.textContent = "Menu"; btn.focus(); }
    });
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