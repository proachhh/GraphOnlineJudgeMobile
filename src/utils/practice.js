import api from '@/api'

export async function catalog () {
  const { data } = await api.practiceIndex()
  if (!Array.isArray(data?.data?.items)) throw Error('Invalid index')
  const byNumber = new Intl.Collator('en', { numeric: true })
  data.data.items.sort((a,b) => byNumber.compare(a._id,b._id))
  return data.data
}

export function finished (p) { return p.my_status === 0 || p.mastered }

export function selectItems (items, query) {
  let list = items
  if (query.from === 'wrong') {
    list = list.filter(p => p.wrong && finished(p) === (query.done === '1'))
  } else if (query.from === 'favorites') {
    list = list.filter(p => p.favorite && (!query.tag || p.tags.includes(query.tag)))
  } else if (query.from === 'recent') {
    list = list.filter(p => p.recent).sort((a, b) => Date.parse(b.recent) - Date.parse(a.recent))
  } else if (query.from === 'topics') {
    list = list.filter(p => p.tags.includes(query.tag))
  }
  if (query.level) list = list.filter(p => p.difficulty === query.level)
  if (query.keyword) list = list.filter(p => (p._id + ' ' + p.title).toLowerCase().includes(query.keyword.toLowerCase()))
  return list
}

export const studyRoute = (p, query) => ({ name: 'problem-detail', params: { id: p._id }, query })

export function progress (owner, next) {
  const key = 'ojm:practice:v1:' + (owner ?? 'guest')
  try {
    if (next) localStorage.setItem(key, JSON.stringify(next))
    else return JSON.parse(localStorage.getItem(key))
  } catch { /* optional shortcut */ }
}
