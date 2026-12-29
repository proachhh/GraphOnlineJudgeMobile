<template>
  <school-page @ready="load">
    <header class="hub-header">
      <router-link to="/class?list=1" replace class="hub-action"><van-icon name="arrow-left" />{{ $t('hub.myClasses') }}</router-link>
      <button class="hub-action" @click="load" :disabled="loading"><van-icon name="replay" />{{ $t('common.refresh') }}</button>
    </header>
    <van-loading v-if="loading" class="hub-info" />
    <van-empty v-else-if="!group" :description="$t('school.loadError')" />
    <template v-else>
      <section class="hub-panel school-card class-hero">
        <div class="school-row"><span>{{ group.semester }}</span><span>#{{ group.id }}</span></div>
        <h2>{{ group.name }}</h2>
        <div>{{ group.teacher }} · {{ $t('hub.members', { n: group.member_count }) }}</div>
        <p v-if="group.description">{{ group.description }}</p>
        <div v-if="group.is_manager && group.invite_code" class="invite">
          <span>{{ $t('school.code') }}　<b>{{ group.invite_code }}</b></span>
          <button v-if="clipboard" @click="copyCode">{{ $t('school.copy') }}</button>
        </div>
      </section>
      <nav class="school-tabs">
        <button v-for="key in tabs" :key="key" :aria-pressed="tab === key" @click="tab = key">
          {{ $t('school.' + key) }}<span v-if="key === 'members' && group.pending_count"> · {{ group.pending_count }}</span>
        </button>
      </nav>
      <class-members v-if="tab === 'members'" :group="group" @reviewed="group.pending_count = $event" @changed="refreshCounts" />
      <homework-progress v-else-if="tab === 'progress'" :cid="group.id" />
      <template v-else>
        <van-empty v-if="taskFailed" :description="$t('school.loadError')" />
        <div v-else-if="!rows.length" class="hub-panel hub-info">{{ $t('common.empty') }}</div>
        <article v-for="e in rows" :key="e.id" class="hub-panel school-card task">
          <div class="school-row">
            <span class="school-label"><van-icon :name="e.exam_type === 'exam' ? 'notes-o' : 'edit'" /> {{ $t('hub.' + e.exam_type) }}</span>
            <span :class="['school-status', status(e)]">{{ $t('school.' + status(e)) }}</span>
          </div>
          <h3>{{ e.title }}</h3>
          <p>{{ $t('hub.start') }}　{{ e.start_time }}</p>
          <p>{{ $t('hub.ends') }}　{{ e.personal_end || e.late_deadline || e.end_time }}</p>
          <p v-if="e.late_deadline">{{ $t('school.normalDue') }}　{{ e.end_time }}</p>
          <p v-if="group.is_manager">{{ $t('school.attendance', { n: e.participant_count, total: e.candidate_count == null ? group.member_count : e.candidate_count }) }}</p>
          <p v-else-if="e.score_public && e.my_score != null">{{ $t('school.score') }}　<b>{{ e.my_score }}</b></p>
          <div class="school-actions">
            <router-link v-if="group.is_manager && e.phase === 'running'" class="hub-primary" :to="scoreUrl(e, true)">{{ $t('school.live') }}</router-link>
            <router-link v-if="group.is_manager || e.score_public" class="hub-action" :to="scoreUrl(e)">{{ $t('school.viewScore') }}</router-link>
            <router-link v-else-if="!e.finished && (e.can_enter || e.phase === 'published')" class="hub-primary"
                         :to="{ name: 'exam', params: {examId: e.id}, query: {class_id: String(group.id)} }">
              {{ $t(e.exam_type === 'homework' ? 'school.viewHomework' : 'school.viewExam') }}
            </router-link>
          </div>
        </article>
      </template>
      <button v-if="group.role === 'student'" class="hub-action leave" :disabled="leaving" @click="leave">{{ $t('school.leave') }}</button>
    </template>
  </school-page>
</template>

<script>
import SchoolPage from '@/components/SchoolPage.vue'
import ClassMembers from '@/components/ClassMembers.vue'
import HomeworkProgress from '@/components/HomeworkProgress.vue'
import api from '@/api'
import { taskStatus, taskTime } from '@/utils/classOverview'

export default {
  name: 'ClassRoom',
  components: { SchoolPage, ClassMembers, HomeworkProgress },
  data () {
    return {
      group: null, exams: [], loading: true, taskFailed: false, leaving: false,
      tab: 'tasks', clipboard: !!navigator.clipboard
    }
  },
  computed: {
    tabs () {
      const keys = ['tasks', 'scores']
      if (this.group.can_review) keys.push('members')
      if (this.group.is_manager) keys.push('progress')
      return keys
    },
    rows () {
      if (this.tab === 'scores') return this.exams.filter(e => e.score_public || ['ended','scored','grading','archived'].includes(e.phase))
      const priority = e => this.status(e) === 'running' ? 0 : this.status(e) === 'published' ? 1 : 2
      return this.exams.slice().sort((a,b) => priority(a) - priority(b) ||
        (priority(a) === 2 ? -1 : 1) * taskTime(a).localeCompare(taskTime(b)))
    }
  },
  methods: {
    status: taskStatus,
    scoreUrl (e, live = false) {
      return { name: 'exam-score', params: { examId: e.id }, query: { class_id: String(this.group.id), tab: live ? 'live' : undefined } }
    },
    async load () {
      this.loading = true
      this.group = null
      this.taskFailed = false
      try {
        const { data } = await api.getClassDetail(this.$route.params.classId)
        if (this._isDestroyed || data.data.status !== 'active') return
        this.group = data.data
        if (!this.tabs.includes(this.tab)) this.tab = 'tasks'
        const result = await api.getClassExams(this.group.id)
        this.exams = result.data.data.filter(e => e.id)
      } catch (_) {
        this.taskFailed = true
      } finally { this.loading = false }
    },
    async refreshCounts () {
      const group = this.group
      try {
        const { data } = await api.getClassDetail(group.id)
        if (this.group === group) this.group = data.data
      } catch (_) { this.group = null }
    },
    async copyCode () {
      try {
        await navigator.clipboard.writeText(this.group.invite_code)
        this.$toast.success(this.$t('school.copied'))
      } catch (_) { this.$toast(this.$t('school.copyHint')) }
    },
    async leave () {
      this.leaving = true
      try {
        await this.$dialog.confirm({ title: this.$t('school.leave'), message: this.$t('school.leaveConfirm', { name: this.group.name }) })
        await api.leaveClass(this.group.id, 'active')
        if (!this._isDestroyed) this.$router.replace('/class?list=1')
      } catch (_) { /* cancelled or rejected */ } finally { this.leaving = false }
    }
  }
}
</script>

<style scoped lang="scss">
.school .class-hero {
  position: relative;
  color: white;
  padding: 19px;
  background: radial-gradient(ellipse at 110% 110%, #5bb7fb, transparent 60%), linear-gradient(120deg, #193ec2, #356afa);
  border: 0;
  .school-row, p { color: #e9f3ff; font-size: 13px; }
  h2 { font-size: 23px; margin: 7px 0; }
  .invite { margin-top: 12px; padding-top: 12px; border-top: 1px solid #ffffff42; display: flex; justify-content: space-between; }
  b { user-select: all; letter-spacing: 1px; }
}
.school .leave { color: #b4404b; }
.school .task h3 { font-size: 18px; margin: 9px 0; }
</style>
