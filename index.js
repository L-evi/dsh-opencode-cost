/**
 * OpenCode Go 额度查看插件 —— Host 半。
 *
 * 职责:
 *  1. 从 DSH 凭据库读取 `OPENCODE_GO_API_KEY`(DSH 模型设置里保存的 Go 凭据);
 *  2. 调用 `GET https://opencode.ai/inference/go/v1/usage` 查询用量额度;
 *  3. 注册一个 webServer HTTP 路由,把三个用量窗口(rolling/weekly/monthly)
 *     返回给浏览器端。
 *
 * 不导入任何 dsh-* 运行时包,仅使用 ctx API 与 Node 内建能力,与宿主共享同一运行时。
 */
import https from 'node:https'

// ── OpenCode Go 额度查询 ────────────────────────────────────────────────

const USAGE_URL = 'https://opencode.ai/inference/go/v1/usage'

/** 用 https 请求一个 URL,返回 { status, text }。带超时。 */
function httpsGet(url, { headers = {}, timeoutMs = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: timeoutMs, headers }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString('utf8') }))
      res.on('error', reject)
    })
    req.on('timeout', () => { req.destroy(new Error('timeout')) })
    req.on('error', reject)
  })
}

/** 归一化一个用量窗口:{ percent, resetsAt, status }。 */
function normalizeWindow(w) {
  if (!w || typeof w !== 'object') return null
  const percent = typeof w.percent === 'number' && Number.isFinite(w.percent) ? w.percent : null
  const resetsAt = typeof w.resetsAt === 'string' ? w.resetsAt : null
  if (percent === null) return null
  return {
    percent,
    resetsAt,
    status: w.status || 'ok',
  }
}

/**
 * 查询 OpenCode Go 额度。
 * 返回 { ok, windows? {rolling,weekly,monthly}, error?, code? }。
 */
async function queryGoUsage(apiKey) {
  let resp
  try {
    resp = await httpsGet(USAGE_URL, {
      headers: {
        authorization: 'Bearer ' + apiKey,
        accept: 'application/json',
      },
      timeoutMs: 30000,
    })
  } catch (e) {
    return { ok: false, error: '无法连接 OpenCode Go 额度接口: ' + (e?.message ?? e) }
  }

  if (resp.status !== 200) {
    if (resp.status === 401) return { ok: false, code: 'unauthorized', error: 'API Key 认证失败(HTTP 401):请检查 DSH 模型设置里保存的 OpenCode Go 凭据' }
    if (resp.status === 403) return { ok: false, code: 'forbidden', error: 'HTTP 403:当前 Key 所属工作区没有 Go 订阅权限' }
    if (resp.status === 429) return { ok: false, code: 'rate-limited', error: '额度接口暂时限流(HTTP 429),请稍后刷新' }
    return { ok: false, error: `额度接口 HTTP ${resp.status}` }
  }

  let data
  try {
    data = JSON.parse(resp.text)
  } catch {
    return { ok: false, error: '额度接口响应无法解析为 JSON' }
  }

  const usage = data?.usage
  if (!usage) return { ok: false, error: '额度响应缺少 usage 字段' }

  return {
    ok: true,
    windows: {
      rolling: normalizeWindow(usage.rolling),
      weekly: normalizeWindow(usage.weekly),
      monthly: normalizeWindow(usage.monthly),
    },
  }
}

// ── 插件主体 ─────────────────────────────────────────────────────────────

/** 插件名(供 Loader 识别)。 */
export const name = 'opencode-cost'

/** 依赖:webServer 提供 HTTP 路由,connection 提供认证,credentials 读取凭据。 */
export const inject = ['webServer', 'connection', 'credentials']

/** 取组合里的 connection 服务(用 Reflect.get,与官方 open-in-app 一致)。 */
function connectionOf(ctx) {
  return Reflect.get(ctx, 'connection')
}

/** 发送 JSON 响应(no-store:额度是实时事实)。 */
function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

export function apply(ctx) {
  const credentials = ctx.credentials
  const connection = connectionOf(ctx)

  // 注册一个浏览器可直连的 GET 路由(完全对齐官方 dsh-host-open-in-app 模式)。
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/opencode-cost/usage',
    handler: async (req, res) => {
      // 认证/来源校验:非可信请求直接拒绝。
      const rejection = connection.requestRejection(req)
      if (rejection !== undefined) {
        res.statusCode = rejection
        res.end()
        return
      }

      // 读取 DSH 凭据库里的 OpenCode Go API Key。
      const resolved = await credentials.resolve('OPENCODE_GO_API_KEY')
      if (!resolved || !resolved.value) {
        sendJson(res, 200, {
          ok: false,
          error: '未找到 OpenCode Go API Key:请在 DSH 模型设置里配置 OpenCode Go 路由的凭据',
          windows: null,
          fetchedAt: Date.now(),
        })
        return
      }

      const result = await queryGoUsage(resolved.value)
      sendJson(res, 200, {
        ok: result.ok,
        windows: result.windows || null,
        error: result.error || null,
        fetchedAt: Date.now(),
      })
    },
  }), 'opencode-cost: GET /opencode-cost/usage')
}
