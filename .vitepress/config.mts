import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vitepress'
import navigation from './navigation.json'
import { tokenize } from './search-tokenizer.mjs'
import { resolveSiteLinks } from './site-links.mjs'

const contentDir = fileURLToPath(new URL('../content', import.meta.url))
const pages = navigation.flatMap((section) => section.items)
const env = loadEnv(
  process.env.NODE_ENV === 'production' ? 'production' : 'development',
  fileURLToPath(new URL('../', import.meta.url)),
  ['MAIN_SITE_URL', 'DOCS_BASE'],
)
const { base, links: platformLinks } = resolveSiteLinks(env)
const publicSite = process.env.DOCS_PUBLIC_ORIGIN === 'https://docs.certaedge.com' && base === '/'
const publicOrigin = 'https://docs.certaedge.com'
const llmsEntries = new Map<string, string>()
const llmsMeta = new Map<string, { title: string; canonical: string; description: string }>()

const pageSectionMap = new Map<string, { text: string; textEn: string; indexRoute: string }>()
for (const section of navigation) {
  const indexRoute = section.items[0]?.route ?? '/'
  for (const item of section.items) {
    pageSectionMap.set(item.file, {
      text: section.text,
      textEn: section.textEn,
      indexRoute,
    })
  }
}

function cleanMarkdownForLlms(raw: string): string {
  const withoutFrontmatter = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
  return withoutFrontmatter
    .replace(/<PlatformLink\s+to="([^"]+)">([\s\S]*?)<\/PlatformLink>/g, (_, key: string, label: string) => {
      const target = (platformLinks as Record<string, string>)[key]
      return target ? `[${label.trim()}](${target})` : label.trim()
    })
    .replace(/\s*\{#[^}]+\}/g, '')
    .trim()
}

function localeTheme(english: boolean) {
  const prefix = english ? '/en' : ''
  return {
    siteTitle: english ? 'CertaEdge / Docs' : 'CertaEdge / 文档',
    nav: [
      { text: english ? 'Getting started' : '快速入门', link: `${prefix}/getting-started/introduction`, activeMatch: `${prefix}/getting-started/` },
      { text: english ? 'Generation APIs' : '生成任务 API', link: `${prefix}/generation/`, activeMatch: `${prefix}/generation/` },
      { text: english ? 'Tool guides' : '工具教程', link: `${prefix}/tools/`, activeMatch: `${prefix}/tools/` },
      { text: english ? 'Platform' : '平台主页', link: platformLinks.home, target: '_self' },
      { text: english ? 'Console' : '控制台', link: platformLinks.keys, target: '_self' },
    ],
    sidebar: navigation.map((section) => ({
      text: english ? section.textEn : section.text,
      collapsed: false,
      items: section.items.map((page) => ({ text: english ? page.textEn : page.text, link: `${prefix}${page.route}` })),
    })),
    outline: { label: english ? 'On this page' : '本页目录', level: [2, 3] as [number, number] },
    docFooter: { prev: english ? 'Previous page' : '上一篇', next: english ? 'Next page' : '下一篇' },
    langMenuLabel: english ? 'Change language' : '切换语言',
    darkModeSwitchLabel: english ? 'Appearance' : '切换主题',
    lightModeSwitchTitle: english ? 'Switch to light theme' : '切换到浅色',
    darkModeSwitchTitle: english ? 'Switch to dark theme' : '切换到深色',
    sidebarMenuLabel: english ? 'Menu' : '文档菜单',
    returnToTopLabel: english ? 'Return to top' : '返回顶部',
    skipToContentLabel: english ? 'Skip to content' : '跳转到正文',
  }
}

export default defineConfig({
  lang: 'zh-CN',
  title: 'CertaEdge 文档',
  description: '从第一次 API 调用，到常用 AI 工具的图文配置教程。',
  srcDir: 'content',
  base,
  cleanUrls: false,
  appearance: true,
  locales: {
    root: { label: '简体中文', lang: 'zh-CN', themeConfig: localeTheme(false) },
    en: {
      label: 'English',
      lang: 'en-US',
      title: 'CertaEdge Docs',
      description: 'Make your first API request and connect AI models to your everyday tools.',
      themeConfig: localeTheme(true),
    },
  },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}certaedge-mark.svg` }],
    ...(publicSite ? [] : [['meta', { name: 'robots', content: 'noindex, nofollow' }] as ['meta', Record<string, string>]]),
  ],
  sitemap: publicSite ? { hostname: publicOrigin } : undefined,
  transformPageData(page) {
    if (!publicSite || page.relativePath === '404.md') return
    const pathname = page.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')
    const canonical = new URL(pathname, publicOrigin + '/').href
    const english = pathname.startsWith('en/')
    const zhPathname = english ? pathname.slice(3) : pathname
    const enPathname = english ? pathname : `en/${pathname}`
    const zhUrl = new URL(zhPathname, publicOrigin + '/').href
    const enUrl = new URL(enPathname, publicOrigin + '/').href
    const plainTitle = page.title.replace(/\s+/g, ' ').trim()
    const siteName = english ? 'CertaEdge Docs' : 'CertaEdge 文档'
    const fullTitle = `${plainTitle} | ${siteName}`
    const description = (page.description || (english ? 'Make your first API request and connect AI models to your everyday tools.' : '从第一次 API 调用，到常用 AI 工具的图文配置教程。')).replace(/\s+/g, ' ').trim()
    const isHome = zhPathname === ''
    const head = page.frontmatter.head ??= []
    head.push(
      ['link', { rel: 'canonical', href: canonical }],
      ['link', { rel: 'alternate', hreflang: 'zh-CN', href: zhUrl }],
      ['link', { rel: 'alternate', hreflang: 'en-US', href: enUrl }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: enUrl }],
      ['meta', { property: 'og:type', content: isHome ? 'website' : 'article' }],
      ['meta', { property: 'og:site_name', content: siteName }],
      ['meta', { property: 'og:title', content: fullTitle }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:locale', content: english ? 'en_US' : 'zh_CN' }],
      ['meta', { property: 'og:locale:alternate', content: english ? 'zh_CN' : 'en_US' }],
      ['meta', { name: 'twitter:card', content: 'summary' }],
      ['meta', { name: 'twitter:title', content: fullTitle }],
      ['meta', { name: 'twitter:description', content: description }],
    )
    const org = {
      '@type': 'Organization',
      name: 'CertaEdge',
      url: 'https://certaedge.com/',
      sameAs: ['https://github.com/certaedge-ai'],
    }
    const homeUrl = english ? `${publicOrigin}/en/` : `${publicOrigin}/`
    const fileWithoutLocale = english ? page.filePath.replace(/^en\//, '') : page.filePath
    const section = pageSectionMap.get(fileWithoutLocale)
    const updatedAt = typeof page.frontmatter.updatedAt === 'string' ? page.frontmatter.updatedAt : undefined
    const jsonLd = isHome
      ? {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: siteName,
          url: canonical,
          description,
          inLanguage: english ? 'en-US' : 'zh-CN',
          publisher: org,
        }
      : {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'TechArticle',
              headline: plainTitle,
              description,
              url: canonical,
              inLanguage: english ? 'en-US' : 'zh-CN',
              ...(updatedAt ? { dateModified: updatedAt } : {}),
              author: org,
              publisher: org,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: english ? 'Documentation' : '文档中心',
                  item: homeUrl,
                },
                ...(section
                  ? [
                      {
                        '@type': 'ListItem',
                        position: 2,
                        name: english ? section.textEn : section.text,
                        item: new URL(
                          `${english ? 'en/' : ''}${section.indexRoute.slice(1)}${section.indexRoute.endsWith('/') ? '' : '.html'}`,
                          publicOrigin + '/',
                        ).href,
                      },
                      {
                        '@type': 'ListItem',
                        position: 3,
                        name: plainTitle,
                        item: canonical,
                      },
                    ]
                  : [
                      {
                        '@type': 'ListItem',
                        position: 2,
                        name: plainTitle,
                        item: canonical,
                      },
                    ]),
              ],
            },
          ],
        }
    head.push(['script', { type: 'application/ld+json' }, JSON.stringify(jsonLd).replaceAll('<', '\\u003c')])
    const title = plainTitle.replace(/[\\[\]]/g, '\\$&')
    llmsEntries.set(page.filePath, `- [${title}](${canonical})${description ? ': ' + description : ''}`)
    llmsMeta.set(page.filePath, { title: plainTitle, canonical, description })
  },
  transformHead({ page }) {
    if (publicSite && page === '404.md') return [['meta', { name: 'robots', content: 'noindex' }]]
  },
  async buildEnd({ outDir }) {
    if (publicSite) {
      await writeFile(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${publicOrigin}/sitemap.xml\n`)
      const lines = [
        '# CertaEdge Documentation',
        '',
        '> English and Chinese guides to choosing a model, checking rates, making a first API request and configuring developer tools.',
        '',
        `查看[模型与计费](${platformLinks.models})。The pricing page lists current billing units and public rates by model. For the complete single-file corpus, read [llms-full.txt](${publicOrigin}/llms-full.txt).`,
      ]
      const fullLines = [
        '# CertaEdge Documentation (Full Corpus)',
        '',
        '> Complete English and Chinese documentation for CertaEdge multi-model AI API gateway, including Base URLs, first API request examples, generation APIs, and tool integration guides.',
        '',
        `Main platform: ${platformLinks.home}`,
        `Public model reference & pricing: https://certaedge.com/api/model-catalog/`,
        `Interactive model square: ${platformLinks.models}`,
      ]
      for (const english of [true, false]) {
        const prefix = english ? 'en/' : ''
        const sections = [
          { title: english ? 'Documentation home' : '文档首页', files: ['首页.md'] },
          ...navigation.map((section) => ({
            title: english ? section.textEn : section.text,
            files: section.items.map((page) => page.file),
          })),
        ]
        for (const section of sections) {
          lines.push('', '## ' + section.title, '')
          fullLines.push('', '---', '', `# ${section.title}`)
          for (const file of section.files) {
            const key = prefix + file
            const entry = llmsEntries.get(key)
            const meta = llmsMeta.get(key)
            if (!entry || !meta) throw new Error('Missing published documentation page: ' + key)
            lines.push(entry)
            const source = await readFile(join(contentDir, key), 'utf8')
            fullLines.push('', `## ${meta.title}`, '', `Source: ${meta.canonical}`, '', cleanMarkdownForLlms(source))
          }
        }
      }
      await writeFile(join(outDir, 'llms.txt'), lines.join('\n') + '\n')
      await writeFile(join(outDir, 'llms-full.txt'), fullLines.join('\n') + '\n')
    }
  },
  rewrites: {
    '首页.md': 'index.md',
    'en/首页.md': 'en/index.md',
    ...Object.fromEntries(['', 'en/'].flatMap((prefix) => pages.map((page) => [
      `${prefix}${page.file}`,
      `${prefix}${page.route.slice(1)}${page.route.endsWith('/') ? 'index' : ''}.md`,
    ]))),
  },
  markdown: {
    theme: { light: 'github-light', dark: 'github-dark' },
    image: { lazyLoading: true },
    config(md) {
      const renderLink = md.renderer.rules.link_open
      md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
        const token = tokens[index]
        const label = token.attrGet('aria-label')
        // Shared heading IDs should not be read aloud as part of the title.
        if (token.attrGet('class') === 'header-anchor' && label) {
          token.attrSet('aria-label', label.replace(/\s*\{#[^}]+\}/g, ''))
        }
        return renderLink ? renderLink(tokens, index, options, env, renderer) : renderer.renderToken(tokens, index, options)
      }
    },
  },
  themeConfig: {
    platformLinks,
    logo: { src: '/certaedge-mark.svg', alt: 'CertaEdge' },
    externalLinkIcon: true,
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: { tokenize } },
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详细结果',
                resetButtonTitle: '清除搜索',
                backButtonTitle: '关闭搜索',
                noResultsText: '没有找到相关内容',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
  },
})
