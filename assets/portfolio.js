(function () {
  'use strict';
  var projects = [
    { title: 'Fractal Bloom', category: 'shader', type: '01 / LIVE FRAGMENT SHADER', description: 'Recursive forms and a shifting color palette. A small study in color, iteration and motion.', href: 'fractal-bloom/' },
    { title: 'Octahedron Tunnel', category: 'shader', type: '02 / LIVE RAY MARCHING', description: 'A repeating world of octahedra. Move or drag inside the project to steer its camera.', href: 'octahedron-tunnel/' },
    { title: 'SDF Primitives', category: 'shader', type: '03 / INTERACTIVE SHADER EDITOR', description: 'A sphere, a box, and the distance between. Explore the shapes and edit their GLSL directly.', href: 'sdf-primitives/' },
    { title: 'RTIOW', category: 'cpp', type: '04 / C++ OFFLINE PATH TRACING', description: 'Light through diffuse surfaces, metal and glass. A C++ ray tracer, with every source file to explore.', href: 'rtiow/', image: 'assets/rtiow.png' }
  ];
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var dialog = document.getElementById('projectDialog');
  var previewStage = document.getElementById('previewStage');
  var lastPreviewButton;
  var cards = [];
  var pageRoot = document.documentElement;
  var hero = document.querySelector('.hero');
  var navigation = document.querySelector('.site-nav');
  var backTop = document.querySelector('.back-top');
  var progress = document.getElementById('scrollProgress');
  var pendingFrame = 0;

  document.querySelectorAll('.study').forEach(function (link, index) {
    var project = projects[index];
    var wrapper = document.createElement('article');
    wrapper.className = 'study-item';
    wrapper.dataset.category = project.category;
    wrapper.setAttribute('aria-label', project.title);
    link.before(wrapper);
    wrapper.appendChild(link);
    var summary = document.createElement('p');
    summary.className = 'project-summary';
    summary.textContent = project.description;
    link.querySelector('.card-type').after(summary);
    var cta = document.createElement('span');
    cta.className = 'project-cta';
    cta.textContent = 'EXPLORE PROJECT ↗';
    summary.after(cta);
    var image = link.querySelector('.preview');
    if (!image.alt) image.alt = project.title + ' project render';
    image.decoding = 'async';
    if (index > 0) image.loading = 'lazy';
    if (typeof dialog.showModal === 'function') {
      var button = document.createElement('button');
      button.className = 'quick-look';
      button.textContent = project.image ? 'QUICK LOOK ↗' : 'LIVE PREVIEW ↗';
      button.setAttribute('aria-label', 'Preview ' + project.title);
      button.setAttribute('aria-haspopup', 'dialog');
      wrapper.appendChild(button);
      button.addEventListener('click', function () { openPreview(project, button); });
    }
    cards.push(wrapper);
    wrapper.addEventListener('pointermove', function (event) {
      if (!finePointer.matches || reducedMotion.matches) return;
      var rect = wrapper.getBoundingClientRect();
      wrapper.style.setProperty('--image-x', ((event.clientX - rect.left - rect.width / 2) * 0.012).toFixed(2) + 'px');
      wrapper.style.setProperty('--image-y', ((event.clientY - rect.top - rect.height / 2) * 0.012).toFixed(2) + 'px');
    });
    wrapper.addEventListener('pointerleave', function () {
      wrapper.style.setProperty('--image-x', '0px');
      wrapper.style.setProperty('--image-y', '0px');
    });
  });
  pageRoot.classList.add('enhanced');

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function renderScroll() {
    pendingFrame = 0;
    var scroll = window.scrollY;
    var maximum = pageRoot.scrollHeight - window.innerHeight;
    var visible = cards.filter(function (card) { return !card.hidden; });
    // Read geometry together before applying any styles.
    var positions = visible.map(function (card) { return card.getBoundingClientRect(); });
    var tops = visible.map(function (card) { return parseFloat(getComputedStyle(card).top) || 100; });
    var heroRect = hero.getBoundingClientRect();
    progress.style.transform = 'scaleX(' + (maximum > 0 ? clamp(scroll / maximum, 0, 1) : 0) + ')';
    navigation.classList.toggle('is-scrolled', scroll > 20);
    backTop.hidden = scroll < window.innerHeight * 0.7;
    if (reducedMotion.matches) return;
    pageRoot.style.setProperty('--scroll-shift', Math.min(scroll, 4000).toFixed(0) + 'px');
    var heroProgress = clamp(-heroRect.top / Math.max(heroRect.height, 1), 0, 1);
    hero.style.setProperty('--hero-shift', (heroProgress * 100).toFixed(1) + 'px');
    hero.style.setProperty('--hero-opacity', (1 - heroProgress * 0.8).toFixed(3));
    visible.forEach(function (card, index) {
      var next = positions[index + 1];
      var outgoing = next ? clamp((window.innerHeight * 0.82 - next.top) / Math.max(window.innerHeight * 0.82 - tops[index], 1), 0, 1) : 0;
      var entering = clamp((window.innerHeight - positions[index].top) / window.innerHeight, 0, 1);
      card.style.setProperty('--card-scale', (1 - outgoing * 0.065).toFixed(4));
      card.style.setProperty('--card-opacity', (1 - outgoing * 0.4).toFixed(3));
      card.style.setProperty('--image-scale', (1.09 - entering * 0.05).toFixed(4));
    });
  }
  function queueScroll() { if (!pendingFrame) pendingFrame = requestAnimationFrame(renderScroll); }
  function updateOrder() {
    cards.filter(function (card) { return !card.hidden; }).forEach(function (card, index) { card.style.setProperty('--order', index); });
    queueScroll();
  }
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll, { passive: true });
  window.addEventListener('load', queueScroll);
  document.addEventListener('pointermove', function (event) {
    if (!finePointer.matches || reducedMotion.matches || dialog.open) return;
    pageRoot.style.setProperty('--pointer-x', ((event.clientX / window.innerWidth - 0.5) * 65).toFixed(1) + 'px');
    pageRoot.style.setProperty('--pointer-y', ((event.clientY / window.innerHeight - 0.5) * 45).toFixed(1) + 'px');
  }, { passive: true });
  document.querySelectorAll('[data-filter]').forEach(function (button) {
    button.addEventListener('click', function () {
      var filter = button.dataset.filter, count = 0;
      document.querySelectorAll('[data-filter]').forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); });
      cards.forEach(function (card) {
        card.hidden = filter !== 'all' && filter !== card.dataset.category;
        if (!card.hidden) count++;
      });
      document.getElementById('collectionStatus').textContent = filter === 'all' ? 'Showing all 4 studies.' : 'Showing ' + count + (filter === 'shader' ? ' real-time studies.' : ' C++ study.');
      updateOrder();
    });
  });
  reducedMotion.addEventListener('change', function () {
    pageRoot.style.removeProperty('--pointer-x');
    pageRoot.style.removeProperty('--pointer-y');
    queueScroll();
  });
  updateOrder();

  function openPreview(project, button) {
    lastPreviewButton = button;
    document.getElementById('previewTitle').textContent = project.title;
    document.getElementById('previewType').textContent = project.type;
    document.getElementById('previewDescription').textContent = project.description;
    document.getElementById('openProject').href = project.href;
    var media;
    if (project.image) {
      media = document.createElement('img');
      media.src = project.image;
      media.alt = 'Original RTIOW path traced sphere scene';
    } else {
      media = document.createElement('iframe');
      media.src = project.href;
      media.title = project.title + ' interactive preview';
      media.setAttribute('allow', 'fullscreen');
    }
    previewStage.replaceChildren(media);
    dialog.showModal();
    document.body.classList.add('preview-open');
    document.getElementById('closePreview').focus();
  }
  document.getElementById('closePreview').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (event) {
    var rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', function () {
    previewStage.replaceChildren();
    document.body.classList.remove('preview-open');
    if (lastPreviewButton) lastPreviewButton.focus({ preventScroll: true });
    queueScroll();
  });
}());
