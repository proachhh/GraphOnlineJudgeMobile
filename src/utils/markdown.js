import { marked } from 'marked'
import katex from 'katex'

// 简单 XSS 过滤：移除 <script> 和 on* 事件属性
function sanitize (html) {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '')
    .replace(/\son\w+\s*=\s*[^\s>]+/gi, '')
}

marked.setOptions({
  breaks: true,
  gfm: true,
  sanitize: false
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
  text = text.replace(/```[\s\S]*?```|`[^`\n]+`/g, m => {
    codeStore.push(m)
    return `@@MATHCODE${codeStore.length - 1}@@`
  })

  for (const rule of MATH_RULES) {
    text = text.replace(rule.re, (m, body) => {
      try {
        const html = katex.renderToString(body.trim(), {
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

  // 如果已经是 HTML，直接返回（公式已替换为 KaTeX HTML）
  if (/<[a-zA-Z][^>]*>/.test(prepared) && !prepared.includes('```')) {
    return restoreMath(prepared, mathStore)
  }
  return restoreMath(sanitize(marked(prepared)), mathStore)
}

export default { renderMarkdown }
