<template>
  <div class="submission-detail-page">
    <van-nav-bar :title="$t('submissionDetail.title')" left-arrow @click-left="onClickLeft" class="sticky-title" />

    <div v-if="loading" class="loading-wrap">
      <van-loading size="36px" color="#1e3a8a">{{ $t('common.loading') }}</van-loading>
    </div>

    <div v-else-if="submission" class="detail-content">
      <!-- Status alert section -->
      <div class="status-alert" :class="getStatusClass(submission.result)">
        <div class="status-alert__short">{{ getStatusShort(submission.result) }}</div>
        <div class="status-alert__name">{{ getStatusName(submission.result) }}</div>
      </div>

      <van-button v-if="pollStopped" block plain @click="retry">{{ $t('common.refresh') }}</van-button>
      <!-- Info table -->
      <van-cell-group :title="$t('submissionDetail.info')" class="info-group">
        <van-cell :title="$t('submissions.problem')" :value="problemLabel" is-link @click="goProblem" />
        <van-cell :title="$t('problemDetail.language')" :value="submission.language || '-'" />
        <van-cell :title="$t('submissions.time')" :value="statTime" />
        <van-cell :title="$t('submissions.memory')" :value="statMemory" />
        <van-cell :title="$t('submissionDetail.submitTime')" :value="formatTime(submission.create_time)" />
      </van-cell-group>

      <!-- Code section -->
      <div class="code-section">
        <div class="code-header">
          <span class="code-header__title">{{ $t('submissionDetail.sourceCode') }}</span>
          <van-button
            size="mini"
            icon="description"
            type="primary"
            plain
            @click="copyCode"
          >
            {{ $t('submissionDetail.copyCode') }}
          </van-button>
        </div>
        <div class="code-scroll">
          <pre class="code-block"><code>{{ submission.code }}</code></pre>
        </div>
      </div>
    </div>
    <van-empty v-else :description="$t('submissions.loadFailed')">
      <van-button type="primary" @click="retry">{{ $t('common.retry') }}</van-button>
    </van-empty>
  </div>
</template>

<script>
import api from '@/api'
import judgePolling, { isPending } from '@/utils/judgePolling'
import { Toast } from 'vant'

// 判题状态：key 对应 i18n judgeStatus 分组，short/cls 用于图标与样式
const JUDGE_STATUS = {
  '-2': { key: 'ce', short: 'CE', cls: 'status-ce' },
  '-1': { key: 'wa', short: 'WA', cls: 'status-wa' },
  '0': { key: 'ac', short: 'AC', cls: 'status-ac' },
  '1': { key: 'tle', short: 'TLE', cls: 'status-wa' },
  '2': { key: 'tle', short: 'TLE', cls: 'status-wa' },
  '3': { key: 'mle', short: 'MLE', cls: 'status-wa' },
  '4': { key: 're', short: 'RE', cls: 'status-wa' },
  '5': { key: 'se', short: 'SE', cls: 'status-wa' },
  '6': { key: 'pending', short: '…', cls: 'status-pending' },
  '7': { key: 'judging', short: '…', cls: 'status-pending' },
  '8': { key: 'pa', short: 'PA', cls: 'status-pa' }
}

export default {
  name: 'SubmissionDetail',
  mixins: [judgePolling],
  data () {
    return {
      submission: null,
      loading: true
    }
  },
  computed: {
    statTime () {
      const info = (this.submission && this.submission.statistic_info) || {}
      return info.time_cost ?? '-'
    },
    statMemory () {
      const info = (this.submission && this.submission.statistic_info) || {}
      return info.memory_cost ?? '-'
    },
    problemLabel () {
      if (!this.submission) return '-'
      const p = this.submission.problem
      if (p && typeof p === 'object') {
        return p.title ? p.title : `#${p._id || p.id}`
      }
      return `#${p}`
    }
  },
  created () {
    this.fetchData()
  },
  methods: {
    retry () {
      this.stopPolling()
      this.fetchData()
    },
    async fetchData () {
      this.loading = !this.submission
      try {
        const res = await api.getSubmission(this.$route.params.id)
        if (this._isDestroyed) return
        this.submission = res.data.data
        if (this.submission && isPending(this.submission.result)) this.pollAgain(this.fetchData)
        else this.stopPolling()
      } catch (e) {
        this.pollStopped = true
      } finally {
        this.loading = false
      }
    },
    copyCode () {
      const text = (this.submission && this.submission.code) || ''
      if (!text) {
        Toast.fail(this.$t('submissionDetail.noCode'))
        return
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          Toast.success(this.$t('submissionDetail.codeCopied'))
        }).catch(() => {
          this.fallbackCopy(text)
        })
      } else {
        this.fallbackCopy(text)
      }
    },
    fallbackCopy (text) {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.top = '-9999px'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        Toast.success(this.$t('submissionDetail.codeCopied'))
      } catch (e) {
        Toast.fail(this.$t('submissionDetail.copyFailed'))
      }
      document.body.removeChild(textarea)
    },
    goProblem () {
      if (this.submission.contest) {
        this.$router.push('/contest/' + this.submission.contest)
        return
      }
      const p = this.submission && this.submission.problem
      let id = null
      if (p && typeof p === 'object') {
        id = p._id || p.id
      } else if (p) {
        id = p
      }
      if (id) {
        this.$router.push(`/problem/${id}`)
      }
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
    getStatusClass (result) {
      const s = JUDGE_STATUS[String(result)]
      return s ? s.cls : 'status-wa'
    },
    formatTime (time) {
      if (!time) return '-'
      const d = new Date(time)
      if (isNaN(d.getTime())) return time
      const pad = n => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    }
  }
}
</script>

<style lang="scss" scoped>
.submission-detail-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 24px;
}

.loading-wrap {
  display: flex;
  justify-content: center;
  padding: 80px 0;
}

.detail-content {
  padding-bottom: 20px;
}

.status-alert {
  display: flex;
  align-items: center;
  padding: 20px 16px;
  margin: 12px;
  border-radius: 10px;
  color: #fff;

  &.status-ac {
    background: linear-gradient(135deg, #07c160, #06ad56);
  }
  &.status-wa {
    background: linear-gradient(135deg, #ee0a24, #c00);
  }
  &.status-ce {
    background: linear-gradient(135deg, #ff976a, #f07050);
  }
  &.status-pending {
    background: linear-gradient(135deg, #1989fa, #1677e0);
  }
  &.status-pa {
    background: linear-gradient(135deg, #1989fa, #1677e0);
  }

  &__short {
    font-size: 28px;
    font-weight: 800;
    letter-spacing: 1px;
    margin-right: 16px;
  }

  &__name {
    font-size: 17px;
    font-weight: 600;
  }
}

.info-group {
  margin: 0 12px 12px;
  border-radius: 10px;
  overflow: hidden;
}

.code-section {
  margin: 0 12px;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #2d2d2d;

  &__title {
    font-size: 14px;
    font-weight: 600;
    color: #e0e0e0;
  }
}

.code-scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  background: #1e1e1e;
  max-height: 60vh;
  overflow-y: auto;
}

.code-block {
  margin: 0;
  padding: 14px;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
  font-size: 13px;
  line-height: 1.6;
  color: #d4d4d4;
  white-space: pre;
  word-break: normal;
  word-wrap: normal;
  tab-size: 4;

  code {
    font-family: inherit;
  }
}
</style>
