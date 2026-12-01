# 前端质量检查

常规浏览器检查使用 Playwright Chromium 和拦截的合成 API，不会提交真实模拟、访问用户运行目录或连接外部 AI 服务；另有下文明确区分的隔离真实引擎检查。CI 保留现有六个浏览器流程，并增加提交校验、任务连接恢复、图表绘制和统一质量检查。

在安装项目锁定的开发依赖和 Chromium 后，从仓库根目录运行：

```bash
python -m playwright install --with-deps chromium
python scripts/check_submission_browser.py --artifact-dir runtime/frontend-quality/submission
python scripts/check_connection_browser.py
python scripts/check_plot_rendering_browser.py --output runtime/frontend-quality/plot-rendering.json
python scripts/check_frontend_quality.py --artifact-dir runtime/frontend-quality
```

CI 在 Python 3.12 的测试任务中执行浏览器检查；失败时上传 `runtime/frontend-quality/` 下已经生成的诊断产物，保留 3 天。失败前尚未执行的检查不会产生报告，具体错误也应结合对应步骤的日志查看。

## React 与 Astryx 的边界

`app/templates/index.html` 是启动页。`frontend/entry.jsx` 挂载一个 React 根节点，随后启动工作台。任务表单、文件输入和对话框在工作区切换时保留，切回来可以继续使用已选文件和未提交的草稿。

- **改界面**时从 `frontend/components/App.jsx` 找到对应的功能组件。工作区导航和主操作、页面标题、快捷键提示和参数面板分别使用 Astryx 的 `Button`、`Heading`、`Kbd` 和 `Card`。`frontend/workbench-theme.css` 将 Neutral 主题的表面、字体和圆角用于响应式工作台。主操作和焦点使用原版绿色，已选工作区使用浅绿底色。任务状态的文字和颜色在选中行与详情页保持一致。跨页面的布局、配色和空状态见 [Stitch 设计规范](../.stitch/DESIGN.md)。模板在首屏加载 `workbench-theme.css`，范围限定在 `#app`。
- **展示运行数据**时，提交前核对、运行概览与研究取样信息复用 `MetadataList`，AI 操作状态使用 `Badge`。这两个组件及其局部样式按需加载。加载过程中或加载失败时，基础视图继续显示同一份数据。
- **改交互或取数**时查看 `frontend/controllers/`。控制器负责 API、SSE、上传、草稿、表单联动和原生控件。列表、消息、报告等通过 `viewState` 发布快照，组件使用 `useSyncExternalStore` 订阅。Canvas、3Dmol、文件和对话框的焦点交给相应浏览器 API。
- **构建和交付**使用 Node 22.22.2 与 Vite。运行 `npm ci --ignore-scripts`、`npm run build` 和 `python scripts/sync_frontend_assets.py`。开发时可运行 `npm run build -- --watch` 并刷新 FastAPI 页面。提交 JSX、锁文件、`app/static/ui/` 和同步后的模板。Python 和 Windows 发布包均携带组件、样式和结构处理 worker，用户可直接离线运行。

## 原生 Web 交互约定

本项目参考 [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance-src) 的四条指南。以下交互复用现有组件和浏览器原生能力：

- [输入框随内容调整大小](https://github.com/GoogleChrome/modern-web-guidance-src/blob/f5f5ea4e2fad1374b52fad2a70ef81ee0133b9c0/guides/forms/form-fields-automatically-fit-contents/guide.md)：AI 消息框保持固定宽度，使用 `field-sizing: content` 随文字增减高度，到上限后在框内滚动。仅当浏览器不支持该属性时，才用 JS 测量高度。
- [尊重动态效果偏好](https://github.com/GoogleChrome/modern-web-guidance-src/blob/f5f5ea4e2fad1374b52fad2a70ef81ee0133b9c0/guides/ui-behaviors/motion/guide.md)：步骤导航、错误定位和工作区跳转统一使用 `scrollToTarget`。仅在用户未要求减少动态效果时平滑滚动；不对整页启用平滑滚动，以免影响日志跟随或浏览器后退时的位置恢复。
- [原生对话框](https://github.com/GoogleChrome/modern-web-guidance-src/blob/f5f5ea4e2fad1374b52fad2a70ef81ee0133b9c0/guides/ui-components/dialog/guide.md)：只需关闭的按钮放入独立的 `<form method="dialog">`，不提交弹窗中的业务表单。涉及任务确认或正在执行的操作仍由对应的业务逻辑控制。
- 新建任务页的「查找参数」从当前工作流读取标签、参数名及 MDP 别名。按 Enter 定位首项，或用 Tab 选择其他结果。定位会展开对应步骤，必要时进入专业视图。任务配置只在编辑时变更。中文输入法确认候选词时保留焦点。[输入法组合期间的回车处理](https://github.com/GoogleChrome/modern-web-guidance-src/blob/f5f5ea4e2fad1374b52fad2a70ef81ee0133b9c0/guides/forms/ime-safe-enter-submit/guide.md)

`python scripts/check_agent_browser.py` 检查输入框增长、内部滚动和缩回；`python scripts/check_product_browser.py` 检查参数搜索的工作流范围、输入法组合与焦点定位，同时覆盖动态效果偏好、错误字段焦点和弹窗关闭。

## 覆盖范围与稳定条件

`check_submission_browser.py` 检查字段错误、提交状态及重复提交等行为。`check_connection_browser.py` 使用虚拟时钟和合成 EventSource，检查更新事件、旧连接隔离、手动重连、45 秒心跳超时、重试退避、离线恢复及隐藏页面生命周期。

`check_plot_rendering_browser.py` 使用 24 张图、每图 1,200 个合成数据点，检查缩放、屏外尺寸变化、滚动进入视口、主题、DPR、隐藏恢复及替换/重置。正常与禁用 IntersectionObserver 两条路径均须通过：屏外和已移除画布不得绘制，同一画布每帧最多绘制一次。输出包含绘制次数和画布 setup/paint 耗时；耗时不包括数据准备、完整页面渲染或浏览器合成。

统一质量检查覆盖 6 个工作区与主题组合：

| 工作区 | 尺寸 | 主题 |
| --- | --- | --- |
| 配置 `compose`、AI `agent`、任务 `detail` | 桌面 1440 × 1000 | 浅色、深色 |

浏览器上下文固定为 `zh-CN`、`UTC`、DPR 1，日期固定为 2026-10-26 UTC。截图等待字体与有限动画完成，隐藏插入光标和单独通过连接测试验证的最近同步时间，并隐藏页面滚动条以固定画布宽度。截图使用仓库内的 Inter 和测试专用 CJK 子集，减少操作系统中文字体差异。

测试中文字体的 family 为 `Gromacs Snapshot CJK`，仅由质量脚本通过 `/__qa__/` 注入。它们不放入 `app/static` 或应用发布包；应用继续使用系统中文字体。固定测试字体只覆盖当前源码与测试中的字符，新文案出现缺字时应先更新字形子集。来源、许可、重建方式和 SHA-256 见 [测试资产说明](../tests/browser_assets/README.md)。

## 截图评审与更新

基线位于 `tests/browser_baselines/`，使用 JPEG、固定质量 80；实际截图使用相同格式与质量。默认检查要求所有基线存在、图片尺寸一致，并比较解码后的 RGB 像素；单通道差异超过 24 的像素计入变化比例，当前允许比例为 0.3%。超过限制时输出高亮差异图。实际阈值以 `tests/browser_budgets.json` 为准。

CI 只比较基线，绝不运行 `--update-snapshots`。缺失基线应使检查失败，不能通过自动生成来消除失败。

有意更改界面时，按以下流程更新：

1. 先运行默认检查，查看实际截图、差异图和对应代码变更；确认布局、文本、焦点和明暗主题均符合预期。
2. 对需要接受的视觉变化作出显式评审决定，再运行更新命令。该命令会替换本轮全部 6 张桌面基线，提交前必须逐张检查差异。
3. 将经过评审的基线随代码提交，再运行默认检查，确认比较通过；不要在 CI 中添加更新参数。

```bash
python scripts/check_frontend_quality.py --artifact-dir runtime/frontend-quality --update-snapshots
python scripts/check_frontend_quality.py --artifact-dir runtime/frontend-quality
```

`--skip-visual` 可在准备基线时单独检查可访问性和预算；它不能代替最终截图回归，也不用于 CI。

## 可访问性、预算与报告

axe-core 4.10.3 检查 WCAG 2 A/AA、2.1 A/AA 和 2.2 AA 对应的自动规则。发现的违规写入 `accessibility.json`，检查要求零违规。自动规则不能覆盖全部可访问性要求，键盘操作、焦点顺序、屏幕阅读器和内容可理解性仍需人工验证。

`tests/browser_budgets.json` 管理以下上限：

| 指标 | 当前上限 | 测量含义 |
| --- | --- | --- |
| 应用 JavaScript | 756 KiB | `app/static/ui/` 中除单列预算的残基比较表外，入口、共享模块、其他按需模块和 worker 的未压缩字节总量 |
| 残基差异表 | 48 KiB | TanStack Table 和表格组件，首次构建约 46.2 kB，仅在比较结果含对齐残基时加载 |
| 工作台 CSS | 160 KiB | 单独交付的工作台样式文件 |
| 应用字体 | 512 KiB | 应用 WOFF2 总量，不含测试 CJK 字体 |
| 按需结构查看器 | 560 KiB | 本地 3Dmol.js 模块；仅在有结构需要预览时加载，不计入首屏应用 JS |
| 构建生成的 CSS | 340 KiB | `app/static/ui/` 中首屏主题和按需加载的元数据样式 |
| 合成页面准备时间 | 5,000 ms | 导航后至合成任务列表和编辑字段准备就绪 |
| 启动期最长主线程任务 | 1,000 ms | 准备阶段收集的 Long Tasks |

采用 Astryx 主操作与导航后，构建约含 745 KiB 应用 JS 和 332 KiB CSS。JS 从约 576 KiB 增至 745 KiB，包含按钮交互、焦点管理和浮层支持，因此总量预算调整为 756 KiB。Windows 打包测试对整个 `application.tar.gz` 执行 1,176 KiB 上限检查，含按需残基表约 14.5 kB 的 gzip 数据。

资源总量与逐场景启动数据写入 `performance.json`。这些是受控 Chromium 合成环境的实验室回归预算，既不是压缩后的实际网络传输量，也不是现场 Core Web Vitals。机器负载、浏览器版本和运行环境会影响计时；比较性能时使用相同环境、多次测量，并结合用户操作场景评估。调整预算需要说明原因和测量证据，不能仅为消除失败而放宽。

## 蛋白结构预览

桌面任务栏宽 232–280 px。新建任务左侧填写表单，右侧预览结构。运行概览可并排显示任务结构和指标，其他五个详情页使用整个分析区域。新建表单按体系输入、模拟设置、检查运行三步组织；常用字段两列排列，溶剂、盒子和结构处理可按需展开，收起时保留盒壁距离与盐浓度摘要。输入映射与计算流程也默认收起。切换步骤或引导/专业模式保留同一表单与文件；定位校验问题时自动展开相应参数。

新建页读取当前选择的本地 PDB/GRO；详情页通过既有文件接口列出结构并读取所选文件。预览不会上传到外部服务，也不修改模拟输入。3Dmol.js 2.5.5 的 ES 模块（543,928 字节）及许可证固定存放在 `app/static/vendor/3dmol/`；版本、来源与校验值见该目录的 README。原有首屏资源预算不变，新增的 560 KiB 上限单独约束这个按需模块。

查看器支持旋转、缩放、重置、卡通、球棍和线框。方向键旋转，加减键缩放，Home 重置。预览显示第一个模型，隐藏水分子；没有蛋白主链时使用球棍。GRO 不包含链标识时显示“未标注链”。当前预览上限为 20 MB、去水后 50,000 个原子，超限或无效文件只影响预览。此窗口不是轨迹播放器，也不从 TPR/XTC/TRR 推断坐标。

`node scripts/check_structure_data.mjs` 验证首模型、去水、坐标校验、原子数与流式传输限制，并在 CI 中运行。浏览器验收还应覆盖真实 PDB/GRO 成像、视角控制、步骤间保留、任务/文件快速切换、空任务、错误恢复以及桌面的明暗主题。GPU 输出可能随驱动变化；固定截图基线使用无结构的合成 API，结构成像另存验收截图。

图表计数及局部耗时另存为 `plot-rendering.json`。需要对比修改前代码时，可传入保存的旧 `plots.js`：

```bash
python scripts/check_plot_rendering_browser.py --baseline-module /path/to/previous-plots.js --output runtime/frontend-quality/plot-rendering.json
```

该选项仅收集旧实现的数据，行为断言仍针对当前实现执行。完整质量检查不需要启动真实服务。


## 恢复、原生平台与真实引擎检查

```bash
python scripts/check_resilience_browser.py
python -m playwright install --with-deps chromium firefox
python scripts/check_platform_browser.py --artifact-dir runtime/frontend-quality/platform
python scripts/check_live_browser.py --gmx /path/to/gmx --artifact-dir runtime/frontend-quality/live
```

恢复测试使用拦截 API，覆盖产品初始化 503 后重试且保留 File/参数、两个真实标签页的共享草稿冲突选择、2505 项输出的全量搜索和分页、文件分组展开，以及 URL 后退与刷新恢复。草稿检测依赖 localStorage 比较和 storage 事件，不提供跨进程事务锁。

平台测试在 Linux 与 Windows CI 上分别运行 Chromium、Firefox，使用系统中文字体，检查 1440 和 1280 像素宽的桌面布局、减少动画、高对比度和输入焦点。在 720 px 窗口验证侧栏收起和展开、输入焦点保留及页面无横向溢出。在 390 px 窗口检查六个详情页和 AI 对话的排版。原生截图与 `platform-browser.json` 保存为 CI 附件；固定 CJK 视觉基线只在另一组质量检查使用。

真实链路脚本启动临时运行目录中的 API 和 worker，在导入应用前替换设置加载器，避免仓库的 settings.json 覆盖测试隔离。它生成 64 原子氩体系 TPR，通过真实浏览器选择文件、获取预览、确认提交、运行 CPU GROMACS，并验证原生 SSE 完成事件、日志、结果包和最终结构下载。退出时停止测试子进程并移除临时任务；不接触已有服务、设置或任务。该检查在标签、手动、定时和相关 PR 的 GROMACS 集成任务中运行。

`live-browser.json` 记录本地冷/热导航、资源传输量和浏览器支持的 LCP、CLS、Long Tasks，仅用于实验室观察，不提供现场 INP。本次 Linux 本地一次测量 DOMContentLoaded 为冷启动 145 ms、热加载 43 ms；不同机器或负载不能直接比较。启动时不请求 AI API；打开 AI 后才读取配置，会话 ETag 命中时跳过响应体和前端重绘，服务器仍需构造公开会话内容。
