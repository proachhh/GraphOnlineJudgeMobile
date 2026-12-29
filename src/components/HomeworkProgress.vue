<template>
  <section>
    <van-loading v-if="loading" class="hub-info" />
    <button v-else-if="error" class="hub-action" @click="load">{{ $t('common.retry') }}</button>
    <template v-else>
      <div v-if="!tasks.length" class="hub-info">{{ $t('common.empty') }}</div>
      <article v-for="task in tasks" :key="task.id" class="hub-panel school-card">
        <h3>{{ task.title }}</h3>
        <p>{{ $t('hub.ends') }}　{{ task.deadline }}</p>
        <div class="school-stat">
          <div><b>{{ task.done }} / {{ task.count }}</b>{{ $t('school.allDone') }}</div>
          <div><b>{{ task.started }}</b>{{ $t('school.started') }}</div>
          <div><b>{{ task.late }}</b>{{ $t('school.late') }}</div>
        </div>
        <button class="hub-action" @click="expanded = expanded === task.id ? null : task.id">
          {{ $t('school.details') }} <van-icon :name="expanded === task.id ? 'arrow-up' : 'arrow-down'" />
        </button>
        <div v-if="expanded === task.id" class="school-list">
          <div v-for="r in enrolled" :key="r.user_id" class="school-row">
            <div>{{ r.real_name || r.username }}<small>{{ r.student_id || r.username }}</small></div>
            <span>{{ r.tasks[task.id].answered }} / {{ r.tasks[task.id].total == null ? '—' : r.tasks[task.id].total }}</span>
          </div>
        </div>
      </article>
    </template>
    <van-pagination v-if="total > 8" v-model="page" :total-items="total" :items-per-page="8" mode="simple" @change="load" />
  </section>
</template>
<script>
import api from '@/api'
export default {
  props: { cid: { type: Number, required: true } },
  data () { return { tasks: [], students: [], expanded: null, page: 1, total: 0, loading: true, error: false } },
  computed: {
    enrolled () { return this.students.filter(r => r.tasks[this.expanded]) }
  },
  created () { this.load() },
  methods: {
    async load () {
      const page = this.page
      this.loading = true
      this.error = false
      this.expanded = null
      try {
        const { data } = await api.getHomeworkProgress(this.cid, page)
        if (page !== this.page) return
        this.tasks = data.data.tasks
        this.students = data.data.students
        this.total = data.data.total
      } catch (_) { if (page === this.page) this.error = true } finally {
        if (page === this.page) this.loading = false
      }
    }
  }
}
</script>
