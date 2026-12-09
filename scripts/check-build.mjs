import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vitepress'
import { resolveSiteLinks } from '../.vitepress/site-links.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { base, links } = resolveSiteLinks(loadEnv('production', root, ['MAIN_SITE_URL', 'DOCS_BASE']))
const sections = JSON.parse(readFileSync(resolve(root, '.vitepress/navigation.json'), 'utf8'))
const originals = ['index.html', ...sections.flatMap((section) => section.items).map((page) =>
  `${page.route.slice(1)}${page.route.endsWith('/') ? 'index' : ''}.html`)]
const files = ['', 'en/'].flatMap((prefix) => originals.map((file) => `${prefix}${file}`))
const output = resolve(root, '.vitepress/dist')
const privateData = /\/(?:Users|home)\/[^\s"'<>]+|[A-Za-z]:\\Users\\|-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{24,}|AIza[A-Za-z0-9_-]{35}|AKIA[A-Z0-9]{16})/u

const publicSite = process.env.DOCS_PUBLIC_ORIGIN === 'https://docs.certaedge.com' && base === '/'
const origin = 'https://docs.certaedge.com/'
if (publicSite) {
  const sitemap = readFileSync(resolve(output, 'sitemap.xml'), 'utf8')
  const actual = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url))
  assert.deepEqual(actual, new Set(files.map((f) => origin + f.replace(/(^|\/)index\.html$/, '$1'))))
  assert.ok(readFileSync(resolve(output, 'robots.txt'), 'utf8').includes(origin + 'sitemap.xml'))
  const llms = readFileSync(resolve(output, 'llms.txt'), 'utf8')
  assert.match(llms, /^# CertaEdge Documentation\n\n> /)
  const entries = [...llms.matchAll(/^- \[.+?\]\((https:\/\/[^)\s]+)\)/gm)].map((match) => match[1])
  assert.deepEqual(entries.sort(), [...actual].sort(), '文档索引应与公开站点地图一一对应')
  const llmsFull = readFileSync(resolve(output, 'llms-full.txt'), 'utf8')
  assert.match(llmsFull, /^# CertaEdge Documentation \(Full Corpus\)/)
  for (const url of actual) {
    assert.ok(llmsFull.includes(`Source: ${url}`), `llms-full.txt 缺少文档来源：${url}`)
  }
}

for (const entry of readdirSync(output, { recursive: true })) {
  assert.doesNotMatch(entry, /(?:^|[\/\\])(?:\.env(?:\..*)?|[^\/\\]+\.(?:pem|key|sqlite|map))$/i, `公开产物含有私有文件：${entry}`)
  if (!/\.(?:html|js|json|svg|txt|xml|css)$/.test(entry)) continue
  const file = resolve(output, entry)
  assert.ok(!privateData.test(readFileSync(file, 'utf8')), `公开产物包含私人路径或凭据：${file}`)
}

for (const file of files) {
  const html = readFileSync(resolve(output, file), 'utf8')
  assert.match(html, /<h1[\s>]/, `静态正文未成功渲染：${file}`)
  assert.doesNotMatch(html, /aria-label="[^"]*\{#/, `标题读屏标签不应包含锚点语法：${file}`)
  if (publicSite) {
    assert.doesNotMatch(html, /<meta[^>]*content="[^"]*noindex/i, file)
    const canonicalUrl = `${origin}${file.replace(/(^|\/)index\.html$/, '$1')}`
    assert.ok(html.includes(`rel="canonical" href="${canonicalUrl}"`), file)
    assert.ok(html.includes('hreflang="zh-CN"'), `缺少中文 hreflang：${file}`)
    assert.ok(html.includes('hreflang="en-US"'), `缺少英文 hreflang：${file}`)
    assert.ok(html.includes('hreflang="x-default"'), `缺少 x-default hreflang：${file}`)
    assert.ok(html.includes(`property="og:url" content="${canonicalUrl}"`), `缺少 og:url：${file}`)
    assert.ok(html.includes('type="application/ld+json"'), `缺少结构化数据 JSON-LD：${file}`)
  }
  const english = file.startsWith('en/')
  assert.ok(html.includes(`lang="${english ? 'en-US' : 'zh-CN'}"`), `页面语言标记不正确：${file}`)
  const counterpart = english ? file.slice(3) : `en/${file}`
  const counterpartPath = counterpart.replace(/index\.html$/, '')
  assert.ok(html.includes(`href="${base}${counterpartPath}"`), `缺少对应文章的语言切换链接：${file}`)
  assert.ok(html.includes(`href="${links.home}"`), `主站返回地址不正确：${file}`)
  for (const match of html.matchAll(/(href|src)="([^"]+)"/g)) {
    const [, attribute, rawURL] = match
    if (!/^[#./]/.test(rawURL) || rawURL.startsWith('//')) continue
    const url = new URL(rawURL.replaceAll('&amp;', '&'), `https://docs.test${base}${file}`)
    if (!url.pathname.startsWith(base)) continue
    const path = decodeURIComponent(url.pathname.slice(base.length))
    const target = path.endsWith('/') || !path ? `${path}index.html` : path
    assert.ok(existsSync(resolve(output, target)), `静态链接不存在：${file} → ${rawURL}`)
    if (attribute === 'href' && url.hash && target.endsWith('.html')) {
      const anchor = decodeURIComponent(url.hash.slice(1))
      const targetHTML = target === file ? html : readFileSync(resolve(output, target), 'utf8')
      assert.ok(targetHTML.includes(`id="${anchor}"`), `段落链接不存在：${file} → ${rawURL}`)
    }
  }
}

console.log(`构建检查通过：${files.length} 个中英文页面及语言切换链接，部署路径 ${base}，主站 ${links.home}`)
