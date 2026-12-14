(function () {
  'use strict';
  var tree = document.getElementById('fileTree');
  var panel = document.getElementById('filePanel');
  var fileName = document.getElementById('fileName');
  var meta = document.getElementById('fileMeta');
  var raw = document.getElementById('rawFile');
  var codeView = document.getElementById('codeView');
  var code = document.getElementById('fileCode');
  var imageView = document.getElementById('imageView');
  var image = document.getElementById('fileImage');
  var files = [], requestId = 0;

  function selectedPath() {
    try { return new URLSearchParams(location.hash.slice(1)).get('file'); }
    catch (error) { return null; }
  }

  async function selectFile(file) {
    var currentRequest = ++requestId;
    panel.setAttribute('aria-busy', 'true');
    fileName.textContent = file.path;
    raw.href = file.path;
    raw.hidden = false;
    meta.textContent = file.bytes.toLocaleString() + ' bytes';
    code.textContent = '';
    codeView.scrollTop = 0;
    codeView.scrollLeft = 0;
    codeView.hidden = file.type === 'image';
    imageView.hidden = file.type !== 'image';
    Array.prototype.forEach.call(tree.querySelectorAll('a'), function (link) {
      if (link.dataset.path === file.path) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    if (file.type === 'image') {
      image.src = file.preview || file.path;
      image.alt = file.description || file.path;
      if (file.preview) meta.textContent += ' · PPM rendered as PNG for browser preview. OPEN FILE provides the original PPM.';
      panel.setAttribute('aria-busy', 'false');
      return;
    }
    meta.textContent += ' · Loading…';
    try {
      var response = await fetch(file.path);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      var content = await response.text();
      if (currentRequest !== requestId) return;
      code.textContent = content;
      meta.textContent = file.bytes.toLocaleString() + ' bytes · ' + content.split(/\r?\n/).length.toLocaleString() + ' lines';
    } catch (error) {
      if (currentRequest !== requestId) return;
      meta.textContent = 'Could not load this file. Use OPEN FILE or download the project.';
    } finally {
      if (currentRequest === requestId) panel.setAttribute('aria-busy', 'false');
    }
  }

  function selectFromHash() {
    var path = selectedPath();
    var file = files.find(function (item) { return item.path === path; }) || files.find(function (item) { return item.path === 'source/PPM.cpp'; });
    if (file) selectFile(file);
  }

  fetch('files.json').then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }).then(function (manifest) {
    files = manifest.files;
    files.forEach(function (file) {
      var link = document.createElement('a');
      link.href = '#file=' + encodeURIComponent(file.path);
      link.dataset.path = file.path;
      link.textContent = file.path;
      tree.appendChild(link);
    });
    window.addEventListener('hashchange', selectFromHash);
    selectFromHash();
  }).catch(function () {
    fileName.textContent = 'Project files unavailable';
    meta.textContent = 'Download the project above to browse all files locally.';
    panel.setAttribute('aria-busy', 'false');
  });
}());
