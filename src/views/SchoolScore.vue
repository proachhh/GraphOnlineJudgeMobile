<template>
  <school-page @ready="load">
    <van-nav-bar left-arrow class="sticky-title" :title="$t(audit ? 'school.monitorReport' : live ? 'school.live' : 'school.scores')"
                 :right-text="$t('common.refresh')" @click-left="$router.replace(back)" @click-right="load" />
    <p v-if="stale" class="stale" role="status">{{ $t(report ? 'school.stale' : 'school.retryLive') }}</p>
    <van-loading v-if="loading && !report" class="hub-info" />
    <van-empty v-else-if="!report" :description="$t('school.loadError')" />
    <template v-else>
      <section class="hub-panel school-card">
        <h2>{{ report.title || $t('school.live') }}</h2>
        <router-link v-if="report.is_teacher && report.exam_type === 'exam' && !['running','published'].includes(report.phase)"
                     :to="{ path:$route.path, query:{ ...$route.query, tab:'report' } }" class="history-btn report-link">
          {{ $t('school.monitorReport') }} ›
        </router-link>
        <p v-if="monitoring">{{ $t('school.updated') }} {{ report.updated }}<span v-if="polling && !stale"> · {{ $t('school.autoRefresh') }}</span></p>
        <div v-if="audit" class="school-stat">
          <div v-for="state in ['pending','review_follow','review_clear','review_done']" :key="state">
            <b>{{ roster.filter(r => r.review_state === state).length }}</b>{{ $t('school.results.' + state) }}
          </div>
        </div>
        <div v-else-if="live" class="school-stat">
          <div v-for="state in ['online', 'offline', 'submitted', 'waiting', 'paused']" :key="state">
            <b>{{ roster.filter(r => r.state === state).length }}</b>{{ stateName(state) }}
          </div>
        </div>
        <div v-else-if="report.is_teacher" class="school-stat">
          <div><b>{{ report.stats.attended }} / {{ report.stats.count }}</b>{{ $t('school.present') }}</div>
          <div><b>{{ score(report.stats.average) }}</b>{{ $t('school.average') }}</div>
          <div><b>{{ score(report.stats.highest) }}</b>{{ $t('school.highest') }}</div>
        </div>
        <p v-else-if="!report.score_public">{{ $t(report.score_state === 'withdrawn' ? 'school.withdrawn' : 'school.unpublished') }}</p>
        <div v-else class="school-stat">
          <div><b>{{ score(report.total_score) }} / {{ report.max_score }}</b>{{ $t('school.score') }}</div>
          <div v-if="report.rank"><b>{{ report.rank }}</b>{{ $t('user.rank') }}</div>
          <div><b>{{ $t('school.' + report.state) }}</b>{{ $t('school.state') }}</div>
        </div>
      </section>
      <template v-if="monitoring || report.is_teacher">
        <van-search v-model.trim="query" :placeholder="$t('school.findStudent')" />
        <div v-if="monitoring" class="filters">
          <button v-if="report.can_expand" class="history-btn" :disabled="loading" @click="expand">{{ $t('school.allGroups') }} ›</button>
          <select v-if="report.classes && report.classes.length > 1" v-model="group" :aria-label="$t('school.allGroups')">
            <option value="">{{ $t('school.allGroups') }}</option>
            <option v-for="c in report.classes" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
          <select v-model="filter" :aria-label="$t('school.allStates')">
            <option value="">{{ $t('school.allStates') }} · {{ roster.length }}</option>
            <option v-for="item in audit ? reviewStates : []" :key="item" :value="item">{{ $t('school.results.' + item) }}</option>
            <option v-if="live" value="attention">{{ $t('school.attention') }} · {{ roster.filter(r => r.attention_count > 0).length }}</option>
            <option v-for="key in audit ? [] : states" :key="key" :value="key">{{ stateName(key) }}</option>
          </select>
        </div>
        <monitor-history v-if="selected" :key="selected.user_id" :row="selected" :class-id="group || scopeId" @close="userId=null" @denied="clearLive" />
        <div class="school-list hub-panel">
          <div v-if="!rows.length" class="hub-info">{{ $t('common.empty') }}</div>
          <div v-for="row in rows" :key="row.user_id" class="school-row">
            <div>
              <b>{{ row.real_name || row.username }}</b>
              <small>{{ [row.student_id, row.username].filter(Boolean).join(' · ') }}</small>
              <small v-if="audit" :class="{ check:['pending','review_follow'].includes(row.review_state) }">
                {{ $t('school.results.' + row.review_state) }}
              </small>
              <small v-if="live && row.attention_count" :class="row.attention_count >= 3 ? 'high' : 'check'">
                {{ $t(row.attention_count >= 3 ? 'school.repeated' : 'school.attention') }} · {{ row.attention_count }}
              </small>
              <small v-if="live && row.pending_notices" class="check">{{ $t('school.pendingNotices', {n:row.pending_notices}) }}</small>
              <small v-if="monitoring && row.events && row.events.connection_lost">{{ $t('school.disconnects', {n:row.events.connection_lost}) }}</small>
              <small v-if="monitoring && row.events">{{ $t('school.events', { switches: row.events.switch_screen || 0, exits: row.events.fullscreen_exit || 0 }) }}</small>
            </div>
            <div class="row-status">
              <span :class="['school-status',row.state]">{{ stateName(row.state) }}</span>
              <small v-if="monitoring && row.total != null">{{ row.answered }} / {{ row.total }} {{ $t('school.questions') }}</small>
              <button v-if="monitoring" class="history-btn" @click="userId=row.user_id">{{ $t('school.history') }} ›</button>
              <small v-if="!monitoring && row.has_participation && !row.pending">{{ row.total_score }} / {{ row.max_score }}</small>
            </div>
          </div>
        </div>
      </template>
      <template v-else-if="report.score_public">
        <article v-for="(q, i) in report.problems" :key="q.problem_id" class="hub-panel school-card">
          <div class="school-row">
            <b>{{ i + 1 }}. {{ q.title }}</b>
            <span class="school-label">{{ score(report.problems_detail[q.problem_id].score) }} / {{ q.score }}</span>
          </div>
          <details v-if="solutions[q.problem_id]">
            <summary>{{ $t('school.explanation') }}</summary>
            <div class="markdown-body" v-html="render(solutions[q.problem_id].question.description)" />
            <p v-for="choice in solutions[q.problem_id].question.choices" :key="choice.key">{{ choice.key }}. {{ choice.text }}</p>
            <p v-if="solutions[q.problem_id].value != null">{{ $t('school.mine') }}　{{ format(solutions[q.problem_id].value) }}</p>
            <p v-if="solutions[q.problem_id].solution.answer != null">{{ $t('school.answer') }}　{{ format(solutions[q.problem_id].solution.answer) }}</p>
            <div class="markdown-body" v-html="render(solutions[q.problem_id].solution.explanation || '')" />
          </details>
        </article>
      </template>
    </template>
  </school-page>
</template>
<script>
import api from '@/api'
import MonitorHistory from '@/components/MonitorHistory.vue'
import SchoolPage from '@/components/SchoolPage.vue'
import { schoolBack } from '@/utils/classOverview'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'SchoolScore',
  components: { SchoolPage, MonitorHistory },
  data () {
    const audit = this.$route.query.tab === 'report'
    const back = schoolBack(this.$route)
    return { audit, live: this.$route.query.tab === 'live', back,
      reviewStates: ['pending','review_follow','review_clear','review_done','none'], loading: false, stale: false, failures: 0, report: null, query: '',
      scopeId: this.$route.query.class_id, userId: null, group: '', filter: '', states: ['online', 'offline', 'submitted', 'waiting', 'paused', 'closed', 'absent'] }
  },
  computed: {
    monitoring () { return this.live || this.audit },
    polling () { return this.live && (this.stale || ['running','published'].includes(this.report?.phase)) },
    solutions () { return this.report.solutions || {} },
    roster () {
      if (!this.report?.rows) return []
      return this.group ? this.report.rows.filter(r => r.class_ids.includes(this.group)) : this.report.rows
    },
    selected () { return this.roster.find(r => r.user_id === this.userId) },
    rows () {
      const matches = this.roster.filter(r => [r.username, r.student_id, r.real_name].join(' ').toLowerCase().includes(this.query.toLowerCase()))
      if (this.audit) {
        return matches.filter(r => !this.filter || r.review_state === this.filter)
          .sort((a, b) => this.reviewStates.indexOf(a.review_state) - this.reviewStates.indexOf(b.review_state))
      }
      if (!this.live) return matches
      return matches.filter(r => this.filter === 'attention' ? r.attention_count > 0 : !this.filter || r.state === this.filter)
        .sort((a, b) => (b.attention_count || 0) - (a.attention_count || 0))
    }
  },
  mounted () {
    if (!this.live) return
    document.addEventListener('visibilitychange', this.reconnect)
    window.addEventListener('online', this.reconnect)
  },
  beforeDestroy () {
    clearTimeout(this.timer)
    document.removeEventListener('visibilitychange', this.reconnect)
    window.removeEventListener('online', this.reconnect)
  },
  methods: {
    stateName (state) {
      return this.$t('school.' + (this.live && state === 'waiting' ? 'notEntered' : state))
    },
    expand () {
      this.scopeId = undefined
      this.userId = null
      this.load()
    },
    clearLive () {
      clearTimeout(this.timer)
      this.userId = this.report = null
      this.stale = false
      this.requestId = null
      this.loading = false
    },
    reconnect () {
      if (!document.hidden && this.polling) this.load()
    },
    render: renderMarkdown,
    format (value) { return Array.isArray(value) ? value.join(' / ') : value },
    score (n) { return n == null ? '—' : n },
    async load () {
      if (this.loading) return
      clearTimeout(this.timer)
      const id = this.requestId = Symbol()
      this.loading = true
      try {
        const cid = this.scopeId
        if (cid !== undefined && this.back === '/class') return
        const fetch = this.audit ? api.getMonitorReport : this.live ? api.getLiveProgress : api.getExamScore
        const { data } = await fetch(this.$route.params.examId, cid)
        if (this.requestId !== id) return
        this.report = data.data
        if (this.group && !this.report.classes.some(c => c.id === this.group)) this.group = ''
        if (this.monitoring && !this.selected) this.userId = null
        this.stale = false
        this.failures = 0
      } catch (err) {
        if (this.requestId !== id) return
        const status = err?.response?.status || err?.status
        this.stale = this.live && (!status || status >= 500 || status === 408 || status === 429)
        if (!this.stale) this.report = null
        else this.failures++
      } finally {
        if (this.requestId === id) this.loading = false
        if (this.requestId === id && !this._isDestroyed && this.polling) {
          const delay = this.stale ? Math.min(30000, 3000 * 2 ** Math.min(4, this.failures - 1)) : 10000
          this.timer = setTimeout(this.reconnect, delay)
        }
      }
    }
  }
}
</script>
<style scoped>
.filters { display: flex; gap: 8px; margin-bottom: 12px; }
.filters select { min-width: 0; flex: 1; padding: 10px; border: 1px solid #dce4ef; border-radius: 10px; background: white; color: #21395c; }
.report-link { display: inline-block; }
.row-status { text-align:right; }
.school-row .history-btn { display: block; margin-left: auto; }
.history-btn { background: transparent; padding: 10px 0 4px; font-size: 13px; color: var(--brand); }
.school-list .school-status.paused { background:#fff2db; color:#985100; }
.school-list small.check { color: #985100; }
.school-list small.high { color: #bc2838; font-weight: bold; }
.school-list .school-status.submitted { color: #2154af; background: #edf4ff; }
.stale { padding: 12px; color: #8a450c; background: #fff5df; border-radius: 10px; }
summary { color: var(--brand); padding-top: 14px; }
.markdown-body { overflow-x: auto; }
</style>
