<template>
  <div class="contests-page">
    <van-nav-bar title="竞赛列表" />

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
          <div v-for="n in 5" :key="n" class="skeleton-card">
            <van-skeleton title :row="2" :loading="true" />
          </div>
        </template>
        <template v-else>
          <div
            v-for="c in contests"
            :key="c.id"
            class="contest-card card-shadow"
            @click="goDetail(c)"
          >
            <div class="card-top">
              <div class="contest-title">{{ c.title }}</div>
              <van-tag :type="statusType(c.status)" size="medium">{{ statusLabel(c.status) }}</van-tag>
            </div>
            <div class="card-meta">
              <van-icon name="clock-o" />
              <span>{{ formatTime(c.start_time) }} ~ {{ formatTime(c.end_time) }}</span>
            </div>
            <div class="card-meta">
              <van-icon name="medal-o" />
              <span>赛制：{{ c.rule_type || '—' }}</span>
              <span v-if="c.participant_count != null" class="participants">· 参赛 {{ c.participant_count }} 人</span>
            </div>
          </div>
        </template>
      </van-list>

      <van-empty
        v-if="!loading && !showSkeleton && contests.length === 0"
        description="暂无竞赛"
      />
    </div>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Contests',
  data () {
    return {
      activeTab: 0,
      tabs: [
        { name: '全部', value: '' },
        { name: '进行中', value: '0' },
        { name: '即将开始', value: '1' },
        { name: '已结束', value: '-1' }
      ],
      contests: [],
      loading: false,
      finished: false,
      offset: 0,
      pageSize: 20
    }
  },
  computed: {
    showSkeleton () {
      return this.contests.length === 0 && this.loading
    },
    finishedText () {
      return this.contests.length === 0 ? '' : '没有更多了'
    }
  },
  methods: {
    onLoad () {
      this.fetchContests()
    },
    async fetchContests () {
      this.loading = true
      try {
        const res = await api.getContestList({
          offset: this.offset,
          limit: this.pageSize,
          status: this.tabs[this.activeTab].value
        })
        const payload = (res && res.data && res.data.data) || {}
        const results = payload.results || (Array.isArray(payload) ? payload : [])
        this.contests.push(...results)
        this.offset += results.length
        if (results.length < this.pageSize || this.contests.length >= (payload.total || 0)) {
          this.finished = true
        }
      } catch (e) {
        this.finished = true
      } finally {
        this.loading = false
      }
    },
    onTabChange () {
      this.resetList()
    },
    resetList () {
      this.contests = []
      this.offset = 0
      this.finished = false
      this.loading = true
      this.fetchContests()
    },
    goDetail (c) {
      this.$router.push('/contest/' + c.id)
    },
    formatTime (iso) {
      if (!iso) return ''
      const d = new Date(iso)
      if (isNaN(d.getTime())) return iso
      const pad = n => String(n).padStart(2, '0')
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
    },
    statusLabel (s) {
      return { '0': '进行中', '1': '即将开始', '-1': '已结束' }[s] || '未知'
    },
    statusType (s) {
      return { '0': 'success', '1': 'warning', '-1': 'default' }[s] || 'default'
    }
  }
}
</script>

<style lang="scss" scoped>
.contests-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 60px;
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

.contest-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 8px;

  .card-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 8px;

    .contest-title {
      flex: 1;
      font-size: 15px;
      font-weight: 600;
      color: #323233;
      line-height: 1.4;
      margin-right: 8px;
    }
  }

  .card-meta {
    display: flex;
    align-items: center;
    font-size: 12px;
    color: #969799;
    line-height: 1.6;

    .van-icon {
      margin-right: 4px;
      font-size: 13px;
    }

    .participants {
      margin-left: 6px;
    }
  }
}
</style>
