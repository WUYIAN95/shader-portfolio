# Graphics Portfolio — Shader studies + RTIOW

## Live Demo

[Open the shader portfolio](https://wuyian95.github.io/shader-portfolio/)

- [Fractal Bloom](https://wuyian95.github.io/shader-portfolio/fractal-bloom/)
- [Octahedron Tunnel](https://wuyian95.github.io/shader-portfolio/octahedron-tunnel/)
- [SDF Primitives](https://wuyian95.github.io/shader-portfolio/sdf-primitives/)
- [RTIOW](https://wuyian95.github.io/shader-portfolio/rtiow/) — C++ ray tracer, original render, project file explorer and complete source download.

The home page keeps the portfolio's dark palette and image cards, with a live SDF playground alongside the introduction. Drag to orbit, scroll to zoom, and adjust shape, roughness and lighting. Switch between shaded surfaces, normals and ray-marching step counts; pause, reset, go fullscreen or export a PNG. Arrow keys orbit the focused canvas, +/- zoom, and Space pauses. Motion preferences are respected, animation stops offscreen or while a project preview is open, and render resolution adapts to slower devices.

Project filters and quick-look dialogs let visitors try the three original WebGL studies without leaving the collection. RTIOW keeps its original rendered image as both its thumbnail and quick preview. The RTIOW page includes all original source files, helper scripts, CMake configuration and render images in `rtiow/source/`; the file explorer displays each file directly in the browser. A standalone CMake wrapper and build instructions accompany the project download. Generated binaries, build caches and temporary logs are excluded.

A static portfolio with three interactive WebGL studies and an offline C++ ray tracing project. Move or drag on the tunnel canvas to steer its camera. The site and project file explorer require no build step or external libraries. Building the downloadable C++ project requires a C++ compiler and CMake.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static HTTP server.

## Publish with GitHub Pages

1. Create a GitHub repository and upload the **contents** of this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and set the build/deployment source to **GitHub Actions**.
3. The included workflow deploys the site on each push to `main`. The published URL appears in the workflow run and the Pages settings.

The pasted ShaderToy text contained formatting artifacts and two missing multiplication operators. The shader in `index.html` removes those artifacts and uses `length(uv) * exp(...)` and `i * 2.0`.
