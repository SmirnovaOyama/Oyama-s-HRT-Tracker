<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./images/hero-dark.png" />
    <img src="./images/hero-light.png" alt="手机上的 Oyama's HRT Tracker：当前估算的雌二醇浓度、今天的剂量和浓度曲线，旁边是一个月的雌二醇曲线" />
  </picture>
</p>

<p align="center">
  <a href="../README.md">English</a>
  &nbsp;&nbsp;&nbsp;
  <b>简体中文</b>
</p>

<p align="center">
  记录 HRT 用药，并查看相应的激素水平估算。注重隐私、开放源代码、免费使用。
</p>

<p align="center">
  <a href="https://hrt.mahiro.uk"><b>下载您的数据</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/releases/latest"><b>macOS 与 Windows 桌面版</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="#支持项目"><b>支持本项目</b></a>
</p>

> [!IMPORTANT]
> 托管网站 [hrt.mahiro.uk](https://hrt.mahiro.uk) 已停止服务，仅提供数据下载。

# 目录

- [介绍](#介绍)
- [支持项目](#支持项目)
- [功能](#功能)
  - [有什么不同](#有什么不同)
  - [激素水平](#激素水平)
  - [用药与方案](#用药与方案)
  - [检查结果](#检查结果)
  - [药量库存](#药量库存)
  - [备份与分享](#备份与分享)
  - [模型来源](#模型来源)
- [命令行工具](#命令行工具)
- [参与贡献](#参与贡献)
- [给 AI 开发者](#给-ai-开发者)
- [维护者](#维护者)
- [法律信息](#法律信息)

# 介绍

**Oyama's HRT Tracker**（HRT 记录工具）是一个注重隐私的工具，用于记录激素替代疗法用药，并模拟这些剂量带来的激素水平。它提供女性化模式（雌二醇，以及醋酸环丙孕酮）和男性化模式（睾酮），也可以记录其他辅助用药。

**可以在浏览器中使用，也可以安装为应用，或在 macOS 与 Windows 上运行。**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./images/gallery-dark.png" />
    <img src="./images/gallery-light.png" alt="应用的六个页面：概览、浓度曲线、方案试算、用药记录、检查结果和记录剂量" />
  </picture>
</p>

从左到右依次是：当前估算浓度的概览、一个月的雌二醇曲线、方案试算、用药记录、与模型对照的检查结果，以及记录新的剂量。截图使用的是示例数据，重新生成的方法见 [design/readme](../design/readme/README.md)。

> [!WARNING]
> **不构成医疗建议。** 本应用展示的是药代动力学模型的估算值，可能与您真实的激素水平相差很大，不能替代抽血检查或医生的判断。请勿仅凭本应用开始、停止或调整任何用药。

# 支持项目

本工具免费且将一直免费：没有订阅、没有付费功能、没有广告，捐赠也不会解锁或增加任何功能。如果您认为本工具有所帮助并愿意提供支持，可以进行捐赠。捐赠**完全自愿，绝不强制**。

资金用途：运行公开实例、维持域名，以及开发测试中的 AI 调用均会产生实际费用。如果长期资金不足，开发进度将会放缓。

- Monero：`86fnX9pg9VqD5SjJNDjbxKemf5wEvHz7mDojKztJyov8PVKCGVeC7QKijLQrb9QT7KabaXhXFn3HoPbDvWAk6dYrUBgB9p5`
- Bitcoin：`bc1qdgfj0rm0tguna4nk36lxmeq45h59hscusrthk2`

资金分配见 [DONATE.zh-CN.md](./DONATE.zh-CN.md)（40% 项目、30% @fantuanmtf、30% @SmirnovaOyama）。

# 功能

## 有什么不同

- **默认私密**：记录保存在您的浏览器中，仅在您开启云备份或创建分享链接时才会上传，而且两者都是端到端加密的。
- **开源**：全部代码以 MIT 许可公开，任何人均可查阅估算的计算方法。
- **免费**：没有订阅，没有付费功能，也没有广告。捐赠完全自愿，不会解锁任何功能；见 [DONATE.zh-CN.md](./DONATE.zh-CN.md)。
- **多语言**：简体中文、繁体中文、粤语、英语、日语、韩语、土耳其语、俄语和乌克兰语。

## 激素水平

- 查看随时间变化的估算浓度：雌二醇 pg/mL、醋酸环丙孕酮 ng/mL、总睾酮 ng/dL
- 雌二醇支持注射（苯甲酸酯、戊酸酯、环戊丙酸酯、庚酸酯，以及 Beta 阶段的十一酸酯）、口服、舌下、凝胶与贴片
- 睾酮支持注射（环戊丙酸酯、庚酸酯、十一酸酯）与凝胶
- 舌下给药时，可以选择含服时间（2 到 15 分钟）或自行填写
- 记录足够的检查结果后，曲线会在估算值周围显示典型误差带

## 用药与方案

- 登记您使用的药物与频率，概览页会显示今天待用的剂量，一键即可记录
- 可在“设置”的“常规设置”中自定义目标范围或将其关闭；概览、图表与预测会在本设备上依此显示
- 在用药方案页面开启用药提醒：浏览器会在您设定的时间通知，日历文件仍可使用
- 在方案试算中对比维持现状与计划中的调整
- 年度回顾：由用药与估算浓度长成的像素雪景动画，附总计、估算浓度与化验结果，可保存为在本设备上生成的图片
- 可将概览或年度回顾保存为图片，并在保存前通过实时预览选择图片显示的内容
- 也可以记录螺内酯、比卡鲁胺、醋酸甲羟孕酮、雷洛昔芬、亮丙瑞林与曲普瑞林；它们没有浓度模型，因此不会绘制曲线

## 检查结果

- 记录抽血检查结果，并在曲线上与估算值对照
- 用 EKF、OU-Kalman、MIPD、全贝叶斯或个人药代（每种给药途径各自的水平、清除和吸收速度，用 MCMC 采样）按您的情况校准雌二醇模型，也可以手动编辑参数
- 可按应用的设计版式导出 PDF 报告，开头汇总当前用药与最近检查结果，用药记录按月分组

## 药量库存

- 记录每种药物的存量
- 记录的用量会自动扣除，即将用尽时，概览页会提前提醒

## 备份与分享

- 使用端到端加密的云备份，或导出为文件
- 分享一个只读链接，包含用药记录与曲线；密钥仅存在于链接中，检查结果、体重和账户信息都不会包含在内
- 完整细节见[隐私说明](./PRIVACY.zh-CN.md)

## 模型来源

雌二醇的药代动力学模型基于 **@LaoZhong-Mihari** 在 **[HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test)** 仓库中提供的 `PKcore.swift` 与 `PKparameter.swift`，其中的三室模型、双相肌注库房动力学与舌下吸收分层均来自该仓库。

此后本项目对模型做了调整和扩展：为男性化模式加入了睾酮（注射用酯、凝胶与贴片），为醋酸环丙孕酮加入了单独的曲线，并新增了十一酸雌二醇注射；调整了凝胶与舌下给药的处理；还可以用您的检查结果校准雌二醇曲线。详情见 [Algorithm Explanation.md](./Algorithm%20Explanation.md)。

# 命令行工具

离线工具位于独立仓库 **[Oyama-s-HRT-Tracker-Tools](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)**。其中的 [`hrt-tool`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/blob/main/tools/hrt-tool/README.md) 是面向同一份数据的预发布命令行客户端：

- 用 `status` 查看当前估算值、未来各时间点的预测浓度与最近的检查结果；
- 用 `add dose` 交互式记录一次用药；
- 用 `proxy socks5://…` 通过 Tor 或 I2P 连接，域名由代理解析；
- 保管库、会话和具名连接均加密存储。

命令行工具仍在实验阶段，网站不依赖它，也不会接触 OpenPGP 密钥或口令。构建方式与发布下载见 [Tools 仓库](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)。

# 参与贡献

欢迎参与贡献，不具备编程经验同样可以提供帮助。本地运行、代码结构、新增翻译与发布新版本的方法见 [CONTRIBUTING.md](../.github/CONTRIBUTING.md)，请遵守[行为准则](../.github/CODE_OF_CONDUCT.md)。报告安全问题请参阅 [SECURITY.md](../.github/SECURITY.md)。

# 给 AI 开发者

如果您是正在本仓库中工作的 AI agent，请先阅读 [docs/AI-GUIDE.md](./AI-GUIDE.md)，再修改代码。这份文档说明了仓库结构与模块边界、数据与信任边界、CI 会运行的检查，以及修改模型、数据库、API 和部署脚本时必须遵守的规则。

这份指南使用英文，方便不同的 AI agent 与工具共用同一份规范；面向人的 README 与 [CONTRIBUTING.md](../.github/CONTRIBUTING.md) 仍保留中英双语。

# 维护者

<p align="center">
  <b>维护者</b>
  <br />
  everyone on this planet
  <br />
  <br />
  <img src="../src/assets/everyone.webp" alt="双马尾的动漫女孩微笑着伸出手" width="480" />
  <br />
  The one cannot be defeated
  <br />
  <br />
  <b>原始模型</b>
  <br />
  <a href="https://github.com/LaoZhong-Mihari">@LaoZhong-Mihari</a>
  <br />
  <br />
  <b><a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">贡献者</a></b>
  <br />
  <br />
  <a href="https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=xunxunProjects/Oyama-s-HRT-Tracker" alt="贡献者" />
  </a>
</p>

如发现问题或有改进建议，欢迎[提交 issue](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker/issues/new/choose)。

祝愿每一位使用者一切顺利，身体健康。

# 法律信息

**Oyama's HRT Tracker 仅供参考，不构成医疗建议。估算值来自模型，可能与您真实的激素水平相差很大。使用风险由您自行承担，任何治疗调整请先咨询医生。**

本项目遵守 MIT License，详见 [LICENSE](../LICENSE)。数据的处理方式见[隐私说明](./PRIVACY.zh-CN.md)。

公开使用本项目代码时，请保留原始算法的鸣谢信息：在显眼位置链接到 [HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test)，并遵守该代码的许可条款。
