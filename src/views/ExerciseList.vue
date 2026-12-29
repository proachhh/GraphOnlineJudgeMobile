<template>
  <main>
    <van-nav-bar class="sticky-title" left-arrow :title="$t('study.sets')" @click-left="$router.replace('/problems')" />
    <div class="hub-page">
      <div class="hub-heading"><h2>{{ $t('study.quick') }}</h2><small>{{ $t('study.local') }}</small></div>
      <div class="quizzes">
        <router-link v-for="q in quizzes" :key="q.id" class="hub-panel" :to="'/practice/quiz/'+q.id">
          <b>{{ q.title }}</b>
          <span>{{ $t('study.count',{n:q.questions.length}) }} <van-icon name="arrow" /></span>
        </router-link>
      </div>
      <div class="hub-heading"><h2>{{ $t('study.published') }}</h2></div>
      <van-loading v-if="loading" class="hub-info" />
      <van-empty v-else-if="failed" :description="$t('common.networkError')"><button class="hub-action" @click="load">{{ $t('common.retry') }}</button></van-empty>
      <router-link v-else-if="!user" class="hub-primary" to="/login?next=/exercise">{{ $t('study.signIn') }}</router-link>
      <template v-else>
        <van-search v-model="keyword" shape="round" :placeholder="$t('study.search')" />
        <article v-for="s in filtered" :key="s.id" class="hub-panel">
          <router-link :to="'/exercise/'+s.id">
            <h3>{{ s.title }} <van-icon name="arrow" /></h3>
            <small>{{ s.topic }} · {{ $t('study.count',{n:s.question_count}) }} · {{ s.time_limit ? $t('school.minutes',{n:s.time_limit}) : $t('study.noTime') }}</small>
          </router-link>
          <router-link v-if="s.latest_submission_id" class="hub-action" :to="'/exercise/'+s.id+'?report='+s.latest_submission_id">{{ $t('study.report') }}</router-link>
        </article>
        <van-empty v-if="!filtered.length" :description="$t('common.empty')" />
      </template>
    </div>
  </main>
</template>
<script>
import api from '@/api'
import { quizzes } from '@/utils/quickQuiz'
export default {
  data: () => ({ quizzes, user: null, loading: true, failed: false, sets: [], keyword: '' }),
  computed: {
    filtered () { return this.sets.filter(s => (s.title + ' ' + s.topic).toLowerCase().includes(this.keyword.trim().toLowerCase())) }
  },
  created () { this.load() },
  methods: {
    async load () {
      this.loading = true
      this.failed = false
      try {
        this.user = await this.$store.dispatch('ensureProfile', true)
        if (this.user) this.sets = (await api.sets()).data.data
        else this.failed = !this.$store.state.profileLoaded
      } catch { this.failed = true } finally { this.loading = false }
    }
  }
}
</script>
<style scoped>
.quizzes { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.quizzes a, article { padding: 15px; }
.quizzes span, small { color: var(--secondary); font-size: 13px; }
.quizzes span { display: flex; justify-content: space-between; margin-top: 12px; color: var(--brand); }
article { margin-top: 10px; }
article h3 { display: flex; justify-content: space-between; margin-bottom: 8px; overflow-wrap: anywhere; }
article i { color: #8492ae; }
article .hub-action { display: flex; margin-bottom: -8px; }
</style>
