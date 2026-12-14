# Graphics Portfolio — Shader studies, RTIOW + GAMES101

## Live Demo

[Open the shader portfolio](https://wuyian95.github.io/shader-portfolio/)

- [Fractal Bloom](https://wuyian95.github.io/shader-portfolio/fractal-bloom/)
- [Octahedron Tunnel](https://wuyian95.github.io/shader-portfolio/octahedron-tunnel/)
- [SDF Primitives](https://wuyian95.github.io/shader-portfolio/sdf-primitives/)
- [GAMES101 coursework](https://wuyian95.github.io/shader-portfolio/games101/) — assignments 00–08, rendered outputs, a Cornell Box MIS project and a complete source archive.
- [RTIOW](https://wuyian95.github.io/shader-portfolio/rtiow/) — C++ ray tracer, original render, project file explorer and complete source download.

The home page presents five portfolio projects, including the GAMES101 assignments 00–08. Scroll focus or hovering over a project changes the galaxy tint and focal point, reveals a matching geometric constellation over its image, sends passing meteors toward it and highlights its card. The sticky navigation names the current study and its collection number; chapter links jump between projects and follow the active filter. The panels stack, scale and fade with scroll, and pointer movement adds parallax to the sky. The galaxy texture is cached, animation is capped at 30 FPS, mobile star counts are reduced, and motion pauses when the tab is hidden or a project preview is open. Reduced motion disables continuous movement while preserving project theme changes. Navigation shows reading progress, and project filters and quick previews support browsing. Touch devices and browsing without JavaScript are supported.

RTIOW keeps its original rendered image as both its thumbnail and quick preview. The RTIOW page includes all original source files, helper scripts, CMake configuration and render images in `rtiow/source/`; the file explorer displays each file directly in the browser. A standalone CMake wrapper and build instructions accompany the project download. Generated binaries, build caches and temporary logs are excluded.

GAMES101 includes the actual assignment renders, implementation notes and a curated source archive in `games101/`. The archive contains the C++ projects and required model assets; external Eigen, OpenCV and FreeType SDKs are not bundled. HW08 includes a standalone physics test and viewer build instructions.

A static portfolio with three interactive WebGL studies, an offline C++ ray tracing project and a graphics coursework collection. Move or drag on the tunnel canvas to steer its camera. The site and project file explorer require no build step or external libraries. Building the downloadable C++ project requires a C++ compiler and CMake.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static HTTP server.

## Publish with GitHub Pages

1. Create a GitHub repository and upload the **contents** of this folder to its `main` branch.
2. In the repository, open **Settings → Pages** and set the build/deployment source to **GitHub Actions**.
3. The included workflow deploys the site on each push to `main`. The published URL appears in the workflow run and the Pages settings.

The pasted ShaderToy text contained formatting artifacts and two missing multiplication operators. The shader in `index.html` removes those artifacts and uses `length(uv) * exp(...)` and `i * 2.0`.
