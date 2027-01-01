(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Nav gets a thin line once the page is scrolled.
  var nav = doc.querySelector(".nav");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 8); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Reveal on scroll (everything is visible straight away if the browser cannot observe or motion is reduced).
  var items = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el, i) {
      // light stagger for neighbours in the gallery
      if (el.parentElement && el.parentElement.id === "gallery") el.style.setProperty("--d", (i % 4) * 140 + "ms");
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Scroll: thin progress line, slow hero photo, and the portfolio wall drifting at two speeds.
  var bar = doc.getElementById("progress");
  var heroBg = doc.querySelector(".hero-bg");
  var wall = Array.prototype.slice.call(doc.querySelectorAll("#gallery > li"));
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, max = Math.max(1, doc.documentElement.scrollHeight - window.innerHeight);
    if (bar) bar.style.transform = "scaleX(" + Math.min(1, y / max).toFixed(4) + ")";
    if (reduce) return;
    if (heroBg && y < window.innerHeight * 1.2) heroBg.style.translate = "0 " + Math.min(110, y * 0.22).toFixed(1) + "px";
    var mid = window.innerHeight / 2;
    wall.forEach(function (li, i) {
      var r = li.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      var d = (r.top + r.height / 2 - mid) * (i % 2 ? -0.06 : 0.06);
      li.style.translate = "0 " + Math.max(-34, Math.min(34, d)).toFixed(1) + "px";
    });
  }
  function request() { if (!ticking) { ticking = true; window.requestAnimationFrame(frame); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  frame();

  // Photos lean a little toward the pointer (mouse only).
  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    doc.querySelectorAll("#gallery .tile").forEach(function (t) {
      t.addEventListener("pointermove", function (e) {
        var r = t.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        t.classList.add("tilting");
        t.style.setProperty("--ry", (px * 7).toFixed(2) + "deg");
        t.style.setProperty("--rx", (-py * 7).toFixed(2) + "deg");
      });
      t.addEventListener("pointerleave", function () {
        t.classList.remove("tilting");
        t.style.setProperty("--ry", "0deg"); t.style.setProperty("--rx", "0deg");
      });
    });
  }

  // Reels: play muted while on screen, tap one to hear it (only one has sound at a time).
  var reels = Array.prototype.slice.call(doc.querySelectorAll(".reel-btn"));
  if (reels.length) {
    var vo = "IntersectionObserver" in window && !reduce ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target.querySelector("video");
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
      });
    }, { threshold: 0.6 }) : null;
    reels.forEach(function (b) {
      var v = b.querySelector("video"), tag = b.querySelector(".reel-sound");
      if (vo) vo.observe(b);
      b.addEventListener("click", function () {
        var willPlay = v.muted || v.paused;
        reels.forEach(function (o) {
          var ov = o.querySelector("video");
          if (o !== b) { ov.muted = true; o.classList.remove("on"); o.querySelector(".reel-sound").textContent = "Sound off"; }
        });
        if (willPlay) { v.muted = false; v.play().catch(function () {}); b.classList.add("on"); tag.textContent = "Sound on"; }
        else { v.muted = true; b.classList.remove("on"); tag.textContent = "Sound off"; }
      });
    });
  }

  // Full-screen viewer for the gallery.
  var viewer = doc.getElementById("viewer");
  var tiles = Array.prototype.slice.call(doc.querySelectorAll("#gallery .tile"));
  if (!viewer || !tiles.length || typeof viewer.showModal !== "function") return; // links still open the photo itself

  var img = doc.getElementById("v-img");
  var cap = doc.getElementById("v-cap");
  var count = doc.getElementById("v-count");
  var current = 0, opener = null;

  function show(i) {
    current = (i + tiles.length) % tiles.length;
    var a = tiles[current], thumb = a.querySelector("img");
    img.classList.remove("swap"); void img.offsetWidth; img.classList.add("swap");
    img.src = a.getAttribute("href");
    img.alt = thumb ? thumb.alt : "";
    cap.textContent = thumb ? thumb.alt : "";
    count.textContent = (current + 1) + " / " + tiles.length;
    [current + 1, current - 1].forEach(function (n) { // warm the neighbours
      var t = tiles[(n + tiles.length) % tiles.length];
      new Image().src = t.getAttribute("href");
    });
  }
  function open(i, from) {
    opener = from || null;
    show(i);
    if (!viewer.open) viewer.showModal();
    doc.documentElement.style.overflow = "hidden";
  }
  function close() { if (viewer.open) viewer.close(); }

  tiles.forEach(function (a, i) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let "open in new tab" work
      e.preventDefault();
      open(i, a);
    });
  });
  viewer.addEventListener("close", function () {
    doc.documentElement.style.overflow = "";
    img.removeAttribute("src");
    if (opener) opener.focus({ preventScroll: true });
  });
  viewer.querySelector(".v-close").addEventListener("click", close);
  viewer.querySelector(".v-prev").addEventListener("click", function () { show(current - 1); });
  viewer.querySelector(".v-next").addEventListener("click", function () { show(current + 1); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer) close(); }); // click on the dark area
  doc.addEventListener("keydown", function (e) {
    if (!viewer.open) return;
    if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
  });

  // Swipe left/right on phones.
  var x0 = null;
  viewer.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
  viewer.addEventListener("pointerup", function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 60) show(current + (dx < 0 ? 1 : -1));
  });
  viewer.addEventListener("pointercancel", function () { x0 = null; });
})();
