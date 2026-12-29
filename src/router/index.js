import Vue from 'vue'
import VueRouter from 'vue-router'

Vue.use(VueRouter)

const routes = [
  // Desktop links shared via chat should open their mobile equivalents.
  { path: '/problem', redirect: '/problems' },
  { path: '/contest', redirect: '/contests' },
  { path: '/contest/:id/problems', redirect: '/contest/:id' },
  { path: '/contest/:id/problem/:problemID', name: 'contest-problem', component: () => import('@/views/ContestDetail.vue'), meta: { depth: 1 } },
  { path: '/status/:id', redirect: '/submission/:id' },
  { path: '/learn/topic/:topic', redirect: '/knowledge/:topic' },
  { path: '/ai-chat-fullscreen', redirect: '/ai-chat' },
  { path: '/agreement', name: 'agreement', component: () => import('@/components/AgreementContent.vue'), meta: { depth: 1 } },
  { path: '/', name: 'home', component: () => import('@/views/Home.vue'), meta: { depth: 0, tabIndex: 0 } },
  { path: '/login', name: 'login', component: () => import('@/views/Login.vue'), meta: { depth: 1 } },
  { path: '/register', name: 'register', component: () => import('@/views/Login.vue'), meta: { depth: 2 } },
  { path: '/problems', name: 'problems', component: () => import('@/views/Problems.vue'), meta: { depth: 0, tabIndex: 1 } },
  { path: '/practice/:section(topics|wrong|favorites|recent)', name: 'practice-list', component: () => import('@/views/PracticeList.vue'), meta: { depth: 1 } },
  { path: '/exercise', name: 'exercise-list', component: () => import('@/views/ExerciseList.vue'), meta: { depth: 1 } },
  { path: '/exercise/:id(\\d+)', name: 'exercise-detail', component: () => import('@/views/ExerciseRoom.vue'), meta: { depth: 2 } },
  { path: '/practice/quiz/:id', name: 'quick-quiz', component: () => import('@/views/ExerciseRoom.vue'), meta: { depth: 2 } },
  { path: '/problem/:id', name: 'problem-detail', component: () => import('@/views/ProblemDetail.vue'), meta: { depth: 1 } },
  { path: '/contests', name: 'contests', component: () => import('@/views/Contests.vue'), meta: { depth: 0, tabIndex: 1 } },
  { path: '/contest/:id', name: 'contest-detail', component: () => import('@/views/ContestDetail.vue'), meta: { depth: 1 } },
  { path: '/ai-chat', name: 'ai-chat', component: () => import('@/views/AIChat.vue'), meta: { depth: 0, tabIndex: 2 } },
  { path: '/class', name: 'class', component: () => import('@/views/ClassOverview.vue'), meta: { depth: 0, tabIndex: 3 } },
  { path: '/class/:classId(\\d+)', name: 'class-detail', component: () => import('@/views/ClassRoom.vue'), meta: { depth: 1, tabIndex: 3 } },
  { path: '/exam/:examId(\\d+)', name: 'exam', component: () => import('@/views/SchoolTask.vue'), meta: { depth: 2 } },
  { path: '/exam/:examId(\\d+)/score', name: 'exam-score', component: () => import('@/views/SchoolScore.vue'), meta: { depth: 2 } },
  { path: '/forum', redirect: '/' },
  { path: '/forum/:id', redirect: '/' },
  { path: '/user', name: 'user', component: () => import('@/views/User.vue'), meta: { depth: 0, tabIndex: 4 } },
  { path: '/settings', name: 'settings', component: () => import('@/views/Settings.vue'), meta: { depth: 1 } },
  { path: '/submissions', name: 'submissions', component: () => import('@/views/Submissions.vue'), meta: { depth: 1 } },
  { path: '/submission/:id', name: 'submission-detail', component: () => import('@/views/SubmissionDetail.vue'), meta: { depth: 2 } },
  { path: '/ranking', name: 'ranking', component: () => import('@/views/Ranking.vue'), meta: { depth: 1 } },
  { path: '/knowledge/:topic', name: 'knowledge-detail', component: () => import('@/views/KnowledgeDetail.vue'), meta: { depth: 1 } },
  { path: '*', name: 'unavailable', component: () => import('@/views/Unavailable.vue'), meta: { depth: 1 } }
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
