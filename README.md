# 视＋AR · 圣诞奇遇

[手机打开圣诞奇遇](https://xiafeng1213123123.github.io/sightplus-christmas-ar/?release=wave5) · [下载项目源码](https://github.com/xiafeng1213123123/sightplus-christmas-ar/archive/refs/heads/main.zip)

用手机竖屏打开网页，背景音乐会立即加载并尝试播放。如果浏览器需要用户操作，轻触页面或「轻触播放音乐」即可。点击「开启圣诞魔法」，允许使用后置摄像头。无需扫描地面。将镜头对准一片空地，圣诞树会自动出现。可单指拖动、双指缩放，点击右上角问号可以让树回到中央。

1. 把空着的手伸到后置镜头前，张开手掌。握稳手机，横向挥过约三分之一屏幕。金色星光表示已感应到动作。礼物将伴随弹出声和星光音效出现。
2. 停稳约一秒半，再挥一次。星光音效响起，灯带点亮，树体旋转，烟花绽放，背景音乐持续播放。右上角音符控制音乐和音效。
3. 点「再玩一次」重置互动。点右上角关闭按钮停止相机并返回首页。

## 使用提示

- 优先使用手机系统浏览器的 HTTPS 页面。拒绝相机权限后可重试，或主动选择「3D 预览」用按钮体验。应用内浏览器的相机、视频内联播放和传感器权限取决于宿主。建议用系统浏览器重新打开受限的页面。
- 采用后置实景加三维叠加。支持方向传感器的设备上，授权后轻转手机可获得有限视差。没有平面检测、空间锚定、真实距离测量或绕行定位。手掌前景通过关键点近似绘制。
- 相机打开后即可挥手。轻量识别检查低分辨率画面中的横向运动，过滤部分手机晃动。背景中快速移动的物体可能误触发。建议选择背景稳定的场景，也可以轻触相机画面底部的送礼或点灯按钮。相机画面只在本机处理，无需麦克风。
- 首屏提供轻量树和两段音效，完整三维效果在后台加载。实景模式下，音乐缓冲就绪或等待约 10 秒后，后台线程再加载 MediaPipe 手部识别。模型就绪后两种识别并行，短暂丢失手掌时保留最近的轨迹。省流量或网速很慢时可以只用轻量识别。相机等待超过 10 秒可重试或预览。系统开启减少动态效果时，旋转减速并关闭烟花。
- 打开网页时尝试循环播放用户提供的《圣诞快乐背景音乐》，约 75.86 秒。首选支持边下边播的 AAC/M4A，备用 MP3。若浏览器限制播放，按「轻触播放音乐」。两段交互音效由 Sound 生成，已调整音量。静态资源由 Service Worker 按版本缓存，页面本身走网络。

## 发布、开发与测试

GitHub Pages 从 main 分支的 docs 目录发布。静态主机需要通过 HTTPS 提供完整 docs 目录，并正确配置 .mjs 和 .wasm 媒体类型。

使用 Node.js 22，在 source 目录执行 npm ci 和 node build.cjs。编译会更新 docs 下的应用、库、字体和页面。品牌图片、音乐与音效文件和 hand.task 保留在 docs 内。main.js 管理状态，view.js 处理视角与触控，motion.js 和 hands.js 分别负责轻量挥动与手部关键点识别，sound.js 管理音频，tree.js 与 night.js 渲染树体和节日效果。

- node motion-test.cjs 检查横向挥动及干扰场景。node test.cjs 使用本地 Edge 测试相机超时、拒绝授权、预览、缓存、自动播放、触屏恢复和音乐重试。额外传入 MediaPipe 测试图片 right_hands.jpg 的本地路径，可模拟两次挥手，执行实际手部检测并检查播放次序及相机释放。
- node check.cjs 检查线上入口、三维场景和预览音乐播放。上述测试都不申请真实摄像头。真机测试还需覆盖环境亮度、摄像头视场、权限、性能和手机外放。
- Three.js 采用 MIT 许可，Great Vibes 字体采用 SIL OFL 1.1。MediaPipe Tasks Vision 采用 Apache 2.0 许可。相关许可随 docs 提供。
- [MediaPipe 手部模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) · [可选测试图片](https://storage.googleapis.com/mediapipe-assets/right_hands.jpg)
