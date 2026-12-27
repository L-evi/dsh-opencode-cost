#!/usr/bin/env node
/**
 * Pre-publish sanity checks. Uses only Node built-ins.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const errors = []
const fail = (message) => errors.push(message)

const read = (relative) => readFileSync(path.join(root, relative), 'utf8')
const pkg = JSON.parse(read('package.json'))

if (pkg.private === true) fail('package.json still declares "private": true')
if (!pkg.name || !pkg.version) fail('package.json must declare name and version')
if (!pkg.license) fail('package.json must declare a license')
if (!pkg.description) fail('package.json must declare a description')
if (!pkg.engines || !pkg.engines.dsh) fail('package.json must declare engines.dsh')
if (!pkg.dsh || !pkg.dsh.bundle || !pkg.dsh.bundle.patch) fail('package.json must declare dsh.bundle.patch')
if (!pkg.dsh || !pkg.dsh.client) fail('package.json must declare dsh.client')
if (!pkg.exports || !pkg.exports['.']) fail('exports["."] is missing')
if (!pkg.exports || !pkg.exports['./client']) fail('exports["./client"] is missing')
if (!pkg.exports || !pkg.exports['./icon']) fail('exports["./icon"] is missing')
if (!pkg.exports || !pkg.exports['./locale/*.json']) fail('exports["./locale/*.json"] is missing')

const requiredFiles = [
  'index.js',
  'client.js',
  'cordis.patch.yml',
  'locale/en.json',
  'locale/zh.json',
  'icon.svg',
  'market/index.json',
  'market/icon.svg',
  'README.md',
  'README.en.md',
  'LICENSE',
]

for (const file of requiredFiles) {
  if (!existsSync(path.join(root, file))) fail(`missing required file: ${file}`)
}

for (const file of ['index.js', 'client.js']) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' })
  if (result.status !== 0) fail(`${file}: syntax check failed\n${(result.stderr || result.stdout || '').trim()}`)
}

if (existsSync(path.join(root, 'client.js'))) {
  const client = read('client.js')
  if (!client.includes(`id: '${pkg.name}'`)) fail(`client.js module id must match package name '${pkg.name}'`)
}

const patchPath = pkg.dsh && pkg.dsh.bundle && pkg.dsh.bundle.patch
if (patchPath && existsSync(path.join(root, patchPath))) {
  const patch = read(patchPath)
  if (!patch.includes(`name: '${pkg.name}'`) && !patch.includes(`name: "${pkg.name}"`)) {
    fail(`bundle patch ${patchPath} must insert '${pkg.name}'`)
  }
}

for (const locale of ['en', 'zh']) {
  const file = `locale/${locale}.json`
  if (!existsSync(path.join(root, file))) continue
  let doc
  try {
    doc = JSON.parse(read(file))
  } catch (error) {
    fail(`${file} is not valid JSON: ${error.message}`)
    continue
  }
  if (!doc.meta || !doc.meta.title) fail(`${file} is missing meta.title`)
  if (!doc.meta || !doc.meta.description) fail(`${file} is missing meta.description`)
}

if (existsSync(path.join(root, 'icon.svg'))) {
  const size = statSync(path.join(root, 'icon.svg')).size
  if (size === 0) fail('icon.svg is empty')
  if (size > 256 * 1024) fail(`icon.svg is too large: ${size} bytes (limit 256 KiB)`)
  if (!read('icon.svg').trimStart().startsWith('<svg')) fail('icon.svg does not start with <svg')
}

if (existsSync(path.join(root, 'market/index.json'))) {
  let market
  try {
    market = JSON.parse(read('market/index.json'))
  } catch (error) {
    fail(`market/index.json is not valid JSON: ${error.message}`)
  }
  if (market) {
    if (market.format !== 1) fail('market/index.json format must be 1')
    const plugin = Array.isArray(market.plugins)
      ? market.plugins.find((entry) => entry && entry.name === pkg.name)
      : undefined
    if (!plugin) fail(`market/index.json must list ${pkg.name}`)
    else if (!Array.isArray(plugin.versions) || !plugin.versions.some((version) => version.version === pkg.version)) {
      fail(`market/index.json must list ${pkg.name}@${pkg.version}`)
    }
  }

  try {
    const { parseMarketIndex } = await import('@deepseek-ai/dsh-plugin-market-index')
    parseMarketIndex(market, `https://cdn.jsdelivr.net/npm/${pkg.name}/market/index.json`)
    console.log('official market index validator: OK')
  } catch (error) {
    if (error && (error.code === 'ERR_MODULE_NOT_FOUND' || /Cannot find package/u.test(String(error.message)))) {
      console.log('official market index validator: skipped (not installed)')
    } else {
      fail(`market index validation failed: ${error && error.message ? error.message : error}`)
    }
  }
}

if (errors.length > 0) {
  console.error('verify failed:')
  for (const error of errors) console.error(` - ${error}`)
  process.exit(1)
}

console.log(`verify OK: ${pkg.name}@${pkg.version}`)
