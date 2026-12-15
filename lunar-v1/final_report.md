# 星核月冕 V1 验收记录

## 目标和素模
A 的整石紫晶轮廓配 C 的细星轨。双击 Preview.cmd 在项目内启动本地预览，需要 Windows Python 启动器。保留上级 vendor 和 assets。切换素模检查轮廓，按 H 隐藏界面。

## 建模和拓扑
build.py 在 Blender 5.3 后台重建同目录 Luna.blend 和 Luna.glb，会覆盖同名输出。弧形截面放样，双尖、星链、星坠、球体和星轨分件。源模型 24880 个三角面，非流形边 0。导出后包含曲线网格化结果，共 27 个网格对象，50360 个三角面。

## 材质和精修
viewer.js 加载模型，crystal.js 在网页中绘制晶体裂纹、星屑及球内云海。修正高光计算和仰拍取景。海天为静态背景，光学效果为实时近似。原生模型只含基础材质，studio/contact_sheet.png 在标准灯光下偏暗，仅检查形体。仰拍星轨会横越球面，微距仍能看到分面。

## 重新导入与验证
proof/blend.json 和 proof/glb.json 的硬性检查均通过。GLB 重导入报告 6364 条非流形边，在内存副本按 0.000001 合并重合顶点后各网格均为 0，符合导出拆点表现。未改动交付模型。proof/weld.log 记录 Pivot、StarAnchor、PortalCenter、WaterDatum 四个定位点。
本地服务端口 18773 下运行 node lunar-v1/check.cjs，Chrome 软件渲染检查四机位、沉睡微距、素模拖动缩放和竖屏复位。见 proof/view1.jpg 至 view5.jpg、inspect.jpg、mobile.jpg。未测手机真机性能。
