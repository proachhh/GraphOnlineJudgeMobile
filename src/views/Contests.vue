<template>
  <div class="contests-page">
    <van-nav-bar :title="$t('m.contests.title')" />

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
            <span>{{ ruleLabel(c.rule_type) }}</span>
          </div>
        </div>

        <div v-if="loadingMore" class="load-more">
          <van-loading size="18px" color="#1e3a8a">{{ $t('m.common.loading') }}</van-loading>
        </div>
        <div v-if="finished && contests.length" class="load-more finished">{{ $t('m.common.noMore') }}</div>
      </template>

      <van-empty
        v-if="!loading && contests.length === 0"
        :description="$t('m.contests.noContest')"
      />

      <div ref="sentinel" class="scroll-sentinel"></div>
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
      contests: [],
      loading: true,
      loadingMore: false,
      finished: false,
      offset: 0,
      pageSize: 20
    }
  },
  computed: {
    // 与后端 ContestStatus 枚举一致：0=未开始 1=进行中 -1=已结束
    tabs () {
      return [
        { name: this.$t('m.common.all'), value: '' },
        { name: this.$t('m.contests.ongoing'), value: '1' },
        { name: this.$t('m.contests.upcoming'), value: '0' },
        { name: this.$t('m.contests.ended'), value: '-1' }
      ]
    },
    showSkeleton () {
      return this.contests.length === 0 && this.loading
    }
  },
  mounted () {
    this.fetchContests()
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
        this.fetchContests(true)
      }
    },
    async fetchContests (append) {
      if (append) this.loadingMore = true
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
      const map = {
        '0': this.$t('m.contests.upcoming'),
        '1': this.$t('m.contests.ongoing'),
        '-1': this.$t('m.contests.ended')
      }
      return map[String(s)] || this.$t('m.contests.unknown')
    },
    statusType (s) {
      return { '0': 'warning', '1': 'success', '-1': 'default' }[String(s)] || 'default'
    },
    ruleLabel (r) {
      if (r === 'ACM') return this.$t('m.contests.ruleACM')
      if (r === 'OI') return this.$t('m.contests.ruleOI')
      return r || '—'
    }
  }
}
</script>

<style lang="scss" scoped>
.contests-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 70px;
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
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }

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
