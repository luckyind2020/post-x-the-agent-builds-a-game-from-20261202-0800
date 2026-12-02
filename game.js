// Meteor Dodge — a tiny browser game built from ONE prompt:
// "Build a tiny browser game: pilot a rocket with arrow keys, dodge falling
//  meteors for 60 seconds, score and game over screen."
//
// No dependencies, no network. Open index.html in any browser.
// Move: ← → or A / D, mouse, or touch drag. Start: Space / Enter / tap.
// ?demo=1 starts the game immediately with a seeded autopilot (for the video).

(function () {
  'use strict';

  var VW = 540, VH = 960; // virtual playfield, scaled to the canvas
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var params = new URLSearchParams(location.search);
  var DEMO = params.get('demo') === '1';

  // Seeded RNG so the demo run plays the same way every time.
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rng = DEMO ? mulberry32(20261202) : Math.random;

  var state = 'title'; // title | playing | over
  var score = 0, best = 0, lives = 3, timeLeft = 60;
  var rocket = { x: VW / 2, y: VH - 130, w: 56, h: 76, vx: 0 };
  var meteors = [], stars = [], particles = [];
  var keys = {};
  var spawnT = 0, starT = 0, elapsed = 0, invulnT = 0, shakeT = 0;
  var trail = [];

  try { best = parseInt(localStorage.getItem('meteor-dodge-best') || '0', 10) || 0; } catch (e) { best = 0; }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
  }
  addEventListener('resize', resize);
  resize();

  function reset() {
    score = 0; lives = 3; timeLeft = 60; elapsed = 0;
    meteors = []; stars = []; particles = []; trail = [];
    rocket.x = VW / 2; rocket.vx = 0;
    spawnT = 0; starT = 4; invulnT = 0; shakeT = 0;
  }

  function start() {
    reset();
    state = 'playing';
  }

  function spawnMeteor() {
    var r = 16 + rng() * 26;
    meteors.push({
      x: r + rng() * (VW - 2 * r),
      y: -r - 10,
      r: r,
      vy: 170 + rng() * 160 + elapsed * 2.2,
      vx: (rng() - 0.5) * 60,
      rot: rng() * Math.PI * 2,
      vr: (rng() - 0.5) * 3,
      crag: Math.floor(rng() * 3)
    });
  }

  function spawnStar() {
    stars.push({ x: 30 + rng() * (VW - 60), y: -20, r: 16, vy: 140, pulse: 0 });
  }

  function explode(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = rng() * Math.PI * 2, s = 60 + rng() * 220;
      particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + rng() * 0.4, t: 0, color: color, r: 2 + rng() * 4 });
    }
  }

  function hit() {
    lives -= 1;
    invulnT = 2;
    shakeT = 0.35;
    explode(rocket.x, rocket.y, '#ff5a4e', 26);
    if (lives <= 0) {
      state = 'over';
      if (score > best) {
        best = score;
        try { localStorage.setItem('meteor-dodge-best', String(best)); } catch (e) {}
      }
    }
  }

  function update(dt) {
    if (state !== 'playing') return;
    elapsed += dt;
    timeLeft = Math.max(0, 60 - elapsed);
    if (timeLeft <= 0) {
      state = 'over';
      if (score > best) {
        best = score;
        try { localStorage.setItem('meteor-dodge-best', String(best)); } catch (e) {}
      }
      return;
    }
    if (invulnT > 0) invulnT -= dt;
    if (shakeT > 0) shakeT -= dt;

    // Steering: keys, pointer, or the demo autopilot.
    var target = null;
    if (DEMO) {
      // Steer toward the widest gap among the meteors nearest the rocket.
      var danger = null, dangerD = 1e9;
      for (var i = 0; i < meteors.length; i++) {
        var m = meteors[i];
        var dy = rocket.y - m.y;
        if (dy > 0 && dy < dangerD) { dangerD = dy; danger = m; }
      }
      if (danger) {
        var left = danger.x < VW / 2;
        target = left ? Math.min(VW - 40, danger.x + 150) : Math.max(40, danger.x - 150);
      } else {
        target = VW / 2;
      }
    }
    var speed = 460;
    if (target !== null) {
      var dx = target - rocket.x;
      rocket.vx = Math.max(-speed, Math.min(speed, dx * 6));
    } else if (keys.ArrowLeft || keys.KeyA) {
      rocket.vx = -speed;
    } else if (keys.ArrowRight || keys.KeyD) {
      rocket.vx = speed;
    } else {
      rocket.vx *= 0.82;
      if (Math.abs(rocket.vx) < 5) rocket.vx = 0;
    }
    rocket.x += rocket.vx * dt;
    rocket.x = Math.max(34, Math.min(VW - 34, rocket.x));
    trail.push({ x: rocket.x, y: rocket.y + 34 });
    if (trail.length > 14) trail.shift();

    spawnT -= dt;
    if (spawnT <= 0) {
      spawnMeteor();
      spawnT = Math.max(0.28, 0.72 - elapsed * 0.007);
      if (rng() < 0.3) spawnMeteor();
    }
    starT -= dt;
    if (starT <= 0) { spawnStar(); starT = 5 + rng() * 4; }

    for (var j = meteors.length - 1; j >= 0; j--) {
      var mt = meteors[j];
      mt.y += mt.vy * dt; mt.x += mt.vx * dt; mt.rot += mt.vr * dt;
      if (mt.y - mt.r > VH) { meteors.splice(j, 1); score += 1; continue; }
      var ddx = mt.x - rocket.x, ddy = mt.y - rocket.y;
      var rr = mt.r * 0.82 + 20;
      if (invulnT <= 0 && ddx * ddx + ddy * ddy < rr * rr) {
        meteors.splice(j, 1);
        hit();
      }
    }
    for (var k = stars.length - 1; k >= 0; k--) {
      var st = stars[k];
      st.y += st.vy * dt; st.pulse += dt * 6;
      if (st.y - st.r > VH) { stars.splice(k, 1); continue; }
      var sdx = st.x - rocket.x, sdy = st.y - rocket.y;
      if (sdx * sdx + sdy * sdy < (st.r + 26) * (st.r + 26)) {
        stars.splice(k, 1);
        score += 5;
        explode(st.x, st.y, '#ffd94a', 16);
      }
    }
    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      pt.t += dt;
      if (pt.t >= pt.life) { particles.splice(p, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt;
    }
  }

  function drawStarShape(x, y, r, rot) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = rot + (i * Math.PI) / 5 - Math.PI / 2;
      var rad = (i % 2 === 0) ? r : r * 0.45;
      var px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawMeteor(m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    ctx.fillStyle = '#8a6f5c';
    ctx.beginPath();
    var n = 9;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var rr = m.r * (0.78 + 0.22 * Math.sin(i * 2.7 + m.crag));
      var px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b5344';
    ctx.beginPath(); ctx.arc(-m.r * 0.3, -m.r * 0.2, m.r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(m.r * 0.35, m.r * 0.3, m.r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,120,60,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -m.r); ctx.lineTo(0, -m.r - 18); ctx.stroke();
    ctx.restore();
  }

  function drawRocket() {
    if (invulnT > 0 && Math.floor(invulnT * 10) % 2 === 0) return; // blink while invulnerable
    ctx.save();
    ctx.translate(rocket.x, rocket.y);
    // flame
    var fl = 18 + Math.sin(elapsed * 30) * 7;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-10, 30); ctx.lineTo(0, 30 + fl + 14); ctx.lineTo(10, 30); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(-5, 30); ctx.lineTo(0, 30 + fl); ctx.lineTo(5, 30); ctx.closePath();
    ctx.fill();
    // body
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.quadraticCurveTo(20, -10, 16, 22);
    ctx.lineTo(-16, 22);
    ctx.quadraticCurveTo(-20, -10, 0, -38);
    ctx.fill();
    ctx.fillStyle = '#c41c83';
    ctx.beginPath(); ctx.arc(0, -8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath(); ctx.arc(0, -8, 5.5, 0, Math.PI * 2); ctx.fill();
    // fins
    ctx.fillStyle = '#c41c83';
    ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(-30, 32); ctx.lineTo(-14, 30); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, 8); ctx.lineTo(30, 32); ctx.lineTo(14, 30); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#0a1030');
    g.addColorStop(0.6, '#131a45');
    g.addColorStop(1, '#070b1e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);
    // stars (hashed positions so they scatter, not line up diagonally)
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 70; i++) {
      var hx = (((i * 2654435761) >>> 0) % 1000) / 1000;
      var hy = (((i * 40503 + 17) % 1000)) / 1000;
      var sx = hx * VW, sy = hy * VH;
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(elapsed * 1.5 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // distant planet
    ctx.fillStyle = '#2a2f6b';
    ctx.beginPath(); ctx.arc(VW - 70, 110, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,74,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(VW - 70, 110, 62, 14, -0.4, 0, Math.PI * 2); ctx.stroke();
  }

  function drawHUD() {
    ctx.fillStyle = 'rgba(5,8,25,0.55)';
    ctx.fillRect(0, 0, VW, 86);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + score, 18, 40);
    ctx.textAlign = 'right';
    ctx.fillText(Math.ceil(timeLeft) + 's', VW - 18, 40);
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText('BEST ' + best, 18, 70);
    // lives as hearts
    ctx.textAlign = 'right';
    ctx.font = '26px system-ui, sans-serif';
    var hearts = '';
    for (var i = 0; i < 3; i++) hearts += (i < lives) ? '❤️' : '🖤';
    ctx.fillText(hearts, VW - 18, 72);
    ctx.textAlign = 'center';
  }

  function drawTitle() {
    drawBackground();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('☄️', VW / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('METEOR', VW / 2, 380);
    ctx.fillText('DODGE', VW / 2, 445);
    ctx.fillStyle = '#9fd8ff';
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('Pilot your rocket. Dodge the rocks.', VW / 2, 510);
    ctx.fillText('Survive 60 seconds. Grab gold stars.', VW / 2, 548);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    var blink = (Math.floor(elapsed * 2) % 2 === 0) ? 1 : 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('TAP OR PRESS SPACE TO START', VW / 2, 660);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#8b93b8';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('← → / A D to steer  •  ★ = +5', VW / 2, 720);
    ctx.fillText('Best: ' + best, VW / 2, 760);
  }

  function drawOver() {
    drawBackground();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(timeLeft <= 0 ? 'YOU SURVIVED!' : 'GAME OVER', VW / 2, 380);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 90px system-ui, sans-serif';
    ctx.fillText(String(score), VW / 2, 500);
    ctx.fillStyle = '#fff';
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText('SCORE', VW / 2, 545);
    ctx.fillStyle = '#9fd8ff';
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText('Best: ' + best, VW / 2, 600);
    var blink = (Math.floor(elapsed * 2) % 2 === 0) ? 1 : 0.35;
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS R TO FLY AGAIN', VW / 2, 700);
    ctx.globalAlpha = 1;
  }

  function draw() {
    var sx = canvas.width / VW, sy = canvas.height / VH;
    var s = Math.min(sx, sy);
    ctx.setTransform(s, 0, 0, s, (canvas.width - VW * s) / 2, (canvas.height - VH * s) / 2);
    if (shakeT > 0) {
      ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    }
    if (state === 'title') { drawTitle(); return; }
    drawBackground();
    // rocket trail
    for (var i = 0; i < trail.length; i++) {
      var t = trail[i];
      ctx.globalAlpha = (i / trail.length) * 0.35;
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath(); ctx.arc(t.x, t.y, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (var j = 0; j < stars.length; j++) {
      var st = stars[j];
      ctx.fillStyle = '#ffd94a';
      var pulse = 1 + 0.15 * Math.sin(st.pulse);
      drawStarShape(st.x, st.y, st.r * pulse, st.pulse * 0.2);
      ctx.fill();
    }
    for (var k = 0; k < meteors.length; k++) drawMeteor(meteors[k]);
    for (var p = 0; p < particles.length; p++) {
      var pt = particles[p];
      ctx.globalAlpha = 1 - pt.t / pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawRocket();
    drawHUD();
    if (state === 'over') {
      ctx.fillStyle = 'rgba(5,8,25,0.72)';
      ctx.fillRect(0, 0, VW, VH);
      drawOver();
    }
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (state === 'title' || state === 'over') start();
      e.preventDefault();
    }
    if (e.code === 'KeyR' && state === 'over') start();
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
  });
  addEventListener('keyup', function (e) { keys[e.code] = false; });

  function pointerMove(clientX) {
    var rect = canvas.getBoundingClientRect();
    var x = ((clientX - rect.left) / rect.width) * VW;
    rocket.x = Math.max(34, Math.min(VW - 34, x));
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (state === 'title' || state === 'over') { start(); return; }
    pointerMove(e.clientX);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (state === 'playing' && e.buttons) pointerMove(e.clientX);
  });

  if (DEMO) start();
})();
