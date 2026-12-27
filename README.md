<p align="center">
  <img src="icon.svg" width="72" alt="dsh-opencode-cost icon">
</p>

<h1 align="center">dsh-opencode-cost</h1>

<p align="center">
  <b>OpenCode Go 订阅额度，常驻 DeepSeek Harness 左侧栏。</b><br>
  5 小时 / 本周 / 本月用量，复用 DSH 已有凭据。
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-opencode-cost"><img src="https://img.shields.io/npm/v/dsh-opencode-cost?style=flat-square&color=4D6BFE" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/dsh-opencode-cost"><img src="https://img.shields.io/npm/dm/dsh-opencode-cost?style=flat-square&color=4D6BFE" alt="npm downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/dsh-opencode-cost?style=flat-square" alt="license"></a>
  <a href="https://github.com/L-evi/dsh-opencode-cost"><img src="https://img.shields.io/badge/DSH-plugin-4D6BFE?style=flat-square" alt="DSH plugin"></a>
</p>

<p align="center"><a href="README.en.md">English</a> · <b>简体中文</b></p>

---

`dsh-opencode-cost` 是 DeepSeek Harness 的侧栏插件，用来查看 OpenCode Go 订阅的额度。它读取 DSH 凭据库中已有的 `OPENCODE_GO_API_KEY`，把 5 小时、本周和本月三个窗口的已用比例显示出来，不调用模型，也不修改模型设置。

无需安装 `opencode` CLI，无需在终端额外登录；如果 DSH 模型设置中已经能使用 OpenCode Go，安装插件后一般可以直接看到数据。

## 功能

- **侧栏常驻**：左侧栏底部显示 `OPENCODE GO` 标签和 5 小时 / 本周两条进度条，进度条自动占满剩余空间。
- **完整用量**：点击后查看 5 小时 / 本周 / 本月三个窗口、已用百分比和重置时间。
- **自动刷新**：打开浮层时立即刷新，后台每 5 分钟刷新。
- **无插件配置**：直接复用 DSH 凭据库中的 OpenCode Go 凭据，不需要额外保存 Key。
- **纯展示**：不消耗模型调用额度，不写入会话日志，不修改模型配置。

## 安装

### 在 DSH 中直接安装（推荐）

左侧栏打开 **插件 → 添加插件**，输入 `dsh-opencode-cost`，按提示安装。安装完成后刷新页面。

### 命令行

```sh
# Web 版
dsh plugin --profile web add dsh-opencode-cost

# 桌面版
dsh plugin --profile desktop add dsh-opencode-cost
```

Web 和 Desktop 使用不同的 profile，请按实际环境选择。需要固定版本时，在包名后加版本号，例如 `dsh-opencode-cost@1.0.1`。

安装或更新后如果侧栏没有出现，请完全退出并重新打开 DSH。

### 通过插件索引安装

如果 DSH 中启用了「自定义插件索引」，可以从「发现」页安装：

1. 在 **插件 → 实验性插件** 中启用 **自定义插件索引**（Custom plugin indexes）。
2. 在 **插件 → 发现** 中添加索引源：

   ```text
   https://cdn.jsdelivr.net/npm/dsh-opencode-cost/market/index.json
   ```

3. 搜索 **OpenCode Go 额度** 并安装。

### 从 GitHub 安装

```sh
dsh plugin --profile desktop add github:L-evi/dsh-opencode-cost
```

生产环境可在地址末尾加 `#<commit>` 固定提交。

## 使用

| 操作 / 状态 | 效果 |
| --- | --- |
| 左侧栏底部 | 常驻显示 `OPENCODE GO`、5 小时和本周进度条 |
| 点击 | 打开浮层，显示 5 小时 / 本周 / 本月、已用百分比与重置时间 |
| 浮层右上角刷新 | 立即重新查询额度 |
| 后台 | 每 5 分钟自动刷新；打开浮层时也会刷新 |
| 已用比例颜色 | ≥ 90% 红色，≥ 70% 橙色，其余绿色 |
| 刷新失败 | 保留上一次数据，并在浮层中显示错误 |

数据由 Host 进程请求 `https://opencode.ai/inference/go/v1/usage` 获取，浏览器端只接收用量数据、错误状态和获取时间。

## 凭据

插件没有配置项，但需要 DSH 凭据库中存在 `OPENCODE_GO_API_KEY`：

- 如果 DSH 中 OpenCode Go 模型已经可用，通常已经保存了该凭据，直接安装插件即可。
- 如果还没有，请在 DSH 的模型设置中配置 OpenCode Go 提供商并保存 API Key。
- 插件固定读取 `OPENCODE_GO_API_KEY`。如果路由使用其他凭据名，请在模型设置中重命名，或修改 `index.js` 后本地安装。

插件不会弹出登录页，也不会调用 `opencode` CLI。

## 隐私与安全

- 只连接 `https://opencode.ai`，不访问其他域名，也不发送遥测数据。
- API Key 只在 DSH Host 进程中使用，不会返回给浏览器，也不会写入插件日志。
- 浏览器端只收到用量数据、错误状态和获取时间，不会收到 API Key。
- 不读取或修改会话日志、模型配置或其他插件的数据。

## 兼容性与限制

- 要求 DSH `0.2.1-rc.2` 或更高版本；Node.js `>= 20`（使用 DSH 自带运行时即可）。
- 已在 DSH `0.2.1-rc.2` 上验证。
- 只显示 OpenCode Go 的用量窗口，不做费用统计、账单或模型定价。
- 仅支持 `OPENCODE_GO_API_KEY` 这一个凭据引用，不支持多账号切换。
- 如果 OpenCode Go 的额度接口不可用或凭据缺失，插件会显示错误；有旧数据时会继续保留旧数据。
- 本插件不是 OpenCode 官方产品。

## 开发

纯 ESM，无构建步骤、无第三方运行时依赖。

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 半：读取凭据、请求额度接口，注册 `GET /opencode-cost/usage` |
| `client.js` | Client 半：注册 `sidebar.footer.action` 槽位（id 为 `opencode-cost`），渲染侧栏和浮层 |
| `cordis.patch.yml` | 安装后自动启用插件的 bundle patch |
| `market/index.json` | DSH 插件市场索引，由脚本生成 |
| `locale/*.json` | 插件标题、描述等本地化元数据 |
| `scripts/` | 市场索引生成和包校验 |

```sh
node scripts/build-market-index.mjs   # 重新生成 market/index.json
node scripts/verify.mjs               # 检查包结构、语法和市场索引
```

本地安装：

```sh
dsh plugin --profile desktop add <本目录的绝对路径>
```

发布流程见 [RELEASING.md](https://github.com/L-evi/dsh-opencode-cost/blob/main/RELEASING.md)。

## 相关链接

- [npm 包](https://www.npmjs.com/package/dsh-opencode-cost)
- [GitHub 仓库](https://github.com/L-evi/dsh-opencode-cost)
- [问题反馈](https://github.com/L-evi/dsh-opencode-cost/issues)
- [插件市场索引](https://cdn.jsdelivr.net/npm/dsh-opencode-cost/market/index.json)

## 许可

[MIT](LICENSE) © 2026 L-evi

OpenCode Go 及其额度接口归 OpenCode 所有；本项目不是 OpenCode 官方产品。

<p align="center">
  <a href="https://github.com/deepseek-ai/deepseek-harness">
    <img src="https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white" alt="powered by DSH">
  </a>
</p>
