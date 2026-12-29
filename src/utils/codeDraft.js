// Only explicitly entered text is saved, never a server template or another language's code.
export function draftKey (profile, contest, problem) {
  const owner = profile && (profile.user?.id ?? profile.id)
  return JSON.stringify(['ojm:draft:v1', owner ?? 'guest', contest ?? 'practice', problem])
}

export function readDraft (storage, key, languages) {
  let draft = {}
  try { draft = JSON.parse(storage.getItem(key)) || {} } catch { /* private browsing */ }
  const language = languages.includes(draft.language) ? draft.language : languages[0] || ''
  const sources = draft.sources && typeof draft.sources === 'object' ? draft.sources : {}
  return { language, sources }
}

export function writeDraft (storage, key, language, sources) {
  try {
    storage.setItem(key, JSON.stringify({ language, sources }))
    return true
  } catch {
    return false
  }
}
