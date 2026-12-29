import { marked } from 'marked'
import katex from 'katex'
import DOMPurify from 'dompurify'

// Rich-text editors often wrap Markdown in <p> tags. Parse inline syntax
// on text nodes only, keeping existing tags, attributes and code intact.
function renderHTMLBlock (html) {
  const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true })
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    if (node.parentElement?.closest('code, pre, kbd, samp, a')) continue
    if (!/[*_~`\[\n]/.test(node.data)) continue
    const content = node.data.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    node.replaceWith(DOMPurify.sanitize(marked.parseInline(content), { RETURN_DOM_FRAGMENT: true }))
  }
  const container = document.createElement('div')
  container.appendChild(fragment)
  return container.innerHTML
}

marked.use({
  breaks: true,
  gfm: true,
  renderer: {
    html ({ text, block }) { return block ? renderHTMLBlock(text) : text }
  }
})

// 数学公式定界符（与 PC 端 OJFE 保持一致）
// 顺序很重要：先匹配长的定界符
const MATH_RULES = [
  { re: /\$\$([\s\S]+?)\$\$/g, display: true },
  { re: /\\\[([\s\S]+?)\\\]/g, display: true },
  { re: /\\\(([\s\S]+?)\\\)/g, display: false },
  { re: /(?<!\\)\$([^\n$]+?)\$/g, display: false } // 行内 $...$，避免误伤金额场景（单个 $ 不配对时不处理）
]

/**
 * 提取并渲染字符串中的数学公式为 KaTeX HTML，返回 { text, has }
 * 代码块/行内代码中的公式不处理（先占位保护）
 */
function extractMath (input) {
  const mathStore = []
  let text = String(input)

  // 保护行内代码与代码块
  const codeStore = []
  text = text.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>|<code\b[^>]*>[\s\S]*?<\/code>|```[\s\S]*?```|`[^`\n]+`/gi, m => {
    codeStore.push(m)
    return `@@MATHCODE${codeStore.length - 1}@@`
  })

  for (const rule of MATH_RULES) {
    text = text.replace(rule.re, (m, body) => {
      try {
        const html = katex.renderToString(body.trim().replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), {
          throwOnError: false,
          displayMode: rule.display,
          strict: false,
          trust: false
        })
        mathStore.push(html)
        return `@@KATEX${mathStore.length - 1}@@`
      } catch (e) {
        return m
      }
    })
  }

  // 还原代码占位（代码内容中的 $ 保持原样）
  text = text.replace(/@@MATHCODE(\d+)@@/g, (_, i) => codeStore[+i])
  return { text, mathStore }
}

function restoreMath (html, mathStore) {
  if (!mathStore || !mathStore.length) return html
  return html.replace(/@@KATEX(\d+)@@/g, (_, i) => mathStore[+i] || '')
}

export function renderMarkdown (text) {
  if (!text) return ''
  const t = String(text)

  const { text: prepared, mathStore } = extractMath(t)

  const html = DOMPurify.sanitize(marked.parse(prepared))
  return restoreMath(html, mathStore)
}

export default { renderMarkdown }
