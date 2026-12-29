import { draftKey, readDraft, writeDraft } from './codeDraft'
import api from '@/api'
import { blanks } from './workspace'
import ProblemStatement from '@/components/ProblemStatement.vue'

export default {
  components: { ProblemStatement, CodeWorkspace: () => import('@/components/CodeWorkspace.vue') },
  data () {
    return { draftId: '', sources: {}, language: '', storageWarning: false }
  },
  computed: {
    task () { return this.problem || this.currentProblem },
    code: {
      get () { return this.sources[this.language] ?? (this.task?.problem_type === 'fill_blank' ? '' : this.task?.template?.[this.language] || '') },
      set (text) {
        this.$set(this.sources, this.language, text)
        this.saveDraft()
      }
    }
  },
  methods: {
    async editDraft (problem, contestId) {
      const profile = await this.$store.dispatch('ensureProfile')
      if (this._isDestroyed || !this.$store.state.profileLoaded) return
      const key = draftKey(profile, contestId, problem.id)
      if (key !== this.draftId) {
        this.draftId = key
        this.draftStorage = null
        try { this.draftStorage = profile ? window.localStorage : window.sessionStorage } catch { /* blocked */ }
        const draft = readDraft(this.draftStorage, key, this.languages)
        this.language = draft.language
        this.sources = draft.sources
      }
      this.showSubmit = true
    },
    async submitCode () {
      if (this.submitting || !this.task || !this.language) return
      const payload = { problem_id: this.task.id, language: this.language }
      if (this.contest) payload.contest_id = this.contest.id
      if (this.task.problem_type === 'fill_blank') {
        payload.blanks = blanks(this.code)
        if (!payload.blanks.some(Boolean)) return
      } else {
        if (!this.code.trim()) return
        payload.code = this.code
      }
      this.submitting = true
      try {
        const { data } = await api.submitCode(payload)
        if (this._isDestroyed) return
        this.$toast.success(this.$t('problemDetail.submitSuccess'))
        this.showSubmit = false
        if (data.data?.submission_id != null) this.$router.push('/submission/' + data.data.submission_id)
      } catch { /* API interceptor reports failures without discarding the draft. */ }
      finally { this.submitting = false }
    },
    saveDraft () {
      if (!this.draftId) return
      if (!writeDraft(this.draftStorage, this.draftId, this.language, this.sources) && !this.storageWarning) {
        this.storageWarning = true
        this.$toast(this.$t('problemDetail.storageWarning'))
      }
    },
    onLangConfirm (value) {
      this.language = value
      this.saveDraft()
    }
  }
}
