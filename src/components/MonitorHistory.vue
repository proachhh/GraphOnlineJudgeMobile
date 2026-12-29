<template>
  <van-popup :value="true" round closeable position="bottom" class="monitor-sheet" @input="open => !open && $emit('close')">
    <h3>{{ row.real_name || row.username }} · {{ $t('school.history') }}</h3>
    <p>{{ row.student_id || row.username }} · {{ $t('school.received') }}</p>
    <p v-if="row.review"><b>{{ $t('school.results.' + row.review_state) }}</b> · {{ row.review.detail }}</p>
    <ol>
      <li v-for="event in logs" :key="event.id">
        <time>{{ event.create_time.slice(5) }}</time>
        <b>{{ $t('school.monitorEvents.' + event.event_type) }}</b>
        <p v-if="event.detail">{{ event.detail }}</p>
        <p v-if="['warn','broadcast'].includes(event.event_type)">
          {{ event.acknowledged_at ? $t('school.noticeSeen') + ' · ' + event.acknowledged_at.slice(5) : $t('school.noticePending') }}
        </p>
      </li>
    </ol>
    <van-loading v-if="busy" />
    <button v-else-if="error" @click="load(before)">{{ $t('school.loadError') }} · {{ $t('common.refresh') }}</button>
    <button v-else-if="before" @click="load(before)">{{ $t('school.earlier') }}</button>
    <p v-else-if="!logs.length">{{ $t('common.empty') }}</p>
  </van-popup>
</template>
<script>
import api from '@/api'

export default {
  name: 'MonitorHistory',
  props: { classId: [String, Number], row: { type: Object, required: true } },
  data () { return { busy: false, error: false, logs: [], before: null, seq: 0 } },
  computed: {
    signature () { return JSON.stringify([this.row.events, this.row.pending_notices]) }
  },
  watch: {
    signature: { immediate: true, handler () { this.load() } }
  },
  methods: {
    async load (cursor) {
      const id = ++this.seq
      this.busy = true
      this.error = false
      if (!cursor) this.before = null
      try {
        const res = await api.getStudentMonitor(this.$route.params.examId, this.classId, this.row.user_id, cursor)
        if (id !== this.seq || this._isDestroyed) return
        const { events, before } = res.data.data
        this.logs = cursor ? this.logs.concat(events) : events
        this.before = before
      } catch (err) {
        if (id !== this.seq || this._isDestroyed) return
        const status = err?.response?.status || err?.status
        if (!status || status >= 500 || status === 408 || status === 429) this.error = true
        else this.$emit('denied')
      } finally {
        if (id === this.seq) this.busy = false
      }
    }
  }
}
</script>
<style scoped>
.monitor-sheet { max-height: 76vh; padding: 22px 18px calc(24px + env(safe-area-inset-bottom)); overflow-wrap: anywhere; }
h3 { margin-right: 34px; font-size: 17px; }
p, time { font-size: 13px; color: var(--secondary); line-height: 1.6; margin: 6px 0; }
time { margin-right: 14px; font-variant-numeric: tabular-nums; }
li { padding: 12px 0; border-bottom: 1px solid #ebeff5; }
button { color: var(--brand); background: transparent; padding: 12px 0; }
</style>
