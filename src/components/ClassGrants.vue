<template>
  <section class="school-sheet">
    <h2>{{ $t('school.grants') }}</h2>
    <form v-if="!admin" @submit.prevent="request">
      <van-field v-model.trim="form.class_id" type="digit" maxlength="10" :label="$t('school.classId')" required />
      <van-field v-model="form.until" type="date" :label="$t('school.until')" required />
      <van-field v-model.trim="form.reason" type="textarea" maxlength="500" :label="$t('school.reason')" required />
      <button class="hub-primary" :disabled="busy || !form.class_id || !form.until || !form.reason">{{ $t('school.request') }}</button>
    </form>
    <van-loading v-if="loading" class="hub-info" />
    <button v-else-if="error" class="hub-action" @click="load">{{ $t('common.retry') }}</button>
    <p v-else-if="!rows.length" class="hub-info">{{ $t('common.empty') }}</p>
    <article v-for="g in rows" v-else :key="g.id" class="school-card hub-panel">
      <div class="school-row">
        <b>#{{ g.class_id }} {{ g.name }}</b>
        <span :class="['school-status',g.status]">{{ $t('school.' + (g.status === 'expired' ? 'outdated' : g.status)) }}</span>
      </div>
      <p>{{ g.teacher }} · {{ $t('school.until') }} {{ g.until }}</p>
      <p>{{ g.reason }}</p>
      <p v-if="g.revoke_note || g.review_note">{{ g.revoke_note || g.review_note }}</p>
      <template v-if="admin && ['pending','approved'].includes(g.status)">
        <van-field v-model.trim="g.note" :placeholder="$t('school.note')" maxlength="500" />
        <div class="school-actions">
          <button v-if="g.status === 'pending'" class="hub-action" :disabled="busy" @click="review(g, 'approve')">{{ $t('school.approve') }}</button>
          <button class="hub-action danger" :disabled="busy || !g.note" @click="review(g, g.status === 'pending' ? 'reject' : 'revoke')">
            {{ $t(g.status === 'pending' ? 'school.reject' : 'school.revoke') }}
          </button>
        </div>
      </template>
    </article>
  </section>
</template>
<script>
import api from '@/api'
export default {
  props: { admin: Boolean },
  data () {
    return { form: { class_id: '', reason: '', until: '' }, loading: true, error: false, busy: false, rows: [] }
  },
  created () { this.load() },
  methods: {
    async load () {
      this.loading = true
      this.error = false
      try {
        const { data } = await api.getClassGrants()
        this.rows = data.data.map(row => ({ ...row, note: '' }))
      } catch (_) { this.error = true } finally { this.loading = false }
    },
    async request () {
      if (this.admin || this.busy) return
      this.busy = true
      try {
        await api.requestClassGrant(this.form)
        this.form = { class_id: '', reason: '', until: '' }
        await this.load()
      } catch (_) { /* API shows the validation error. */ } finally { this.busy = false }
    },
    async review (grant, action) {
      if (!this.admin || this.busy) return
      this.busy = true
      try {
        await this.$dialog.confirm({ title: this.$t('school.' + action), message: grant.teacher + ' · #' + grant.class_id + ' ' + grant.name + ' · ' + grant.until })
        if (this._isDestroyed) return
        await api.reviewClassGrant({ id: grant.id, action, note: grant.note })
        await this.load()
      } catch (_) { /* cancelled or rejected */ } finally { this.busy = false }
    }
  }
}
</script>
<style scoped>
form { margin-bottom: 20px; }
</style>
