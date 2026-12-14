(function () {
  'use strict';
  // Decoration only: project content remains available without this background.
  var canvas = document.getElementById('cosmos');
  var context;
  try { context = canvas.getContext('2d', { alpha: true }); }
  catch (error) { return; }
  if (!context) return;
  var ambient = document.querySelector('.ambient');
  var dialog = document.getElementById('projectDialog');
  var motion = matchMedia('(prefers-reduced-motion: reduce)');
  var mobile = matchMedia('(max-width: 560px)');
  var width = 1, height = 1, ratio = 1, texture, stars = [], meteors = [];
  var frame = 0, last = 0, time = 0, nextMeteor = 2.2;
  var focus = { project: 'intro', index: -1 };
  var sky = { x: .76, y: .31, hue: 0 };
  var pointer = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  var seed = 95;
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function glow(ctx, x, y, radius, rgb, strength) {
    var gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')');
    gradient.addColorStop(.25, 'rgba(' + rgb + ',' + strength * .45 + ')');
    gradient.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = gradient; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function makeGalaxy() {
    texture = document.createElement('canvas');
    texture.width = 1000; texture.height = 700;
    var ctx = texture.getContext('2d');
    ctx.translate(500, 350); ctx.rotate(-.48); ctx.scale(1, .49);
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, 0, 0, 440, '71,70,170', .23);
    for (var arm = 0; arm < 4; arm++) {
      for (var j = 0; j < 105; j++) {
        var r = 25 + j * 3.5;
        var angle = arm * Math.PI / 2 + r * .012;
        glow(ctx, Math.cos(angle) * r, Math.sin(angle) * r, 27 + r * .09, arm % 2 ? '131,74,215' : '57,139,213', .035);
      }
    }
    var count = mobile.matches ? 7500 : 13500;
    for (var i = 0; i < count; i++) {
      var distance = Math.pow(random(), .68) * 420;
      var theta = (i % 4) * Math.PI / 2 + distance * .012 + (random() - .5) * (.3 + distance / 440);
      var spread = (random() - .5) * (10 + distance * .08);
      var x = Math.cos(theta) * distance + spread;
      var y = Math.sin(theta) * distance + spread;
      var brightness = .12 + random() * .52;
      ctx.fillStyle = 'rgba(' + (distance < 90 ? '255,222,185' : i % 3 ? '172,187,255' : '225,170,243') + ',' + brightness + ')';
      var size = .3 + random() * 1.3;
      ctx.fillRect(x, y, size, size);
    }
    glow(ctx, 0, 0, 125, '239,194,173', .42);
    glow(ctx, 0, 0, 44, '255,237,213', .65);
  }
  function resize() {
    width = innerWidth; height = innerHeight;
    ratio = Math.min(devicePixelRatio || 1, 1.4);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    seed = 95;
    makeGalaxy();
    stars = [];
    for (var i = 0; i < (mobile.matches ? 105 : 235); i++) {
      stars.push({ x: random(), y: random(), radius: .3 + Math.pow(random(), 3) * 1.6, depth: .15 + random() * .85, phase: random() * Math.PI * 2 });
    }
    draw(); sync();
  }
  function draw() {
    context.clearRect(0, 0, width, height);
    var scroll = motion.matches ? 0 : Math.min(scrollY, 5000);
    // A cached star cloud keeps the galaxy detailed without re-building it each frame.
    var galaxyWidth = Math.min(1500, Math.max(width * 1.05, 780));
    var galaxyHeight = galaxyWidth * .7;
    var destination = meteorDestination();
    var desiredX = destination ? Math.min(.98, destination.x + .2) : .76;
    var desiredY = destination ? Math.max(.2, destination.y - .12) : .31;
    var blend = motion.matches ? 1 : .065;
    sky.x += (desiredX - sky.x) * blend;
    sky.y += (desiredY - sky.y) * blend;
    sky.hue += (focusHue() - sky.hue) * blend;
    var centerX = width * sky.x + pointer.x * 20;
    var centerY = height * sky.y + pointer.y * 16 - scroll * .012;
    context.globalAlpha = mobile.matches ? .8 : 1;
    context.save();
    context.filter = 'hue-rotate(' + sky.hue + 'deg) saturate(1.3)';
    context.drawImage(texture, centerX - galaxyWidth / 2, centerY - galaxyHeight / 2, galaxyWidth, galaxyHeight);
    context.restore();
    context.globalAlpha = 1;
    for (var i = 0; i < stars.length; i++) {
      var star = stars[i];
      var x = ((star.x * width + pointer.x * star.depth * 27) % width + width) % width;
      var y = ((star.y * height + pointer.y * star.depth * 20 - scroll * star.depth * .035) % height + height) % height;
      var alpha = .35 + .3 * Math.sin(time * .6 + star.phase) + star.depth * .2;
      context.fillStyle = 'rgba(211,222,255,' + alpha + ')';
      context.beginPath(); context.arc(x, y, star.radius, 0, Math.PI * 2); context.fill();
      if (star.radius > 1.3) {
        glow(context, x, y, star.radius * 6, '141,175,255', alpha * .22);
        context.strokeStyle = 'rgba(200,218,255,' + alpha * .35 + ')'; context.lineWidth = .6;
        context.beginPath(); context.moveTo(x - 5, y); context.lineTo(x + 5, y); context.moveTo(x, y - 5); context.lineTo(x, y + 5); context.stroke();
      }
    }
    meteors.forEach(function (meteor) {
      var life = (time - meteor.start) / meteor.duration;
      if (life < 0 || life > 1) return;
      var mx = meteor.target ? meteor.x * width + (meteor.target.x * width - meteor.x * width) * life : meteor.x * width + life * width * .4;
      var my = meteor.target ? meteor.y * height + (meteor.target.y * height - meteor.y * height) * life : meteor.y * height + life * height * .34;
      var length = Math.min(width * .18, 200);
      var angle = meteor.target ? Math.atan2((meteor.target.y - meteor.y) * height, (meteor.target.x - meteor.x) * width) : Math.atan2(height * .34, width * .4);
      var dx = length * Math.cos(angle), dy = length * Math.sin(angle);
      var trail = context.createLinearGradient(mx - dx, my - dy, mx, my);
      trail.addColorStop(0, 'rgba(118,140,255,0)'); trail.addColorStop(.8, 'rgba(' + themeRgb(focus.project) + ',.5)'); trail.addColorStop(1, 'rgba(244,244,255,.95)');
      context.globalAlpha = Math.sin(life * Math.PI);
      context.strokeStyle = trail; context.lineWidth = 1.4;
      context.beginPath(); context.moveTo(mx - dx, my - dy); context.lineTo(mx, my); context.stroke();
      glow(context, mx, my, 7, '181,210,255', .7);
      context.globalAlpha = 1;
    });
  }
  function animate(now) {
    frame = 0;
    if (document.hidden || dialog.open || motion.matches) return;
    if (now - last >= 32) {
      time += Math.min((now - last) / 1000, .05); last = now;
      pointer.x += (target.x - pointer.x) * .07; pointer.y += (target.y - pointer.y) * .07;
      if (time > nextMeteor) {
        var meteorTarget = meteorDestination();
        meteors.push({ x: .1 + random() * .62, y: -.08 + random() * .4, start: time, duration: 1.3, target: meteorTarget });
        nextMeteor = time + 5 + random() * 7;
      }
      meteors = meteors.filter(function (meteor) { return time - meteor.start < meteor.duration; });
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0; last = performance.now();
    var paused = document.hidden || dialog.open || motion.matches;
    ambient.classList.toggle('is-paused', paused);
    if (!paused) frame = requestAnimationFrame(animate);
    else { meteors = []; pointer.x = pointer.y = 0; draw(); }
  }
  function focusHue() { return { bloom: 32, tunnel: 178, sdf: 62, rtiow: 112, games101: 155 }[focus.project] || 0; }
  function themeRgb(project) { return { bloom: '240,93,187', tunnel: '115,200,250', sdf: '197,219,118', rtiow: '244,165,101', games101: '121,218,201' }[project] || '168,185,255'; }
  function meteorDestination() {
    if (focus.index < 0) return null;
    var card = document.querySelectorAll('.study-item')[focus.index];
    if (!card || card.hidden) return null;
    var rect = card.querySelector('.project-constellation').getBoundingClientRect();
    return {
      x: Math.max(54, Math.min(width - 54, rect.left + rect.width / 2)) / width,
      y: Math.max(120, Math.min(height - 110, rect.top + rect.height / 2)) / height
    };
  }
  document.addEventListener('portfolio:focus', function (event) {
    focus = event.detail;
    meteors = [];
    nextMeteor = Math.min(nextMeteor, time + .9);
    sync();
  });
  document.addEventListener('pointermove', function (event) {
    if (motion.matches || event.pointerType === 'touch') return;
    target.x = event.clientX / width - .5; target.y = event.clientY / height - .5;
  }, { passive: true });
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  motion.addEventListener('change', sync);
  window.addEventListener('resize', resize, { passive: true });
  resize();
}());
