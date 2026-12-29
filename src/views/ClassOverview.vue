<template>
  <school-page @ready="init">
    <header class="hub-header">
      <h1>{{ $t(all ? 'school.allGroupsAdmin' : 'hub.myClasses') }}</h1>
      <button class="hub-action" :disabled="loading" @click="load()"><van-icon name="replay" />{{ $t('common.refresh') }}</button>
    </header>
    <button class="hub-primary" @click="openForm"><van-icon name="plus" /> {{ $t(teacher ? 'school.create' : 'school.join') }}</button>
    <button v-if="teacher" class="hub-action grant-button" @click="grants = true">{{ $t('school.grants') }}</button>
    <button v-if="admin" class="hub-action grant-button" :disabled="loading" @click="all=!all; load()">{{ $t(all ? 'hub.myClasses' : 'school.allGroupsAdmin') }}</button>
    <p v-if="teacher" class="scope-tip">{{ $t(all ? 'school.adminScope' : admin ? 'school.personalScope' : 'school.teacherScope') }}</p>
    <van-popup v-model="grants" round closeable position="bottom" :style="{ height: '83%' }">
      <class-grants v-if="grants && teacher" :admin="admin" />
    </van-popup>
    <van-search v-if="classes.length > 4" v-model.trim="query" :placeholder="$t('school.searchClass')" />
    <van-loading v-if="loading" class="hub-info" />
    <van-empty v-else-if="failed" :description="$t('school.loadError')">
      <button class="hub-action" @click="load()">{{ $t('common.retry') }}</button>
    </van-empty>
    <van-empty v-else-if="!filtered.length" :description="$t(query ? 'common.empty' : 'school.noClass')" />
    <article v-for="c in filtered" v-else :key="c.id" class="hub-panel school-card">
      <div class="school-row">
        <span class="school-label">{{ c.semester || ('#' + c.id) }}</span>
        <span class="school-status" :class="c.membership_status">{{ status(c) }}</span>
      </div>
      <router-link v-if="active(c)" class="school-row" :to="'/class/' + c.id">
        <div>
          <h3>{{ c.name }}</h3>
          <p>{{ c.teacher }} · {{ $t('hub.members', { n: c.member_count }) }}</p>
          <span v-if="c.can_review && c.pending_count" class="school-label">{{ $t('hub.pendingCount', { n: c.pending_count }) }}</span>
        </div>
        <van-icon name="arrow" />
      </router-link>
      <template v-else>
        <h3>{{ c.name }}</h3>
        <p>{{ c.teacher }}</p>
        <button v-if="c.membership_status === 'pending'" class="hub-action" :disabled="busy" @click="withdraw(c)">{{ $t('school.cancelRequest') }}</button>
      </template>
    </article>
    <van-popup v-model="formOpen" round closeable position="bottom" :close-on-click-overlay="!busy">
      <form class="school-sheet" @submit.prevent="submit">
        <h2>{{ $t(teacher ? 'school.create' : 'school.join') }}</h2>
        <template v-if="teacher">
          <van-field v-model.trim="form.name" :label="$t('school.name')" maxlength="64" required />
          <van-field v-model.trim="form.semester" :label="$t('school.semester')" maxlength="64" />
          <van-cell :title="$t('school.requireReview')"><van-switch v-model="review" size="22" /></van-cell>
        </template>
        <template v-else>
          <van-field v-model.trim="form.invite_code" :label="$t('school.code')" maxlength="16" required autocapitalize="off" />
          <van-field v-model.trim="form.student_id" :label="$t('school.number')" maxlength="32" />
          <van-field v-model.trim="form.real_name" :label="$t('school.realName')" maxlength="32" />
        </template>
        <button class="hub-primary" :disabled="busy || !(teacher ? form.name : form.invite_code)">{{ $t('common.confirm') }}</button>
      </form>
    </van-popup>
  </school-page>
</template>
<script>
import SchoolPage from '@/components/SchoolPage.vue'
import api from '@/api'
import ClassGrants from '@/components/ClassGrants.vue'

export default {
  name: 'ClassOverview',
  components: { SchoolPage, ClassGrants },
  data () {
    return { classes: [], loading: true, failed: false, query: '', all: false, teacher: false, admin: false, grants: false, formOpen: false, busy: false, form: {}, review: true }
  },
  computed: {
    filtered () {
      return this.classes.filter(c => [c.name, c.teacher, c.semester].join(' ').toLowerCase().includes(this.query.toLowerCase()))
    }
  },
  methods: {
    active (c) { return c.status === 'active' && c.membership_status === 'active' },
    status (c) {
      if (c.status !== 'active') return this.$t('hub.inactive')
      if (!this.active(c)) return this.$t('hub.' + c.membership_status)
      if (c.management) return this.$t('school.classRole.' + c.management)
      return this.$t('school.' + (c.is_manager ? 'manager' : c.role))
    },
    init (profile) {
      this.admin = ['Admin', 'Super Admin'].includes(profile.user.admin_type)
      this.teacher = this.admin || profile.user.admin_type === 'Teacher'
      this.load(!this.$route.query.list)
    },
    async load (auto = false) {
      this.failed = false
      this.loading = true
      this.classes = []
      try {
        const { data } = await api.getClasses(this.all ? 'all' : 'mine')
        this.classes = data.data
        this.query = ''
        const active = this.classes.filter(this.active)
        if (auto && !this.admin && active.length === 1 && !this._isDestroyed && !this.formOpen && !this.grants) this.$router.replace('/class/' + active[0].id)
      } catch (_) { this.failed = true } finally { this.loading = false }
    },
    openForm () {
      this.form = this.teacher ? { name: '', semester: '' } : { invite_code: '', real_name: '', student_id: '' }
      this.review = true
      this.formOpen = true
    },
    async submit () {
      if (this.busy) return
      this.busy = true
      try {
        const { data } = this.teacher
          ? await api.createClass({ ...this.form, join_method: this.review ? 'approval' : 'code' })
          : await api.joinClass(this.form)
        if (this._isDestroyed) return
        this.formOpen = false
        if (this.teacher) return this.$router.push('/class/' + data.data.id)
        this.$toast.success(this.$t(data.data.status === 'pending' ? 'hub.pending' : 'school.joined'))
        await this.load()
      } catch (_) { /* API errors are displayed by the interceptor. */ } finally { this.busy = false }
    },
    async withdraw (c) {
      this.busy = true
      try {
        await this.$dialog.confirm({ title: this.$t('school.cancelRequest'), message: c.name })
        await api.leaveClass(c.id, 'pending')
        await this.load()
      } catch (_) { /* cancelled or rejected */ } finally { this.busy = false }
    }
  }
}
</script>
<style scoped>
.grant-button { margin-left: 12px; }
.scope-tip { color: #586986; line-height: 1.6; margin: 8px 0 12px; font-size: 13px; }
.school > .hub-primary { align-items: center; gap: 6px; margin-bottom: 16px; }
</style>
