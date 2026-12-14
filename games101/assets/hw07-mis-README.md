# 作业 7 与期末项目：Cornell Box 路径追踪 + MIS

此版本在扩散 BSDF 与面积光采样间使用 power heuristic（平方权重），将三角形面积密度换算为立体角密度，并用 BSDF 密度给间接命中发光面的路径加权。固定随机种子便于复现实验；每像素 8 个带抖动的相机样本，场景为随工程提供的 Cornell Box。

Windows/MSVC CMake 构建成功。程序从 `Assignment7` 目录启动并写入 `images/path-tracing.ppm`；PNG 预览见 [`images/path-tracing.png`](hw07-mis-cornell.png)。本项目没有实现可选微表面材质。
