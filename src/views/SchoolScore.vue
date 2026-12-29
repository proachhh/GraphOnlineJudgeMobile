<template>
  <school-page @ready="load">
    <van-nav-bar left-arrow class="sticky-title" :title="$t(live ? 'school.live' : 'school.scores')"
                 :right-text="$t('common.refresh')" @click-left="$router.replace(back)" @click-right="load" />
    <van-loading v-if="loading" class="hub-info" />
    <van-empty v-else-if="!report" :description="$t('school.loadError')" />
    <template v-else>
      <section class="hub-panel school-card">
        <h2>{{ report.title || $t('school.live') }}</h2>
        <p v-if="live">{{ $t('school.updated') }} {{ report.updated }}</p>
        <div v-if="live" class="school-stat">
          <div v-for="state in ['online', 'offline', 'submitted', 'waiting']" :key="state">
            <b>{{ report.rows.filter(r => r.state === state).length }}</b>{{ $t('school.' + state) }}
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
      <template v-if="live || report.is_teacher">
        <van-search v-model.trim="query" :placeholder="$t('school.findStudent')" />
        <div class="school-list hub-panel">
          <div v-if="!rows.length" class="hub-info">{{ $t('common.empty') }}</div>
          <div v-for="row in rows" :key="row.user_id" class="school-row">
            <div>
              <b>{{ row.real_name || row.username }}</b>
              <small>{{ [row.student_id, row.username].filter(Boolean).join(' · ') }}</small>
              <small v-if="live && row.events">{{ $t('school.events', { switches: row.events.switch_screen || 0, exits: row.events.fullscreen_exit || 0 }) }}</small>
            </div>
            <div>
              <span :class="['school-status',row.state]">{{ $t('school.' + row.state) }}</span>
              <small v-if="live && row.total != null">{{ row.answered }} / {{ row.total }} {{ $t('school.questions') }}</small>
              <small v-if="!live && row.has_participation && !row.pending">{{ row.total_score }} / {{ row.max_score }}</small>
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
import SchoolPage from '@/components/SchoolPage.vue'
import { schoolBack } from '@/utils/classOverview'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'SchoolScore',
  components: { SchoolPage },
  data () {
    return { live: this.$route.query.tab === 'live', back: schoolBack(this.$route), loading: false, report: null, query: '' }
  },
  computed: {
    solutions () { return this.report.solutions || {} },
    rows () {
      return this.report.rows.filter(r => [r.username, r.student_id, r.real_name].join(' ').toLowerCase().includes(this.query.toLowerCase()))
    }
  },
  methods: {
    render: renderMarkdown,
    format (value) { return Array.isArray(value) ? value.join(' / ') : value },
    score (n) { return n == null ? '—' : n },
    async load () {
      if (this.loading) return
      this.loading = true
      this.report = null
      try {
        const cid = this.$route.query.class_id
        if (cid !== undefined && this.back === '/class') return
        const fetch = this.live ? api.getLiveProgress : api.getExamScore
        const { data } = await fetch(this.$route.params.examId, cid)
        this.report = data.data
      } catch (_) { /* Show reload state. */ } finally { this.loading = false }
    }
  }
}
</script>
<style scoped>
summary { color: var(--brand); padding-top: 14px; }
.markdown-body { overflow-x: auto; }
</style>
