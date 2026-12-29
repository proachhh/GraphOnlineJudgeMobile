import api from '@/api'

// Keep the overview read-only. Opening the tab must never start an exam attempt.
export async function getOverview (profile, { summary = false } = {}) {
  if (!profile || !profile.school_enabled) return { classes: [], tasks: [] }
  const { data } = await api.getClasses()
  const classes = data.data
  const active = classes.filter(c => c.status === 'active' && c.membership_status === 'active')
  if (!active.length || (summary && active.some(c => c.is_manager))) return { classes, tasks: [] }
  const { data: result } = await api.getClassExams()
  const tasks = result.data.filter(e =>
    !e.finished && (e.can_enter || e.phase === 'published' || (e.phase === 'running' && e.visible))
  ).sort((a, b) => {
    const priority = e => Number(e.phase === 'published' && !e.can_enter)
    return priority(a) - priority(b) || taskTime(a).localeCompare(taskTime(b))
  })
  return { classes, tasks }
}

export function taskTime (task) {
  return (task.phase === 'published' ? task.start_time : task.personal_end || task.late_deadline || task.end_time) || ''
}

export function schoolBack (route) {
  const id = route.query.class_id
  return typeof id === 'string' && /^\d+$/.test(id) ? '/class/' + id : '/class'
}

export function taskStatus (task) {
  if (task.visible === false) return 'hidden'
  if (task.score_state === 'withdrawn') return 'withdrawn'
  if (task.score_public) return 'scored'
  if (task.finished) return 'finished'
  if (task.can_enter) return 'running'
  return task.phase
}

export function mobileHomework (info) {
  return info.exam_type === 'homework' && info.require_fullscreen === false &&
    info.anti_switch_screen === false && info.exit_policy === 'allow'
}
