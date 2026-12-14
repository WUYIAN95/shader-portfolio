(function () {
  'use strict';

  // Keep project links usable with JavaScript disabled. Quick previews are an enhancement.
  var projects = [
    { title: 'Fractal Bloom', category: 'shader', type: '01 / LIVE FRAGMENT SHADER', description: 'Recursive forms and a shifting color palette. This is the original live WebGL study.', href: 'fractal-bloom/' },
    { title: 'Octahedron Tunnel', category: 'shader', type: '02 / LIVE RAY MARCHING', description: 'A repeating field of octahedra. Move or drag inside the preview to steer the camera.', href: 'octahedron-tunnel/' },
    { title: 'SDF Primitives', category: 'shader', type: '03 / INTERACTIVE SHADER EDITOR', description: 'Switch between sphere and box, edit the GLSL, and apply your changes. Open the full project for more space.', href: 'sdf-primitives/' },
    { title: 'RTIOW', category: 'cpp', type: '04 / C++ OFFLINE PATH TRACING', description: 'The original CPU render. Explore every source file and download the complete project on the project page.', href: 'rtiow/', image: 'assets/rtiow.png' }
  ];
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var dialog = document.getElementById('projectDialog');
  var previewStage = document.getElementById('previewStage');
  var lastPreviewButton;
  document.querySelectorAll('.study').forEach(function (link, index) {
    var project = projects[index];
    var wrapper = document.createElement('div');
    wrapper.className = 'study-item';
    wrapper.dataset.category = project.category;
    link.before(wrapper);
    wrapper.appendChild(link);
    if (typeof dialog.showModal === 'function') {
      var button = document.createElement('button');
      button.className = 'quick-look';
      button.textContent = project.image ? 'QUICK LOOK ↗' : 'TRY LIVE ↗';
      button.setAttribute('aria-label', 'Preview ' + project.title);
      button.setAttribute('aria-haspopup', 'dialog');
      wrapper.appendChild(button);
      button.addEventListener('click', function () { openPreview(project, button); });
    }
    wrapper.addEventListener('pointermove', function (event) {
      if (!finePointer.matches || reducedMotion.matches) return;
      var rect = wrapper.getBoundingClientRect();
      wrapper.style.setProperty('--tilt-x', ((0.5 - (event.clientY - rect.top) / rect.height) * 7).toFixed(2) + 'deg');
      wrapper.style.setProperty('--tilt-y', (((event.clientX - rect.left) / rect.width - 0.5) * 7).toFixed(2) + 'deg');
    });
    wrapper.addEventListener('pointerleave', function () {
      wrapper.style.removeProperty('--tilt-x');
      wrapper.style.removeProperty('--tilt-y');
    });
  });
  document.querySelectorAll('[data-filter]').forEach(function (button) {
    button.addEventListener('click', function () {
      var filter = button.dataset.filter, count = 0;
      document.querySelectorAll('[data-filter]').forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); });
      document.querySelectorAll('.study-item').forEach(function (item) {
        item.hidden = filter !== 'all' && filter !== item.dataset.category;
        if (!item.hidden) count++;
      });
      document.querySelector('.section-top small').textContent = '0' + count + ' / 04';
      document.getElementById('collectionStatus').textContent = filter === 'all' ? 'Showing all 4 studies.' : 'Showing ' + count + (filter === 'shader' ? ' real-time studies.' : ' C++ study.');
    });
  });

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
    syncRendering();
  }
  document.getElementById('closePreview').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (event) {
    var rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', function () {
    // Remove the iframe to release its WebGL context and animation loop.
    previewStage.replaceChildren();
    document.body.classList.remove('preview-open');
    if (lastPreviewButton) lastPreviewButton.focus({ preventScroll: true });
    syncRendering();
  });

  var canvas = document.getElementById('labCanvas');
  var stage = document.getElementById('labStage');
  var status = document.getElementById('renderStatus');
  var fpsLabel = document.getElementById('frameRate');
  var pauseButton = document.getElementById('pauseLab');
  var shapeControl = document.getElementById('shapeControl');
  var roughnessControl = document.getElementById('roughnessControl');
  var lightControl = document.getElementById('lightControl');
  var gl;
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); }
  catch (error) { gl = null; }
  var program, buffer, locations;
  var state = { shape: 0.45, roughness: 0.28, light: 35, view: 0, yaw: 0.45, pitch: 0.23, distance: 4.0, time: 0, paused: reducedMotion.matches };
  var available = false, visible = true, frameId = 0, lastTime = 0, fpsStart = 0, fpsFrames = 0;
  var dragging = false, pointerId = null, pointerX = 0, pointerY = 0;
  var resolutionScale = 1, slowWindows = 0;
  var notes = [
    'A smooth union of a torus and a rounded box. Change its shape; follow the reflections.',
    'Surface directions encoded as RGB: red = X, green = Y, blue = Z. Orbit to inspect the geometry.',
    'How many steps did each ray take? Violet is fewer; amber is more. Edges take extra work.'
  ];
  var vertexSource = 'attribute vec2 position; void main(){gl_Position=vec4(position,0.0,1.0);}';
  var fragmentSource = `
    precision highp float;
    uniform vec2 uResolution;
    uniform vec2 uOrbit;
    uniform float uDistance, uTime, uShape, uRoughness, uLight, uView;
    mat2 rot(float a) { float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    float box(vec3 p,vec3 b) { vec3 q=abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
    float smoothUnion(float a,float b,float k) { float h=clamp(0.5+0.5*(b-a)/k,0.0,1.0); return mix(b,a,h)-k*h*(1.0-h); }
    vec3 localPoint(vec3 p) { p.y-=0.18; p.xz=rot(uTime*0.19)*p.xz; p.xy=rot(0.35+sin(uTime*0.23)*0.12)*p.xy; return p; }
    float sculpture(vec3 p) {
      p=localPoint(p);
      float ring=length(vec2(length(p.xz)-0.76,p.y))-mix(0.17,0.32,uShape);
      vec3 q=p; q.yz=rot(0.6)*q.yz;
      float cube=box(q,vec3(mix(0.2,0.69,uShape)))-0.12;
      return smoothUnion(ring,cube,0.28);
    }
    vec2 scene(vec3 p) { float s=sculpture(p),f=p.y+1.15; return s<f?vec2(s,1.0):vec2(f,2.0); }
    vec3 normalAt(vec3 p) {
      vec2 e=vec2(0.001,0.0);
      return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
    }
    float shadow(vec3 p,vec3 light) {
      float result=1.0,t=0.03;
      for(int i=0;i<24;i++) { float h=sculpture(p+light*t); result=min(result,12.0*h/t); t+=clamp(h,0.025,0.2); if(h<0.001||t>5.0)break; }
      return clamp(result,0.0,1.0);
    }
    vec3 environment(vec3 d) {
      vec3 c=mix(vec3(0.09,0.055,0.16),vec3(0.48,0.29,0.39),smoothstep(-0.35,0.85,d.y));
      c+=vec3(1.2,0.78,0.62)*pow(max(dot(d,normalize(vec3(-1.0,1.3,1.0))),0.0),12.0);
      c+=vec3(0.28,0.35,0.85)*pow(max(dot(d,normalize(vec3(1.0,0.3,-1.0))),0.0),9.0);
      return c;
    }
    void main() {
      vec2 uv=(gl_FragCoord.xy*2.0-uResolution)/uResolution.y;
      vec3 target=vec3(0.0,-0.05,0.0);
      vec3 ro=target+uDistance*vec3(sin(uOrbit.x)*cos(uOrbit.y),sin(uOrbit.y),cos(uOrbit.x)*cos(uOrbit.y));
      vec3 forward=normalize(target-ro),right=normalize(cross(forward,vec3(0.0,1.0,0.0))),up=cross(right,forward);
      vec3 rd=normalize(forward*1.85+uv.x*right+uv.y*up);
      vec3 bg=mix(vec3(0.004,0.003,0.009),vec3(0.018,0.01,0.027),clamp(0.5+0.5*uv.y,0.0,1.0));
      bg+=vec3(0.012,0.006,0.014)*exp(-2.5*dot(uv,uv));
      float t=0.0,steps=0.0,material=0.0; bool hit=false;
      for(int i=0;i<88;i++) {
        vec3 p=ro+rd*t; vec2 samplePoint=scene(p); steps=float(i); material=samplePoint.y;
        if(samplePoint.x<0.0015) {hit=true;break;}
        t+=samplePoint.x*0.85;
        if(t>18.0)break;
      }
      vec3 color=bg;
      if(hit) {
        vec3 p=ro+t*rd,n=normalAt(p);
        vec3 light=normalize(vec3(cos(uLight)*1.7,2.8,sin(uLight)*1.7));
        float diffuse=max(dot(n,light),0.0),shade=shadow(p+n*0.012,light);
        float occlusion=clamp(sculpture(p+n*0.12)/0.12,0.2,1.0);
        vec3 halfVector=normalize(light-rd);
        float specular=pow(max(dot(n,halfVector),0.0),mix(160.0,5.0,uRoughness));
        float fresnel=pow(1.0-max(dot(n,-rd),0.0),4.0);
        if(material<1.5) {
          vec3 lp=localPoint(p);
          vec3 base=mix(vec3(0.48,0.17,0.12),vec3(0.83,0.49,0.27),smoothstep(-0.6,0.7,lp.y));
          vec3 reflected=environment(reflect(rd,n));
          color=base*(0.19+diffuse*shade*0.65)*occlusion;
          color+=reflected*mix(0.65,0.09,uRoughness)*(0.4+0.6*fresnel)*occlusion;
          color+=vec3(1.0,0.86,0.76)*specular*shade*mix(1.3,0.2,uRoughness);
          color+=vec3(0.26,0.14,0.4)*fresnel;
        } else {
          vec2 grid=abs(fract(p.xz*0.65-0.5)-0.5)/max(fwidth(p.xz*0.65),vec2(0.001));
          float line=1.0-min(min(grid.x,grid.y),1.0);
          color=vec3(0.014,0.01,0.023)*(0.5+0.5*diffuse*shade)+line*vec3(0.024,0.017,0.035);
          float contact=1.0-exp(-max(sculpture(p+vec3(0.0,0.12,0.0)),0.0)*2.8);
          color*=mix(0.45,1.0,contact);
        }
        if(uView>0.5&&uView<1.5) color=n*0.5+0.5;
        if(uView>1.5) {
          float heat=clamp(steps/60.0,0.0,1.0);
          color=mix(vec3(0.12,0.08,0.3),vec3(0.87,0.23,0.4),smoothstep(0.0,0.6,heat));
          color=mix(color,vec3(1.0,0.76,0.3),smoothstep(0.4,1.0,heat));
        }
        color=mix(color,bg,1.0-exp(-0.012*t*t));
      }
      color*=1.0-0.17*min(dot(uv,uv)*0.3,1.0);
      color=color/(vec3(1.0)+color*0.45);
      gl_FragColor=vec4(pow(max(color,0.0),vec3(0.4545)),1.0);
    }
  `;
  // Derivatives keep the ground grid stable as the camera moves.
  function compile(type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      var error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    return shader;
  }
  function initialize() {
    var derivatives = gl.getExtension('OES_standard_derivatives');
    var source = fragmentSource;
    if (derivatives) source = '#extension GL_OES_standard_derivatives : enable\n' + source;
    else source = source.replace('max(fwidth(p.xz*0.65),vec2(0.001))', 'vec2(0.015)');
    if (!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision) source = source.replace('precision highp float;', 'precision mediump float;');
    var vertex = compile(gl.VERTEX_SHADER, vertexSource), fragment = compile(gl.FRAGMENT_SHADER, source);
    program = gl.createProgram();
    gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
    gl.deleteShader(vertex); gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    var attribute = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    locations = {};
    ['uResolution','uOrbit','uDistance','uTime','uShape','uRoughness','uLight','uView'].forEach(function (key) { locations[key] = gl.getUniformLocation(program, key); });
    available = true;
    document.getElementById('labFallback').hidden = true;
    canvas.hidden = false;
    document.querySelectorAll('.lab button, .lab input').forEach(function (control) { control.disabled = false; });
    resize(); updatePause(); syncRendering();
  }
  function unavailable(message) {
    available = false;
    cancelAnimationFrame(frameId); frameId = 0;
    status.textContent = 'PREVIEW OFFLINE';
    fpsLabel.textContent = 'EXPLORE BELOW ↓';
    document.getElementById('labFallback').hidden = false;
    document.getElementById('labFallback').textContent = message;
    canvas.hidden = true;
    document.querySelectorAll('.lab button, .lab input').forEach(function (control) { control.disabled = true; });
  }
  function resize() {
    if (!available) return;
    var rect = canvas.getBoundingClientRect();
    var ratio = Math.min(window.devicePixelRatio || 1, 1.5, 900 / Math.max(rect.width, rect.height)) * resolutionScale;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }
  function draw() {
    if (!available) return;
    gl.useProgram(program);
    gl.uniform2f(locations.uResolution, canvas.width, canvas.height);
    gl.uniform2f(locations.uOrbit, state.yaw, state.pitch);
    gl.uniform1f(locations.uDistance, state.distance);
    gl.uniform1f(locations.uTime, state.time);
    gl.uniform1f(locations.uShape, state.shape);
    gl.uniform1f(locations.uRoughness, state.roughness);
    gl.uniform1f(locations.uLight, state.light * Math.PI / 180);
    gl.uniform1f(locations.uView, state.view);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function shouldAnimate() { return available && visible && !document.hidden && !state.paused && !dialog.open; }
  function tick(now) {
    frameId = 0;
    if (!shouldAnimate()) return;
    state.time += lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;
    draw();
    fpsFrames++;
    if (!fpsStart) fpsStart = now;
    if (now - fpsStart > 1200) {
      var fps = Math.round(fpsFrames * 1000 / (now - fpsStart));
      fpsLabel.textContent = fps + ' FPS';
      slowWindows = fps < 27 ? slowWindows + 1 : 0;
      if (slowWindows >= 2 && resolutionScale > 0.6) { resolutionScale *= 0.8; slowWindows = 0; resize(); }
      fpsStart = now; fpsFrames = 0;
    }
    frameId = requestAnimationFrame(tick);
  }
  function syncRendering() {
    lastTime = 0; fpsStart = 0; fpsFrames = 0;
    if (shouldAnimate()) { if (!frameId) frameId = requestAnimationFrame(tick); }
    else { cancelAnimationFrame(frameId); frameId = 0; }
  }
  function updatePause() {
    pauseButton.textContent = state.paused ? '▶' : 'Ⅱ';
    pauseButton.setAttribute('aria-pressed', String(state.paused));
    pauseButton.setAttribute('aria-label', state.paused ? 'Play animation' : 'Pause animation');
    pauseButton.title = state.paused ? 'Play animation' : 'Pause animation';
    if (available) status.textContent = state.paused ? 'PAUSED / EXPLORE FREELY' : 'LIVE / WEBGL';
    fpsLabel.textContent = state.paused ? 'SDF / GLSL' : 'LIVE RENDER';
  }
  function updateControls() {
    shapeControl.value = state.shape; roughnessControl.value = state.roughness; lightControl.value = state.light;
    document.getElementById('shapeValue').textContent = state.shape.toFixed(2);
    document.getElementById('roughnessValue').textContent = state.roughness.toFixed(2);
    document.getElementById('lightValue').textContent = state.light + '°';
    document.querySelectorAll('[data-view]').forEach(function (button) { button.setAttribute('aria-pressed', String(Number(button.dataset.view) === state.view)); });
    document.getElementById('viewNote').textContent = notes[state.view];
  }
  [[shapeControl, 'shape'], [roughnessControl, 'roughness'], [lightControl, 'light']].forEach(function (pair) {
    pair[0].addEventListener('input', function () { state[pair[1]] = Number(pair[0].value); updateControls(); draw(); });
  });
  document.querySelectorAll('[data-view]').forEach(function (button) {
    button.addEventListener('click', function () { state.view = Number(button.dataset.view); updateControls(); draw(); });
  });
  pauseButton.addEventListener('click', function () { state.paused = !state.paused; updatePause(); syncRendering(); draw(); });
  document.getElementById('resetLab').addEventListener('click', function () {
    Object.assign(state, { shape: 0.45, roughness: 0.28, light: 35, view: 0, yaw: 0.45, pitch: 0.23, distance: 4.0, time: 0 });
    updateControls(); draw();
  });
  document.getElementById('captureLab').addEventListener('click', function () {
    draw();
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = 'wuyian95-sdf-' + ['surface','normals','ray-steps'][state.view] + '.png';
      link.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }, 'image/png');
  });
  var fullscreenButton = document.getElementById('fullscreenLab');
  fullscreenButton.hidden = !document.fullscreenEnabled;
  fullscreenButton.addEventListener('click', function () {
    var action = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
    if (action && action.catch) action.catch(function () { fpsLabel.textContent = 'FULLSCREEN UNAVAILABLE'; });
  });
  document.addEventListener('fullscreenchange', resize);
  canvas.addEventListener('pointerdown', function (event) {
    if (!available || !event.isPrimary || event.button !== 0) return;
    dragging = true; pointerId = event.pointerId; pointerX = event.clientX; pointerY = event.clientY;
    canvas.setPointerCapture(pointerId);
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', function (event) {
    if (!dragging || event.pointerId !== pointerId) return;
    state.yaw -= (event.clientX - pointerX) * 0.008;
    state.pitch = Math.max(-0.12, Math.min(1.2, state.pitch + (event.clientY - pointerY) * 0.008));
    pointerX = event.clientX; pointerY = event.clientY;
    draw();
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function (type) {
    canvas.addEventListener(type, function () { dragging = false; pointerId = null; });
  });
  canvas.addEventListener('wheel', function (event) {
    if (!available) return;
    event.preventDefault();
    state.distance = Math.max(3.1, Math.min(7.2, state.distance + Math.sign(event.deltaY) * 0.18));
    draw();
  }, { passive: false });
  canvas.addEventListener('keydown', function (event) {
    var used = true;
    if (event.key === 'ArrowLeft') state.yaw -= 0.12;
    else if (event.key === 'ArrowRight') state.yaw += 0.12;
    else if (event.key === 'ArrowUp') state.pitch = Math.min(1.2, state.pitch + 0.08);
    else if (event.key === 'ArrowDown') state.pitch = Math.max(-0.12, state.pitch - 0.08);
    else if (event.key === '+' || event.key === '=') state.distance = Math.max(3.1, state.distance - 0.2);
    else if (event.key === '-') state.distance = Math.min(7.2, state.distance + 0.2);
    else if (event.key === ' ') { state.paused = !state.paused; updatePause(); syncRendering(); }
    else used = false;
    if (used) { event.preventDefault(); draw(); }
  });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; syncRendering(); }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', syncRendering);
  reducedMotion.addEventListener('change', function (event) { if (event.matches) { state.paused = true; updatePause(); syncRendering(); } });
  canvas.addEventListener('webglcontextlost', function (event) {
    event.preventDefault();
    unavailable('The graphics preview was interrupted. It will resume when your browser restores it. The projects below are still available.');
  });
  canvas.addEventListener('webglcontextrestored', function () {
    try { initialize(); }
    catch (error) { unavailable('The preview could not restart. You can still explore all four projects below.'); }
  });
  updateControls(); updatePause();
  if (!gl) unavailable('WebGL is unavailable in this browser. You can still explore all four projects below.');
  else {
    try { initialize(); }
    catch (error) { unavailable('The interactive preview could not start. You can still explore all four projects below.'); }
  }
}());
