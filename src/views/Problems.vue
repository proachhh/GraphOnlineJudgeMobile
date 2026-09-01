<template>
  <div class="problems-page">
    <van-nav-bar :title="$t('problems.listTitle')" />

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
      color="#1e3a8a"
      title-active-color="#1e3a8a"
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
        <div
          v-for="p in problems"
          :key="p.id || p._id"
          class="problem-card card-shadow"
          @click="goDetail(p)"
        >
          <div class="card-header">
            <span class="problem-id">#{{ p._id }}</span>
            <van-tag :type="diffTagType(p.difficulty)" size="medium">{{ diffLabel(p.difficulty) }}</van-tag>
          </div>
          <div class="card-title">{{ p.title }}</div>
          <div class="card-footer">
            <span class="rate">{{ $t('problems.acRate') }} {{ acceptanceRate(p) }}</span>
            <span class="tags" v-if="p.tags && p.tags.length">
              {{ p.tags.slice(0, 3).join($t('problems.tagSeparator')) }}
            </span>
          </div>
        </div>

        <div v-if="loadingMore" class="load-more">
          <van-loading size="18px" color="#1e3a8a">{{ $t('common.loading') }}</van-loading>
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
import api from '@/api'

export default {
  name: 'Problems',
  data () {
    return {
      keyword: '',
      activeTab: 0,
      problems: [],
      loading: true, // 首屏/重置加载
      loadingMore: false, // 追加加载
      finished: false,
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
      if (append) this.loadingMore = true
      try {
        const res = await api.getProblemList({
          offset: this.offset,
          limit: this.pageSize,
          keyword: this.keyword,
          difficulty: this.tabs[this.activeTab].value
        })
        const payload = (res && res.data && res.data.data) || {}
        const results = payload.results || (Array.isArray(payload) ? payload : [])
        this.problems.push(...results)
        this.offset += results.length
        if (results.length < this.pageSize) {
          this.finished = true
        }
      } catch (e) {
        this.finished = true
      } finally {
        this.loading = false
        this.loadingMore = false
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
    goDetail (p) {
      this.$router.push('/problem/' + p._id)
    },
    diffLabel (d) {
      return { Low: this.$t('problems.easy'), Mid: this.$t('problems.medium'), High: this.$t('problems.hard') }[d] || this.$t('problems.unclassified')
    },
    diffTagType (d) {
      return { Low: 'success', Mid: 'warning', High: 'danger' }[d] || 'default'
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
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 70px;
}

.search-action {
  color: #1e3a8a;
  font-size: 14px;
  padding: 0 4px;
}

.list-wrap {
  padding: 8px;
}

.skeleton-card {
  background: #fff;
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 8px;
}

.problem-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 8px;
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;

    .problem-id {
      font-size: 13px;
      font-weight: 600;
      color: #1e3a8a;
    }
  }

  .card-title {
    font-size: 15px;
    color: #323233;
    line-height: 1.45;
    margin-bottom: 8px;
  }

  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    color: #969799;

    .tags {
      max-width: 60%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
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
