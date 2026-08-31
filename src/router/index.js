import Vue from 'vue'
import VueRouter from 'vue-router'

Vue.use(VueRouter)

const routes = [
  { path: '/', name: 'home', component: () => import('@/views/Home.vue'), meta: { depth: 0, tabIndex: 0 } },
  { path: '/login', name: 'login', component: () => import('@/views/Login.vue'), meta: { depth: 1 } },
  { path: '/problems', name: 'problems', component: () => import('@/views/Problems.vue'), meta: { depth: 0, tabIndex: 1 } },
  { path: '/problem/:id', name: 'problem-detail', component: () => import('@/views/ProblemDetail.vue'), meta: { depth: 1 } },
  { path: '/contests', name: 'contests', component: () => import('@/views/Contests.vue'), meta: { depth: 0, tabIndex: 2 } },
  { path: '/contest/:id', name: 'contest-detail', component: () => import('@/views/ContestDetail.vue'), meta: { depth: 1 } },
  { path: '/ai-chat', name: 'ai-chat', component: () => import('@/views/AIChat.vue'), meta: { depth: 0, tabIndex: 3 } },
  { path: '/forum', name: 'forum', component: () => import('@/views/Forum.vue'), meta: { depth: 0, tabIndex: 4 } },
  { path: '/forum/:id', name: 'forum-detail', component: () => import('@/views/ForumDetail.vue'), meta: { depth: 1 } },
  { path: '/user', name: 'user', component: () => import('@/views/User.vue'), meta: { depth: 0, tabIndex: 5 } },
  { path: '/settings', name: 'settings', component: () => import('@/views/Settings.vue'), meta: { depth: 1 } },
  { path: '/submissions', name: 'submissions', component: () => import('@/views/Submissions.vue'), meta: { depth: 1 } },
  { path: '/submission/:id', name: 'submission-detail', component: () => import('@/views/SubmissionDetail.vue'), meta: { depth: 2 } },
  { path: '/ranking', name: 'ranking', component: () => import('@/views/Ranking.vue'), meta: { depth: 1 } },
  { path: '/knowledge/:topic', name: 'knowledge-detail', component: () => import('@/views/KnowledgeDetail.vue'), meta: { depth: 1 } }
]

const router = new VueRouter({
  mode: 'history',
  routes,
  // 页面切换默认回到顶部，避免新页面停留在上一页的滚动位置（从中间开始）
  scrollBehavior (to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { x: 0, y: 0 }
  }
})

export default router
