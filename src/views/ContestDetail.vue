<template>
  <div class="contest-detail-page">
    <van-nav-bar
      left-arrow
      fixed
      placeholder
      :title="$t('m.contestDetail.title')"
      @click-left="$router.back()"
    />

    <div v-if="loading" class="loading-wrap">
      <van-skeleton title :row="8" />
    </div>

    <template v-else-if="contest">
      <div class="info-card card-shadow">
        <div class="title-row">
          <div class="contest-title">{{ contest.title }}</div>
          <van-tag :type="statusType(contest.status)" size="medium">{{ statusLabel(contest.status) }}</van-tag>
        </div>
        <div class="info-row">
          <van-icon name="clock-o" />
          <span>{{ formatTime(contest.start_time) }} ~ {{ formatTime(contest.end_time) }}</span>
        </div>
        <div class="info-row">
          <van-icon name="medal-o" />
          <span>{{ ruleLabel(contest.rule_type) }}</span>
        </div>
        <div class="info-row">
          <van-icon name="user-o" />
          <span>{{ contestTypeLabel(contest.contest_type) }}</span>
        </div>
        <div class="info-row" v-if="contest.real_time_rank !== undefined">
          <van-icon name="eye-o" />
          <span>{{ contest.real_time_rank ? $t('m.contestDetail.realTimeRank') : $t('m.contestDetail.nonRealTimeRank') }}</span>
        </div>
      </div>

      <section class="section" v-if="contest.description">
        <div class="section-title">{{ $t('m.contestDetail.description') }}</div>
        <div class="markdown-body" v-html="renderContent(contest.description)"></div>
      </section>

      <section class="section">
        <div class="section-title">{{ $t('m.contestDetail.problemList') }}</div>
        <van-cell-group v-if="problems.length" inset>
          <van-cell
            v-for="(p, i) in problems"
            :key="p.id || i"
            :title="p.title"
            :label="'#' + p._id"
            is-link
            @click="openProblem(p)"
          />
        </van-cell-group>
        <van-empty v-else :description="$t('m.contestDetail.noProblems')" />
      </section>
    </template>

    <van-empty v-else :description="$t('m.contestDetail.loadFailed')" />

    <div class="bottom-bar">
      <van-button
        type="primary"
        color="#1e3a8a"
        block
        round
        icon="chart-trending-o"
        @click="openRanking"
      >
        {{ $t('m.contestDetail.viewRanking') }}
      </van-button>
    </div>

    <!-- 题目详情弹层 -->
    <van-popup
      v-model="showProblem"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '85%' }"
    >
      <div class="problem-popup" v-if="currentProblem">
        <div class="popup-title">{{ currentProblem.title }}</div>
        <div class="pp-id">#{{ currentProblem._id }}</div>

        <div class="pp-section" v-if="currentProblem.description">
          <div class="pp-section-title">{{ $t('m.problemDetail.description') }}</div>
          <div class="markdown-body" v-html="renderContent(currentProblem.description)"></div>
        </div>
        <div class="pp-section" v-if="currentProblem.input_description">
          <div class="pp-section-title">{{ $t('m.problemDetail.input') }}</div>
          <div class="markdown-body" v-html="renderContent(currentProblem.input_description)"></div>
        </div>
        <div class="pp-section" v-if="currentProblem.output_description">
          <div class="pp-section-title">{{ $t('m.problemDetail.output') }}</div>
          <div class="markdown-body" v-html="renderContent(currentProblem.output_description)"></div>
        </div>
        <div class="pp-section" v-if="currentProblem.samples && currentProblem.samples.length">
          <div class="pp-section-title">{{ $t('m.problemDetail.samples') }}</div>
          <div v-for="(s, i) in currentProblem.samples" :key="i">
            <div class="pp-label">{{ $t('m.problemDetail.sampleInput') }}</div>
            <pre class="pp-pre">{{ s.input }}</pre>
            <div class="pp-label">{{ $t('m.problemDetail.sampleOutput') }}</div>
            <pre class="pp-pre">{{ s.output }}</pre>
          </div>
        </div>

        <div class="pp-actions">
          <van-button type="primary" color="#1e3a8a" block round @click="goSubmit">{{ $t('m.problemDetail.submit') }}</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 提交代码弹层 -->
    <van-popup
      v-model="showSubmit"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '85%' }"
    >
      <div class="submit-popup">
        <div class="popup-title">{{ $t('m.problemDetail.submit') }}</div>
        <van-field
          :label="$t('m.problemDetail.language')"
          readonly
          is-link
          input-align="right"
          :value="languageLabel"
          @click="showLangPicker = true"
        />
        <van-field
          v-model="code"
          type="textarea"
          :placeholder="$t('m.problemDetail.codePlaceholder')"
          :autosize="{ maxHeight: 220, minHeight: 140 }"
          class="code-field"
        />
        <div class="popup-actions">
          <van-button
            type="primary"
            color="#1e3a8a"
            block
            round
            :loading="submitting"
            @click="submitCode"
          >
            {{ $t('m.common.submit') }}
          </van-button>
        </div>
      </div>
    </van-popup>

    <!-- 语言选择 -->
    <van-popup v-model="showLangPicker" position="bottom">
      <van-picker
        show-toolbar
        :columns="languages"
        @confirm="onLangConfirm"
        @cancel="showLangPicker = false"
      />
    </van-popup>

    <!-- 排名弹层 -->
    <van-popup
      v-model="showRanking"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '80%' }"
    >
      <div class="ranking-popup">
        <div class="popup-title">{{ $t('m.contestDetail.ranking') }}</div>
        <div v-if="rankingLoading" class="rank-loading">
          <van-loading size="24px">{{ $t('m.common.loading') }}</van-loading>
        </div>
        <div v-else-if="ranking.length">
          <div class="rank-header">
            <span class="rank-col">{{ $t('m.contestDetail.rankCol') }}</span>
            <span class="user-col">{{ $t('m.ranking.user') }}</span>
            <span class="score-col">{{ rankScoreLabel }}</span>
          </div>
          <div
            v-for="(r, i) in ranking"
            :key="i"
            class="rank-row"
          >
            <span class="rank-col">{{ i + 1 }}</span>
            <span class="user-col">{{ rankUserName(r) }}</span>
            <span class="score-col">{{ rankScore(r) }}</span>
          </div>
        </div>
        <van-empty v-else :description="$t('m.contestDetail.noRanking')" />
      </div>
    </van-popup>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'ContestDetail',
  data () {
    return {
      contestId: this.$route.params.id,
      loading: true,
      contest: null,
      problems: [],
      showProblem: false,
      currentProblem: null,
      showSubmit: false,
      showLangPicker: false,
      code: '',
      language: '',
      submitting: false,
      showRanking: false,
      rankingLoading: false,
      ranking: []
    }
  },
  computed: {
    languages () {
      return this.currentProblem && this.currentProblem.languages
        ? this.currentProblem.languages.slice()
        : []
    },
    languageLabel () {
      return this.language || (this.languages[0] || this.$t('m.problemDetail.selectLanguage'))
    },
    isACM () {
      return this.contest && this.contest.rule_type === 'ACM'
    },
    rankScoreLabel () {
      return this.isACM ? this.$t('m.contestDetail.acCount') : this.$t('m.contestDetail.totalScore')
    }
  },
  created () {
    this.fetchData()
  },
  methods: {
    async fetchData () {
      this.loading = true
      try {
        const [cRes, pRes] = await Promise.all([
          api.getContest(this.contestId),
          api.getContestProblems(this.contestId)
        ])
        this.contest = (cRes && cRes.data && cRes.data.data) || null
        const pp = pRes && pRes.data && pRes.data.data
        this.problems = Array.isArray(pp) ? pp : (pp && pp.results) || []
      } catch (e) {
        this.contest = null
        this.problems = []
      } finally {
        this.loading = false
      }
    },
    openProblem (p) {
      this.currentProblem = p
      this.showProblem = true
    },
    goSubmit () {
      if (!this.currentProblem) return
      this.language = this.languages[0] || ''
      this.code = ''
      this.showProblem = false
      this.showSubmit = true
    },
    onLangConfirm (value) {
      this.language = value
      this.showLangPicker = false
    },
    async submitCode () {
      if (!this.code.trim()) {
        Toast.fail(this.$t('m.problemDetail.emptyCode'))
        return
      }
      if (!this.language) {
        Toast.fail(this.$t('m.problemDetail.selectLangFirst'))
        return
      }
      this.submitting = true
      try {
        const res = await api.submitCode({
          problem_id: this.currentProblem.id,
          language: this.language,
          code: this.code,
          contest_id: this.contest.id
        })
        const sid = res && res.data && res.data.data && res.data.data.submission_id
        Toast.success(this.$t('m.problemDetail.submitSuccess'))
        this.showSubmit = false
        if (sid !== undefined && sid !== null) {
          this.$router.push('/submission/' + sid)
        }
      } catch (e) {
        // 错误提示由全局拦截器处理
      } finally {
        this.submitting = false
      }
    },
    async openRanking () {
      if (!this.contest) return
      this.showRanking = true
      this.ranking = []
      this.rankingLoading = true
      try {
        const res = await api.getRanking({ contest_id: this.contest.id })
        const payload = (res && res.data && res.data.data) || {}
        this.ranking = payload.results || (Array.isArray(payload) ? payload : []) || []
      } catch (e) {
        this.ranking = []
      } finally {
        this.rankingLoading = false
      }
    },
    rankUserName (r) {
      return (r.user && (r.user.username || r.user.nickname)) || this.$t('m.ranking.anonymous')
    },
    rankScore (r) {
      if (this.isACM) return (r.accepted_number || 0) + ' AC'
      return (r.total_score || 0) + ' ' + this.$t('m.contestDetail.points')
    },
    renderContent (text) {
      if (!text) return ''
      // 统一走共享渲染管道（marked + KaTeX 公式）
      return renderMarkdown(String(text))
    },
    formatTime (iso) {
      if (!iso) return ''
      const d = new Date(iso)
      if (isNaN(d.getTime())) return iso
      const pad = n => String(n).padStart(2, '0')
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
    },
    statusLabel (s) {
      // 与后端枚举一致：0=未开始(即将开始) 1=进行中 -1=已结束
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
    },
    contestTypeLabel (t) {
      if (t === 'Public') return this.$t('m.contestDetail.public')
      if (t === 'Password Protected') return this.$t('m.contestDetail.passwordProtected')
      return t || '—'
    }
  }
}
</script>

<style lang="scss" scoped>
.contest-detail-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 80px;
}

.loading-wrap {
  padding: 12px;
}

.info-card {
  background: #fff;
  margin: 8px;
  border-radius: 10px;
  padding: 14px;

  .title-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 10px;

    .contest-title {
      flex: 1;
      font-size: 17px;
      font-weight: 700;
      color: #323233;
      line-height: 1.4;
      margin-right: 8px;
    }
  }

  .info-row {
    display: flex;
    align-items: center;
    font-size: 13px;
    color: #646566;
    line-height: 1.8;

    .van-icon {
      margin-right: 6px;
      font-size: 14px;
      color: #969799;
    }
  }
}

.section {
  background: #fff;
  border-radius: 10px;
  padding: 12px 14px;
  margin: 0 8px 10px;
}

.section-title {
  position: relative;
  margin-bottom: 10px;
  padding-left: 10px;
  font-size: 15px;
  font-weight: 600;
  color: #323233;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: 14px;
    border-radius: 2px;
    background: #2563eb;
  }
}

.markdown-body {
  font-size: 14px;
  line-height: 1.6;
  color: #323233;
  word-break: break-word;

  ::v-deep {
    h1, h2, h3, h4, h5, h6 {
      margin: 12px 0 6px;
      font-weight: 600;
      line-height: 1.4;
    }
    h1 { font-size: 18px; }
    h2 { font-size: 17px; }
    h3 { font-size: 16px; }
    h4 { font-size: 15px; }
    h5, h6 { font-size: 14px; }
    p { margin: 6px 0; }
    pre {
      background: #f6f8fa;
      padding: 10px;
      border-radius: 6px;
      overflow-x: auto;
      margin: 8px 0;
    }
    code {
      font-family: Menlo, Consolas, monospace;
      font-size: 13px;
    }
    pre code {
      background: transparent;
      padding: 0;
    }
    p code, li code {
      background: #f0f1f3;
      padding: 2px 4px;
      border-radius: 4px;
    }
    li { margin: 4px 0; }
    strong { font-weight: 600; }
    img { max-width: 100%; }
  }
}

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 8px 12px;
  background: #fff;
  box-shadow: 0 -1px 6px rgba(0, 0, 0, 0.06);
  padding-bottom: calc(8px + constant(safe-area-inset-bottom));
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
  z-index: 10;
}

.popup-title {
  font-size: 16px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 12px;
}

.problem-popup {
  padding: 16px;

  .pp-id {
    text-align: center;
    font-size: 13px;
    color: #1e3a8a;
    margin-top: -8px;
    margin-bottom: 8px;
  }

  .pp-section {
    margin-bottom: 12px;
  }

  .pp-section-title {
    font-size: 14px;
    font-weight: 600;
    color: #323233;
    margin: 8px 0 6px;
  }

  .pp-label {
    font-size: 12px;
    color: #969799;
    margin: 8px 0 4px;
  }

  .pp-pre {
    background: #f6f8fa;
    border-radius: 6px;
    padding: 10px;
    font-size: 13px;
    color: #323233;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-all;
  }

  .pp-actions {
    margin-top: 14px;
  }
}

.submit-popup {
  padding: 16px;

  .code-field {
    margin-top: 8px;
    border: 1px solid #ebedf0;
    border-radius: 8px;
  }

  .popup-actions {
    margin-top: 14px;
  }
}

.ranking-popup {
  padding: 16px;
  min-height: 200px;

  .rank-loading {
    padding: 30px 0;
    text-align: center;
  }

  .rank-header,
  .rank-row {
    display: flex;
    align-items: center;
    padding: 10px 4px;
  }

  .rank-header {
    font-size: 12px;
    color: #969799;
    border-bottom: 1px solid #ebedf0;
  }

  .rank-row {
    font-size: 14px;
    color: #323233;
    border-bottom: 1px solid #f2f3f5;
  }

  .rank-col {
    width: 50px;
    text-align: center;
    flex-shrink: 0;
  }

  .user-col {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .score-col {
    width: 80px;
    text-align: right;
    flex-shrink: 0;
    font-weight: 600;
    color: #1e3a8a;
  }
}
</style>
