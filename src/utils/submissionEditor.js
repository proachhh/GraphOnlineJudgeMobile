import { draftKey, readDraft, writeDraft } from './codeDraft'

export default {
  data () {
    return { draftId: '', sources: {}, language: '', storageWarning: false }
  },
  computed: {
    code: {
      get () { return this.sources[this.language] || '' },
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
    saveDraft () {
      if (!this.draftId) return
      if (!writeDraft(this.draftStorage, this.draftId, this.language, this.sources) && !this.storageWarning) {
        this.storageWarning = true
        this.$toast(this.$t('problemDetail.storageWarning'))
      }
    },
    onLangConfirm (value) {
      this.language = value
      this.showLangPicker = false
      this.saveDraft()
    }
  }
}
