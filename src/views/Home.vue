<template>
  <main class="hub-page">
    <header class="hub-header">
      <h1><orbit-mark />{{ $t('hub.brand') }}</h1>
      <time>{{ dateLabel }}</time>
    </header>
    <section class="hero">
      <orbit-art />
      <div v-if="!ready"><van-loading color="white" /></div>
      <div v-else-if="profile">
        <h2 class="van-ellipsis">{{ $t('hub.hello', { name: profile.user.username }) }}</h2>
        <p>{{ $t('hub.stats', { ac: profile.accepted_number || 0, total: profile.submission_number || 0 }) }}</p>
        <router-link to="/problems">{{ $t('hub.practice') }} <van-icon name="arrow" /></router-link>
      </div>
      <div v-else>
        <h2>{{ $t('hub.welcome') }}</h2>
        <p>{{ $t('hub.subtitle') }}</p>
        <router-link to="/login">{{ $t('hub.login') }} <van-icon name="arrow" /></router-link>
      </div>
    </section>
    <button v-if="news.length" class="notice hub-panel" @click="sheet = 'news'">
      <van-icon name="volume-o" /><b>{{ $t('home.announcements') }}</b>
      <span class="van-ellipsis">{{ news[0].title }}</span><van-icon name="arrow" />
    </button>
    <router-link v-if="classSummary" to="/class" class="notice hub-panel">
      <van-icon name="friends-o" /><b>{{ $t('tabBar.classes') }}</b>
      <span class="van-ellipsis">{{ classSummary }}</span><van-icon name="arrow" />
    </router-link>
    <section>
      <div class="hub-heading">
        <h2>{{ $t('hub.picks') }}</h2>
        <button v-if="pool.length > 3 || hasMore || pageStart" class="hub-action" @click="nextBatch" :disabled="loading">
          <van-icon name="replay" />{{ $t('hub.shuffle') }}
        </button>
      </div>
      <div class="hub-panel">
        <van-skeleton v-if="loading && !picks.length" title :row="4" class="hub-info" />
        <div v-else-if="!picks.length" class="hub-info">
          {{ $t('problems.noProblem') }}
          <button class="hub-action" @click="loadProblems()">{{ $t('common.retry') }}</button>
        </div>
        <problem-row v-for="p in picks" :key="p._id" class="pick" :problem="p" :caption="p.reason" />
      </div>
    </section>
    <section>
      <div class="hub-heading">
        <h2>{{ $t(weak.length ? 'hub.review' : 'home.knowledgePoints') }}</h2>
        <button v-if="topics.length" class="hub-action" @click="sheet = 'topics'">{{ $t('home.viewAll') }}<van-icon name="arrow" /></button>
      </div>
      <van-skeleton v-if="loadingTopics" title :row="2" />
      <div v-else-if="!topics.length" class="hub-panel hub-info">
        {{ $t('home.noKnowledge') }}
        <button class="hub-action" @click="loadTopics">{{ $t('common.retry') }}</button>
      </div>
      <div v-else class="topics">
        <router-link v-for="(t,i) in featured" :key="t.name" class="topic hub-panel" :to="topicRoute(t)">
          <van-icon :name="['cluster-o','apps-o','bar-chart-o','orders-o'][i]" />
          <div><h3 class="van-ellipsis">{{ t.name }}</h3><p>{{ topicLabel(t) }}</p></div>
        </router-link>
      </div>
    </section>
    <van-popup v-model="showSheet" round closeable position="bottom" class="sheet" @closed="resetSheet">
      <h2>{{ $t(sheet === 'topics' ? 'home.knowledgePoints' : 'home.announcements') }}</h2>
      <template v-if="sheet === 'topics'">
        <van-search v-model.trim="keyword" :placeholder="$t('hub.findTopic')" />
        <van-cell v-for="t in filtered" :key="t.name" :title="t.name" :value="topicLabel(t)" :to="topicRoute(t)" is-link />
        <div v-if="!filtered.length" class="hub-info">{{ $t('home.noKnowledge') }}</div>
      </template>
      <van-collapse v-else v-model="opened" accordion>
        <van-collapse-item v-for="a in news" :key="a.id" :name="a.id" :title="a.title">
          <div class="markdown-body" v-html="renderMarkdown(a.content || '')"></div>
        </van-collapse-item>
      </van-collapse>
    </van-popup>
  </main>
</template>

<script>
import api from '@/api'
import ProblemRow from '@/components/ProblemRow.vue'
import OrbitArt from '@/components/OrbitArt.vue'
import OrbitMark from '@/components/OrbitMark.vue'
import { getOverview, taskTime } from '@/utils/classOverview'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'Home',
  components: { OrbitArt, OrbitMark, ProblemRow },
  data () {
    return {
      ready: false, loading: true, loadingTopics: true, news: [], problems: [], topics: [],
      pageStart: 0, hasMore: false,
      classes: [], tasks: [], sheet: '', keyword: '', opened: '', offset: 0
    }
  },
  computed: {
    profile () { return this.$store.state.user },
    dateLabel () {
      return new Date().toLocaleDateString(this.$i18n.locale, { month: 'short', day: 'numeric', weekday: 'short' })
    },
    classSummary () {
      const managed = this.classes.filter(c => c.is_manager && c.status === 'active')
      if (managed.length) {
        return this.$t('hub.teacher', { n: managed.length, count: managed.reduce((a, c) => a + (c.pending_count || 0), 0) })
      }
      const first = this.tasks[0]
      if (!first) return ''
      const status = this.$t(first.phase === 'published' ? 'hub.start' : 'hub.ends')
      return taskTime(first).slice(5, 16) + ' ' + status + ' · ' + first.title
    },
    weak () {
      return this.topics.filter(t => t.attempted && t.mastery < 1).sort((a, b) => a.mastery - b.mastery)
    },
    featured () { return (this.weak.length ? this.weak : this.topics).slice(0, 4) },
    filtered () { return this.topics.filter(t => t.name.toLowerCase().includes(this.keyword.toLowerCase())) },
    pool () {
      const weak = new Set(this.weak.map(t => t.name))
      // Lightweight mobile selection from public problems, no LLM or private contest requests.
      return this.problems.filter(p => ![0, 6, 7].includes(p.my_status)).map(p => {
        const tags = p.tags || []
        const topic = tags.find(t => weak.has(t))
        const retry = p.my_status != null
        const reason = retry ? this.$t('hub.retry') : topic ? this.$t('hub.focus', { topic }) : tags[0]
        return { ...p, reason, priority: retry ? 2 : topic ? 1 : 0 }
      }).sort((a, b) => b.priority - a.priority || b.submission_number - a.submission_number)
    },
    picks () {
      if (!this.pool.length) return this.problems.filter(p => p.my_status === 0).slice(0, 3).map(p => ({ ...p, reason: this.$t('hub.revisit') }))
      return this.pool.slice(this.offset, this.offset + 3)
    },
    showSheet: {
      get () { return !!this.sheet },
      set (value) { if (!value) this.sheet = '' }
    }
  },
  created () {
    this.$store.dispatch('ensureProfile', true).then(profile => {
      this.ready = true
      return getOverview(profile, { summary: true })
    }).then(({ classes, tasks }) => {
      this.classes = classes
      this.tasks = tasks
    }).catch(() => { /* Optional class summary. The class tab supports retry. */ })
    this.loadProblems()
    this.loadTopics()
    api.getAnnouncements({ offset: 0, limit: 5 }).then(({ data }) => {
      this.news = data.data.results || data.data
    }).catch(() => { this.news = [] })
  },
  methods: {
    renderMarkdown,
    resetSheet () { this.keyword = this.opened = '' },
    topicRoute (t) { return { name: 'knowledge-detail', params: { topic: t.name } } },
    topicLabel (t) {
      return t.attempted ? this.$t('home.mastery') + ' ' + Math.round(t.mastery * 100) + '%' : this.$t('home.problemCount', { n: t.problemCount })
    },
    nextBatch () {
      if (this.offset + 3 < this.pool.length) this.offset += 3
      else if (this.hasMore || this.pageStart) this.loadProblems(this.hasMore ? this.pageStart + this.problems.length : 0)
      else this.offset = 0
    },
    async loadProblems (start = 0) {
      this.loading = true
      try {
        const limit = 12
        const { data } = await api.getProblemList({ offset: start, limit })
        const results = data.data.results || data.data
        this.problems = results.map(({ _id, title, my_status, tags, difficulty, submission_number }) =>
          ({ _id, title, my_status, tags, difficulty, submission_number }))
        this.pageStart = start
        this.hasMore = start + this.problems.length < data.data.total && this.problems.length > 0
        this.offset = 0
      } catch (_) { /* Keep existing picks when a new batch fails. */ } finally { this.loading = false }
    },
    async loadTopics () {
      this.loadingTopics = true
      try {
        const { data } = await api.getKnowledgeUniverse()
        this.topics = ((data.data || data).nodes || []).sort((a, b) => b.problemCount - a.problemCount)
      } catch (_) { this.topics = [] } finally { this.loadingTopics = false }
    }
  }
}
</script>

<style lang="scss" scoped>
.hub-header {
  svg { width: 30px; color: var(--brand); }
  time { font-size: 13px; color: var(--secondary); }
}
.hero {
  display: flex;
  align-items: center;
  min-height: 154px;
  padding: 19px;
  color: white;
  background: radial-gradient(ellipse at 86% 110%, #5eb9ff, transparent 54%), linear-gradient(115deg, #1a45d1, #3977fa);
  border-radius: 20px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 6px 13px #2453c71a;
  svg { position: absolute; width: 48%; right: -2%; top: 50%; transform: translateY(-50%); }
  div { position: relative; width: 64%; }
  h2 { font-size: clamp(18px, 5.5vw, 23px); }
  p { line-height: 1.6; margin: 6px 0 16px; color: #e3eeff; font-size: 13px; }
  a {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 0 15px;
    height: 36px;
    color: #1c49c7;
    font-weight: 600;
    background: white;
    border-radius: 18px;
    font-size: 13px;
  }
}
.hub-page .notice {
  display: flex;
  width: 100%;
  padding: 0 13px;
  gap: 7px;
  align-items: center;
  height: 46px;
  background: white;
  margin-top: 14px;
  font-size: 13px;
  color: var(--brand);
  .van-icon:first-child { font-size: 18px; }
  span { flex: 1; text-align: left; color: #435374; margin-left: 4px; }
}
.topic {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 70px;
  padding: 10px 14px;
  div { flex: 1; min-width: 0; }
  h3 { font-size: 15px; line-height: 22px; font-weight: 600; }
  p { color: var(--secondary); margin-top: 4px; font-size: 12px; }
}
.topics { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; }
.topic {
  padding: 10px;
  .van-icon {
    font-size: 20px;
    color: var(--brand);
    background: #eaf0ff;
    padding: 8px;
    border-radius: 11px;
  }
  &:nth-child(2) .van-icon { color: #0c907d; background: #e3f8f2; }
  &:nth-child(3) .van-icon { color: #8b58dc; background: #f3edff; }
  &:nth-child(4) .van-icon { color: #d7801a; background: #fff2df; }
}
.sheet {
  height: 73%;
  padding-bottom: env(safe-area-inset-bottom);
  h2 { font-size: 17px; text-align: center; padding: 16px 40px; }
}
</style>
