# GROMACS Console 0.2.13

## 更新内容

- 工作台更新任务配置、详情和 AI 对话界面。打开新建任务或 AI 对话只同步任务列表和 worker 状态，进入详情时再读取任务日志。
- 上传大文件时直接暂存到运行盘并计算 SHA-256。已完成任务的输出文件索引可在翻页和搜索时复用，质量报告按报告文件名独立查找。
- XVG 压缩包支持中文文件名，大包通过临时文件分块下载。切换轨迹显示范围复用帧索引，保存设置后重新探测运行环境。

## Windows 下载与升级

安装 `GromacsConsole-0.2.13-windows-x64-setup.exe`，或完整解压 `GromacsConsole-0.2.13-windows-x64.zip` 后运行 `Start.cmd`。两个文件均附 SHA-256。升级前等正在运行的模拟结束，再在原安装目录执行 **Configure or Update**；无需删除 WSL 发行版、设置或模拟结果。

**引擎版本与控制台版本不同。** Linux 可配置 GROMACS 2026.4。Windows 安装器首次配置时仍下载已固定校验值的 conda-forge GROMACS **2026.3**（CPU / CUDA），并不包含或自动安装 2026.4。首次配置需要联网。

`windows-signing.json` 记录安装器签名状态。完整 Windows / WSL 首装、重启、旧环境升级和 GPU 硬件验收与 CI 分开记录，见[发布清单](https://github.com/ZEKUN-BIT/gromacs-web-ui/blob/v0.2.13/docs/RELEASE-CHECKLIST.md)。
