import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { PAGES, headTags, llmsFullTxt, llmsTxt, notFoundHtml, pageByPath, robotsTxt, sitemapXml, staticBody } from './src/site/seo.js'

const built = new Date().toISOString().slice(0, 10)

const fill = (html, page) =>
  html.replace('<!--seo:head-->', () => headTags(page, built)).replace('<!--seo:body-->', () => staticBody(page))

// The private inbox: no content, no structured data, never indexed.
const adminHtml = (html) =>
  html
    .replace('<!--seo:head-->', '<title>Studio HQ</title>\n    <meta name="robots" content="noindex, nofollow" />')
    .replace('<!--seo:body-->', '')

// Files served at the site's root, generated from the same data as the pages.
const ROOT_FILES = {
  '/sitemap.xml': ['application/xml', () => sitemapXml(built)],
  '/robots.txt': ['text/plain', robotsTxt],
  '/llms.txt': ['text/plain', llmsTxt],
  '/llms-full.txt': ['text/plain', llmsFullTxt],
}

// Gives each page its own HTML (dist/index.html, dist/work.html,
// dist/work/<slug>.html) with its tags, structured data and content, so link
// previews, search engines and AI crawlers can read it without running any
// JavaScript. vercel.json routes each address to its file.
function seoPages() {
  let config
  return {
    name: 'seo-pages',
    configResolved(resolved) {
      config = resolved
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = ROOT_FILES[req.url.split('?')[0]]
        if (!file) return next()
        res.setHeader('Content-Type', `${file[0]}; charset=utf-8`)
        res.end(file[1]())
      })
    },
    transformIndexHtml(html, ctx) {
      if (config.command !== 'serve') return html
      // Dev serves index.html for every address; the page asked for is the original URL.
      const path = (ctx.originalUrl || ctx.path).split(/[?#]/)[0].replace(/\/$/, '') || '/'
      if (path === '/admin') return adminHtml(html)
      return fill(html, pageByPath(path) || pageByPath('/'))
    },
    closeBundle() {
      if (config.command !== 'build') return
      const outDir = resolve(config.root, config.build.outDir)
      const write = (name, text) => {
        const file = join(outDir, name)
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, text)
      }
      const template = readFileSync(join(outDir, 'index.html'), 'utf8')
      for (const page of PAGES) write(page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`, fill(template, page))
      write('admin.html', adminHtml(template))
      write('404.html', notFoundHtml())
      for (const [path, [, text]] of Object.entries(ROOT_FILES)) write(path.slice(1), text())
    },
  }
}

export default defineConfig({
  plugins: [react(), seoPages()],
  server: {
    // shared/site.json (profile, socials, contact form choices) sits beside client/.
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
})
