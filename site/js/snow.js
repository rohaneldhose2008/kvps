/* =========================================================
   Falling snow — a light, decorative overlay.
   One fixed canvas that never takes clicks (pointer-events: none).
   Off for visitors who ask for reduced motion.
   To remove: delete this file and its <script> tag in each page.
   ========================================================= */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var canvas = document.createElement("canvas");
  canvas.className = "snow";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:55;";
  document.body.appendChild(canvas);

  var ctx = canvas.getContext("2d");
  var flakes = [];
  var w = 0, h = 0, dpr = 1;
  var running = true;
  var last = 0;

  function count() {
    // fewer flakes on small screens so phones stay smooth
    return Math.round(Math.min(110, Math.max(35, (w * h) / 16000)));
  }

  function makeFlake(startAnywhere) {
    var r = 1 + Math.random() * 2.6;               // radius in CSS px
    return {
      x: Math.random() * w,
      y: startAnywhere ? Math.random() * h : -10 - Math.random() * h * 0.3,
      r: r,
      speed: 18 + r * 14 + Math.random() * 14,     // px per second, bigger = faster
      sway: 10 + Math.random() * 22,               // sideways drift amplitude
      swaySpeed: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.55 + Math.random() * 0.4
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var target = count();
    while (flakes.length < target) flakes.push(makeFlake(true));
    if (flakes.length > target) flakes.length = target;
  }

  function frame(t) {
    if (!running) return;
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
    last = t;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.speed * dt;
      f.phase += f.swaySpeed * dt;
      var x = f.x + Math.sin(f.phase) * f.sway;
      if (f.y - f.r > h) { flakes[i] = makeFlake(false); continue; }
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      // a soft grey edge keeps white flakes visible on the light sections too
      ctx.shadowColor = "rgba(40,45,55,0.35)";
      ctx.shadowBlur = 3;
      ctx.fillStyle = "rgba(255,255,255," + f.alpha + ")";
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  // pause while the tab is hidden
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  });

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(frame);
})();
