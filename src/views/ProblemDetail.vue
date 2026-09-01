<template>
  <div class="problem-detail-page">
    <van-nav-bar
      left-arrow
      fixed
      placeholder
      :title="navTitle"
      @click-left="$router.back()"
    />

    <div v-if="loading" class="loading-wrap">
      <van-skeleton title :row="10" />
    </div>

    <template v-else-if="problem">
      <div class="info-bar card-shadow">
        <div class="info-item">
          <span class="label">{{ $t('m.problemDetail.id') }}</span>
          <span class="value">#{{ problem._id }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ $t('m.problemDetail.timeLimit') }}</span>
          <span class="value">{{ timeLimit }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ $t('m.problemDetail.memoryLimit') }}</span>
          <span class="value">{{ problem.memory_limit }}MB</span>
        </div>
        <div class="info-item">
          <span class="label">{{ $t('m.problemDetail.difficulty') }}</span>
          <van-tag :type="diffTagType(problem.difficulty)" size="medium">{{ diffLabel(problem.difficulty) }}</van-tag>
        </div>
      </div>

      <div class="content">
        <h1 class="problem-title">{{ problem.title }}</h1>

        <section class="section">
          <div class="section-title">{{ $t('m.problemDetail.description') }}</div>
          <div class="markdown-body" v-html="renderContent(problem.description)"></div>
        </section>

        <section class="section">
          <div class="section-title">{{ $t('m.problemDetail.input') }}</div>
          <div class="markdown-body" v-html="renderContent(problem.input_description)"></div>
        </section>

        <section class="section">
          <div class="section-title">{{ $t('m.problemDetail.output') }}</div>
          <div class="markdown-body" v-html="renderContent(problem.output_description)"></div>
        </section>

        <section class="section" v-if="problem.samples && problem.samples.length">
          <div class="section-title">{{ $t('m.problemDetail.samples') }}</div>
          <div v-for="(s, i) in problem.samples" :key="i" class="sample">
            <div class="sample-label">{{ $t('m.problemDetail.sampleInput') }}</div>
            <pre class="sample-pre">{{ s.input }}</pre>
            <div class="sample-label">{{ $t('m.problemDetail.sampleOutput') }}</div>
            <pre class="sample-pre">{{ s.output }}</pre>
          </div>
        </section>

        <section class="section" v-if="problem.hint">
          <div class="section-title">{{ $t('m.problemDetail.hint') }}</div>
          <div class="markdown-body" v-html="renderContent(problem.hint)"></div>
        </section>
      </div>
    </template>

    <van-empty v-else :description="$t('m.problemDetail.loadFailed')" />

    <div class="bottom-bar">
      <van-button type="primary" color="#1e3a8a" block round @click="openSubmit">
        {{ $t('m.problemDetail.submit') }}
      </van-button>
    </div>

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
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'ProblemDetail',
  data () {
    return {
      problemId: this.$route.params.id,
      loading: true,
      problem: null,
      showSubmit: false,
      showLangPicker: false,
      code: '',
      language: '',
      submitting: false
    }
  },
  computed: {
    navTitle () {
      return this.problem && this.problem._id ? '#' + this.problem._id : this.$t('m.problemDetail.navTitle')
    },
    languages () {
      return this.problem && this.problem.languages ? this.problem.languages.slice() : []
    },
    languageLabel () {
      return this.language || (this.languages[0] || this.$t('m.problemDetail.selectLanguage'))
    },
    timeLimit () {
      if (!this.problem) return ''
      const ms = this.problem.time_limit
      if (!ms && ms !== 0) return ''
      return ms >= 1000 ? (ms / 1000) + 's' : ms + 'ms'
    }
  },
  created () {
    this.fetchProblem()
  },
  methods: {
    async fetchProblem () {
      this.loading = true
      try {
        const res = await api.getProblem(this.problemId)
        this.problem = (res && res.data && res.data.data) || null
      } catch (e) {
        this.problem = null
      } finally {
        this.loading = false
      }
    },
    openSubmit () {
      if (!this.problem) return
      if (!this.language && this.languages.length) this.language = this.languages[0]
      this.code = ''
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
          problem_id: this.problem.id,
          language: this.language,
          code: this.code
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
    renderMarkdown,
    renderContent (text) {
      if (!text) return ''
      // 统一走 renderMarkdown：内部会先提取 $...$ / \\(...\\) / $$...$$ 数学公式渲染为 KaTeX，
      // 再按 HTML 或 Markdown 分支输出（含 <p> 等 HTML 标签的描述同样处理 LaTeX）
      return renderMarkdown(String(text))
    },
    diffLabel (d) {
      const map = {
        Low: this.$t('m.problems.easy'),
        Mid: this.$t('m.problems.medium'),
        High: this.$t('m.problems.hard')
      }
      return map[d] || this.$t('m.problems.unclassified')
    },
    diffTagType (d) {
      return { Low: 'success', Mid: 'warning', High: 'danger' }[d] || 'default'
    }
  }
}
</script>

<style lang="scss" scoped>
.problem-detail-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 80px;
}

.loading-wrap {
  padding: 12px;
}

.info-bar {
  display: flex;
  flex-wrap: wrap;
  background: #fff;
  margin: 8px;
  border-radius: 10px;
  padding: 12px 8px;

  .info-item {
    width: 50%;
    display: flex;
    align-items: center;
    padding: 4px 8px;

    .label {
      font-size: 12px;
      color: #969799;
      margin-right: 6px;
    }

    .value {
      font-size: 14px;
      color: #323233;
      font-weight: 500;
    }
  }
}

.content {
  padding: 0 12px;
}

.problem-title {
  font-size: 18px;
  font-weight: 700;
  color: #323233;
  line-height: 1.4;
  margin: 4px 0 12px;
}

.section {
  background: #fff;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 10px;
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

.sample {
  margin-bottom: 8px;

  .sample-label {
    font-size: 12px;
    color: #969799;
    margin: 8px 0 4px;
  }

  .sample-pre {
    background: #f6f8fa;
    border-radius: 6px;
    padding: 10px;
    font-size: 13px;
    color: #323233;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-all;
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

.submit-popup {
  padding: 16px;

  .popup-title {
    font-size: 16px;
    font-weight: 600;
    text-align: center;
    margin-bottom: 12px;
  }

  .code-field {
    margin-top: 8px;
    border: 1px solid #ebedf0;
    border-radius: 8px;
  }

  .popup-actions {
    margin-top: 14px;
  }
}
</style>
