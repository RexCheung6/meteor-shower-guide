# 流星雨观测指南 · 星夜序曲 / Meteor Shower Guide · Nocturne

中英双语静态网站：第一视角寻星、2027 流星雨年历、天象观测指南、全球流星雨可见范围、观测点与天气查询。

## 星夜序曲版

- 山野与轨道：封面使用原创生成式雪山夜景和可独立转动的天球。可切换至地球轨道、以纯享模式隐藏界面，或按 Esc 返回。山野、天球光晕和流星是艺术场景，不将山脊作为用户所在地的真实地平线；第一视角星图才用于辨认实际方位。
- 24 小时星轨：在第一视角选择任一恒星、行星、月球或辐射点，点「查看 24 小时星轨」，在前后各 12 小时内以 15 分钟为步长拖动。路径基于同一套站心坐标计算，金色为太阳仰角 ≤ −12° 的夜间，灰色虚线为其他时段；在地平线下的部分只画在高度图中。按「夜间最高」跳至采样窗口内太阳 ≤ −12°、目标仰角 > 0° 中最高的采样点；不计云、月光、地形与光害，并非最佳观测窗口或极大时刻。在年历或封面选择「预演辐射点轨迹」时，时间窗口以 IMO 极大时刻（仅日期取 UTC 正午，时段取中点）为基准，没有夜间样本时停留在基准时刻。
- 循星而行：每条导览使用星表中的真实 HR 编号。以入夜预览为中心，寻找前后 12 小时内所有路径点均高于地平线、太阳仰角 ≤ −12° 的样本，优先让其中最低的星尽量高。如没有共同样本则如实提示。位置仅为几何模拟，地平线附近的目标仍可能被地形遮挡。
- 月光与流量：年历顶部按顺序对比各场 ZHR 与估算月面照明。月相图是照明比例示意，并非当地月面旋转方位；点击图柱直接展开条目。
- 新版代码：`src/components/Nocturne.tsx`、`TimeRibbon.tsx`、`src/lib/track.ts`、`src/nocturne.css`、`src/instruments.css`；星轨与主图一致性、南北半球、极昼及夏令时的自动化检查见 `tests/nocturne.test.ts`。

## 功能

- 轨道视角：拖动或用方向键转动，+/- 缩放，Home 归位。流星尾迹、地球光晕为艺术模拟，绝非实时观测。
- 第一视角寻星：在全球城市和自定坐标间切换，也可主动请求一次地理定位。星图中的地点只保存在当前页面，不发送给天气或地图服务。可按中英文星名或 HR 编号查询，阅读几何方位角、仰角与昼夜提示，点击亮星锁定，开启 600 倍时间流逝。日期时间栏使用所选地点的民用时间；入夜按钮跳转至下一次太阳下穿 −12° 后一小时。
- 寻星与天象指南：北斗、南十字、猎户腰带和夏季大三角四条路径；按所选时刻计算下一次月相、金星大距和当地日食。月相和大距为几何事件，不等于观测窗口。切勿直视太阳；光学设备需专用前置太阳滤镜。
- 以上及流星雨年历无需注册。进入个人观测台或旧版地点、收藏、日志等功能仍需本地账户（WebCrypto 加盐哈希，无邮箱/手机验证）；登录后回到原先请求的链接。
- 首页：下一场极大、理想 ZHR、约略月面照明比例、近期预告和全年可展开的日历。仅对给出时刻的预报显示倒计时。
- 流星雨详情：活跃期、极大时刻（UTC/本地）、辐射点与星座、逐夜最佳观测窗口、预计每小时流星数（ZHR × 辐射点高度 × 云量 × 光害）、逐时可见率图、全球可见性地图、全球最佳观测点、大湾区暗空点与建议。
- 可见性地图：按时刻着色显示辐射点地平高度；可叠加 NASA GIBS 夜间灯光（光污染）与推荐观测点。
- 天气云量：Open-Meteo 16 天逐小时预报（云量/降水/能见度/气温），自动高亮晴夜窗口，30 分钟缓存。
- 观星技巧：城市观测、大湾区实战、流星雨常识。
- PWA：可安装、离线可浏览已缓存内容。
- UI：WebGL 天球与地球、Canvas 2D 无 WebGL 回退、暂停与减少动态效果、离屏暂停、移动端触摸控制、观测评分与户外模式。

## 开发

```bash
npm install
npm run dev        # 本地开发
npm test           # 单元测试
npm run build      # 类型检查 + 生产构建（输出 dist/）
npm run preview    # 预览构建产物
```

## UI 设计

本项目的星空主题设计令牌、首页桌面/移动端参考画板和观测模式参考画板维护在 Figma：

[流星雨观测指南 · 星空体验 UI 规范](https://www.figma.com/design/JXTs05IBvnB9A8uPk6m8c3)

已有页面延续深色、金色标记与蓝色辅助色。升级后的星图样式在 `src/atlas.css`，WebGL 使用本地 WebP 球面纹理（共约 760 KiB），不依赖远程贴图或外部密钥。

## 数据更新

- 流星雨参数：[International Meteor Organization](https://www.imo.net/) · [2027 Meteor Shower Calendar](https://www.imo.net/files/data/calendar/cal2027.pdf) 表 5 和各流星群正文。`src/data/showers-2027.ts` 选取与本站原有 ID 对应的 10 场，不是 IMO 全表；`sourcePage` 指向原文页。`src/data/showers.json` 为 2026 存档和公用名称。`src/lib/showers.ts` 按活跃期解析旧链接和收藏，明确 `?year=` 时优先使用指定版次，无 2028 外推。
- 预报与计算分开：仅日期事件在 .ics 中是全日事件，区间保留原始首尾，单一时刻不追加时长。处理月照估算与地图模拟时，日期/区间使用中点（非预报时刻）。黑暗时段采用太阳高度 −12°。地图、夜间曲线和本地建议由本站计算，ZHR 不代表实际可见数。
- `src/data/bright-stars.json`：Hoffleit & Warren，Yale Bright Star Catalogue, 5th Revised Edition，经 [NASA HEASARC BSC5P](https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html) 提供；从[公开表](https://heasarc.gsfc.nasa.gov/FTP/heasarc/dbase/tdat_files/heasarc_bsc5p.tdat.gz) 选取坐标有效且 V ≤ 5 的 1,630 行，字段为 HR、J2000 赤经度、赤纬度、V 星等和 B−V（缺省色指数 0.4）。由 [Astronomy Engine](https://github.com/cosinekitty/astronomy) 计算岁差章动、地平坐标与月球、五大裸眼行星的站心位置；不计恒星自行、折射、地形、云量。标记尺寸为示意。时区按坐标离线查找，边界附近可能有偏差。
- 天球纹理：[NASA/Goddard Space Flight Center Scientific Visualization Studio, Ernie Wright, Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/)，Gaia DR2: ESA/Gaia/DPAC。地球：[NASA Earth Observatory, Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)，Suomi NPP VIIRS。两者为压缩后的投影素材，不是实时影像。
- 寻星参考：[NASA Skywatching](https://science.nasa.gov/skywatching/)、[北极星与南十字座](https://science.nasa.gov/solar-system/skywatching/what-is-the-north-star-and-how-do-you-find-it/)、[日月食](https://science.nasa.gov/moon/eclipses/)。
- 推荐观测点：`src/data/dark-sites.json`（含 Bortle 等级、坐标、建议）。
- 城市坐标：`src/data/cities.ts`。
- 云量预报：Open-Meteo（免密钥，16 天逐小时）。
- 光污染图层：NASA GIBS VIIRS Black Marble（公开瓦片）。

## 部署

静态站，可直接部署到 Cloudflare Pages / Vercel / Netlify。

### Cloudflare Pages

项目已配置为通过 GitHub 自动部署到 Cloudflare Pages：

- 生产分支：`main`
- 构建命令：`npm run build`
- 输出目录：`dist`
- Node.js 依赖：按 `package-lock.json` 执行 `npm install`

Cloudflare Pages 会自动使用 `public/_redirects` 中的 SPA fallback 配置，使 React Router 的深层路径可以直接访问和刷新。当前项目不需要环境变量、Workers 或后端函数。

Netlify 配置仍保留，便于迁移验证期间回滚；自定义域名和 DNS 需要在 Cloudflare Pages 验证完成后再单独切换。

GitHub Pages 需要额外配置等价的 `404.html` 回退；当前发布目标为 Cloudflare Pages，其默认 SPA fallback 会将未匹配的导航路径交给 `/index.html`。

## 安全说明

本地账户仅作为访问门槛，凭据以加盐 PBKDF2 哈希存于浏览器 `localStorage`，**不适用于保护敏感数据**；换设备/清浏览器数据需重新注册。如需跨设备或真实安全，可将 `src/auth.ts` 平滑替换为 Supabase/Auth0 认证。
