import https from 'node:https'

const USAGE_URL = 'https://opencode.ai/inference/go/v1/usage'
const HTTP_ERRORS = {
  401: 'API Key 认证失败(HTTP 401):请检查 DSH 模型设置里保存的 OpenCode Go 凭据',
  403: 'HTTP 403:当前 Key 所属工作区没有 Go 订阅权限',
  429: '额度接口暂时限流(HTTP 429),请稍后刷新',
}

function httpGet(url, headers) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers, timeout: 30000 }, (res) => {
      const chunks = []
      res.on('data', (chunk) => chunks.push(chunk))
      res.on('end', () => resolve({
        status: res.statusCode,
        text: Buffer.concat(chunks).toString('utf8'),
      }))
      res.on('error', reject)
    })
    req.on('timeout', () => req.destroy(new Error('timeout')))
    req.on('error', reject)
  })
}

function windowOf(w) {
  const percent = w && typeof w.percent === 'number' && Number.isFinite(w.percent) ? w.percent : null
  if (percent === null) return null
  return {
    percent,
    resetsAt: typeof w.resetsAt === 'string' ? w.resetsAt : null,
    status: w.status || 'ok',
  }
}

async function queryUsage(apiKey) {
  let resp
  try {
    resp = await httpGet(USAGE_URL, {
      authorization: 'Bearer ' + apiKey,
      accept: 'application/json',
    })
  } catch (error) {
    return { error: '无法连接 OpenCode Go 额度接口: ' + (error?.message ?? error) }
  }
  if (resp.status !== 200) {
    return { error: HTTP_ERRORS[resp.status] || `额度接口 HTTP ${resp.status}` }
  }

  let data
  try {
    data = JSON.parse(resp.text)
  } catch {
    return { error: '额度接口响应无法解析为 JSON' }
  }
  if (!data?.usage) return { error: '额度响应缺少 usage 字段' }

  return {
    windows: {
      rolling: windowOf(data.usage.rolling),
      weekly: windowOf(data.usage.weekly),
      monthly: windowOf(data.usage.monthly),
    },
  }
}

export const name = 'opencode-cost'
export const inject = ['webServer', 'connection', 'credentials']

export function apply(ctx) {
  const connection = Reflect.get(ctx, 'connection')

  const reply = (res, payload) => {
    res.statusCode = 200
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.end(JSON.stringify(payload))
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/opencode-cost/usage',
    handler: async (req, res) => {
      const rejection = connection.requestRejection(req)
      if (rejection !== undefined) {
        res.statusCode = rejection
        res.end()
        return
      }

      const resolved = await ctx.credentials.resolve('OPENCODE_GO_API_KEY')
      if (!resolved?.value) {
        reply(res, {
          ok: false,
          error: '未找到 OpenCode Go API Key:请在 DSH 模型设置里配置 OpenCode Go 路由的凭据',
          windows: null,
          fetchedAt: Date.now(),
        })
        return
      }

      const result = await queryUsage(resolved.value)
      reply(res, {
        ok: !result.error,
        windows: result.windows || null,
        error: result.error || null,
        fetchedAt: Date.now(),
      })
    },
  }), 'opencode-cost: GET /opencode-cost/usage')
}
