<template>
  <div class="problems-page">
    <van-nav-bar title="题目列表" />

    <van-search
      v-model="keyword"
      placeholder="搜索题号或标题"
      shape="round"
      show-action
      @search="onSearch"
      @clear="onClear"
    >
      <template #action>
        <div class="search-action" @click="onSearch">搜索</div>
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
      <van-list
        v-model="loading"
        :finished="finished"
        :finished-text="finishedText"
        @load="onLoad"
      >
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
              <span class="rate">通过率 {{ acceptanceRate(p) }}</span>
              <span class="tags" v-if="p.tags && p.tags.length">
                {{ p.tags.slice(0, 3).join('、') }}
              </span>
            </div>
          </div>
        </template>
      </van-list>

      <van-empty
        v-if="!loading && !showSkeleton && problems.length === 0"
        description="暂无题目"
      />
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
      tabs: [
        { name: '全部', value: '' },
        { name: '简单', value: 'Low' },
        { name: '中等', value: 'Mid' },
        { name: '困难', value: 'High' }
      ],
      problems: [],
      loading: false,
      finished: false,
      offset: 0,
      pageSize: 20
    }
  },
  computed: {
    showSkeleton () {
      return this.problems.length === 0 && this.loading
    },
    finishedText () {
      return this.problems.length === 0 ? '' : '没有更多了'
    }
  },
  methods: {
    onLoad () {
      this.fetchProblems()
    },
    async fetchProblems () {
      this.loading = true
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
        if (results.length < this.pageSize || this.problems.length >= (payload.total || 0)) {
          this.finished = true
        }
      } catch (e) {
        this.finished = true
      } finally {
        this.loading = false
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
      return { Low: '简单', Mid: '中等', High: '困难' }[d] || '未分类'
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
  padding-bottom: 60px;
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
</style>
