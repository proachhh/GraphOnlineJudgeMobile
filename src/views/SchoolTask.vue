<template>
  <school-page @ready="init">
    <van-nav-bar class="sticky-title" left-arrow :title="session ? session.title : $t('hub.tasks')"
                 :right-text="work ? clock : $t('common.refresh')" @click-left="$router.replace(back)"
                 @click-right="!work && check()" />
    <van-loading v-if="loading" class="hub-info" />
    <van-empty v-else-if="!session" :description="$t('school.loadError')" />
    <template v-else-if="!work">
      <section class="hub-panel school-card">
        <span class="school-label">{{ $t('hub.' + session.exam_type) }}</span>
        <h2>{{ session.title }}</h2>
        <div v-if="session.description" class="markdown-body" v-html="render(session.description)" />
        <p>{{ $t('hub.start') }}　{{ session.start }}</p>
        <p>{{ $t('hub.ends') }}　{{ session.end }}</p>
        <p v-if="session.duration_minutes">{{ $t('school.minutes', { n: session.duration_minutes }) }}</p>
        <p v-if="session.max_submissions">{{ $t('school.limit', { n: session.max_submissions }) }}</p>
        <p v-if="session.is_late">{{ $t('school.late') }}</p>
        <p v-if="session.require_fullscreen">{{ $t('school.fullscreen') }}</p>
        <p v-if="session.anti_switch_screen">{{ $t('school.monitor') }}</p>
        <p v-if="session.exit_policy !== 'allow'">{{ $t(session.exit_policy === 'block' ? 'school.block' : 'school.exitSubmit') }}</p>
      </section>
      <section class="hub-panel school-card">
        <h3>{{ $t('school.' + session.state) }}</h3>
        <p v-if="session.forced">{{ $t('school.forced') }}</p>
        <p v-if="session.state === 'paused'">{{ $t('school.pauseHint') }}</p>
        <p v-if="!allowed">{{ $t('school.desktopOnly') }}</p>
        <template v-else-if="['ready','active'].includes(session.state)">
          <p>{{ $t('school.startHint') }}</p>
          <button class="hub-primary" :disabled="entering" @click="start">{{ $t(session.state === 'active' ? 'school.continue' : 'school.begin') }}</button>
        </template>
        <p v-if="session.state === 'submitted' || session.state === 'expired'">{{ $t('school.seeScores') }}</p>
      </section>
    </template>
    <p v-else-if="connectionLost" class="offline">{{ $t('school.checkConnection') }}</p>
    <homework-room v-if="work" ref="room" :clock="clock" :offline="connectionLost" :work="work" :uid="uid" :expired="remaining === 0" @finished="finished" />
  </school-page>
</template>
<script>
import api from '@/api'
import SchoolPage from '@/components/SchoolPage.vue'
import HomeworkRoom from '@/components/HomeworkRoom.vue'
import { mobileHomework, schoolBack } from '@/utils/classOverview'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'SchoolTask',
  components: { SchoolPage, HomeworkRoom },
  data () {
    return {
      id: Number(this.$route.params.examId), back: schoolBack(this.$route), uid: null, loading: true, entering: false,
      session: null, work: null, remaining: 0, connectionLost: false
    }
  },
  computed: {
    allowed () { return mobileHomework(this.session) },
    clock () {
      const n = this.remaining
      return [Math.floor(n / 3600), Math.floor(n % 3600 / 60), n % 60].map(v => String(v).padStart(2,'0')).join(':')
    }
  },
  beforeDestroy () { this.stopClock() },
  async beforeRouteLeave (to, from, next) {
    if (this.entering) return next(false)
    const room = this.$refs.room
    if (!room || await room.canLeave()) next()
    else next(false)
  },
  methods: {
    render: renderMarkdown,
    init (profile) { this.uid = profile.user.id; this.check() },
    async check () {
      if (this.entering || this.checking || this.work) return
      this.checking = true
      this.loading = true
      try {
        const { data } = await api.getExamSession(this.id)
        this.session = data.data
      } catch (_) { this.session = null } finally { this.loading = this.checking = false }
    },
    async start () {
      if (!this.allowed || this.entering || this.loading || this.work) return
      this.entering = true
      try {
        if (this.session.state === 'ready') {
          await this.$dialog.confirm({ title: this.$t('school.begin'), message: this.$t('school.startHint') })
        }
        if (this._isDestroyed) return
        const { data } = await api.getExamSession(this.id)
        this.session = data.data
        if (this._isDestroyed || !this.allowed || !['ready','active'].includes(this.session.state)) return
        const result = await api.startHomework(this.id)
        if (this._isDestroyed || !mobileHomework(result.data.data)) return
        this.work = result.data.data
        this.deadline = Date.now() + this.work.remain_seconds * 1000
        this.remaining = this.work.remain_seconds
        this.timer = setInterval(() => {
          this.remaining = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000))
          if (!this.remaining) this.stopClock()
        }, 1000)
        this.heartbeat = setInterval(this.recheck, 30000)
        document.addEventListener('visibilitychange', this.recheck)
      } catch (_) { /* cancelled or rejected by server */ } finally { this.entering = false }
    },
    stopClock () {
      clearInterval(this.timer)
      clearInterval(this.heartbeat)
      document.removeEventListener('visibilitychange', this.recheck)
    },
    async recheck () {
      if (!this.work || this.checking || document.hidden) return
      this.checking = true
      try {
        const { data } = await api.heartbeatHomework(this.id)
        if (!this.work || this._isDestroyed) return
        this.connectionLost = false
        const session = data.data
        if (session.state !== 'active' || !mobileHomework(session)) {
          this.stopClock()
          this.remaining = 0
          return
        }
        this.deadline = Date.now() + session.remain_seconds * 1000
        this.work.is_late = session.is_late
      } catch (_) { this.connectionLost = true } finally { this.checking = false }
    },
    finished () {
      this.stopClock()
      this.work = null
      this.session.state = 'submitted'
      window.scrollTo(0, 0)
    }
  }
}
</script>
<style scoped>
.offline { margin-bottom: 12px; color: #ae4700; }
.markdown-body { margin: 12px 0; overflow-x: auto; }
.school-card button { margin-top: 12px; }
</style>
