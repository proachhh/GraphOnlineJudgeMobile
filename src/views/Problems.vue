<template>
  <div class="problems-page">
    <practice-header />
    <study-hub />

    <van-search
      v-model="keyword"
      :placeholder="$t('problems.searchPlaceholder')"
      shape="round"
      show-action
      @search="onSearch"
      @clear="onClear"
    >
      <template #action>
        <div class="search-action" @click="onSearch">{{ $t('common.search') }}</div>
      </template>
    </van-search>

    <van-tabs
      v-model="activeTab"
      sticky
      :offset-top="0"
      color="#265ce7"
      title-active-color="#265ce7"
      @change="onTabChange"
    >
      <van-tab v-for="(tab, i) in tabs" :key="i" :title="tab.name" />
    </van-tabs>

    <div class="list-wrap">
      <template v-if="showSkeleton">
        <div v-for="n in 6" :key="n" class="skeleton-card">
          <van-skeleton title :row="2" :loading="true" />
        </div>
      </template>
      <template v-else>
        <div v-if="problems.length" class="hub-panel">
          <problem-row v-for="p in problems" :key="p.id || p._id" class="problem-card"
                       :problem="p" :caption="caption(p)" :query="{ from: 'bank', level: tabs[activeTab].value, keyword }" />
        </div>

        <div v-if="loadingMore" class="load-more">
          <van-loading size="18px" color="#265ce7">{{ $t('common.loading') }}</van-loading>
        </div>
        <div v-if="finished && problems.length" class="load-more finished">{{ $t('common.noMore') }}</div>
      </template>

      <van-empty
        v-if="!loading && problems.length === 0"
        :description="$t('problems.noProblem')"
      />

      <!-- 无限滚动哨兵：进入视口即加载下一页 -->
      <div ref="sentinel" class="scroll-sentinel"></div>
    </div>
  </div>
</template>

<script>
import ProblemRow from '@/components/ProblemRow.vue'
import PracticeHeader from '@/components/PracticeHeader.vue'
import StudyHub from '@/components/StudyHub.vue'
import api from '@/api'

export default {
  components: { PracticeHeader, ProblemRow, StudyHub },
  name: 'Problems',
  data () {
    return {
      keyword: '',
      activeTab: 0,
      problems: [],
      loading: true, // 首屏/重置加载
      loadingMore: false, // 追加加载
      finished: false,
      requestId: 0,
      offset: 0,
      pageSize: 20
    }
  },
  computed: {
    tabs () {
      return [
        { name: this.$t('problems.difficultyAll'), value: '' },
        { name: this.$t('problems.easy'), value: 'Low' },
        { name: this.$t('problems.medium'), value: 'Mid' },
        { name: this.$t('problems.hard'), value: 'High' }
      ]
    },
    showSkeleton () {
      return this.problems.length === 0 && this.loading
    }
  },
  mounted () {
    // 确定性首屏加载，不依赖 van-list 的视口探测
    this.fetchProblems()
    this.observer = new IntersectionObserver(this.onIntersect, { rootMargin: '320px 0px' })
    this.$nextTick(() => {
      if (this.$refs.sentinel) this.observer.observe(this.$refs.sentinel)
    })
  },
  beforeDestroy () {
    if (this.observer) this.observer.disconnect()
  },
  methods: {
    onIntersect (entries) {
      if (entries[0].isIntersecting && !this.loading && !this.loadingMore && !this.finished) {
        this.fetchProblems(true)
      }
    },
    async fetchProblems (append) {
      const requestId = ++this.requestId
      this.loadingMore = append === true
      try {
        const res = await api.getProblemList({
          offset: this.offset,
          limit: this.pageSize,
          keyword: this.keyword,
          difficulty: this.tabs[this.activeTab].value
        })
        if (requestId !== this.requestId) return
        const payload = (res && res.data && res.data.data) || {}
        const results = payload.results || (Array.isArray(payload) ? payload : [])
        this.problems.push(...results)
        this.offset += results.length
        if (results.length < this.pageSize) {
          this.finished = true
        }
      } catch (e) {
        if (requestId === this.requestId) this.finished = true
      } finally {
        if (requestId === this.requestId) {
          this.loading = false
          this.loadingMore = false
        }
      }
    },
    onSearch () {
      this.resetList()
    },
    onClear () {
      this.keyword = ''
      this.resetList()
    },
    onTabChange () {
      this.resetList()
    },
    resetList () {
      this.problems = []
      this.offset = 0
      this.finished = false
      this.loading = true
      this.fetchProblems()
    },
    caption (p) {
      const rate = this.$t('problems.acRate') + ' ' + this.acceptanceRate(p)
      return [rate, ...(p.tags || []).slice(0, 2)].join(' · ')
    },
    acceptanceRate (p) {
      const sub = p.submission_number != null ? p.submission_number : (p.total_submit || 0)
      const ac = p.accepted_number != null ? p.accepted_number : (p.total_accepted || 0)
      if (!sub) return '0%'
      return (ac / sub * 100).toFixed(1) + '%'
    }
  }
}
</script>

<style lang="scss" scoped>
.problems-page {
  min-height: calc(100vh - var(--tab-height));
  background: var(--surface);
  padding-bottom: 12px;
}

.search-action {
  color: #265ce7;
  font-size: 14px;
  padding: 0 4px;
}

.list-wrap {
  padding: 12px 16px;
}

.skeleton-card {
  background: #fff;
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 8px;
}

.load-more {
  display: flex;
  justify-content: center;
  padding: 14px 0 4px;
  font-size: 12px;
  color: #969799;

  &.finished {
    color: #c8c9cc;
  }
}

.scroll-sentinel {
  height: 1px;
}
</style>
