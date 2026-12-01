# GROMACS Console

在桌面浏览器里准备体系、运行 GROMACS、查看模拟结果。支持 Linux，也可以通过 Windows 安装器在 WSL2 中运行。

上传文件、设置参数后，可以先看完整命令，再提交任务。模拟在自己的电脑上运行，日志和结果按任务保存。

## 可以做什么

- 运行蛋白、蛋白–配体及多配体模拟，也支持能量最小化和已有 TPR。
- 管理任务队列，查看实时日志，取消任务或从 checkpoint 续跑，搜索历史结果。
- 在任务详情逐帧查看 XTC / TRR 轨迹，或从结构预览导出 PNG。
- 处理周期边界、居中和拟合，计算 RMSD、RMSF、Rg、氢键、PCA 等指标，导出图表与原始数据。
- 对已有结果继续分析，查看构象变化、配体接触，比较不同体系或突变体。
- 通过“空间管理”查看任务占用，预览并清理中间文件，或确认删除旧任务及结果。
- 使用教学示例熟悉流程；按研究项目和标签整理任务，保存、导入和复用有版本记录的协议模板。
- 导出可离线打开的结果摘要包，查看协议、输入校验记录、质量检查与图表。
- 在“AI 对话”工作区与助手交流，配置一次 OpenAI 或 DeepSeek 后自动沿用，可查询任务、生成模拟草案，并在确认后执行分析、续跑或重试。

最新 Windows 安装包、AI 对话与工作台更新见[版本说明](docs/RELEASE-NOTES.md)。

## 安装与启动

### Windows

从[最新正式版本](https://github.com/ZEKUN-BIT/gromacs-web-ui/releases/latest)下载名称以 `windows-x64-setup.exe` 结尾的安装器，安装后双击桌面的 **GROMACS Console**。也可在[全部版本](https://github.com/ZEKUN-BIT/gromacs-web-ui/releases)查看历史安装包、修改说明和 SHA-256 校验文件。

首次启动会配置或复用 Ubuntu 24.04 WSL2，并安装预编译 GROMACS 2026.3、Open Babel、ACPYPE 和 DSSP。兼容的 NVIDIA 显卡可使用 CUDA 加速；其他机器使用 CPU。支持 x64 Windows 10/11，PowerShell 7 可选。

首次配置需要联网，建议预留至少 8 GB 空间，模拟轨迹还会额外占用磁盘。安装、更新和常见报错见 [Windows 安装指南](docs/WINDOWS.md)。

### Linux

需要 Python 3.11+ 和可用的 GROMACS（可配置为 2026.4）；CI 验证 Python 3.11、3.12。安装器会按锁文件校验并安装依赖，普通安装不包含测试、检查或浏览器开发工具。进入项目目录后运行：

```bash
chmod +x setup.sh run.sh
./setup.sh
```

安装完成后，双击桌面的 **GROMACS Console**，或在应用菜单搜索 **GROMACS 控制台**。启动器在后台启动服务并自动打开浏览器，日常使用无需输入终端命令；重复点击会打开已运行的实例。已有环境可运行一次 `python3 scripts/linux_desktop.py install` 补装快捷方式。

也可继续用 `./run.sh` 在终端启动，然后打开 <http://127.0.0.1:8000>。如果 `gmx` 不在 PATH 中，用 `GMX_BIN=/path/to/gmx ./run.sh` 指定位置；桌面启动的环境设置见[环境配置](docs/USAGE.md#linux-启动配置)。配体自动参数化需要 ACPYPE/AmberTools，结构格式转换使用 Open Babel；二级结构分析需要支持 `gmx dssp` 的 GROMACS 版本，无需因此单独安装外部 `mkdssp`。

## 第一次使用

1. 在“新建任务”的“第一次使用”中查看离线示例；GROMACS 就绪后，可运行单 CPU 线程的 1 ps 氩体系教学示例。
2. 使用自己的数据时选择流程、上传文件，检查输入映射和协议摘要。引导视图显示常用参数，专业视图可查看完整设置。
3. 提交后在“任务详情”查看日志、质量检查和图表，导出需要的结果。拿不准时，可先用 **Dry run** 检查命令链。

完整操作见[快速上手](docs/QUICKSTART.md)。教学示例只用于学习操作；Dry run 不会运行真实模拟。研究任务提交前务必确认时长、副本数和配体净电荷。

已有模拟结果可用“继续分析”创建新任务。默认会清理体积较大的中间轨迹；需要用于可视化时，请勾选“保留拟合轨迹”。

需要释放运行盘空间时，从侧栏进入[空间管理](docs/USAGE.md#项目空间管理)。常规清理保留输入、生产轨迹、checkpoint 和分析报告，执行前会列出待清理文件。

顶部“AI 对话”打开独立对话工作区，默认首页为手动新建任务。首次点击“配置模型”选择服务商、填写 API Key 和选择模型，保存后即可发送消息；以后刷新页面或重启同一本机服务都会自动沿用配置，无需重填密钥。右上角“模型与 API”可查看各服务商已保存的配置、获取可用模型、切换模型或测试连接。DeepSeek 内置 Flash 和 V4 Pro 选项，同一服务商切换模型后下一轮对话生效。顶部“新建任务”切换回手动表单，并保留同页已填参数和已选文件。对话和工具读取的任务摘要会发送给所选服务商；启动、取消、续跑等操作先展示方案，确认后执行。新模拟仍需在原表单选择文件并提交，详见 [AI 调度指南](docs/AI-AGENT.md)。

配体净电荷、质子化状态、力场和原子分组需要自己确认。质量报告能帮助发现问题，不能代替对体系和采样的判断。服务默认用于本机，请勿直接暴露到公网。

## 详细文档

- [使用与配置](docs/USAGE.md)：配体输入、MDP、环境变量和 API。
- [AI 调度](docs/AI-AGENT.md)：模型接入、密钥保存、任务工具、确认执行和数据范围。
- [轨迹分析](docs/TRAJECTORY-ANALYSIS.md)：PBC、拟合、参考结构和时间窗口。
- [研究分析](docs/RESEARCH-ANALYSIS.md)：构象、配体接触和跨任务比较。
- [图表导出](docs/PLOTTING.md)：XVG 绘图与导出选项。
- [Windows 安装](docs/WINDOWS.md)：GPU 支持、空间占用、更新和排错。
- [发布验收](docs/RELEASE-CHECKLIST.md)：签名、安装包校验和 Windows 实机验收记录。
- [试用与运营验证](docs/OPERATIONS.md)：首个结果、故障恢复与真实复用的评估方式。
- [前端质量检查](docs/FRONTEND-QUALITY.md)：交互回归、截图基线、无障碍检查与性能预算。

## 开发

```bash
./setup.sh --dev
.venv/bin/pytest
.venv/bin/ruff check app tests
python scripts/sync_frontend_assets.py --check
```

工作台由 React 渲染，包括任务配置、任务详情、研究分析、AI 对话及管理弹窗。三个工作区共用 Astryx Neutral 明暗主题、标题和主操作按钮。任务配置使用分步参数卡，任务详情用元数据列表展示运行指标，AI 对话提供任务入口和操作状态标签。FastAPI 直接提供随项目发布的前端文件，日常使用只需运行 `./start.sh`。

修改 `frontend/` 下的组件或控制器时，使用 Node.js 22.22.2（与 CI 一致）构建本地静态资源：

```bash
npm ci --ignore-scripts
npm run lint
npm run build
python scripts/sync_frontend_assets.py
```

将前端源码、构建产物和同步后的模板一起提交。只修改 `app/static/` 下的手写样式时，直接运行 `python scripts/sync_frontend_assets.py` 更新缓存版本。[前端架构与质量检查](docs/FRONTEND-QUALITY.md#react-与-astryx-的边界)

Windows 安装包的构建方法见 [安装指南](docs/WINDOWS.md#开发者构建)。

依赖来源、锁文件更新及 CI 的真实模拟触发条件见 [依赖维护](docs/DEPENDENCIES.md)。

## 许可

Copyright (c) 2026 yzk · [MIT License](LICENSE)。允许使用、修改和再分发，须保留版权及许可声明。第三方组件遵循各自许可，见 [第三方声明](THIRD_PARTY_NOTICES.md)。
