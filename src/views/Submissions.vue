<template>
  <div class="submissions-page">
    <van-nav-bar :title="$t('submissions.title')" left-arrow @click-left="onClickLeft" class="sticky-title" />
    <van-tabs v-model="activeTab" @change="onTabChange" sticky offset-top="46px" color="#1e3a8a" title-active-color="#1e3a8a">
      <van-tab :title="$t('common.all')" />
      <van-tab :title="$t('judgeStatus.ac')" />
      <van-tab :title="$t('submissions.notPassed')" />
    </van-tabs>

    <van-button v-if="pollStopped" block plain @click="onTabChange">{{ $t('common.refresh') }}</van-button>
    <van-list
      v-model="loading"
      :finished="finished"
      :error.sync="error"
      :finished-text="list.length > 0 ? $t('common.noMore') : ''"
      :error-text="$t('submissions.loadFailed')"
      @load="onLoad"
    >
      <van-cell
        v-for="item in list"
        :key="item.id"
        class="submission-cell"
        is-link
        :border="true"
        @click="goDetail(item)"
      >
        <template #icon>
          <div class="cell-icon" :class="getStatusClass(item.result)">
            {{ getStatusShort(item.result) }}
          </div>
        </template>
        <template #title>
          <div class="cell-title-row">
            <span class="cell-title">{{ $t('submissions.problem') }} #{{ item.problem }}</span>
            <van-tag :type="getStatusTagType(item.result)" size="medium">
              {{ getStatusName(item.result) }}
            </van-tag>
          </div>
        </template>
        <template #label>
          <div class="cell-meta">
            <span class="meta-item">
              <van-icon name="medal-o" />
              {{ item.language }}
            </span>
            <span v-if="getStatTime(item)" class="meta-item">
              <van-icon name="clock-o" />
              {{ getStatTime(item) }}
            </span>
            <span class="meta-item meta-time">
              <van-icon name="underway-o" />
              {{ formatTime(item.create_time) }}
            </span>
          </div>
        </template>
      </van-cell>
    </van-list>

    <van-empty v-if="finished && list.length === 0 && !loading" :description="$t('submissions.noSubmission')" />
  </div>
</template>

<script>
import api from '@/api'
import judgePolling, { isPending } from '@/utils/judgePolling'

// 判题状态：key 对应 i18n judgeStatus 分组，short/type/cls 用于图标与样式
const JUDGE_STATUS = {
  '-2': { key: 'ce', short: 'CE', type: 'warning', cls: 'status-ce' },
  '-1': { key: 'wa', short: 'WA', type: 'danger', cls: 'status-wa' },
  '0': { key: 'ac', short: 'AC', type: 'success', cls: 'status-ac' },
  '1': { key: 'tle', short: 'TLE', type: 'danger', cls: 'status-wa' },
  '2': { key: 'tle', short: 'TLE', type: 'danger', cls: 'status-wa' },
  '3': { key: 'mle', short: 'MLE', type: 'danger', cls: 'status-wa' },
  '4': { key: 're', short: 'RE', type: 'danger', cls: 'status-wa' },
  '5': { key: 'se', short: 'SE', type: 'danger', cls: 'status-wa' },
  '6': { key: 'pending', short: '…', type: 'warning', cls: 'status-pending' },
  '7': { key: 'judging', short: '…', type: 'primary', cls: 'status-pending' },
  '8': { key: 'pa', short: 'PA', type: 'primary', cls: 'status-pa' }
}

export default {
  name: 'Submissions',
  mixins: [judgePolling],
  data () {
    return {
      activeTab: 0,
      list: [],
      loading: false,
      finished: false,
      error: false,
      offset: 0,
      limit: 20,
      total: 0,
      revision: 0
    }
  },
  methods: {
    async onLoad () {
      const revision = this.revision
      const result = this.getResultParam()
      try {
        const res = await api.getSubmissions({ offset: this.offset, limit: this.limit, result, myself: 1 })
        if (revision !== this.revision) return
        const data = (res.data && res.data.data) || {}
        const results = data.results || []
        this.total = data.total || 0

        let filtered = results
        if (this.activeTab === 2) {
          filtered = results.filter(item => Number(item.result) !== 0 && !isPending(item.result))
        }

        this.list.push(...filtered)
        if (filtered.some(item => isPending(item.result))) this.pollAgain(this.updatePending)
        this.offset += results.length

        if (this.offset >= this.total || results.length === 0) {
          this.finished = true
        }
      } catch (e) {
        if (revision === this.revision) this.error = true
      } finally {
        if (revision === this.revision) this.loading = false
      }
    },
    async updatePending () {
      const revision = this.revision
      const index = this.list.findIndex(item => isPending(item.result))
      if (index < 0) return
      try {
        const { data } = await api.getSubmissions({
          myself: 1, limit: this.limit, offset: index
        })
        if (revision !== this.revision || this._isDestroyed) return
        const results = new Map(data.data.results.map(item => [item.id, item]))
        this.list = this.list.map(item => results.get(item.id) || item)
        if (this.list.some(item => isPending(item.result))) this.pollAgain(this.updatePending)
        else this.stopPolling()
      } catch {
        if (revision === this.revision) this.pollStopped = true
      }
    },
    getResultParam () {
      if (this.activeTab === 1) return 0
      return undefined
    },
    onTabChange () {
      this.revision++
      this.stopPolling()
      this.list = []
      this.offset = 0
      this.total = 0
      this.finished = false
      this.error = false
      this.loading = true
      this.onLoad()
    },
    goDetail (item) {
      this.$router.push(`/submission/${item.id}`)
    },
    onClickLeft () {
      this.$router.back()
    },
    getStatusName (result) {
      const s = JUDGE_STATUS[String(result)]
      return s ? this.$t('judgeStatus.' + s.key) : this.$t('judgeStatus.unknown')
    },
    getStatusShort (result) {
      const s = JUDGE_STATUS[String(result)]
      return s ? s.short : '?'
    },
    getStatusTagType (result) {
      const s = JUDGE_STATUS[String(result)]
      return s ? s.type : 'default'
    },
    getStatusClass (result) {
      const s = JUDGE_STATUS[String(result)]
      return s ? s.cls : 'status-wa'
    },
    getStatTime (item) {
      const info = item.statistic_info || {}
      return info.time_cost || ''
    },
    formatTime (time) {
      if (!time) return ''
      const d = new Date(time)
      if (isNaN(d.getTime())) return time
      const pad = n => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
  }
}
</script>

<style lang="scss" scoped>
.submissions-page {
  min-height: 100vh;
  padding-bottom: 60px;
  background: #f7f8fa;
}

.submission-cell {
  padding: 12px 16px;
  align-items: center;

  ::v-deep .van-cell__left-icon {
    margin-right: 12px;
  }
}

.cell-icon {
  width: 42px;
  height: 42px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;

  &.status-ac {
    background: #07c160;
  }
  &.status-wa {
    background: #ee0a24;
  }
  &.status-ce {
    background: #ff976a;
  }
  &.status-pending {
    background: #1989fa;
  }
  &.status-pa {
    background: #1989fa;
  }
}

.cell-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cell-title {
  font-size: 15px;
  font-weight: 600;
  color: #323233;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cell-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 4px;
  font-size: 12px;
  color: #969799;

  .meta-item {
    display: inline-flex;
    align-items: center;
    gap: 3px;

    .van-icon {
      font-size: 13px;
    }
  }

  .meta-time {
    margin-left: auto;
  }
}
</style>
