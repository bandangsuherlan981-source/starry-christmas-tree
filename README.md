# 星光圣诞树 · A Starry Christmas

> 基于 [blackboxo/christmas-tree](https://github.com/blackboxo/christmas-tree) 升级的沉浸式 3D 互动圣诞树：先出现一张可定制的圣诞贺卡，点击「确认开启」后，万千星光聚成一棵分层蓬松的粉色发光圣诞树；保留并强化了手势交互、粒子特效与照片回忆功能。

## ✨ 升级亮点

- **贺卡开场**：进入页面先呈现一张烫金 / 粉晶质感的圣诞贺卡，可直接在卡片上修改收件人、祝福语与署名（自动保存在本地），点击「确认开启」后贺卡淡出、镜头推近，星光汇聚成树并触发烟花。
- **默认主题「绯雪粉晶」**：深靛蓝雪山夜空、柔和月光、锯齿雪峰、分层下垂裙摆状的粉白发光树、十字星芒、流动丝带、发光滑雪地面与 7 圈同心光环、发光礼物盒、六角雪花与手写体 `Merry Christmas`；另有「翡翠鎏金」「极夜冰蓝」两套主题可随时切换（按 `T` 或工具栏「主题」）。
- **全部视觉本地生成**：不使用外部 HDRI、CDN 字体或远程音频；夜空、雪山、地面、粒子、星芒、雪花均由 GLSL / Canvas 程序化生成；音乐盒由 Web Audio API 本地合成（Jingle Bells 旋律 + 和声铺底 + 回声），无外部音频素材。
- **手势 + 键鼠双通道交互**：MediaPipe Hands 本地推理（本地 WASM 与模型，GPU 失败自动回退 CPU）；没有摄像头时自动降级为鼠标拖拽旋转、滚轮缩放和按钮操作。
- **照片回忆**：最多上传 22 张照片，客户端压缩为 JPEG 后以拍立得样式悬挂在 3D 树上；支持拖拽上传、相册弹窗、点击放大、双手手势聚焦最近的照片、一键清空。
- **分享与海报**：一键生成分享链接（本地模式 / Cloudflare 云端模式自动回退）；一键导出 1200×1500 高清纪念海报 PNG。
- **沉浸模式**：按 `H` 隐藏全部界面，只留下树、星芒、光环与底部手写体标题，适合截图与投屏。

## 🚀 快速开始

环境要求：Node.js 18+。

```bash
npm install
npm run dev
```

打开 <http://localhost:3010>。首次载入需要使用摄像头的功能时，浏览器会请求摄像头权限；拒绝或没有摄像头也可以完整体验（用鼠标与按钮触发全部特效）。

> Windows 用户也可以直接双击项目根目录的 `一键启动.bat`：脚本会自动检查 Node.js、首次安装依赖、启动服务并打开浏览器。

> 手势模型与 WASM 已内置在 `public/models/hand_landmarker.task` 与 `public/mediapipe/wasm/`，无需联网下载。若缺失，可执行 `npm run download-model`，或从 `node_modules/@mediapipe/tasks-vision/wasm/` 复制 WASM 文件到 `public/mediapipe/wasm/`。

构建生产版本：

```bash
npm run build
npm run preview
```

## 🎮 交互指南

### 手势（摄像头）

将手掌放在摄像头前，右上角小窗会显示识别画面与当前手势提示（约 7 帧稳定确认）：

| 手势 | 效果 |
| --- | --- |
| 握拳 | 星光聚合为圣诞树（FORMED） |
| 五指张开 | 圣诞树散落成自由星光（CHAOS） |
| 剪刀手 ✌️ | 烟花绽放（连续三发） |
| 单指竖起 ☝️ | 流星雨划过夜空 |
| OK 手势 👌 | 心愿星河 · 随机寄出一句祝福 |
| 三指伸展 | 切换主题（绯雪粉晶 → 翡翠鎏金 → 极夜冰蓝） |
| 双手入镜 | 聚焦离镜头最近的一张照片，放下双手收起 |
| 移动手掌 | 左右 / 上下移动手掌控制镜头环绕与俯仰 |

### 键盘快捷键（场景中）

| 按键 | 功能 |
| --- | --- |
| `Space` | 切换 聚合圣诞树 / 星光散落 |
| `F` | 烟花绽放 |
| `R` | 流星雨 |
| `W` | 心愿星河（随机祝福） |
| `S` | 飘雪开关 |
| `M` | 音乐盒开关 |
| `T` | 切换主题 |
| `P` | 收藏纪念海报（下载 PNG） |
| `H` | 沉浸模式开关 |
| `Esc` | 关闭相册 / 大图 / 分享面板，或退出沉浸模式 |

### 鼠标 / 触控

- 拖拽：旋转视角（未检测到手时自动缓慢旋转）
- 滚轮 / 双指缩放：拉近 / 拉远
- 所有特效均可在右侧工具栏与右下角按钮中点击触发

## 📸 照片、相册与分享

1. **上传**：点击「上传照片」或把图片拖入窗口，最多 22 张；图片在浏览器内压缩（最长边 1400px、JPEG 质量 0.86）后挂上圣诞树。
2. **相册 / 大图**：点击「相册」查看网格缩略图，点击任意照片放大为拍立得大图；相册底部可「清空相册」或继续添加。
3. **分享**：
   - **本地模式（默认，开发环境或未配置云端时自动使用）**：照片与贺卡文案保存在浏览器 IndexedDB（失败时回退 localStorage），生成的 `?share=<id>` 链接**仅在同一浏览器中有效**，适合本机演示。
   - **云端模式（生产环境配置 Cloudflare 后）**：前端依次调用 `/api/get-upload-urls` → 直传 Cloudflare R2 → `/api/complete-upload` 写入 KV，再生成 30 天有效的 `?share=<id>` 链接。复制 `env.example` 为 `.env.local` 并填写 Cloudflare 凭据后，使用 `npm run dev:vercel` 本地联调或部署到 Vercel。未配置时前端会自动回退到本地模式并在分享面板中注明。云端分享目前仅同步照片，贺卡文案仅本地分享会保存。
   - 好友打开分享链接会看到 `A GIFT FOR YOU` 贺卡与你的照片树，并可点击「制作我的圣诞树」开始自己的创作。
4. **海报**：场景中按 `P` 或点击工具栏「海报」/「收藏海报」，会合成一张 1200×1500 的 PNG（当前 3D 画面 + 渐变遮罩 + 双层细金框 + 标题 + 贺卡祝福语 + 署名与日期）并下载。

## 🎨 主题

| 主题 | 英文名 | 气质 |
| --- | --- | --- |
| 绯雪粉晶（默认） | BLUSH NOCTURNE | 深蓝雪山夜空、酒红丝绒地面、粉白发光树与粉色光环 |
| 翡翠鎏金 | EMERALD & GOLD | 深祖母绿夜空、金色星芒与礼盒 |
| 极夜冰蓝 | POLAR NOCTURNE | 极地冰蓝与银白星光 |

主题选择保存在 `localStorage`（`starry-xmas-theme-v1`，按主题 id 存储），首次访问默认使用「绯雪粉晶」。

## 🏗️ 技术栈与目录

- **前端**：React 19、TypeScript、Vite 6、React Three Fiber 9、@react-three/drei、Three.js r181、@react-three/postprocessing（Bloom / Vignette / Noise）
- **手势**：`@mediapipe/tasks-vision` 0.10.3 HandLandmarker（本地 WASM + 本地 `.task` 模型）
- **音频**：Web Audio API 本地合成音乐盒与音效
- **分享后端（可选）**：Vercel Serverless Functions + Cloudflare R2 + Cloudflare KV

```text
App.tsx                     状态机（卡片 → 开启 → 场景）、主题 / 贺卡 / 音乐 / 分享加载 / 海报 / 快捷键
themes.ts                   三套主题的 CSS 变量与 3D 场景配色
types.ts                    共享类型
index.css                   贺卡、HUD、工具栏、相册、海报弹窗等完整视觉系统
index.html                  页面入口（无外部 CDN 依赖）
components/
  GreetingCard.tsx          圣诞贺卡（线稿星光树 SVG、可编辑祝福、确认开启）
  Experience.tsx            R3F 场景：镜头运镜、手控轨道、灯光、Bloom 后期
  Foliage.tsx               24,000 粒子分层发光树体（GLSL 双坐标插值 + 裙摆分层 + 下垂枝尖）
  Garland.tsx               贴合树体层级的螺旋流光丝带
  Ornaments.tsx             InstancedMesh 彩球 / 礼盒 / 灯珠
  TreeStar.tsx              挤出五角星 + 十字星芒 + 光晕 + 点光源
  GlowGift.tsx              地面发光礼物盒（两种配色）与树后柔光
  Atmosphere.tsx            程序化夜空 / 雪山 / 月亮 / 星空、动态飘雪（含六角雪花）、地面光环
  Polaroids.tsx             拍立得照片（贴图异步加载、双手聚焦、主题着色）
  Fireworks.tsx             三连发 GPU 烟花
  MeteorShower.tsx          流星雨
  WishHeart.tsx             心愿爱心粒子
  GestureController.tsx     MediaPipe 手势识别、7 帧确认、冷却与降级
  UIOverlay.tsx             HUD、工具栏、上传 / 拖拽、相册、分享、面板
  Icons.tsx                 内联 SVG 图标
utils/
  audio.ts                  Web Audio 音乐盒与交互音效
  images.ts                 图片压缩与限制（最多 22 张）
  localShare.ts             IndexedDB / localStorage 本地分享
  poster.ts                 1200×1500 海报合成与下载
api/                        Vercel Serverless：预签名上传、完成上传、读取分享
public/
  models/hand_landmarker.task
  mediapipe/wasm/
```

> 提示：仓库自带的 `api/get-upload-urls.ts` 依赖 `@aws-sdk/s3-request-presigner`。若仅本地运行前端无需安装；如需启用 Cloudflare 云端分享，请先执行 `npm install @aws-sdk/s3-request-presigner`（或改用已内置的预签名方案）。当前 `tsconfig.json` 已排除 `api` 目录，不影响前端 `tsc` 与构建。

## ✅ 已验证内容与已知限制

- 已在预览环境验证：贺卡 → 确认 → 场景流程、贺卡编辑持久化、主题切换、键盘全部快捷键、沉浸模式、照片上传 / 相册 / 大图、本地分享生成与回读、海报 PNG 导出（1200×1500）、飘雪 / 音乐开关、桌面与移动端（375×812）布局、三套主题渲染。
- **手势识别已在真实摄像头上验证通过**（由项目所有者实测）；在无摄像头的开发预览环境中会自动降级为鼠标与按钮操作。
- 云端分享（Cloudflare R2 / KV）需要自行配置凭据后验证；未配置时本地模式可正常使用。
- 手势识别需要 `localhost` 或 HTTPS 环境，且需用户授权摄像头。

## 📦 交付与闲鱼资料

面向闲鱼交付的文档、上架文案与带「喜欢睡觉」水印的 10 张实机截图位于 [`docs/xianyu/`](docs/xianyu/)：

- [交付文档](docs/xianyu/交付文档.md) — 交付清单、架构、部署、二次开发与验收清单
- [使用说明](docs/xianyu/使用说明.md) — 买家向快速上手与常见问题
- [闲鱼文案](docs/xianyu/闲鱼文案.md) — 主推文案、短版文案、标题备选与标签
- [实机截图](docs/xianyu/screenshots/) — 贺卡、场景、沉浸模式、心愿、相册、海报、三套主题、手机端

## 📄 License

[MIT](LICENSE) © 2026 blackboxo, bandangsuherlan981-source

## 🙏 灵感与致谢

- 原始项目：[blackboxo/christmas-tree](https://github.com/blackboxo/christmas-tree)（手控 3D 圣诞树、CHAOS ↔ FORMED 双坐标粒子体系、拍立得与分享架构）
- 视觉风格参考：用户提供的参考视频（雪山夜空、酒红丝绒地面、粉白发光树、同心光环、发光礼物盒与手写体标题）
- 开源生态：[React Three Fiber](https://github.com/pmndrs/react-three-fiber)、[drei](https://github.com/pmndrs/drei)、[postprocessing](https://github.com/pmndrs/postprocessing)、[MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)

Merry Christmas & Happy New Year 🎄✨
