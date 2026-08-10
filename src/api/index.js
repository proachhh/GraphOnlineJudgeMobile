import axios from 'axios'
import { Toast } from 'vant'

const instance = axios.create({
  baseURL: '/api',
  timeout: 30000,
  withCredentials: true,
  headers: { 'X-Requested-With': 'XMLHttpRequest' }
})

instance.interceptors.response.use(
  res => {
    if (res.data && res.data.error !== undefined && res.data.error !== null) {
      const msg = (typeof res.data.data === 'string' ? res.data.data : res.data.error) || '操作失败'
      if (res.data.error === 'login-required') {
        Toast.fail('请先登录')
        setTimeout(() => { window.location.href = '/login' }, 1000)
        return Promise.reject(res)
      }
      Toast.fail(msg)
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
      Toast.fail('请先登录')
      setTimeout(() => { window.location.href = '/login' }, 1000)
    } else {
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
  register (data) {
    return instance.post('register', data)
  },
  logout () {
    return instance.get('logout')
  },
  getUserInfo () {
    return instance.get('profile')
  },

  // Problems - backend uses query params, not path params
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
  getContestRank (cid) {
    return instance.get('contest_rank', { params: { contest_id: cid } })
  },

  // Ranking
  getRanking (params) {
    return instance.get('user_rank', { params })
  },

  // AI Chat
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
    return instance.get('forum/posts', { params })
  },
  getForumPost (id) {
    return instance.get(`forum/post/${id}`)
  },

  // Announcements
  getAnnouncements (params) {
    return instance.get('announcement', { params })
  }
}
