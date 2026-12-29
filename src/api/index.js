import axios from 'axios'
import { Toast } from 'vant'
import router from '@/router'

function getCookie (name) {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop().split(';').shift()
  return null
}

const instance = axios.create({
  baseURL: '/api',
  timeout: 30000,
  withCredentials: true,
  headers: { 'X-Requested-With': 'XMLHttpRequest' }
})

// CSRF token: Django 要求所有 POST/PUT/DELETE 请求携带 X-CSRFToken
instance.interceptors.request.use(config => {
  const csrfToken = getCookie('csrftoken')
  if (csrfToken) {
    config.headers['X-CSRFToken'] = csrfToken
  }
  return config
})

// 仅在用户主动操作时才提示登录，页面初始化的静默查询不弹 Toast
let suppressAuthToast = false
export function withSilentAuth () {
  suppressAuthToast = true
  return () => { suppressAuthToast = false }
}

function requireLogin () {
  const route = router.currentRoute
  if (suppressAuthToast || ['login', 'register'].includes(route.name)) return
  Toast.fail('请先登录')
  router.push({ name: 'login', query: { next: route.fullPath } }).catch(() => {})
}

instance.interceptors.response.use(
  res => {
    if (res.data && res.data.error !== undefined && res.data.error !== null) {
      const msg = (typeof res.data.data === 'string' ? res.data.data : res.data.error) || '操作失败'
      if (res.data.error === 'login-required') {
        requireLogin()
        return Promise.reject(res)
      }
      if (!res.config.inlineError && msg !== 'tfa_required') Toast.fail(msg)
      return Promise.reject(res)
    }
    return res
  },
  err => {
    const resp = err.response || err
    let msg = '网络错误，请稍后重试'
    if (resp && resp.data) {
      if (typeof resp.data === 'string') msg = resp.data
      else if (resp.data.data && typeof resp.data.data === 'string') msg = resp.data.data
      else if (resp.data.error) msg = resp.data.error
    }
    if (resp.status === 401) {
      requireLogin()
    } else if (!err.config?.inlineError) {
      Toast.fail(msg)
    }
    return Promise.reject(err)
  }
)

export default {
  // Website config
  getWebsiteConf () {
    return instance.get('website')
  },

  // Auth
  login (data) {
    return instance.post('login', data)
  },
  getCaptcha () {
    return instance.get('captcha', { params: { t: Date.now() } })
  },
  register (data) {
    return instance.post('register', data)
  },
  logout () {
    return instance.get('logout')
  },
  getUserInfo () {
    return instance.get('profile')
  },
  changePassword (data) {
    return instance.post('change_password', data)
  },
  updateProfile (data) {
    return instance.put('profile', data)
  },

  getClasses (scope = 'mine') {
    return instance.get('school/class/', { params: { scope } })
  },
  getClassGrants () {
    return instance.get('school/class/grant/')
  },
  requestClassGrant (data) {
    return instance.post('school/class/grant/', data)
  },
  reviewClassGrant (data) {
    return instance.put('school/class/grant/', data)
  },
  createClass (data) {
    return instance.post('school/class/', data)
  },
  joinClass (data) {
    return instance.post('school/class/member/', data)
  },
  leaveClass (class_id, expected_status) {
    return instance.delete('school/class/member/', { params: { class_id, expected_status } })
  },
  getClassDetail (id) {
    return instance.get('school/class/detail/', { params: { id } })
  },
  getClassMembers (class_id, status) {
    return instance.get('school/class/member/', { params: { class_id, status } })
  },
  reviewMember (class_id, member_id, action) {
    return instance.put('school/class/member/', { class_id, member_id, action })
  },
  getClassExams (class_id) {
    return instance.get('school/exam/', { params: { class_id } })
  },
  getHomeworkProgress (class_id, page) {
    return instance.get('school/class/homework/', { params: { class_id, page } })
  },
  getExamScore (exam_id, class_id) {
    return instance.get('school/exam/score/', { params: { exam_id, class_id } })
  },
  getMonitorReport (exam_id, class_id) {
    return instance.get('school/exam/monitor/report/', { inlineError: true, timeout: 8000, params: { exam_id, class_id } })
  },
  getStudentMonitor (exam_id, class_id, user_id, before) {
    return instance.get('school/exam/monitor/', {
      inlineError: true, timeout: 8000, params: { exam_id, class_id, user_id, before }
    })
  },
  getLiveProgress (exam_id, class_id) {
    return instance.get('school/exam/live/', { inlineError: true, timeout: 8000, params: { exam_id, class_id } })
  },
  getExamSession (exam_id) {
    return instance.get('school/exam/session/', { params: { exam_id } })
  },
  heartbeatHomework (exam_id) {
    return instance.post('school/exam/session/', { exam_id })
  },
  startHomework (exam_id) {
    return instance.post('school/exam/enter/', { exam_id, fullscreen: false })
  },
  getHomeworkQuestion (exam_id, problem_id) {
    return instance.get('school/exam/problem/', { params: { exam_id, problem_id } })
  },
  saveHomework (data) {
    return instance.post('school/exam/draft/', data)
  },
  submitHomework (data) {
    return instance.post('school/exam/submit/', data)
  },
  homeworkSubmissions (exam_id, problem_id) {
    return instance.get('school/exam/submit/', { params: { exam_id, problem_id } })
  },
  finishHomework (exam_id) {
    return instance.post('school/exam/finish/', { exam_id, exit: false })
  },

  practiceIndex () { return instance.get('exercise/practice/', { inlineError: true }) },
  practiceMark (problem_id, field, value) {
    return instance.post('exercise/practice/mark/', { problem_id, field, value })
  },
  sets () { return instance.get('exercise/sets/') },
  setInfo (id) { return instance.get(`exercise/sets/${id}/`) },
  startSet (id) { return instance.post(`exercise/sets/${id}/start/`, {}) },
  submitSet (id, body) { return instance.post(`exercise/sets/${id}/submit/`, body) },
  setReport (id) { return instance.get(`exercise/submissions/${id}/report/`) },
  gradeSet (id) {
    // Grading streams events. Once the stream ends, reload the authoritative report.
    return instance.post(`exercise/submissions/${id}/grade-stream/`, {}, { responseType: 'text', timeout: 180000 })
  },

  // Problems
  getProblemList (params) {
    return instance.get('problem', { params })
  },
  getProblem (id) {
    return instance.get('problem', { params: { problem_id: id } })
  },
  getTags () {
    return instance.get('problem/tags')
  },
  pickOne () {
    return instance.get('pickone')
  },

  // Submissions
  getSubmissions (params) {
    return instance.get('submissions', { params })
  },
  getSubmission (id) {
    return instance.get('submission', { params: { id } })
  },
  selfTest (data) {
    return instance.post('self_test', data, { inlineError: true })
  },
  submitCode (data) {
    return instance.post('submission', data)
  },

  // Contests
  getContestList (params) {
    return instance.get('contests', { params })
  },
  getContest (id) {
    return instance.get('contest', { params: { id } })
  },
  getContestProblems (cid) {
    return instance.get('contest/problem', { params: { contest_id: cid } })
  },
  getContestAccess (cid) {
    return instance.get('contest/access', { params: { contest_id: cid } })
  },
  verifyContestPassword (cid, password) {
    return instance.post('contest/password', { contest_id: cid, password })
  },
  getContestRank (cid, offset, limit) {
    return instance.get('contest_rank', { params: { contest_id: cid, offset, limit } })
  },

  // Ranking
  getRanking (params) {
    return instance.get('user_rank', { params })
  },

  // AI Chat - 流式输出
  async sendChatStream (data, onChunk) {
    const csrfToken = getCookie('csrftoken')
    const res = await fetch('/api/spark/chat/stream/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken || '',
        'X-Requested-With': 'XMLHttpRequest'
      },
      credentials: 'include',
      body: JSON.stringify(data)
    })
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        try {
          const parsed = JSON.parse(line.slice(6))
          if (parsed.event === 'done') return
          if (parsed.event === 'chunk' && parsed.text) {
            onChunk(parsed.text)
          }
        } catch (e) {
          // 非 JSON，直接当文本
          onChunk(line.slice(6))
        }
      }
    }
  },

  // AI Chat - 非流式（备用）
  sendChat (data) {
    return instance.post('spark/chat/', data)
  },
  getProblemHint (data) {
    return instance.post('spark/problem-hint/', data)
  },

  // Forum
  getForumCategories () {
    return instance.get('forum/categories')
  },
  getForumPosts (params) {
    // 后端使用 page/limit + category_id 分页
    const page = Math.floor((params.offset || 0) / (params.limit || 20)) + 1
    return instance.get('forum/posts', {
      params: {
        page,
        limit: params.limit,
        category_id: params.category_id || params.category || undefined,
        mine: params.mine || undefined,
        bookmarked: params.bookmarked || undefined
      }
    })
  },
  getForumPost (id) {
    return instance.get(`forum/post/${id}`)
  },
  createForumPost (data) {
    return instance.post('forum/posts', data)
  },
  createForumComment (data) {
    return instance.post('forum/comments', data)
  },
  getForumComments (params) {
    return instance.get('forum/comment_list', { params })
  },
  likeForumPost (postId) {
    return instance.post('forum/like', { post_id: postId })
  },
  likeForumComment (commentId) {
    return instance.post('forum/comment_like', { comment_id: commentId })
  },
  uploadForumImage (formData) {
    return instance.post('forum/upload_image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Announcements
  getAnnouncements (params) {
    return instance.get('announcement', { params })
  },

  // Knowledge universe (知识点列表，后端路由带尾斜杠)
  getKnowledgeUniverse () {
    return instance.get('knowledge-universe/')
  },

  // 知识点关联题目 / 前后继知识点（学习舱用，后端路由带尾斜杠）
  getTopicProblems (params) {
    return instance.get('topic-problems/', { params })
  },
  getTopicNeighbors (params) {
    return instance.get('topic-neighbors/', { params })
  },

  // 讲义（与 PC 端 oj/api.js 相同端点）
  getLessonPlanList (params) {
    return instance.get('lesson_plan', { params })
  },
  getLessonPlanDetail (id) {
    return instance.get('lesson_plan', { params: { id } })
  },

  // Learning stats (后端路由带尾斜杠，且返回裸 JSON)
  getLearningStats () {
    return instance.get('learning-stats/')
  }
}
