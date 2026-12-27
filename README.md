# dsh-opencode-cost

DeepSeek Harness 侧边栏插件：在左侧栏显示 OpenCode Go 订阅的额度用量。

[English](README.en.md)

![OpenCode Go Balance](icon.svg)

## 功能

- 左侧栏底部显示 `OPENCODE GO` 标签与两条进度条：**5 小时**滚动窗口和**本周**用量，进度条自动占满剩余宽度
- 点击后展开完整视图：**5 小时 / 本周 / 本月**三个窗口的进度条、已用百分比与重置时间
- 打开浮层时立即刷新；后台每 5 分钟自动刷新；刷新失败时保留上次数据
- 颜色提醒：已用 ≥ 90% 为红色，≥ 70% 为橙色，其余为绿色
- 直接使用 DSH 凭据库中已有的 `OPENCODE_GO_API_KEY`，**不需要安装 opencode CLI，也不需要终端登录**

## 要求

- DeepSeek Harness `0.2.1-rc.2` 或更高版本
- DSH 模型设置中配置了 OpenCode Go 提供商，并保存了 `OPENCODE_GO_API_KEY` 凭据
  （DSH 的 `opencode-go` 模型路由就是通过 `apiKeyEnv: OPENCODE_GO_API_KEY` 使用这个凭据）

## 安装

### 通过 Web 界面

左侧栏 **插件 → 添加插件**，输入 `dsh-opencode-cost`，确认安装。

### 通过 CLI

```sh
dsh plugin --profile desktop add dsh-opencode-cost
```

如果需要固定版本，也可以写 `dsh-opencode-cost@1.0.0`。

### 通过插件索引

1. 在 **插件 → 实验性插件** 中启用 **自定义插件索引**（Custom plugin indexes）。
2. 在 **插件 → 发现** 中添加索引源：

   ```text
   https://cdn.jsdelivr.net/npm/dsh-opencode-cost/market/index.json
   ```

3. 搜索 **OpenCode Go 额度** 并安装。

### 通过 GitHub

```sh
dsh plugin --profile desktop add github:L-evi/dsh-opencode-cost
```

生产环境建议在地址末尾加 `#<commit>` 固定提交。

## 使用

- 左侧栏底部：`OPENCODE GO` + 5 小时 / 本周进度条。
- 点击展开：查看全部三个窗口、重置时间，并可手动刷新。
- 数据来自 `https://opencode.ai/inference/go/v1/usage`，使用 `Authorization: Bearer <OPENCODE_GO_API_KEY>` 查询。
- 本插件只负责查询与展示，不修改模型配置，也不消耗模型调用额度。

## 配置

无需插件配置。

凭据引用固定为 `OPENCODE_GO_API_KEY`。如果你的 OpenCode Go 路由使用其他环境变量名，请在 DSH 模型设置里把它改为 `OPENCODE_GO_API_KEY`，或修改 `index.js` 中的引用后本地安装。

## 隐私与安全

- **只连接** `https://opencode.ai`，不访问其他域名，也不发送遥测数据。
- API Key 只在 DSH Host 进程中用于请求额度接口，**不会返回给浏览器**，也不写入日志。
- 浏览器端只收到用量百分比、重置时间和获取时间。
- 插件不读取、不修改会话日志或其他插件的数据。

## 开发

- 纯 ESM，无第三方运行时依赖，无需构建。
- 生成插件市场索引：

  ```sh
  node scripts/build-market-index.mjs
  ```

- 检查包完整性（语法、manifest、图标、市场索引）：

  ```sh
  node scripts/verify.mjs
  ```

- 本地安装：

  ```sh
  dsh plugin --profile desktop add <本目录的绝对路径>
  ```

## 许可

[MIT](LICENSE)

OpenCode Go 及其额度接口归 OpenCode 所有；本项目不是 OpenCode 官方产品。
