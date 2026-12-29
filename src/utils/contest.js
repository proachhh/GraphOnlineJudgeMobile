// Values are serialized as strings by the contest API.
export const ONGOING = '0'
export const UPCOMING = '1'
export const ENDED = '-1'

export const contestLabels = {
  statusLabel (status) {
    const key = { [ONGOING]: 'ongoing', [UPCOMING]: 'upcoming', [ENDED]: 'ended' }[status]
    return this.$t('contests.' + (key || 'unknown'))
  },
  statusType (status) {
    return { [ONGOING]: 'success', [UPCOMING]: 'warning' }[status] || 'default'
  }
}
