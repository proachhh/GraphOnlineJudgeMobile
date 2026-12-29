<template>
  <div>
    <div class="hub-panel school-card">
      <div class="school-row">
        <b>{{ $t('hub.homework') }}</b>
        <span>{{ $t('school.used', { n: used }) }}{{ work.max_submissions ? ' / ' + work.max_submissions : '' }}</span>
      </div>
      <div class="numbers">
        <button v-for="(item,i) in work.problems" :key="item.problem_id"
                :class="{ done: item.ac || (item.bank_question && item.my_submission_count), current: i === index }"
                :disabled="busy" @click="open(i)">{{ i + 1 }}</button>
      </div>
      <p v-if="expired">{{ $t('school.expired') }}</p>
      <p v-if="work.is_late">{{ $t('school.late') }}</p>
      <p v-if="work.disable_ai">{{ $t('school.noAI') }}</p>
    </div>
    <van-loading v-if="fetching" class="hub-info" />
    <van-empty v-else-if="!question" :description="$t('school.loadError')">
      <button v-if="!expired" class="hub-action" @click="open(index)">{{ $t('common.retry') }}</button>
    </van-empty>
    <section v-else class="hub-panel school-card">
      <div class="school-row">
        <h3>{{ index + 1 }}. {{ question.bank_question ? $t('school.' + question.problem_type) : question.title }}</h3>
        <span class="school-label">{{ $t('school.points', { n: question.exam_score }) }}</span>
      </div>
      <div class="markdown-body" v-html="render(question.description)" />
      <template v-for="field in ['input_description','output_description','hint']">
        <div v-if="question[field]" :key="field">
          <h3>{{ $t('school.' + field) }}</h3>
          <div class="markdown-body" v-html="render(question[field])" />
        </div>
      </template>
      <div v-for="(sample,i) in question.samples" :key="i" class="markdown-body">
        <b>{{ $t('problemDetail.sampleInput') }} {{ i+1 }}</b><pre>{{ sample.input }}</pre>
        <b>{{ $t('problemDetail.sampleOutput') }} {{ i+1 }}</b><pre>{{ sample.output }}</pre>
      </div>
      <div v-if="!question.bank_question" class="school-row">
        <b>{{ $t('common.language') }}</b>
        <select :value="language" :disabled="busy" @change="switchLanguage($event)">
          <option v-for="lang in question.languages" :key="lang">{{ lang }}</option>
        </select>
      </div>
      <fieldset :disabled="busy || expired || !!conflict">
        <homework-input :key="question.id + language" :q="question" :language="language" :value="code" @input="change" />
      </fieldset>
      <p>{{ $t(question.bank_question ? 'school.autoSave' : 'school.draftOnly') }}</p>
      <div v-if="conflict">
        <p class="warning">{{ $t('school.conflict') }}</p>
        <pre class="remote">{{ conflict.code }}</pre>
        <div class="school-actions">
          <button class="hub-action" @click="resolve(false)">{{ $t('school.useRemote') }}</button>
          <button class="hub-action danger" :disabled="expired" @click="resolve(true)">{{ $t('school.keepLocal') }}</button>
        </div>
      </div>
      <div v-else class="school-row">
        <span v-if="saving || dirty || revision" :class="{warning:syncFailed}" aria-live="polite">{{ $t('school.' + syncLabel) }}</span>
        <button v-if="dirty && !expired" class="hub-action" :disabled="busy || saving" @click="flush">{{ $t('school.sync') }}</button>
      </div>
      <div class="school-actions">
        <button v-if="!question.bank_question" class="hub-primary" :disabled="busy || expired || !code.trim() || !!conflict || atLimit" @click="submit">
          {{ $t('problemDetail.submit') }}
        </button>
        <button v-if="index + 1 < work.problems.length" class="hub-action" :disabled="busy || expired" @click="open(index + 1)">{{ $t('school.next') }}</button>
      </div>
      <div v-if="!question.bank_question">
        <button class="hub-action" :disabled="busy" @click="results">{{ $t('school.submissions') }} <van-icon name="replay" /></button>
        <div v-for="r in records.slice(0,5)" :key="r.id" class="school-row">
          <p>{{ r.language }} · {{ r.create_time }}</p><b>{{ verdict(r.result) }}</b>
        </div>
      </div>
    </section>
    <p v-if="pending.length" class="warning">{{ $t('school.pendingCode', { n: pending.length }) }}</p>
    <button v-if="work.allow_early_submit && !expired" class="hub-primary finish" :disabled="busy || !!conflict" @click="finish">{{ $t('school.finish') }}</button>
  </div>
</template>
<script>
import api from '@/api'
import { renderMarkdown } from '@/utils/markdown'
import HomeworkInput from './HomeworkInput.vue'
import judgePolling, { isPending } from '@/utils/judgePolling'

export default {
  components: { HomeworkInput },
  mixins: [judgePolling],
  props: { work: Object, uid: Number, expired: Boolean },
  data () {
    return {
      index: 0, question: null, fetching: false, busy: false, saving: false, dirty: false, syncFailed: false,
      language: '', code: '', revision: 0, conflict: null, records: [], requestId: '',
      used: this.work.my_submissions_used, pending: (this.work.pending_drafts || []).map(d => d.problem_id + ':' + d.language)
    }
  },
  computed: {
    syncLabel () { return this.saving ? 'saving' : this.syncFailed ? 'saveError' : this.dirty ? 'unsaved' : 'saved' },
    atLimit () { return !!this.work.max_submissions && this.used >= this.work.max_submissions },
    key () { return this.question.id + ':' + this.language },
    recoveryKey () { return 'ojm:homework:' + this.uid + ':' + this.work.id + ':' + this.key }
  },
  created () {
    this.open(0)
    window.addEventListener('beforeunload', this.warn)
  },
  beforeDestroy () {
    clearTimeout(this.delay)
    window.removeEventListener('beforeunload', this.warn)
  },
  methods: {
    render: renderMarkdown,
    warn (event) {
      if (this.dirty || this.busy) {
        event.preventDefault()
        event.returnValue = ''
      }
    },
    async canLeave () {
      if (this.busy) return false
      if (await this.flush()) return true
      try {
        await this.$dialog.confirm({ message: this.$t('school.discard') })
        return true
      } catch (_) { return false }
    },
    async open (i) {
      if (this.busy || this.expired || !this.work.problems[i] || (this.question && this.index === i)) return
      this.busy = true
      try {
        if (!await this.flush()) return
        this.stopPolling()
        this.fetching = true
        this.index = i
        this.question = null
        this.records = []
        const pid = this.work.problems[i].problem_id
        const { data } = await api.getHomeworkQuestion(this.work.id, pid)
        if (this._isDestroyed || data.data.id !== pid) return
        this.question = data.data
        this.restore(this.question.drafts[0]?.language || this.question.languages[0])
        if (!this.question.bank_question) this.results()
        window.scrollTo(0, 0)
      } catch (_) { this.question = null } finally { this.busy = this.fetching = false }
    },
    async switchLanguage (event) {
      const lang = event.target.value
      event.target.value = this.language
      this.busy = true
      try {
        if (await this.flush()) this.restore(lang)
      } finally { this.busy = false }
    },
    restore (language) {
      this.language = language
      const remote = this.question.drafts.find(d => d.language === language)
      this.revision = remote?.revision || 0
      this.code = remote?.code ?? (this.question.problem_type === 'fill_blank' ? '' : this.question.template?.[language] || '')
      this.dirty = this.syncFailed = false
      this.conflict = null
      this.requestId = ''
      try {
        const backup = JSON.parse(sessionStorage.getItem(this.recoveryKey))
        if (backup && typeof backup.code === 'string' && backup.code !== this.code) {
          this.code = backup.code
          this.dirty = true
          if (backup.revision !== this.revision) this.conflict = remote || { revision: 0, code: '' }
          else this.flush()
        }
      } catch (_) { /* Server drafts remain available if storage is disabled. */ }
    },
    change (value) {
      this.code = value
      this.requestId = ''
      this.dirty = true
      this.backup()
      clearTimeout(this.delay)
      this.delay = setTimeout(this.flush, 650)
    },
    backup () {
      try {
        if (this.dirty) sessionStorage.setItem(this.recoveryKey, JSON.stringify({ code: this.code, revision: this.revision }))
        else sessionStorage.removeItem(this.recoveryKey)
      } catch (_) { /* Always require a successful server save before moving on. */ }
    },
    flush () {
      clearTimeout(this.delay)
      if (this.inflight) return this.inflight
      if (!this.dirty) return Promise.resolve(true)
      if (this.conflict || this.expired) return Promise.resolve(false)
      this.inflight = this.sync().finally(() => { this.inflight = null })
      return this.inflight
    },
    async sync () {
      this.saving = true
      try {
        while (this.dirty && !this._isDestroyed && !this.expired) {
          const code = this.code
          const { data } = await api.saveHomework({
            exam_id: this.work.id, problem_id: this.question.id, language: this.language, revision: this.revision, code
          })
          if (data.data.conflict) {
            this.conflict = data.data.current || { code: '', revision: 0 }
            return false
          }
          this.saved(data.data)
          this.dirty = code !== this.code
          this.backup()
        }
        return !this.dirty
      } catch (_) { this.syncFailed = true; return false } finally { this.saving = false }
    },
    saved (d) {
      this.revision = d.revision
      this.syncFailed = false
      this.question.drafts = [d, ...this.question.drafts.filter(item => item.language !== this.language)]
      if (this.question.bank_question) this.work.problems[this.index].my_submission_count = d.answered ? 1 : 0
      this.pending = this.pending.filter(k => k !== this.key)
      if (d.unsubmitted) this.pending.push(this.key)
    },
    async resolve (local) {
      const remote = this.conflict
      if (local) {
        try { await this.$dialog.confirm({ message: this.$t('school.overwrite') }) } catch (_) { return }
      }
      this.conflict = null
      this.saved(remote)
      if (!local) {
        this.code = remote.code
        this.dirty = false
        this.requestId = ''
      }
      this.backup()
      if (local) this.flush()
    },
    async submit () {
      if (this.busy || this.atLimit || this.expired || this.question.bank_question) return
      this.busy = true
      try {
        if (!await this.flush() || this.expired) return
        if (!this.requestId) this.requestId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
        const { data } = await api.submitHomework({
          exam_id: this.work.id, problem_id: this.question.id, language: this.language, code: this.code, request_id: this.requestId
        })
        this.requestId = ''
        this.used = data.data.submissions_used
        this.pending = this.pending.filter(k => k !== this.key)
        this.$toast.success(this.$t('problemDetail.submitSuccess'))
        this.stopPolling()
        this.results()
      } catch (_) { /* Retry the same request ID if the response was lost. */ } finally { this.busy = false }
    },
    async results () {
      const pid = this.question.id
      const seq = this.resultSeq = (this.resultSeq || 0) + 1
      try {
        const { data } = await api.homeworkSubmissions(this.work.id, pid)
        if (this._isDestroyed || seq !== this.resultSeq || pid !== this.question?.id) return
        this.records = data.data
        if (this.records.some(r => r.result === 0)) this.work.problems[this.index].ac = true
        if (this.records.some(r => isPending(r.result))) this.pollAgain(this.results)
      } catch (_) { /* The refresh button remains available. */ }
    },
    verdict (result) {
      if (result == null) return this.$t('school.hiddenResult')
      const key = ['ce','wa','ac','tle','tle','mle','re','se','pending','judging','pa'][Number(result) + 2]
      return this.$t('judgeStatus.' + (key || 'unknown'))
    },
    async finish () {
      if (this.busy || this.expired) return
      this.busy = true
      try {
        if (!await this.flush()) return
        const blank = this.work.problems.filter(q => q.bank_question && !q.my_submission_count).length
        await this.$dialog.confirm({
          title: this.$t('school.finish'),
          message: this.$t('school.confirmFinish', { n: this.pending.length, blank })
        })
        if (this.expired || this._isDestroyed) return
        await api.finishHomework(this.work.id)
        this.$emit('finished')
      } catch (_) { /* cancelled or rejected */ } finally { this.busy = false }
    }
  }
}
</script>
<style scoped lang="scss">
.numbers {
  display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px;
  button { width: 38px; height: 38px; border-radius: 9px; background: #eef3fa; }
  .done { color: #05785a; background: #dbf6ef; }
  .current { box-shadow: inset 0 0 0 2px var(--brand); }
}
fieldset { border: 0; margin: 10px 0; min-width: 0; }
select { padding: 8px; background: white; border: 1px solid #e1e7f1; border-radius: 8px; }
.school .warning { color: #b34912; font-size: 13px; }
.markdown-body, .remote { overflow-x: auto; margin: 12px 0; }
.finish { margin-top: 14px; }
</style>
