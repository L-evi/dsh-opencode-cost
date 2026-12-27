#!/usr/bin/env node
/**
 * Build the format-1 plugin market index that ships inside this npm package.
 *
 * The index is published to jsDelivr along with the package, so users can add
 * https://cdn.jsdelivr.net/npm/dsh-opencode-cost/market/index.json
 * as an index source in DSH's Discover tab.
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readJson = async (relative) => JSON.parse(await readFile(path.join(root, relative), 'utf8'))

const pkg = await readJson('package.json')
const zh = await readJson('locale/zh.json')
const en = await readJson('locale/en.json')

const marketDir = path.join(root, 'market')
const indexPath = path.join(marketDir, 'index.json')

const readExisting = async () => {
  try {
    return JSON.parse(await readFile(indexPath, 'utf8'))
  } catch (error) {
    if (error && error.code === 'ENOENT') return undefined
    throw error
  }
}

const existing = await readExisting()
const previous = existing && existing.format === 1 && Array.isArray(existing.plugins)
  ? existing.plugins.find((plugin) => plugin && plugin.name === pkg.name)
  : undefined

const versions = Array.isArray(previous && previous.versions)
  ? previous.versions.map((version) => ({ ...version }))
  : []

const current = versions.find((version) => version && version.version === pkg.version)
const timestampOverride = Number(process.env.MARKET_PUBLISH_TIMESTAMP)
const publishTimestamp = current
  ? current.publishTimestamp
  : Number.isInteger(timestampOverride) && timestampOverride >= 0
    ? timestampOverride
    : Math.floor(Date.now() / 1000)

const versionRecord = {
  ...(current || {}),
  version: pkg.version,
  publishTimestamp,
  source: { type: 'npm' },
  ...(pkg.engines && pkg.engines.dsh ? { engines: { dsh: pkg.engines.dsh } } : {}),
}

if (current) Object.assign(current, versionRecord)
else versions.push(versionRecord)

const repositoryUrl = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository && pkg.repository.url
const webUrl = repositoryUrl ? repositoryUrl.replace(/^git\+/, '').replace(/\.git$/, '') : undefined

const author = typeof pkg.author === 'string' ? pkg.author : pkg.author && pkg.author.name

const indexDoc = {
  format: 1,
  title: { en: 'OpenCode Go Quota', zh: 'OpenCode Go 额度' },
  description: {
    en: 'OpenCode Go subscription quota display for the DeepSeek Harness sidebar.',
    zh: '在 DeepSeek Harness 左侧栏显示 OpenCode Go 订阅额度。',
  },
  metadata: {
    categories: {
      ui: { title: { en: 'Interface', zh: '界面' } },
    },
    labels: {
      quota: { title: { en: 'Quota', zh: '额度' } },
      sidebar: { title: { en: 'Sidebar', zh: '侧边栏' } },
    },
  },
  plugins: [
    {
      name: pkg.name,
      title: {
        en: (en && en.meta && en.meta.title) || pkg.name,
        zh: (zh && zh.meta && zh.meta.title) || (en && en.meta && en.meta.title) || pkg.name,
      },
      description: {
        en: (en && en.meta && en.meta.description) || pkg.description || pkg.name,
        zh: (zh && zh.meta && zh.meta.description) || (en && en.meta && en.meta.description) || pkg.description || pkg.name,
      },
      icon: 'icon.svg',
      ...(author ? { author } : {}),
      ...(pkg.homepage ? { homepage: pkg.homepage } : {}),
      ...(webUrl ? { repository: { url: webUrl } } : {}),
      metadata: {
        category: 'ui',
        keywords: Array.isArray(pkg.keywords) ? pkg.keywords : [],
        labels: ['quota', 'sidebar'],
      },
      versions,
    },
  ],
}

await mkdir(marketDir, { recursive: true })
await writeFile(indexPath, `${JSON.stringify(indexDoc, null, 2)}\n`, 'utf8')
await copyFile(path.join(root, 'icon.svg'), path.join(marketDir, 'icon.svg'))
console.log(`Updated market/index.json: ${pkg.name}@${pkg.version} (${versions.length} version${versions.length === 1 ? '' : 's'})`)
