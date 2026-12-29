<template>
  <section>
    <div class="school-tabs">
      <button v-for="s in ['active','pending']" :key="s" :aria-pressed="status === s" :disabled="busy || loading" @click="load(s)">
        {{ $t('school.' + s) }}
      </button>
    </div>
    <van-loading v-if="loading" class="hub-info" />
    <button v-else-if="error" class="hub-action" @click="load(status)">{{ $t('common.retry') }}</button>
    <template v-else>
      <van-search v-model.trim="query" :placeholder="$t('school.findStudent')" />
      <div class="hub-panel school-list">
        <div v-if="!filtered.length" class="hub-info">{{ $t('common.empty') }}</div>
        <article v-for="m in filtered" :key="m.id">
          <b>{{ m.real_name || m.username }}</b> · {{ $t('school.' + m.role) }}
          <small>{{ [m.username, m.student_id].filter(Boolean).join(' · ') }}</small>
          <div v-if="status === 'pending'" class="school-actions">
            <button class="hub-primary" :disabled="busy" @click="review(m,'approve')">{{ $t('school.approve') }}</button>
            <button class="hub-action danger" :disabled="busy" @click="review(m,'reject')">{{ $t('school.reject') }}</button>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>
<script>
import api from '@/api'
export default {
  props: { group: { type: Object, required: true } },
  data () {
    return { status: this.group.pending_count ? 'pending' : 'active', members: [], query: '', loading: true, busy: false, error: false }
  },
  computed: {
    filtered () {
      return this.members.filter(m => [m.username, m.student_id, m.real_name].join(' ').toLowerCase().includes(this.query.toLowerCase()))
    }
  },
  created () { this.load(this.status) },
  methods: {
    async load (status) {
      this.status = status
      this.loading = true
      this.error = false
      this.query = ''
      try {
        const { data } = await api.getClassMembers(this.group.id, status)
        this.members = data.data
        if (status === 'pending') this.$emit('reviewed', this.members.length)
      } catch (_) { this.error = true } finally { this.loading = false }
    },
    async review (member, action) {
      if (this.busy) return
      this.busy = true
      try {
        await this.$dialog.confirm({ title: this.$t('school.' + action), message: this.group.name + ' · ' + member.username })
        if (this._isDestroyed) return
        try {
          await api.reviewMember(this.group.id, member.id, action)
          this.$emit('changed')
        } finally {
          if (!this._isDestroyed) await this.load('pending')
        }
      } catch (_) { /* cancelled or rejected */ } finally { this.busy = false }
    }
  }
}
</script>
