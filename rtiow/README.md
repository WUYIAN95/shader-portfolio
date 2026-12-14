# RTIOW — C++ ray tracing study

A learning project by WUYIAN95 following [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) by Peter Shirley, Trevor David Black and Steve Hollasch.

## Contents

`source/` preserves the original C++ scene files and headers, CLion configuration, helper scripts and render outputs. Files are copied without changing their contents. Generated executables, build folders, empty test output and temporary logs are not included.

The top-level `CMakeLists.txt` is an additional standalone build wrapper. The original `source/CMakeLists.txt` references two unrelated files outside the original project (`../cassels.cpp` and `../untitled/sequential search.cpp`), so use the top-level wrapper when opening this download in CLion.

## Build and render

Requires CMake 3.20+ and a C++17 compiler. Open this directory (containing this README) in CLion, or run:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
```

The `RTIOW` executable renders the main scene: 1200 × 675, 500 samples per pixel and max depth setting 50. `RTIOW_preview` renders a faster 480 × 270 scene with 8 samples per pixel. Both write P3 PPM image data to standard output and progress to standard error.

For a single-configuration build on Linux/macOS:

```sh
./build/RTIOW_preview > preview.ppm
./build/RTIOW > image.ppm
```

For MinGW/Ninja on Windows, use Command Prompt to preserve byte output:

```bat
build\RTIOW_preview.exe > preview.ppm
build\RTIOW.exe > image.ppm
```

For a Visual Studio generator, executables are under `build\Release\` instead. Rendering the full scene may take a long time; start with the preview.

## Original helper tools

- `source/ppm2png.py`: convert a PPM image to PNG; requires Pillow (`python -m pip install Pillow`). Run `python source/ppm2png.py preview.ppm`.
- `source/render_monitor.py`: original local Python web monitor. It retains the author's absolute Windows paths and original executable name; adjust `WORKDIR`, `MINGW` and `EXE_NAME` before using it on another computer.
- `source/clion-cmd.cmd`: original Windows CLion terminal launcher; its absolute paths likewise need adjustment on other machines.

The original PPM and PNG renders are included in `source/`. The portfolio presents the PNG directly; it does not execute the C++ renderer in the browser.
