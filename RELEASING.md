# 发布步骤（维护者）

## 1. 推送到 GitHub

GitHub 仓库：<https://github.com/L-evi/dsh-opencode-cost>（已创建，公开）。

本目录已经初始化 Git 仓库并设置了 `origin`，执行：

```sh
git push -u origin main --tags
```

推送后在 GitHub 仓库的 **About** 中填写描述，并添加 topic：

```text
dsh-plugin
deepseek-harness
dsh
```

社区市场（如 dsh.so）会自动抓取带 `dsh-plugin` topic 的公开仓库。

## 2. 发布前预检

```sh
node scripts/build-market-index.mjs
node scripts/verify.mjs
```

确认 `market/index.json` 中包含当前版本，并检查打包内容：

```sh
pnpm pack
```

## 3. 登录 npm

首次发布需要 npm 账号的发布权限，二选一：

- 交互式登录（浏览器）：`pnpm login`
- 写入本机 `.npmrc`：

  ```ini
  //registry.npmjs.org/:_authToken=<你的 npm token>
  ```

token 不要提交到仓库，也不要贴到公开位置。

## 4. 发布

```sh
pnpm publish --access public --no-git-checks
```

## 5. 验证

```sh
npm view dsh-opencode-cost version
```

确认以下两个地址可访问（jsDelivr 或 unpkg 可能有短暂缓存延迟）：

- 插件索引：<https://cdn.jsdelivr.net/npm/dsh-opencode-cost/market/index.json>
- 备用索引：<https://unpkg.com/dsh-opencode-cost/market/index.json>

## 6. 后续版本

1. 修改 `package.json` 的 `version`（SemVer）。
2. 运行 `node scripts/build-market-index.mjs`，把新版本追加进 `market/index.json`。
3. 提交并推送，然后创建 tag：`git tag vX.Y.Z && git push origin vX.Y.Z`。
4. 执行第 4 步发布。
