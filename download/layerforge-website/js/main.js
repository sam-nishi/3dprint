/* LayerForge 3D — shared site behaviour
   Progressive enhancement only: every feature degrades gracefully.
   Heavy scroll effects are gated to fine-pointer devices >= 760px with
   no prefers-reduced-motion, so phones get a light, fast experience. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var capable = window.matchMedia("(min-width: 760px) and (pointer: fine)").matches;

  /* ---- Header state on scroll ------------------------------------------ */
  var header = document.querySelector(".site-header");
  function onScrollHeader() {
    if (window.scrollY > 24) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---- Mobile menu ------------------------------------------------------ */
  var burger = document.querySelector(".burger");
  var menu = document.querySelector(".mobile-menu");
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });
  }

  /* ---- Reveal on scroll ------------------------------------------------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in-view"); });
  }

  /* ---- Animated counters ------------------------------------------------ */
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    var decimals = (el.getAttribute("data-decimals") || "0") | 0;
    if (reduceMotion) { el.textContent = prefix + target.toFixed(decimals) + suffix; return; }
    var start = performance.now(), dur = 1400;
    function tick(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = document.querySelectorAll(".stat-num[data-count]");
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(animateCounter);
  }

  /* ---- "Layers print as you scroll" demo -------------------------------- */
  var lab = document.querySelector(".print-lab");
  if (lab) {
    var visual = lab.querySelector(".print-visual");
    var readout = lab.querySelector(".print-readout");

    // Build the layer stack always — animation only decides HOW it fills in
    var layers = [];
    if (visual && !visual.querySelector(".print-stack")) {
      var stack = document.createElement("div");
      stack.className = "print-stack";
      for (var i = 0; i < 18; i++) {
        var l = document.createElement("div");
        l.className = "print-layer";
        stack.appendChild(l);
      }
      visual.appendChild(stack);
    }
    layers = Array.prototype.slice.call(lab.querySelectorAll(".print-layer"));

    if (capable && !reduceMotion) {
      function updateLayers() {
        var rect = lab.getBoundingClientRect();
        var vh = window.innerHeight;
        // progress: 0 when the lab enters the viewport, 1 when it leaves
        var progress = Math.min(Math.max((vh - rect.top) / (vh + rect.height), 0), 1);
        var visible = Math.round(progress * layers.length);
        layers.forEach(function (layer, idx) {
          layer.classList.toggle("on", idx < visible);
        });
        if (readout) {
          readout.textContent = "LAYER " + visible + " / " + layers.length +
            " — " + Math.round(progress * 100) + "%";
        }
      }

      var ticking = false;
      window.addEventListener("scroll", function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(function () { updateLayers(); ticking = false; });
        }
      }, { passive: true });
      updateLayers();
    } else {
      // Fallback (mobile / reduced motion): show the finished print statically
      layers.forEach(function (l) { l.classList.add("on"); });
      if (readout) readout.textContent = "PRINT COMPLETE";
    }
  }

  /* ---- Footer year ------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
