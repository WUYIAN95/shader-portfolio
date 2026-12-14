# 作业 2：三角形栅格化、深度缓冲与超采样抗锯齿

实现方向无关的三角形覆盖、像素中心重心插值和 z-buffer。命令行 `Rasterizer.exe images/output.png` 生成普通栅格结果；`Rasterizer.exe images/ssaa.png --ssaa` 使用 2× 分辨率栅格化，再以面积重采样下采样至 700 × 700。

项目已在 MSVC/OpenCV 上编译运行。
