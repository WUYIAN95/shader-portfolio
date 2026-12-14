# 作业 6：包围盒与 BVH

实现稳健的 slab 射线/AABB 测试（包括轴向射线）、双面 Möller–Trumbore 求交以及 BVH 的最近交点遍历，并修正阴影射线把光源之后的物体误判为遮挡的问题。

Windows/MSVC CMake 构建成功；运行生成 1280 × 960 Bunny 渲染。见 [`images/ray-tracing.png`](hw06-bvh.png)。从 `Assignment6` 项目目录运行程序，以便读取 `models/bunny/bunny.obj`。
