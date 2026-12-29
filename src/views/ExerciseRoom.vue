<template>
  <main>
    <van-nav-bar class="sticky-title" left-arrow :title="paper ? paper.title : $t('study.sets')" @click-left="leave"
                 :right-text="active ? clock : ''" />
    <div class="hub-page room">
      <van-loading v-if="loading" class="hub-info" />
      <van-empty v-else-if="failed" :description="$t('study.unavailable')">
        <button class="hub-action" @click="load">{{ $t('common.retry') }}</button>
      </van-empty>
      <template v-else-if="report">
        <section class="summary">
          <span>{{ $t('study.report') }}</span>
          <h2>{{ report.show_score ? report.total_score + ' / ' + total : $t('study.hidden') }}</h2>
          <span v-if="report.status==='submitted'">{{ $t('study.grading') }}</span>
          <button v-if="report.status==='submitted'" :disabled="grading" @click="refresh">{{ $t('common.refresh') }}</button>
        </section>
        <button class="hub-action" v-if="quick && mistakes.length" @click="retry">{{ $t('study.redo',{n:mistakes.length}) }}</button>
        <button v-if="!quick && report.show_score && mistakes.length" class="hub-action" @click="errorsOnly=!errorsOnly">{{ errorsOnly ? $t('study.seeAll') : $t('study.seeErrors',{n:mistakes.length}) }}</button>
        <article v-for="(q,i) in report.questions" v-show="!errorsOnly || !report.show_score || !mistakes.length || q.is_correct===false" :key="q.id" class="hub-panel card review">
          <header>{{ i+1 }} · {{ $t('study.'+q.question_type) }}
            <b v-if="report.show_score" :class="{bad:q.is_correct===false}">{{ q.judge_pending ? $t('study.grading') : q.answer_score+' / '+q.score }}</b>
          </header>
          <div class="markdown-body" v-html="render(q.content || q.problem?.title)" />
          <p v-for="c in q.choices" :key="c.key" class="markdown-body" v-html="render(c.key+'. '+c.text)" />
          <label>{{ $t('school.mine') }}</label><pre>{{ display(q.answer) || '—' }}</pre>
          <template v-if="report.show_score">
            <div v-if="q.correct_answer"><label>{{ $t('study.correct') }}</label><pre>{{ display(q.correct_answer) }}</pre></div>
            <div v-if="q.explanation || q.ai_feedback" class="markdown-body" v-html="render(q.explanation || q.ai_feedback)" />
          </template>
        </article>
        <button class="hub-primary" @click="leave">{{ $t('study.back') }}</button>
      </template>
      <section v-else-if="paper && !active" class="hub-panel card">
        <h2>{{ paper.title }}</h2>
        <div v-if="paper.description" class="markdown-body" v-html="render(paper.description)" />
        <p>{{ $t('study.count',{n:paper.questions.length}) }} · {{ paper.time_limit ? $t('school.minutes',{n:paper.time_limit}) : $t('study.noTime') }}</p>
        <p v-if="paper.max_attempts">{{ $t('study.attempts',{n:paper.max_attempts}) }}</p>
        <p>{{ $t(paper.time_limit ? 'study.timed' : 'study.drafts') }}</p>
        <button class="hub-primary begin" :disabled="busy || !paper.questions.length" @click="start">{{ $t('study.begin') }}</button>
      </section>
      <template v-else-if="active && question">
        <header>{{ $t('study.answered') }} {{ answered }} / {{ questions.length }}
          <button class="hub-action" @click="sheet=true">{{ $t('study.sheet') }} <van-icon name="apps-o" /></button>
        </header>
        <van-progress :percentage="100*answered/questions.length" :show-pivot="false" color="#2156d3" />
        <article class="hub-panel card task" @touchstart.passive="touch" @touchend.passive="swipe">
          <header>{{ position + 1 }} / {{ questions.length }} · {{ $t('study.'+question.question_type) }}
            <span>{{ $t('school.points',{n:question.score}) }}</span>
          </header>
          <div class="markdown-body" v-html="render(question.content)" />
          <template v-if="problem">
            <h3>{{ problem.title }}</h3>
            <problem-statement :problem="problem" />
            <button class="hub-action edit-code" :disabled="busy || expired" @click="editing=true">{{ $t('studio.open') }} · {{ language }}</button>
          </template>
          <fieldset v-else :disabled="busy || expired">
            <homework-input :key="question.id" :q="written" :value="JSON.stringify(answers[question.id] ?? '')" @input="write(JSON.parse($event))" />
          </fieldset>
        </article>
        <p v-if="warning">{{ $t('problemDetail.storageWarning') }}</p>
        <p v-if="expired">{{ $t('study.timeout') }}</p>
        <footer>
          <button :disabled="!position" @click="move(position-1)">{{ $t('study.prev') }}</button>
          <button v-if="position+1<questions.length" @click="move(position+1)">{{ $t('study.next') }}</button>
          <button class="hub-primary hand-in" :disabled="busy" @click="confirm">{{ $t('study.submit') }}</button>
        </footer>
        <van-popup v-model="sheet" round position="bottom">
          <div class="numbers">
            <button v-for="(q,i) in questions" :key="q.id" :class="{done:filled(q), current:position===i}" @click="move(i)">{{ i+1 }}</button>
          </div>
        </van-popup>
        <code-workspace v-if="editing && problem" :problem="problem" :language="language" :value="source"
                        :clock="clock" :busy="busy" :action-label="$t('study.done')" @close="editing=false"
                        @input="write" @language="changeLanguage" @submit="editing=false" />
      </template>
    </div>
  </main>
</template>
<script>
import api from '@/api'
import { renderMarkdown } from '@/utils/markdown'
import { quizzes, grade, quizErrors } from '@/utils/quickQuiz'
import { blanks } from '@/utils/workspace'
import HomeworkInput from '@/components/HomeworkInput.vue'
import ProblemStatement from '@/components/ProblemStatement.vue'

export default {
  components: { HomeworkInput, ProblemStatement, CodeWorkspace: () => import('@/components/CodeWorkspace.vue') },
  data () {
    return {
      id: this.$route.params.id, quick: this.$route.name === 'quick-quiz', loading: true, failed: false,
      busy: false, paper: null, report: null, active: false, position: 0, editing: false, sheet: false,
      owner: null, attempt: null, answers: {}, languages: {}, sources: {}, deadline: null, seconds: 0,
      grading: false, warning: false, errorsOnly: this.$route.query.wrong === '1'
    }
  },
  computed: {
    questions () { return this.paper.questions },
    question () { return this.questions[this.position] },
    problem () { return this.question.question_type === 'code' && this.question.problem_detail },
    written () { return { ...this.question, problem_type: this.question.question_type === 'code' ? 'short_answer' : this.question.question_type, bank_question: true } },
    answered () { return this.questions.filter(this.filled).length },
    language () { return this.languages[this.question.id] || this.problem.languages[0] },
    source () { return this.answers[this.question.id] ?? this.template(this.language) },
    key () { return JSON.stringify(['ojm:set:1', this.owner, this.id, this.attempt]) },
    expired () { return !!this.deadline && this.seconds <= 0 },
    clock () {
      if (!this.deadline) return ''
      return Math.floor(this.seconds / 60) + ':' + String(this.seconds % 60).padStart(2, '0')
    },
    total () { return this.report.questions.reduce((n,q) => n+q.score,0) },
    mistakes () { return this.report.questions.filter(q => q.is_correct === false) }
  },
  created () { this.load() },
  beforeDestroy () { clearTimeout(this.poll); clearInterval(this.timer) },
  methods: {
    render: renderMarkdown,
    display (v) { return Array.isArray(v) ? v.join(' · ') : v },
    leave () { if (!this.busy) this.$router.replace('/exercise') },
    async load () {
      this.loading = true
      this.failed = false
      try {
        const profile = await this.$store.dispatch('ensureProfile', true)
        this.owner = profile?.user.id ?? 'guest'
        if (this.quick) {
          this.paper = quizzes.find(q => q.id === this.id)
          if (!this.paper) throw Error()
          if (this.$route.query.review === '1') {
            const ids = quizErrors(this.owner)[this.id] || []
            const questions = this.paper.questions.filter(q => ids.includes(q.id))
            if (questions.length) {
              this.attempt = 'review'
              this.paper = { ...this.paper, questions }
            }
          }
          this.start()
        } else if (!profile) {
          this.$router.replace({ path:'/login', query:{next:this.$route.fullPath} })
        } else if (this.$route.query.report) {
          this.attempt = Number(this.$route.query.report)
          if (!Number.isSafeInteger(this.attempt) || this.attempt <= 0) throw Error()
          await this.refresh()
        } else {
          this.paper = (await api.setInfo(this.id)).data
        }
      } catch { this.failed = true } finally { this.loading = false }
    },
    async start () {
      if (this.busy) return
      this.busy = true
      try {
        if (!this.quick) {
          const { data } = await api.startSet(this.id)
          if (this._isDestroyed) return
          this.attempt = data.submission_id
          this.paper = { ...data.exercise_set, questions:data.questions }
          if (data.time_limit) this.deadline = Date.parse(data.create_time) + data.time_limit * 60000
        }
        try {
          const draft = JSON.parse(localStorage.getItem(this.key))
          if (draft && draft.ids === this.questions.map(q => q.id).join(',')) {
            this.answers = draft.answers
            this.sources = draft.sources
            this.languages = draft.languages
            this.position = draft.position
          }
        } catch { this.warning = true }
        this.active = true
        if (this.deadline) {
          this.timer = setInterval(this.tick, 1000)
          this.tick()
        }
      } catch (err) {
        const id = err.response?.data?.submission_id
        if (id) this.showReport(id)
      } finally { this.busy = false }
    },
    tick () {
      this.seconds = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000))
      if (!this.seconds) {
        clearInterval(this.timer)
        this.editing = this.sheet = false
        if (this.confirming) this.$dialog.close()
        this.$nextTick(() => { if (!this._isDestroyed) this.submit() })
      }
    },
    template (lang) { return this.problem.problem_type === 'fill_blank' ? '' : this.problem.template?.[lang] || '' },
    changeLanguage (lang) {
      this.$set(this.languages, this.question.id, lang)
      this.write(this.sources[this.question.id + ':' + lang] ?? this.template(lang))
    },
    write (value) {
      if (this.expired || this.busy) return
      this.$set(this.answers, this.question.id, value)
      if (this.problem) this.sources[this.question.id + ':' + this.language] = value
      this.save()
    },
    save () {
      try {
        localStorage.setItem(this.key, JSON.stringify({
          position:this.position, answers:this.answers, languages:this.languages, sources:this.sources,
          ids:this.questions.map(q => q.id).join(',')
        }))
      } catch { this.warning = true }
    },
    filled (q) {
      const v = this.answers[q.id]
      if (q.problem_detail?.problem_type === 'fill_blank') return blanks(v).some(Boolean)
      if (Array.isArray(v)) return v.length > 0 && v.every(a => a.trim())
      return !!v?.trim()
    },
    touch (e) {
      this.finger = e.touches.length === 1 && !e.target.closest('input,textarea,button,pre,select,.katex-display,table') ? e.touches[0] : null
    },
    swipe (e) {
      const start = this.finger
      this.finger = null
      if (!start || e.touches.length || window.getSelection()?.toString()) return
      const dx = e.changedTouches[0].clientX - start.clientX
      const dy = e.changedTouches[0].clientY - start.clientY
      if (Math.abs(dx) > Math.max(65,Math.abs(dy)*2)) this.move(this.position - Math.sign(dx))
    },
    move (i) {
      if (this.busy || !this.questions[i]) return
      this.sheet = false
      this.position = i
      this.save()
      window.scrollTo(0,0)
    },
    async confirm () {
      if (this.expired) return this.submit()
      if (!this.answered) return this.$toast(this.$t('study.one'))
      const n = this.questions.length - this.answered
      this.confirming = true
      try { await this.$dialog.confirm({ message: this.$t(n ? 'study.confirm' : 'study.allAnswered', {n}) }) }
      catch { return } finally { this.confirming = false }
      if (this.active && !this.expired) this.submit()
    },
    async submit () {
      if (this.busy || !this.active) return
      this.busy = true
      try {
        if (this.quick) {
          this.report = grade(this.paper, this.answers)
          this.rememberMistakes()
        } else {
          const answers = this.questions.filter(q => this.filled(q) || ['choice','fill_blank'].includes(q.question_type)).map(q => {
            const item = { question_id:q.id, answer:this.answers[q.id] ?? '' }
            if (q.problem_detail) {
              item.language = this.languages[q.id] || q.problem_detail.languages[0]
              if (q.problem_detail.problem_type === 'fill_blank') item.answer = blanks(item.answer)
            }
            return item
          })
          const { data } = await api.submitSet(this.id, { submission_id:this.attempt, answers })
          this.showReport(data.submission_id)
        }
        clearInterval(this.timer)
        this.active = false
        try { localStorage.removeItem(this.key) } catch { /* storage disabled */ }
        window.scrollTo(0,0)
      } catch { /* Retain the same draft and attempt for retry. */ } finally { this.busy = false }
    },
    rememberMistakes () {
      try {
        const key = 'ojm:quiz-errors:' + this.owner
        const bag = quizErrors(this.owner)
        const wrong = new Set(bag[this.id] || [])
        for (const q of this.report.questions) q.is_correct ? wrong.delete(q.id) : wrong.add(q.id)
        bag[this.id] = [...wrong]
        localStorage.setItem(key, JSON.stringify(bag))
      } catch { this.warning = true }
    },
    retry () {
      if (this.$route.query.review !== '1' && !this.warning) {
        this.$router.replace({query:{review:'1'}})
        return
      }
      this.paper = { ...this.paper, questions: this.mistakes }
      this.attempt = 'review'
      this.report = null
      this.position = 0
      this.answers = {}
      this.active = true
    },
    showReport (id) { this.$router.replace({ path:this.$route.path, query: {report:id} }) },
    async refresh () {
      clearTimeout(this.poll)
      if (this.grading) return
      this.grading = true
      try {
        const {data} = await api.setReport(this.attempt)
        if (this._isDestroyed) return
        if (String(data.exercise_set.id) !== this.id) throw Error()
        this.loading = false
        this.report = data
        this.paper = data.exercise_set
        const pendingAI = data.questions.some(q => ['short_answer','code'].includes(q.question_type) && !q.problem && q.answer && q.ai_feedback == null)
        if (data.status === 'submitted' && !data.pending_judge && pendingAI && !this.startedGrading) {
          this.startedGrading = true
          await api.gradeSet(this.attempt)
        }
        if (!this._isDestroyed && data.status === 'submitted' && (this.polls || 0) < 30) {
          this.polls = (this.polls || 0) + 1
          this.poll = setTimeout(this.refresh, 3000)
        }
      } catch {
        if (!this.report) this.failed = true
        this.startedGrading = false
      } finally { this.grading = false }
    }
  }
}
</script>
<style scoped lang="scss">
.room { padding-top: 8px; padding-bottom: calc(96px + env(safe-area-inset-bottom)); }
.card, .summary { padding: 16px; margin: 12px 0; }
.card p { margin: 10px 0; color: var(--secondary); line-height: 1.65; }
header, footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
header, label { color: var(--secondary); font-size: 13px; }
header b { color: #097755; }
header .bad { color: #b03a28; }
.task header { margin-bottom: 16px; }
.task .markdown-body { font-size: 16px; line-height: 1.8; overflow-x: auto; }
fieldset { min-width: 0; border: 0; margin-top: 14px; }
footer { position: fixed; bottom: calc(10px + env(safe-area-inset-bottom)); left: 12px; right: 12px; max-width: 690px; margin: auto; padding: 8px; background: white; border-radius: 20px; box-shadow: 0 5px 24px #18315d20; }
footer .hand-in { justify-content: center; padding: 10px; }
footer button { flex: 1; min-height: 44px; border-radius: 14px; }
.numbers { padding: 24px 18px 40px; max-height: 65vh; overflow: auto; display: flex; flex-wrap: wrap; gap: 10px; }
.numbers button { width: 44px; height: 44px; border-radius: 12px; background: #edf1f7; }
.numbers .done { color: #05785a; background: #daf7ec; }
.numbers .current { box-shadow: inset 0 0 0 2px var(--brand); }
.summary { border-radius: 16px; color: white; background: var(--panel-blue); }
.summary h2 { margin: 8px 0; }
.summary button { padding-left: 10px; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; font: 14px/1.6 var(--mono); margin: 6px 0 12px; }
</style>
