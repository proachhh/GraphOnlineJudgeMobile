<template>
  <section class="practice-hub">
    <router-link v-if="daily" class="daily" :to="route(daily, { from:'daily' })">
      <div>
        <small>{{ $t('study.daily') }} · {{ index.date.slice(5).replace('-', '/') }}</small>
        <h2 class="van-ellipsis">{{ daily.title }}</h2>
        <span>#{{ daily._id }} · {{ daily.tags[0] || $t('problems.title') }}</span>
      </div>
      <strong>{{ $t(daily.my_status === 0 ? 'judgeStatus.ac' : 'study.go') }} <van-icon name="arrow" /></strong>
    </router-link>
    <button v-if="failed" class="retry" @click="load">{{ $t('study.retry') }}</button>
    <div class="shortcuts hub-panel">
      <router-link v-for="(icon,key) in links" :key="key" :to="key === 'sets' ? '/exercise' : '/practice/'+key">
        <van-icon :name="icon" />{{ $t('study.'+key) }}
      </router-link>
    </div>
    <router-link v-if="resume" class="continue" :to="route(resume, last.query)">
      <van-icon name="play-circle-o" /><span class="van-ellipsis">{{ $t('study.resume') }} · {{ resume.title }}</span><van-icon name="arrow" />
    </router-link>
  </section>
</template>
<script>
import { catalog, progress, studyRoute } from '@/utils/practice'
export default {
  data: () => ({
    index: null, last: null, failed: false,
    links: { sets: 'description', topics: 'cluster-o', wrong: 'records-o', favorites: 'star-o', recent: 'clock-o' }
  }),
  computed: {
    daily () { return this.index?.items.find(p => p.id === this.index.daily) },
    resume () { return this.last && this.index.items.find(p => p.id === this.last.id) }
  },
  created () { this.load() },
  methods: {
    route: studyRoute,
    async load () {
      this.failed = false
      try {
        this.index = await catalog()
        this.last = progress(this.index.owner)
      } catch { this.failed = true }
    }
  }
}
</script>
<style scoped lang="scss">
.practice-hub { padding: 10px 16px 12px; max-width: 720px; margin: auto; }
.daily, .continue { display: flex; align-items: center; gap: 8px; }
.daily { border-radius: 18px; background: var(--panel-blue); color: white; padding: 17px 18px; margin-bottom: 12px; }
.daily div, .continue span { flex: 1; min-width: 0; }
.daily small, .daily span { color: #d8e6ff; font-size: 12px; }
.daily h2 { margin: 7px 0; font-size: 19px; }
.daily strong { padding: 9px 11px; background: white; color: #1e4dbb; border-radius: 20px; font-size: 13px; }
.shortcuts { display: flex; padding: 12px 0; }
.shortcuts a { min-width: 0; flex: 1; display: grid; justify-items: center; gap: 6px; font-size: 12px; text-align: center; }
.shortcuts i { font-size: 23px; color: var(--brand); }
.continue, .retry { color: #385487; font-size: 13px; padding: 12px 4px 0; }
.retry { border: 0; background: transparent; margin-bottom: 10px; }
</style>
