import Vue from 'vue'

const sizes = [14, 16, 18, 20, 22, 24]
function sizeOf (key) {
  try {
    const size = Number(localStorage.getItem('ojm:font:' + key))
    if (sizes.includes(size)) return size
  } catch { /* use defaults when private storage is unavailable */ }
  return 16
}

export const fonts = Vue.observable({ statement: sizeOf('statement'), code: sizeOf('code') })
export function resize (key, step) {
  const next = sizes[sizes.indexOf(fonts[key]) + step]
  if (!next) return
  fonts[key] = next
  try { localStorage.setItem('ojm:font:' + key, next) } catch { /* this session only */ }
}

// A fill-in program is stored as answers. The judge reconstructs it on submission.
export function blanks (text) {
  try {
    const items = JSON.parse(text)
    if (Array.isArray(items)) return items.map(v => String(v || '').trim())
  } catch { /* empty or pre-migration draft */ }
  return []
}
export function testSource (problem, language, code) {
  if (problem.problem_type === 'fill_blank') {
    const values = blanks(code)
    if (!values.some(Boolean)) return ''
    let i = 0
    return (problem.template?.[language] || '').replace(/_{3,}/g, () => values[i++] || '')
  }
  if (!code.trim()) return ''
  const parts = problem.template_parts?.[language]
  return parts ? [parts.prepend, code, parts.append].join('\n') : code
}
