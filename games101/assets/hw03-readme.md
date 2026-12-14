# 作业 3：图形管线与着色

完成三维软件光栅化、包围盒遍历、透视正确的属性插值、法线可视化、Blinn–Phong、纹理采样、凹凸映射和位移映射。通过参数 `normal`、`phong`、`texture`、`bump`、`displacement` 选择 Fragment Shader，例如：

```text
Rasterizer.exe images/normal.png normal
```

项目已在 Windows/MSVC 与 OpenCV 上构建，五个着色模式均已实际生成审查图片。默认资源路径为 `models/spot/`；若从嵌套的原始目录启动，也兼容 `../models/spot/`。
