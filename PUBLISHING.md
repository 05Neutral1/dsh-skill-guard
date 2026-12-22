# 手动发布步骤（给自己看）

发布前状态：

- 公开 GitHub 仓库已创建但为空：<https://github.com/05Neutral1/dsh-skill-guard>
- npm 账号 `05neutral1` 已注册
- 发布包已打好在 `release-artifacts/05neutral1-dsh-skill-guard-0.1.0.tgz`（相对工作区）
- 许可证：MIT

## 一、把源码放到 GitHub（网页方式，无需命令行）

1. 打开 <https://github.com/05Neutral1/dsh-skill-guard/upload>。
2. 在文件资源管理器打开这个项目文件夹 `dsh-skill-guard`。
3. 全选文件夹里的所有内容，拖到 GitHub 上传页面的虚线框。
   - 至少应包含：`.github`、`.gitignore`、`LICENSE`、`README.md`、`README.en.md`、`client.js`、`cordis.patch.yml`、`icon.svg`、`index.js`、`locale`、`package.json`、`scanner.js`、`test`。
   - 如果网页拖文件夹没有带上子目录，就在上传完顶层文件后，用 **Add file → Create new file** 依次创建 `.github/workflows/test.yml`、`locale/en.json`、`locale/zh.json`、`test/scanner.test.mjs`，内容从本机对应文件复制。
4. 提交摘要填 `Initial release: dsh-skill-guard 0.1.0`，点绿色 **Commit changes**。
5. 刷新仓库首页，确认 README 正常显示、Actions 里 `test` 工作流运行通过。

## 二、发布到 npm（需要 Node.js 和 npm 命令）

1. 安装 Node.js LTS：<https://nodejs.org/en/download>（Windows 安装包，自带 npm）。
2. 打开 PowerShell，进入本项目文件夹：

   ```powershell
   cd "D:\Users\asus\Documents\deepseek-harness\default-workspace\dsh-skill-guard"
   ```

3. 登录已注册的 npm 账号：

   ```powershell
   npm login
   ```

   按提示在浏览器里完成登录或输入邮箱验证码。

4. 发布：

   ```powershell
   npm publish --access public
   ```

   如果 npm 要求 2FA，输入身份验证器里的 6 位动态验证码。也可以用已打好的包发布：

   ```powershell
   npm publish "..\release-artifacts\05neutral1-dsh-skill-guard-0.1.0.tgz" --access public
   ```

5. 验证线上包：

   ```powershell
   npm view @05neutral1/dsh-skill-guard version
   ```

   应输出 `0.1.0`；打开 <https://www.npmjs.com/package/@05neutral1/dsh-skill-guard> 确认页面能打开。

## 三、提交到 DSH 社区插件市场

1. 先确认 GitHub 仓库公开可访问、npm 包已能安装。
2. 打开精选列表仓库 <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>，先读它当前的贡献说明和条目格式。
3. Fork 仓库，在插件列表里按现有格式添加 `@05neutral1/dsh-skill-guard`，附上 GitHub 仓库和 npm 地址、简短中英文描述。
4. 提交 PR，等待维护者审核收录。dshmarket 市场从该列表读取插件，收录后即可在市场里搜索到。

## 之后更新版本

1. 修改 `package.json` 的版本号（如 `0.1.1`）。
2. 运行 `npm run check` 和 `npm test`。
3. 提交并推送 GitHub。
4. 在 npm 再执行 `npm publish --access public`。
