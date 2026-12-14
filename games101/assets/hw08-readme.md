# 作业 8：质点弹簧绳

`src/rope.cpp` 构造等距质点和相邻弹簧；显式欧拉部分累加胡克弹簧力、重力、速度与位置，并重置合力。显式 Verlet 部分先积分位置，再按弹簧静止长度投影约束，并让固定端点参与时只移动自由端点。两种方法均加入全局阻尼。

绳动力学测试见 `tests/`：质点与弹簧数量、固定端点、零力平衡、欧拉恢复力和 Verlet 约束投影均由断言检查。可用 `cmake -S tests -B build-tests`、`cmake --build build-tests --config Release` 和 `ctest --test-dir build-tests -C Release --output-on-failure` 重跑。完整交互式查看器已在 MSVC 上成功构建；本次没有提供 GUI 截图。根项目最低 CMake 版本已更新。使用静态 FreeType 时，可通过 `ROPE_EXTRA_FREETYPE_LIBRARIES` 提供 FreeType 所需的 PNG/zlib 库。
