<template>
  <main>
    <van-nav-bar class="sticky-title" left-arrow :title="$t('study.'+section)" @click-left="back" />
    <div class="hub-page">
      <van-loading v-if="loading" class="hub-info" />
      <van-empty v-else-if="!index" :description="$t('common.networkError')"><button class="hub-action" @click="load">{{ $t('common.retry') }}</button></van-empty>
      <section v-if="index && section==='wrong' && !done && drills.length" class="hub-panel drills">
        <b>{{ $t('study.quick') }}</b>
        <router-link class="hub-action" v-for="q in drills" :key="q.id" :to="'/practice/quiz/'+q.id+'?review=1'">{{ q.title }} · {{ $t('study.redo',{ n:q.n }) }} <van-icon name="arrow" /></router-link>
      </section>
      <section v-if="!done && reviews.length" class="hub-panel drills">
        <b>{{ $t('study.errors') }}</b>
        <router-link class="hub-action" v-for="s in reviews" :key="s.id" :to="{path:'/exercise/'+s.id,query:{report:s.latest_submission_id,wrong:'1'}}">{{ s.title }} · {{ $t('study.seeErrors',{n:s.wrong_count}) }} <van-icon name="arrow" /></router-link>
      </section>
      <van-empty v-if="index && !index.owner && section !== 'topics'" :description="$t('study.signIn')">
        <router-link class="hub-primary" :to="{path:'/login',query:{next:$route.fullPath}}">{{ $t('common.login') }}</router-link>
      </van-empty>
      <template v-else-if="index && section === 'topics' && !tag">
        <van-search v-model="search" shape="round" :placeholder="$t('study.findTopic')" />
        <div class="topic-grid">
          <router-link v-for="t in topics" :key="t.name" :to="{query:{tag:t.name}}" class="hub-panel">
            <b>{{ t.name }}</b><small>{{ $t('study.passed') }} {{ t.ac }} / {{ t.n }}</small>
            <van-progress :percentage="Math.round(t.ac / t.n * 100)" :show-pivot="false" stroke-width="5" color="#2156d3" />
          </router-link>
        </div>
        <van-empty v-if="!topics.length" :description="$t('common.empty')" />
      </template>
      <template v-else-if="index">
        <h2 v-if="tag">{{ tag }}</h2>
        <van-tabs v-if="section === 'wrong'" :active="done ? 1 : 0" color="#2156d3" @change="toggle">
          <van-tab :title="$t('study.pending')" /><van-tab :title="$t('study.mastered')" />
        </van-tabs>
        <select v-if="section==='favorites'" v-model="category" :aria-label="$t('study.topics')">
          <option value="">{{ $t('common.all') }}</option>
          <option v-for="name in categories" :key="name">{{ name }}</option>
        </select>
        <div class="hub-heading">
          <span>{{ $t('study.count',{ n: list.length }) }}</span>
          <router-link v-if="list.length" class="hub-action" :to="route(list[0], context)">{{ $t('study.train') }} <van-icon name="arrow" /></router-link>
        </div>
        <div class="hub-panel" v-if="list.length">
          <div class="row" v-for="p in list.slice(0,limit)" :key="p.id">
            <problem-row :problem="p" :query="context" :caption="p.tags.slice(0,2).join(' · ')" />
            <button v-if="section==='favorites'" class="hub-action" :disabled="saving" :aria-label="$t('study.remove')" @click="mark(p,'favorite')"><van-icon name="star" color="#cf8600" size="20" /></button>
            <button v-if="section==='wrong' && p.my_status!==0" class="hub-action" :disabled="saving" @click="mark(p,'mastered')">{{ $t(p.mastered ? 'study.restore' : 'study.master') }}</button>
          </div>
        </div>
        <van-empty v-else :description="$t('common.empty')" />
        <button class="hub-action" v-if="limit < list.length" @click="limit+=40">{{ $t('common.loadMore') }}</button>
      </template>
    </div>
  </main>
</template>
<script>
import ProblemRow from '@/components/ProblemRow.vue'
import api from '@/api'
import { quizzes, quizErrors } from '@/utils/quickQuiz'
import { catalog, selectItems, studyRoute } from '@/utils/practice'
export default {
  components: { ProblemRow },
  data: () => ({ loading: true, index: null, reviews: [], search: '', saving: false, limit: 40, category: '' }),
  computed: {
    section () { return this.$route.params.section },
    tag () { return this.$route.query.tag },
    done () { return this.$route.query.done === '1' },
    drills () {
      const bag = quizErrors(this.index.owner ?? 'guest')
      return quizzes.map(q => ({...q, n:bag[q.id]?.length})).filter(q => q.n)
    },
    categories () { return [...new Set(this.index.items.filter(p => p.favorite).flatMap(p => p.tags))] },
    context () { return { from: this.section, tag: this.category || this.tag, done: this.$route.query.done } },
    list () { return selectItems(this.index.items, this.context) },
    topics () {
      const groups = new Map()
      for (const p of this.index.items) for (const name of p.tags) {
        const t = groups.get(name) || { name, n: 0, ac: 0 }
        t.n++
        if (p.my_status === 0) t.ac++
        groups.set(name, t)
      }
      return [...groups.values()].filter(t => t.name.toLowerCase().includes(this.search.trim().toLowerCase())).sort((a,b) => b.n - a.n)
    }
  },
  created () { this.load() },
  methods: {
    route: studyRoute,
    back () { this.$router.replace(this.tag ? '/practice/topics' : '/problems') },
    toggle (i) { if (!!i !== this.done) this.$router.replace({ query: { done: String(i) } }) },
    async load () {
      this.loading = true
      try { this.index = await catalog() } catch { this.index = null } finally { this.loading = false }
      if (this.section === 'wrong' && !this.done && this.index?.owner) {
        try { this.reviews = (await api.sets()).data.data.filter(s => s.wrong_count > 0) }
        catch { /* keep programming mistakes available */ }
      }
    },
    async mark (p, field) {
      this.saving = true
      try { Object.assign(p, (await api.practiceMark(p.id, field, !p[field])).data.data)
        if (this.category && !this.categories.includes(this.category)) this.category = ''
      }
      catch { /* interceptor */ } finally { this.saving = false }
    }
  }
}
</script>
<style scoped lang="scss">
.drills { display: grid; padding: 14px; margin-bottom: 14px; }
select { background:white; padding:10px; border:1px solid #d9e2ef; border-radius:10px; color:#193466; max-width:100%; }
.hub-page { padding-top: 12px; }
h2 { margin-top: 8px; }
.topic-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.topic-grid a { padding: 15px; overflow-wrap: anywhere; }
small { display: block; margin: 10px 0 7px; color: var(--secondary); }
.row { display: flex; align-items: center; padding-right: 14px; }
.row + .row { border-top: 1px solid #edf1f7; }
.problem-row { flex: 1; min-width: 0; }
</style>
