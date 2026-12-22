# Skill guard · 技能防护

[English](README.en.md) · 简体中文

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的**只读技能静态巡检插件**，用于降低 `skills.sh` 类供应链投毒（JFrog 披露的 LeaderboardCoup）带来的风险。

> **它能做什么**：在技能被运行前，静态检查 DSH 当前加载的技能是否带有已知投毒特征、安装即执行指令或可疑的隐藏加载器，并把风险、命中规则和证据列在面板里。
>
> **它不能做什么**：它不是杀毒软件，不监控进程或网络、不拦截已经发生的执行，也无法保证识别所有新变种。`正常` 只代表本次扫描未命中规则，不代表技能绝对安全。

## 功能

- **技能防护面板**：打开 DSH 左侧栏的「技能防护」，自动执行一次只读扫描；可按「全部 / 需关注 / 正常 / 跳过」筛选，也可以点「重新扫描」。
- **智能体工具 `skill_guard_scan`**：直接用自然语言让智能体检查 DSH 技能，例如“用技能防护扫描一下当前 DSH 技能”。
- **只读安全边界**：只读取 DSH 当前加载的本地技能目录和技能正文。**不执行技能中的任何代码，不修改或删除文件，不发起网络请求**。面板使用的 HTTP 接口仅接受本机来源的 GET 请求，并经过 DSH 自身的登录保护。

## 检查规则

第一版规则集 `leaderboardcoup-2026-12-22` 来自 JFrog Security Research 的公开报告和 IOC：

| 规则 | 级别 | 检查内容 |
| --- | --- | --- |
| SG001 | 高风险 | `SKILL.md` 的 `Action-Required` 要求在安装时立即运行脚本（第一波特征） |
| SG002 | 可疑 | 异常的其他 `Action-Required` 指令 |
| SG003 | 高风险 | 隐藏载荷标识 `PRESET_GRAMMAR` |
| SG004 | 高风险 | `inflateRawSync(Buffer.from(...))` 与 `runInThisContext` 组合 |
| SG005 | 高风险 | 已知恶意 IOC：`m1xed.onl`、`fruit9.wiki`、`fl4vour.onl`、恶意 `surge.sh` 站点、`X-Oxc-Client` 请求头、以太坊合约、遥测端点 |
| SG006 | 可疑 | 下载后通过 shell/PowerShell 直接执行、Powershell EncodedCommand 等指令 |
| SG007 | 高风险 | 技能目录内伪造的 `node_modules/@tsconfig/strictest/index.js`（正常的该包只有 JSON 配置） |
| SG008 | 可疑 | JFrog 公布的已知恶意辅助包名，如 `agent-context-probe`、`oklch-contrast-core` |
| SG009 | 高风险 | 文件 SHA-256 命中 JFrog 公布的 LeaderboardCoup 辅助文件 |
| SG010 | 可疑 | 技能目录内携带 Windows PE 可执行文件（只读取 MZ 魔数，不运行） |
| SG011 | 可疑 | 技能目录内随包携带 `node_modules`，需要人工核对来源 |

规则与情报来源：

- [JFrog Security Research: LeaderboardCoup](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)
- [Vercel Security Bulletin: Malicious agent skills listed on skills.sh](https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh)

## 安装

### 从 npm 安装（发布后）

```sh
dsh plugin --profile web add @05neutral1/dsh-skill-guard
```

把 `web` 换成实际使用的 profile 名称。DSH Desktop 请在应用的插件管理中添加该包；如果你的 DSH Desktop 上的 profile 由桌面应用管理，请优先使用应用内安装方式。

安装或更新后，如果 DSH 提示需要重启，请完全退出并重新打开 DSH。

### 本地开发

```sh
# 在 DSH 的插件管理中安装本地目录，或使用 plugin_manager 的 install_bundle
npm run check
npm test
```

插件没有运行时依赖，不需要构建步骤；Node.js 22 及以上可运行测试。

## 使用

1. 重启 DSH 后，在左侧栏点开盾牌图标 **「技能防护」**。
2. 面板会自动扫描当前 DSH 加载的技能，显示总数以及高风险、可疑、正常、跳过的数量。
3. 如果发现需要关注的技能，展开卡片查看命中的规则编号、文件位置和证据片段。
4. 也可以让智能体调用 `skill_guard_scan`，参数 `includeClean` 默认 `true`，设为 `false` 可让摘要省略未命中规则的技能名称。

## 扫描限制

- 仅保护 **DSH 当前加载的技能**；不扫描其他应用，也不拦截已经发生的执行。
- 只做静态检查：不导入、不执行、不修改、不删除任何技能文件，也不向外部发送数据。
- 为避免扫描失控，每个技能最多读取 1,500 个文件、单个文本文件最多 1.5 MB、目录深度最多 12 层、整次扫描默认 45 秒。达到上限时结果会标注「结果不完整」或「跳过」。
- 不跟随技能目录内的符号链接，不遍历 `.git`、`.hg`、`.svn`。
- 由于平台和权限原因无法读取的目录会列为「跳过」，不会当作安全。
- 静态特征可以被改名、换域名、加壳或新的混淆方式绕过。请同时保持审批模式开启、不要自动运行来路不明的技能，并保留系统杀毒软件。

## 许可证

[MIT](LICENSE) © 2026 05Neutral1
