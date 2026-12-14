(function () {
  'use strict';
  var projects = [
    { title: 'Fractal Bloom', category: 'shader', type: '01 / LIVE FRAGMENT SHADER', description: 'Recursive forms and a shifting color palette. A small study in color, iteration and motion.', href: 'fractal-bloom/' },
    { title: 'Octahedron Tunnel', category: 'shader', type: '02 / LIVE RAY MARCHING', description: 'A repeating world of octahedra. Move or drag inside the project to steer its camera.', href: 'octahedron-tunnel/' },
    { title: 'SDF Primitives', category: 'shader', type: '03 / INTERACTIVE SHADER EDITOR', description: 'A sphere, a box, and the distance between. Explore the shapes and edit their GLSL directly.', href: 'sdf-primitives/' },
    { title: 'RTIOW', category: 'cpp', type: '04 / C++ OFFLINE PATH TRACING', description: 'Light through diffuse surfaces, metal and glass. A C++ ray tracer, with every source file to explore.', href: 'rtiow/', image: 'assets/rtiow.png', imageAlt: 'Original RTIOW path traced sphere scene' },
    { title: 'GAMES101', category: 'cpp', type: '05 / C++ GRAPHICS COURSEWORK', description: 'Assignments 00–08: software rasterization, shading, BVH, path tracing with MIS and a mass–spring rope. Browse the rendered outputs and download the source.', href: 'games101/', image: 'assets/games101-coursework.png', imageAlt: 'GAMES101 assignment renders, from rasterization to Cornell Box path tracing' }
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
  var skyContext = document.getElementById('skyContext');
  var ambient = document.querySelector('.ambient');
  var pendingFrame = 0;
  var featuredCard = null;

  function setFeatured(card, fromInteraction) {
    if (!card || card.hidden || featuredCard === card) return;
    featuredCard = card;
    cards.forEach(function (item) { item.classList.toggle('is-featured', item === card); });
    ambient.dataset.project = card.dataset.project;
    skyContext.textContent = 'NOW EXPLORING / ' + card.querySelector('.card-title').textContent.toUpperCase();
    document.getElementById('navCurrentLabel').textContent = card.querySelector('.card-title').textContent;
    document.getElementById('navCurrentCount').textContent = String(cards.indexOf(card) + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
    document.querySelectorAll('.chapter-link').forEach(function (link) {
      if (link.dataset.project === card.dataset.project) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    document.dispatchEvent(new CustomEvent('portfolio:focus', { detail: { project: card.dataset.project, index: cards.indexOf(card), fromInteraction: !!fromInteraction } }));
  }

  var shapes = [
    [[0,-1],[.28,-.4],[.87,-.5],[.5,0],[.87,.5],[.28,.4],[0,1],[-.28,.4],[-.87,.5],[-.5,0],[-.87,-.5],[-.28,-.4],[0,-1]],
    [[0,-1],[-.8,0],[0,1],[.8,0],[0,-1],[0,1],[-.8,0],[.8,0]],
    [[-.9,-.6],[-.05,-.6],[-.05,.3],[-.9,.3],[-.9,-.6],[.45,-.8],[.95,-.3],[.95,.45],[.45,.9],[-.05,.45],[-.05,-.3],[.45,-.8]],
    [[-1,-.8],[-.25,-.35],[.15,.4],[.35,-.45],[.9,-.15],[.55,.55],[-.1,.8],[.15,.4],[-.55,.45],[-1,-.8]],
    [[-.8,-.7],[.2,-.7],[.8,-.2],[.8,.8],[-.2,.8],[-.8,.3],[-.8,-.7],[-.2,-.2],[.8,-.2],[-.2,-.2],[-.2,.8],[-.2,-.2],[.2,-.7]]
  ];
  function makeConstellation(index) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-100 -100 200 200');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('project-constellation');
    var line = document.createElementNS(ns, 'polyline');
    line.setAttribute('points', shapes[index].map(function (p) { return (p[0]*68) + ',' + (p[1]*68); }).join(' '));
    line.setAttribute('pathLength', '1');
    svg.appendChild(line);
    shapes[index].slice(0, 12).forEach(function (p) {
      var star = document.createElementNS(ns, 'circle');
      star.setAttribute('cx', p[0]*68); star.setAttribute('cy', p[1]*68); star.setAttribute('r', '1.8');
      svg.appendChild(star);
    });
    return svg;
  }

  document.querySelectorAll('.study').forEach(function (link, index) {
    var project = projects[index];
    var wrapper = document.createElement('article');
    wrapper.className = 'study-item';
    wrapper.dataset.category = project.category;
    wrapper.dataset.project = ['bloom', 'tunnel', 'sdf', 'rtiow', 'games101'][index];
    wrapper.id = 'study-' + wrapper.dataset.project;
    wrapper.setAttribute('aria-label', project.title);
    link.before(wrapper);
    wrapper.appendChild(link);
    link.appendChild(makeConstellation(index));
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
    wrapper.addEventListener('pointerenter', function () { setFeatured(wrapper, true); });
    wrapper.addEventListener('focusin', function () { setFeatured(wrapper, true); });
    wrapper.addEventListener('pointermove', function (event) {
      if (!finePointer.matches || reducedMotion.matches) return;
      var rect = wrapper.getBoundingClientRect();
      wrapper.style.setProperty('--image-x', ((event.clientX - rect.left - rect.width / 2) * 0.012).toFixed(2) + 'px');
      wrapper.style.setProperty('--image-y', ((event.clientY - rect.top - rect.height / 2) * 0.012).toFixed(2) + 'px');
    });
    wrapper.addEventListener('pointerleave', function () {
      wrapper.style.setProperty('--image-x', '0px');
      wrapper.style.setProperty('--image-y', '0px');
      queueScroll();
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
    var heroProgress = clamp(-heroRect.top / Math.max(heroRect.height, 1), 0, 1);
    if (scroll < hero.offsetHeight * 0.72) {
      if (featuredCard) {
        featuredCard.classList.remove('is-featured');
        featuredCard = null;
        ambient.dataset.project = '';
        skyContext.textContent = 'FIVE STUDIES · ONE COLLECTION';
        document.getElementById('navCurrentLabel').textContent = 'SELECTED WORK';
        document.getElementById('navCurrentCount').textContent = String(projects.length).padStart(2, '0');
        document.querySelectorAll('.chapter-link').forEach(function (link) { link.removeAttribute('aria-current'); });
        document.dispatchEvent(new CustomEvent('portfolio:focus', { detail: { project: 'intro', index: -1 } }));
      }
    } else if (visible.length) {
      var selected = visible[0];
      visible.forEach(function (card, index) { if (positions[index].top <= window.innerHeight * 0.56) selected = card; });
      setFeatured(selected, false);
    }
    if (reducedMotion.matches) return;
    pageRoot.style.setProperty('--scroll-shift', Math.min(scroll, 4000).toFixed(0) + 'px');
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
    if (featuredCard && featuredCard.hidden) {
      featuredCard.classList.remove('is-featured');
      featuredCard = null;
      setFeatured(cards.find(function (card) { return !card.hidden; }), false);
    }
    document.querySelectorAll('.chapter-link').forEach(function (link) {
      link.hidden = cards.find(function (card) { return card.dataset.project === link.dataset.project; }).hidden;
    });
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
      document.getElementById('collectionStatus').textContent = filter === 'all' ? 'Showing all ' + count + ' studies.' : 'Showing ' + count + (filter === 'shader' ? ' real-time studies.' : ' C++ studies.');
      updateOrder();
    });
  });
  reducedMotion.addEventListener('change', function () {
    pageRoot.style.removeProperty('--pointer-x');
    pageRoot.style.removeProperty('--pointer-y');
    queueScroll();
  });
  var chapters = document.createElement('nav');
  chapters.className = 'chapter-nav';
  chapters.setAttribute('aria-label', 'Jump to a study');
  cards.forEach(function (card, index) {
    var link = document.createElement('a');
    link.className = 'chapter-link'; link.dataset.project = card.dataset.project;
    link.href = '#' + card.id;
    var number = document.createElement('span'); number.textContent = '0' + (index + 1);
    var name = document.createElement('span'); name.textContent = projects[index].title;
    link.append(number, name); chapters.appendChild(link);
  });
  document.querySelector('.work-toolbar').after(chapters);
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
      media.alt = project.imageAlt;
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
