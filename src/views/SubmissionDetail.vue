<template>
  <div class="submission-detail-page">
    <van-nav-bar :title="$t('m.submissionDetail.title')" left-arrow @click-left="onClickLeft" fixed placeholder />

    <div v-if="loading" class="loading-wrap">
      <van-loading size="36px" color="#1e3a8a">{{ $t('m.common.loading') }}</van-loading>
    </div>

    <div v-else-if="submission" class="detail-content">
      <!-- Status alert section -->
      <div class="status-alert" :class="getStatusClass(submission.result)">
        <div class="status-alert__short">{{ getStatusShort(submission.result) }}</div>
        <div class="status-alert__name">{{ getStatusName(submission.result) }}</div>
      </div>

      <!-- Info table -->
      <van-cell-group :title="$t('m.submissionDetail.info')" class="info-group">
        <van-cell :title="$t('m.submissions.problem')" :value="problemLabel" is-link @click="goProblem" />
        <van-cell :title="$t('m.problemDetail.language')" :value="submission.language || '-'" />
        <van-cell :title="$t('m.submissions.time')" :value="statTime" />
        <van-cell :title="$t('m.submissions.memory')" :value="statMemory" />
        <van-cell :title="$t('m.submissionDetail.submitTime')" :value="formatTime(submission.create_time)" />
      </van-cell-group>

      <!-- Code section -->
      <div class="code-section">
        <div class="code-header">
          <span class="code-header__title">{{ $t('m.submissionDetail.sourceCode') }}</span>
          <van-button
            size="mini"
            icon="description"
            type="primary"
            plain
            @click="copyCode"
          >
            {{ $t('m.submissionDetail.copyCode') }}
          </van-button>
        </div>
        <div class="code-scroll">
          <pre class="code-block"><code>{{ submission.code }}</code></pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/api'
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
  data () {
    return {
      submission: null,
      loading: true
    }
  },
  computed: {
    statTime () {
      const info = (this.submission && this.submission.statistic_info) || {}
      return info.time_cost || '-'
    },
    statMemory () {
      const info = (this.submission && this.submission.statistic_info) || {}
      return info.memory_cost || '-'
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
    async fetchData () {
      this.loading = true
      try {
        const res = await api.getSubmission(this.$route.params.id)
        this.submission = (res.data && res.data.data) || null
      } catch (e) {
        // interceptor handles error toast
      } finally {
        this.loading = false
      }
    },
    copyCode () {
      const text = (this.submission && this.submission.code) || ''
      if (!text) {
        Toast.fail(this.$t('m.submissionDetail.noCode'))
        return
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          Toast.success(this.$t('m.submissionDetail.codeCopied'))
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
        Toast.success(this.$t('m.submissionDetail.codeCopied'))
      } catch (e) {
        Toast.fail(this.$t('m.submissionDetail.copyFailed'))
      }
      document.body.removeChild(textarea)
    },
    goProblem () {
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
      return s ? this.$t('m.judgeStatus.' + s.key) : this.$t('m.judgeStatus.unknown')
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
