/* =========================================================
   Festive fireworks + greeting (sits under the snow, never takes clicks).
   December 1–31   : fireworks with "Merry Christmas"
   January 1–7     : fireworks with "Happy New Year", the old year's last
                     two digits burst away and the new ones form from a firework
   Other dates     : nothing.
   Preview any time: add ?festive=christmas or ?festive=newyear to the URL.
   To remove: delete this file and its <script> tag in each page.
   ========================================================= */
(function () {
  var q = location.search.match(/[?&]festive=(\w+)/);
  var now = new Date();
  var mode = null;
  if (q) mode = q[1];
  else if (now.getMonth() === 11) mode = "christmas";
  else if (now.getMonth() === 0 && now.getDate() <= 7) mode = "newyear";
  if (mode !== "christmas" && mode !== "newyear") return;

  var toYear = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  var fromYear = toYear - 1;

  // the greeting uses the site's handwriting font; load it on pages that don't already
  if (!document.querySelector('link[href*="Dancing+Script"]')) {
    var fl = document.createElement("link");
    fl.rel = "stylesheet";
    fl.href = "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600&display=swap";
    document.head.appendChild(fl);
  }

  var canvas = document.createElement("canvas");
  canvas.className = "festive";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:54;";
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var w = 0, h = 0, dpr = 1, unit = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    unit = Math.max(0.55, Math.min(w, h) / 800);   // scales burst size to the screen
  }
  window.addEventListener("resize", resize);
  resize();

  var COLORS = ["#F5B21B", "#FFD45E", "#FF8A1F", "#FFFFFF", "#FF4D5E", "#4DE38B", "#5EC8FF", "#C792FF"];
  var GOLD = "#F5B21B";
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  var parts = [];     // sparks and digit particles
  var rockets = [];

  function burst(x, y, color, n, power) {
    n = n || Math.round(rnd(55, 85));
    power = (power || 1) * unit;
    var twin = Math.random() < 0.35 ? pick(COLORS) : null;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = rnd(90, 300) * power;
      parts.push({
        kind: "spark", x: x, y: y, px: x, py: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, max: rnd(1.3, 2.1), size: rnd(1.8, 2.8) * Math.max(unit, 0.85),
        color: twin && i % 2 ? twin : color
      });
    }
  }

  function launch(tx, ty, color, onBurst) {
    rockets.push({
      sx: tx + rnd(-0.08, 0.08) * w, sy: h + 10, tx: tx, ty: ty,
      x: 0, y: 0, t: 0, dur: rnd(0.75, 1.05), color: color || pick(COLORS), onBurst: onBurst
    });
  }

  function randomFirework() {
    launch(rnd(0.1, 0.9) * w, rnd(0.08, 0.38) * h, pick(COLORS));
  }

  /* ---------- text helpers ---------- */
  var HEAD = '"Archivo", "Barlow Condensed", "Arial Narrow", sans-serif';
  var SCRIPT = '"Dancing Script", "Brush Script MT", cursive';

  // pixel positions of a string drawn at (x, baseline), sampled every `step` px
  function samplePoints(str, font, size, x, baseline, step) {
    var oc = document.createElement("canvas"), c = oc.getContext("2d");
    c.font = font;
    var W = Math.ceil(c.measureText(str).width) + 8, H = Math.ceil(size * 1.4);
    oc.width = W; oc.height = H;
    c.font = font; c.textBaseline = "alphabetic"; c.fillStyle = "#fff";
    c.fillText(str, 4, size * 1.1);
    var d = c.getImageData(0, 0, W, H).data, pts = [];
    for (var yy = 0; yy < H; yy += step)
      for (var xx = 0; xx < W; xx += step)
        if (d[(yy * W + xx) * 4 + 3] > 140) pts.push({ x: x + xx - 4, y: baseline - size * 1.1 + yy });
    return pts;
  }

  function glowText(str, font, x, y, color, alpha, align) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = font; ctx.textAlign = align || "center"; ctx.textBaseline = "alphabetic";
    ctx.shadowColor = "rgba(245,178,27,0.85)"; ctx.shadowBlur = 22;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.shadowBlur = 0;
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  /* ---------- the opening show ---------- */
  var show = null;   // { t, dur, ... } while the greeting is on screen

  function startShow() {
    var dur = mode === "newyear" ? 10.5 : 7.5;
    show = { t: 0, dur: dur, nextFw: 0.2, fired: {} };
    if (mode === "newyear") {
      var S = Math.round(Math.min(w * 0.24, h * 0.2, 170));
      var font = "800 " + S + "px " + HEAD;
      ctx.font = font;
      var full = ctx.measureText(String(fromYear)).width;
      var x0 = (w - full) / 2;
      var prefix = String(fromYear).slice(0, 2);
      var xTail = x0 + ctx.measureText(prefix).width;
      var base = h * 0.5 + S * 0.35;
      var step = Math.max(3, Math.round(S / 30));
      show.year = {
        S: S, font: font, x0: x0, base: base, prefix: prefix,
        oldPts: samplePoints(String(fromYear).slice(2), font, S, xTail, base, step),
        newPts: samplePoints(String(toYear).slice(2), font, S, xTail, base, step),
        tailCx: xTail + (full - (xTail - x0)) / 2, tailCy: base - S * 0.38,
        dot: step * 0.55
      };
    }
  }

  function updateShow(dt) {
    var s = show; s.t += dt;
    var t = s.t;

    // steady stream of fireworks during the greeting
    if (t >= s.nextFw && t < s.dur - 1) { randomFirework(); s.nextFw = t + rnd(0.35, 0.7); }

    if (mode === "newyear") {
      var Y = s.year;
      // old digits appear as glowing dots
      if (!s.fired.old && t > 0.5) {
        s.fired.old = true;
        Y.oldPts.forEach(function (p) {
          parts.push({ kind: "digit", x: p.x, y: p.y, size: Y.dot, color: GOLD, born: 0.5 });
        });
      }
      // ...then burst away like a cracker
      if (!s.fired.pop && t > 2.4) {
        s.fired.pop = true;
        burst(Y.tailCx, Y.tailCy, "#FFFFFF", 40, 1.2);
        parts.forEach(function (p) {
          if (p.kind !== "digit") return;
          var a = Math.atan2(p.y - Y.tailCy, p.x - Y.tailCx) + rnd(-0.4, 0.4);
          var sp = rnd(120, 320) * unit;
          p.kind = "spark"; p.px = p.x; p.py = p.y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 60 * unit;
          p.life = 0; p.max = rnd(0.9, 1.5); p.color = pick(["#F5B21B", "#FFD45E", "#FF8A1F", "#FFFFFF"]);
        });
      }
      // a rocket climbs and its burst settles into the new digits
      if (!s.fired.rocket && t > 3.0) {
        s.fired.rocket = true;
        rockets.push({
          sx: Y.tailCx, sy: h + 10, tx: Y.tailCx, ty: Y.tailCy, x: 0, y: 0, t: 0, dur: 0.9, color: GOLD,
          onBurst: function (bx, by) {
            burst(bx, by, "#FFD45E", 50, 1.3);
            Y.newPts.forEach(function (p) {
              var a = Math.random() * Math.PI * 2, sp = rnd(90, 260) * unit;
              parts.push({
                kind: "form", x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                tx: p.x, ty: p.y, k: 0, fx: 0, fy: 0, size: Y.dot, color: GOLD, life: 0, tw: Math.random() * 6
              });
            });
          }
        });
      }
    }
  }

  function drawShowText() {
    var s = show, t = s.t, dur = s.dur;
    var fadeIn = function (start, len) { return Math.max(0, Math.min(1, (t - start) / len)); };
    var out = Math.max(0, Math.min(1, (dur - t) / 1.2));

    // soft dark veil so the greeting reads over the hero picture
    var veil = Math.min(fadeIn(0, 0.6), out) * 0.5;
    if (veil > 0) {
      ctx.fillStyle = "rgba(6,9,16," + veil + ")";
      ctx.fillRect(0, 0, w, h);
    }

    var big = Math.round(Math.min(w * 0.13, 96));
    var small = Math.round(Math.max(13, Math.min(w * 0.035, 20)));
    if (mode === "christmas") {
      var a = Math.min(fadeIn(0.5, 1), out);
      glowText("Merry Christmas", "600 " + big + "px " + SCRIPT, w / 2, h * 0.46, "#FFD45E", a);
      glowText("from K V Paulose and Sons", "600 " + small + "px " + HEAD, w / 2, h * 0.46 + big * 0.75, "#FFFFFF", a * 0.9);
    } else {
      var Y = s.year;
      var yearA = Math.min(fadeIn(0.5, 0.6), out);
      glowText(Y.prefix, Y.font, Y.x0, Y.base, GOLD, yearA, "left");
      var hA = Math.min(fadeIn(4.6, 1), out);
      glowText("Happy New Year", "600 " + big + "px " + SCRIPT, w / 2, Y.base - Y.S * 1.15, "#FFFFFF", hA);
      glowText("from K V Paulose and Sons", "600 " + small + "px " + HEAD, w / 2, Y.base + small * 2.2, "#FFFFFF", hA * 0.9);
    }
  }

  /* ---------- main loop ---------- */
  var running = true, last = 0, ambientNext = 3, ambientT = 0, idle = false;

  function frame(ts) {
    if (!running) return;
    var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
    last = ts;

    if (show) {
      updateShow(dt);
      if (show.t > show.dur) show = null;
    } else {
      // after the greeting: an occasional firework while the top of the page is in view
      ambientT += dt;
      if (ambientT > ambientNext) {
        ambientT = 0; ambientNext = rnd(2.5, 5);
        if (window.scrollY < h * 0.9) randomFirework();
      }
    }

    var busy = show || rockets.length || parts.length;
    if (!busy) {
      if (!idle) { ctx.clearRect(0, 0, w, h); idle = true; }
      requestAnimationFrame(frame);
      return;
    }
    idle = false;
    ctx.clearRect(0, 0, w, h);
    if (show) drawShowText();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = 140 * unit;   // gravity

    // rockets
    for (var r = rockets.length - 1; r >= 0; r--) {
      var R = rockets[r];
      R.t += dt;
      var k = Math.min(1, R.t / R.dur), e = 1 - Math.pow(1 - k, 2);
      R.x = R.sx + (R.tx - R.sx) * e; R.y = R.sy + (R.ty - R.sy) * e;
      ctx.fillStyle = "#FFF4D6";
      ctx.beginPath(); ctx.arc(R.x, R.y, 2.2 * Math.max(unit, 0.8), 0, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.8) parts.push({ kind: "spark", x: R.x, y: R.y, px: R.x, py: R.y, vx: rnd(-20, 20), vy: rnd(20, 60), life: 0, max: 0.45, size: 1.2, color: "#FFB347" });
      if (k >= 1) {
        rockets.splice(r, 1);
        if (R.onBurst) R.onBurst(R.x, R.y); else burst(R.x, R.y, R.color);
      }
    }

    // particles
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      if (p.kind === "spark") {
        p.life += dt;
        if (p.life >= p.max) { parts.splice(i, 1); continue; }
        p.px = p.x; p.py = p.y;
        p.vx *= Math.pow(0.35, dt); p.vy = p.vy * Math.pow(0.35, dt) + g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        var al = 1 - p.life / p.max;
        ctx.globalAlpha = al;
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "digit" || p.kind === "form") {
        var a2 = 1;
        if (p.kind === "form") {
          p.life += dt;
          if (p.life < 0.35) {           // fly out with the burst first
            p.vx *= Math.pow(0.2, dt); p.vy *= Math.pow(0.2, dt);
            p.x += p.vx * dt; p.y += p.vy * dt; p.fx = p.x; p.fy = p.y;
          } else {                        // then settle into the digit
            p.k = Math.min(1, p.k + dt / 1.1);
            var ek = 1 - Math.pow(1 - p.k, 3);
            p.x = p.fx + (p.tx - p.fx) * ek; p.y = p.fy + (p.ty - p.fy) * ek;
          }
          if (!show) {                    // greeting over: fade the digits out
            p.fade = (p.fade || 1) - dt / 1.2;
            if (p.fade <= 0) { parts.splice(i, 1); continue; }
            a2 = p.fade;
          } else if (show.t > show.dur - 1.2) {
            a2 = Math.max(0, (show.dur - show.t) / 1.2);
          }
          a2 *= 0.75 + 0.25 * Math.sin(p.life * 8 + p.tw);
        } else if (show) {
          a2 = Math.min(1, (show.t - p.born) / 0.5);
        }
        ctx.globalAlpha = Math.max(0, a2);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  });

  // start after the opening "Hello" screen on the home page, or straight away elsewhere
  function go() {
    var fontsReady = document.fonts && document.fonts.load
      ? document.fonts.load('600 40px "Dancing Script"').catch(function () {})
      : Promise.resolve();
    Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () {
      resize();
      startShow();
      requestAnimationFrame(frame);
    });
  }
  function whenLoaded() {
    if (window.kvpLoader && window.kvpLoader.then) window.kvpLoader.then(function () { setTimeout(go, 700); });
    else setTimeout(go, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", whenLoaded);
  else whenLoaded();
})();
