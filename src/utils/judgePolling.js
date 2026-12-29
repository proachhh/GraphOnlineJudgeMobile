export function isPending (result) {
  return Number(result) === 6 || Number(result) === 7
}

// Schedule only after the previous request finishes. Stop on navigation,
// network errors or timeout and let the user explicitly resume.
export default {
  data () {
    return { pollStopped: false }
  },
  beforeDestroy () { this.stopPolling() },
  methods: {
    stopPolling () {
      clearTimeout(this.pollTimer)
      this.pollCount = 0
      this.pollStopped = false
    },
    pollAgain (fetchResult) {
      if (this._isDestroyed) return
      clearTimeout(this.pollTimer)
      this.pollCount = (this.pollCount || 0) + 1
      if (this.pollCount > 40) {
        this.pollStopped = true
        return
      }
      this.pollTimer = setTimeout(fetchResult, this.pollCount <= 6 ? 1500 : 3000)
    }
  }
}
