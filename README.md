# 视＋AR · 圣诞奇遇

[手机打开圣诞奇遇](https://xiafeng1213123123.github.io/sightplus-christmas-ar/) · [下载项目源码](https://github.com/xiafeng1213123123/sightplus-christmas-ar/archive/refs/heads/main.zip)

## 手机体验

把 docs 文件夹内的全部文件按原目录结构部署到 HTTPS 静态网站，入口为 index.html。推荐用支持 ARCore 的安卓手机在 Chrome 顶层页面打开，并允许相机和增强现实权限。文件管理器、普通局域网 HTTP 链接和聊天软件的内置浏览器不适合用来验收空间 AR。

1. 品牌片头约 4.4 秒，进度显示的是开场动画进程。3D 场景首次绘制完毕后可跳过片头。手部识别模型在开启 AR 后单独加载。
2. 点击「开启地面 AR」，将后置镜头对准前方约两米处的空地。缓慢移动手机，等金圈出现。识别依据是水平表面，桌面也可能出现定位圈，请自行确认金圈落在地面上。
3. 点击「放置圣诞树」。树高约 1.62 米。拿稳手机，在树周围缓步走动，确认树底位置，必要时重新放置。
4. 看到挥手提示后，将空着的手伸到后置镜头前，保证手掌完整入镜。张开手掌，横向挥过约三分之一画幅。礼物出现后停稳约一秒半，再挥动一次，灯光、旋转、烟花和配乐会一起启动。
5. 音符按钮控制静音，「再玩一次」重置礼盒和灯光并保留树的位置，「重新放置」返回地面扫描，右上角关闭按钮退出 AR。

## 能力边界

- 需要 WebGL 2。网页通过 WebXR immersive-ar、hit-test 和 dom-overlay 完成空间放置。支持 anchors 时使用空间锚点，缺少锚点时保留本次会话内的局部空间坐标，可能发生漂移。退出后不保留位置。未实现真实物体遮挡或地面语义分割。
- 挥手识别依赖 WebXR camera-access 原始画面授权。画面在本机降采样，通过 MediaPipe Hand Landmarker 判断手掌移动。应用不上传、不保存相机画面。灯光开启后暂停推理。手部资源包含约 7.8 MB 模型和约 9.6 MB 的一份 WASM 文件，首次访问的下载速度影响就绪时间。
- 未提供相机纹理或模型加载失败时，仍可在 AR 中点按钮。未提供空间 AR 时，切换为独立的 3D 预览，左右拖动旋转、点击触发。系统开启减少动态效果时旋转减速并关闭烟花。
- 静态服务需要正确返回 .mjs 的 JavaScript 类型、.wasm 的 application/wasm 类型。不要把丢失的资源重写成 HTML。请确保站点允许相机与 xr-spatial-tracking，不要把页面嵌入受限的 iframe。
- 已在桌面 Edge 检查手机尺寸布局、模型初始化、模拟轨迹与模拟 XR 会话。发布前仍需在目标手机上实测定位稳定性、相机纹理朝向、不同光照下的误触率、声音和运行流畅度。未做微信、iPhone 和全机型兼容性保证。

## 开发与资源

docs 是可直接部署的完整静态目录，无需安装项目依赖。源码在 source 中，修改前请保留相邻的 docs 目录。使用 Node.js 22，在 source 内执行 npm ci 和 node build.cjs 即可重新打包。node test.cjs 和 node check.cjs 使用本机 Edge 做自动化检查，后者通过合成数据模拟 XR 接口，不会开启真实摄像头。

- main.js 管理交互、WebXR 放置与声音，hands.js 负责相机采样与挥手检测，tree.js 生成树体和礼物，night.js 绘制星空、飘雪与烟花。
- 视＋AR 标志由委托方提供，帽子作为独立 SVG 图层添加。树体为程序生成的三维几何与粒子。圣诞配乐由 Sound 生成，32 秒器乐版。
- Three.js 采用 MIT 许可，Great Vibes 字体采用 SIL OFL 1.1。MediaPipe Tasks Vision 采用 Apache 2.0 许可。相关文件随 docs 附带。
- 手部模型来源为 https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
- 技术参考 https://developers.google.com/ar/develop/webxr 和 https://immersive-web.github.io/raw-camera-access/
