import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import go from 'highlight.js/lib/languages/go'
import json from 'highlight.js/lib/languages/json'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import typescript from 'highlight.js/lib/languages/typescript'
import { Marked } from 'marked'

hljs.registerLanguage('rust', rust)
hljs.registerLanguage('rs', rust)
hljs.registerLanguage('go', go)
hljs.registerLanguage('golang', go)
hljs.registerLanguage('python', python)
hljs.registerLanguage('py', python)
hljs.registerLanguage('c', c)
hljs.registerLanguage('cpp', cpp)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('json', json)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('ts', typescript)

export interface TocHeading {
  id: string
  text: string
  level: number
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^\w\u4e00-\u9fa5\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export function renderMarkdownWithToc(markdown: string): {
  html: string
  headings: TocHeading[]
} {
  const headings: TocHeading[] = []
  const usedIds: Record<string, number> = {}

  const renderer = new Marked({
    gfm: true,
    breaks: false,
    renderer: {
      heading({ tokens: innerTokens, depth, text }) {
        const plain = text.replace(/`([^`]+)`/g, '$1').replace(/[*_~]/g, '')
        let id = slugifyHeading(plain) || `sec-${headings.length + 1}`
        if (usedIds[id] !== undefined) {
          usedIds[id] += 1
          id = `${id}-${usedIds[id]}`
        } else {
          usedIds[id] = 0
        }
        if (depth <= 3) {
          headings.push({ id, text: plain, level: depth })
        }
        const inner = this.parser.parseInline(innerTokens)
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`
      },
      code({ text, lang }) {
        const language = (lang || '').trim().toLowerCase()
        const highlighted =
          language && hljs.getLanguage(language)
            ? hljs.highlight(text, { language }).value
            : hljs.highlightAuto(text).value
        const langLabel = language
          ? `<div class="flex items-center justify-between text-[11px] font-mono-code text-[var(--color-secondary)] mb-1.5 select-none"><span>${language}</span></div>`
          : ''
        return `<pre>${langLabel}<code class="hljs language-${language || 'text'}">${highlighted}</code></pre>\n`
      },
    },
  })

  const html = renderer.parse(markdown) as string
  return { html, headings }
}
