<template>
  <div class="submission-detail-page">
    <van-nav-bar title="提交详情" left-arrow @click-left="onClickLeft" fixed placeholder />

    <div v-if="loading" class="loading-wrap">
      <van-loading size="36px" color="#1e3a8a">加载中...</van-loading>
    </div>

    <div v-else-if="submission" class="detail-content">
      <!-- Status alert section -->
      <div class="status-alert" :class="getStatusClass(submission.result)">
        <div class="status-alert__short">{{ getStatusShort(submission.result) }}</div>
        <div class="status-alert__name">{{ getStatusName(submission.result) }}</div>
      </div>

      <!-- Info table -->
      <van-cell-group title="提交信息" class="info-group">
        <van-cell title="题目" :value="problemLabel" is-link @click="goProblem" />
        <van-cell title="语言" :value="submission.language || '-'" />
        <van-cell title="时间" :value="statTime" />
        <van-cell title="内存" :value="statMemory" />
        <van-cell title="提交时间" :value="formatTime(submission.create_time)" />
      </van-cell-group>

      <!-- Code section -->
      <div class="code-section">
        <div class="code-header">
          <span class="code-header__title">源代码</span>
          <van-button
            size="mini"
            icon="description"
            type="primary"
            plain
            @click="copyCode"
          >
            复制代码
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

const JUDGE_STATUS = {
  '-2': { name: '编译错误', short: 'CE', cls: 'status-ce' },
  '-1': { name: '答案错误', short: 'WA', cls: 'status-wa' },
  '0': { name: '通过', short: 'AC', cls: 'status-ac' },
  '1': { name: '时间超限', short: 'TLE', cls: 'status-wa' },
  '2': { name: '时间超限', short: 'TLE', cls: 'status-wa' },
  '3': { name: '内存超限', short: 'MLE', cls: 'status-wa' },
  '4': { name: '运行错误', short: 'RE', cls: 'status-wa' },
  '5': { name: '系统错误', short: 'SE', cls: 'status-wa' },
  '6': { name: '等待中', short: '…', cls: 'status-pending' },
  '7': { name: '判题中', short: '…', cls: 'status-pending' },
  '8': { name: '部分通过', short: 'PA', cls: 'status-pa' }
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
        Toast.fail('暂无代码')
        return
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          Toast.success('代码已复制')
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
        Toast.success('代码已复制')
      } catch (e) {
        Toast.fail('复制失败')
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
      return s ? s.name : '未知'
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
