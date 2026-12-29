<template>
  <div class="contests-page">
    <practice-header />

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
          <van-loading size="18px" color="#265ce7">{{ $t('common.loading') }}</van-loading>
        </div>
        <div v-if="finished && contests.length" class="load-more finished">{{ $t('common.noMore') }}</div>
      </template>

      <van-empty
        v-if="!loading && contests.length === 0"
        :description="$t('contests.noContest')"
      />

      <div ref="sentinel" class="scroll-sentinel"></div>
    </div>
  </div>
</template>

<script>
import PracticeHeader from '@/components/PracticeHeader.vue'
import api from '@/api'
import { contestLabels, ONGOING, UPCOMING, ENDED } from '@/utils/contest'

export default {
  components: { PracticeHeader },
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
    tabs () {
      return [
        { name: this.$t('common.all'), value: '' },
        { name: this.$t('contests.ongoing'), value: ONGOING },
        { name: this.$t('contests.upcoming'), value: UPCOMING },
        { name: this.$t('contests.ended'), value: ENDED }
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
    ...contestLabels,
    onIntersect (entries) {
      if (entries[0].isIntersecting && !this.loading && !this.loadingMore && !this.finished) {
        this.fetchContests(true)
      }
    },
    async fetchContests (append) {
      const request = this.latestRequest = {}
      if (append) this.loadingMore = true
      try {
        const res = await api.getContestList({
          offset: this.offset,
          limit: this.pageSize,
          status: this.tabs[this.activeTab].value
        })
        if (request !== this.latestRequest) return
        const payload = (res && res.data && res.data.data) || {}
        const results = payload.results || (Array.isArray(payload) ? payload : [])
        this.contests.push(...results)
        this.offset += results.length
        if (results.length < this.pageSize) {
          this.finished = true
        }
      } catch (e) {
        if (request === this.latestRequest) this.finished = true
      } finally {
        if (request === this.latestRequest) {
          this.loading = false
          this.loadingMore = false
        }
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
    ruleLabel (r) {
      if (r === 'ACM') return this.$t('contests.ruleACM')
      if (r === 'OI') return this.$t('contests.ruleOI')
      return r || '—'
    }
  }
}
</script>

<style lang="scss" scoped>
.contests-page {
  min-height: calc(100vh - var(--tab-height));
  background: var(--surface);
  padding-bottom: 12px;
}

.list-wrap {
  padding: 12px 16px;
}

.skeleton-card {
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 8px;
}

.contest-card {
  background: #fff;
  border-radius: 16px;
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
      color: #152546;
      line-height: 1.4;
      margin-right: 8px;
    }
  }

  .card-meta {
    display: flex;
    align-items: center;
    font-size: 12px;
    color: var(--secondary);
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
  color: var(--secondary);

  &.finished {
    color: #c8c9cc;
  }
}

.scroll-sentinel {
  height: 1px;
}
</style>
