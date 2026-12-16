# 星核月冕 · V10 流畅度与发布

在 lunar-v1 双击 Preview-GPU.cmd 可让独立的 Chrome 预览窗口请求高性能显卡，或用 Preview.cmd 打开默认浏览器。两个入口都使用 Python 3 的 py 启动器，访问 /lunar-v1/?sea&v10。独显入口使用 %LOCALAPPDATA%\\RoxyMotion\\ChromeGPU 独立目录，不会修改系统显卡偏好。浏览器仍决定实际使用的显卡。部署到网上时，网页无法携带本地 Chrome 启动参数。

[本机 V9 与 V10 滚动测试](lunar-v1/qa/v10/index.html) 分别列出核显、独显、固定档和日常自适应档，并附原始帧间隔。两版沿用原有镜头、时间、分辨率上限和云层步长。仅比较同一显卡、同一档位有助于判断代码改动的收益。

- 云海提前跳过尾流作用范围外的运算。交互和导出按原本各自的光照探针数编译。天空完全被海水盖住时继续更新飞机和镜头，跳过不可见的云层绘制。
- 海洋段在流彩合成确定要执行时直接输出到可供采样的颜色纹理，减少整屏复制。该路径会多使用一张 RGBA8 纹理，1712 × 963 时约 6.3 MiB。导出保留原来的抗锯齿路径。
- 在支持并行编译的浏览器上，分帧准备流体着色程序。跟拍与双机拖尾复用向量，避免循环分配。

在 lunar-v1 运行 node qa/v10/run.cjs <V9项目根目录> 可重新采样。V9 对照版本为 7fe6275，使用单独的源码目录。node qa/visual.cjs 对照 V9 的 86 帧，node qa/live-compare.cjs <V9项目根目录> 验证 66 个交互帧。py -3 qa/package.py 输出静态包，py -3 qa/v10/windows.py <静态包路径> 另生成 Windows 预览包。用 ROXY_ROOT 指向解压目录后执行 node qa/reverse.cjs 和 node qa/run.cjs。

## 星核月冕 · V9 转场与节奏

历史版本 7fe6275 的入口为 /lunar-v1/?sea&v9。当前代码的 v9 参数不会切回历史渲染实现。新版转场由故事位置、星蝶和纸飞机的投影位置驱动，继续使用 V8 运镜、灯光、采样与声音时间轴。开启减少动态效果时保留旧版叠化。

在 lunar-v1 下运行 node qa/camera.cjs 生成 [36 个转场对照画面](lunar-v1/qa/v9.html)，node qa/transitions.cjs 生成 proof/v9/V8-V9.mp4。短片使用两个独立的浏览器画布，以同一导出时钟渲染六个片段，不含声音。对照资料不进入发布包。

node qa/visual.cjs v8 检查上一版 58 帧，node qa/visual.cjs 检查新版 86 帧并写入运行文件清单。py -3 qa/package.py 打包。node qa/reverse.cjs 检查 36 个正反向停靠点，node qa/run.cjs 检查播放、音效和兼容性。两种检查均支持用 ROXY_ROOT 指向解压后的发布目录。

## 星核月冕 · V8 光影与材质

双击 lunar-v1/Preview.cmd。完整体验为 /lunar-v1/?sea&v8，上一版为 /lunar-v1/?sea&v7。页面加载时按入口选择光照代码。V8 保留 V6 镜头、V7 环境运动和原画质策略，不额外添加全屏渲染步骤。

历史 [同帧对照页](lunar-v1/qa/v8.html)。拖动画面分界线，或单独打开原尺寸截图。测试图和对照页不进发布包。
执行 node qa/visual.cjs v7 验证上一版，node qa/visual.cjs 验证当前版并更新打包清单。node qa/reverse.cjs 检查滚轮，node qa/run.cjs 检查播放、声音和兼容性。

在 Chrome 158 和 Intel UHD 上各取 29 个时刻。按 Pillow L 模式统计每帧灰度达到 250 的像素比例后取均值，1920×1080 从 0.053% 降至 0.008%，390×844 从 0.183% 降至 0.027%。该指标仅描述接近白色的区域面积。

## 星核月冕 · V7 环境反馈

双击 lunar-v1/Preview.cmd。完整体验为 /lunar-v1/?sea&v7，V6 为 /lunar-v1/?sea&v6，经典模式为 /lunar-v1/?sea&classic。打开页面时检测减少动态效果设置，启用时沿用原低动态方案。

response.js 负责按入口选用效果。星尘跟随星蝶位置，隧道玻璃按镜头距离亮起，鲸鱼尾流使用尾鳍摆动相位，飞机的翼尖气流和云洞使用同一条飞行路线。相册反光取自十张照片预先采样的代表色。运动沿用 V6 镜头、时间轴、环境时钟和声音。

历史 [横竖屏对比](lunar-v1/qa/v7.html)。node qa/visual.cjs、node qa/visual.cjs v6、node qa/visual.cjs classic 分别检查各版按时间顺序渲染的 58 帧。node qa/reverse.cjs 检查真实滚轮正反向的 20 个停靠点。导出接口按正向时间设计，任意逆序取帧会受先前状态影响。

## V6 运镜

双击 lunar-v1/Preview.cmd。完整影片入口为 /lunar-v1/?sea，旧运镜为 /lunar-v1/?sea&classic。减少动态效果、模型检查视角沿用原逻辑。86 秒故事与声音时间轴保持不变。

core/direction.js 按故事进度计算星蝶跟拍、玻璃隧道转向、鲸鱼仰拍、纸飞机俯冲、双机与相册镜头。相册每张照片经过正面时减速。无鼠标视差。

历史 [同帧对照](lunar-v1/qa/v6.html)。node qa/visual.cjs classic 对照 V5.6，node qa/visual.cjs 对照 V6，每套各 58 帧。逐像素测试依赖浏览器与显卡环境。

1080p 固定高画质，Intel UHD，九段模拟滚轮各 1.4 秒。以下为隧道入口最后微调前的记录。两次测试次序相反，跨轮波动较大。

| 次序 | V5.6 平均 FPS | V6 平均 FPS | V5.6 云海 | V6 云海 |
|---|---:|---:|---:|---:|
| 旧→新 |92.0|67.8|41.9|33.9|
| 新→旧 |70.1|69.6|34.0|33.2|

## V5.6 工程入口

[本轮改动及复测方法](lunar-v1/V5.6-性能与验收.md) · [V5.5 与 V5.6 实测对照](lunar-v1/qa/v56/index.html)

正式入口、故事时间、画质档位和控制方式沿用 V5.5。下方历史测试数据对应 V5.5。

进入 lunar-v1，双击 Preview.cmd。完整故事为 /lunar-v1/?sea，模型预览为 /lunar-v1/。根目录 index.html 是早期镜头试验，保留以便对照。网站不需要在线服务或账号，预览要用 HTTP。

## 文件地图

| 位置 | 用途 |
| --- | --- |
| lunar-v1/index.html、viewer.js | 页面、素材初始化、手势与主循环 |
| lunar-v1/core/playback.js、movie.js | 播放状态和吸附、86 秒时间轴 |
| lunar-v1/core/camera.js、gravity.js | 基础相机、视野、滚动惯性。场景内部跟随仍由原场景控制 |
| lunar-v1/core/render.js、quality.js、capture.js | 合成顺序、像素预算、逐帧导出 |
| lunar-v1/qa/runtime.json | 正式故事依赖清单，含上级目录的共享代码和素材 |
| assets、vendor、根目录的 rift、night、heart、lumen 等文件 | 新旧版共用，按清单取用，不能整体移除 |
| before-*、main-before-*、早期实验和录屏 | 原路径保留，正式包排除 |
| lunar-v1/proof、dist | 本机生成的验收证据、静态包，不进入 Git |

[分镜与历史导览](lunar-v1/工程导览与代码审查.md) 记录的是重构前状态。现行职责以本页为准。声画设计、默认流彩、模型、故事时间和画质档位沿用旧版。没有加入回访、引导和章节菜单。

## 工具

在 lunar-v1 目录运行。需要 Node、Chrome 和 Python 3。全新克隆先在根目录 .qa-tools 执行 npm ci。Chrome 可执行文件可通过 ROXY_CHROME 指定。导出另需 Python 的 imageio_ffmpeg。qa/run.cjs 自动开关独立的回环服务，无需预先占用 18773。

- node qa/run.cjs 运行互动回归、兼容性、音效和模型预览。
- node qa/visual.cjs 在 Chrome 以固定随机种子抽取两种尺寸的 29 个时刻。画布 PNG 与含字幕的导出 JPEG 分别比对 SHA-256。失败时查 proof/current/results.json。显卡、字体、浏览器版本变化可能影响哈希，勿直接覆盖基准。
- py -3 qa/package.py 按已验证的 runtime.json 生成 dist 下的新目录和 ZIP。只使用完整目录做静态托管。新增条件加载素材时必须更新清单并复测。node qa/visual.cjs verify 路径 可核对解压后的目录，另设 ROXY_ROOT 为绝对目录后运行 node qa/run.cjs 可验证交互。
- node qa/perf.cjs 模拟九段滚轮操作，结果在 proof/after.json。附加旧版项目根路径会写入 proof/before.json。qa 中的四份 JSON 保留本次原始读数，run1 为第一轮，其余为第二轮。
- py -3 qa/report.py 校验本机新旧图片，生成 proof/V55.html。全新克隆需先从 v5.4-baseline 恢复旧工程，在单独的临时 QA 目录中重新采集旧画面。旧 PNG 在本机 proof/baseline，Git 中只存参考哈希。
- node qa/run.cjs export 输出带时间戳的 MP4，默认 1920×1080、30 fps。可用 ROXY_OUTPUT 指定新文件名。proof 中间帧与音轨会复用，勿并发导出。

## V5.5 历史结果与边界

旧基线 8c25ff6，新版标签 v5.5。原目录外的 roxy-backup-v55/original.zip 是修改前 648 文件的快照。baseline.bundle 是可还原源码的 Git 包。恢复时另建目录，勿覆盖当前工作区。

两轮测试的次序为旧新、新旧。Chrome 158，Intel UHD，1920×1080 窗口，每段约 1.4 秒，记录实际动画帧回调间隔，未锁定内部渲染分辨率。两版破水的最大帧间隔均超过 200 ms，隧道也有同类长帧。软硬件负载与动态降档使结果不能用于推断固定帧率或重构加速比。优先检查首次着色器编译、海天叠化时两套渲染目标和分辨率调整，尚未确定根因。

画面一致性仅覆盖采样时刻及所测环境。未做实体手机或整片逐帧对比。未上传或上线。
