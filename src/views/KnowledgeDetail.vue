<template>
  <div class="knowledge-detail page-container">
    <van-nav-bar
      left-arrow
      class="sticky-title"
      :title="topicName"
      @click-left="$router.back()"
    />

    <van-action-sheet v-model="showNeighbors" :title="$t('hub.neighbors')">
      <van-loading v-if="neighborsLoading" class="hub-info" />
      <van-empty v-else-if="!neighborGroups.length" :description="$t('home.noKnowledge')" />
      <van-cell-group v-for="group in neighborGroups" :title="$t('hub.' + group)" :key="group">
        <van-cell v-for="name in neighbors[group]" :key="name" :title="name" is-link
                  :to="{ name: 'knowledge-detail', params: { topic: name } }" />
      </van-cell-group>
    </van-action-sheet>

    <!-- Knowledge info card -->
    <div class="info-card card-shadow">
      <div class="info-name">{{ topicName }}</div>
      <div class="info-stats">
        <div class="info-stat">
          <div class="info-stat-value">{{ knowledge.problemCount != null ? knowledge.problemCount : (knowledge.problem_count || 0) }}</div>
          <div class="info-stat-label">{{ $t('knowledge.problemCountLabel') }}</div>
        </div>
        <div class="info-divider"></div>
        <div class="info-stat">
          <div class="info-stat-value">{{ masteryValue }}%</div>
          <div class="info-stat-label">{{ $t('home.mastery') }}</div>
        </div>
      </div>
      <div class="info-progress">
        <span class="progress-label">{{ $t('knowledge.masteryProgress') }}</span>
        <van-progress
          :percentage="masteryValue"
          color="#1e3a8a"
          track-color="#eef2ff"
          :show-pivot="false"
          stroke-width="8"
        />
      </div>
    </div>

    <!-- Learning space grid -->
    <div class="section">
      <div class="section-title">{{ $t('knowledge.learningSpace') }}</div>
      <div class="grid-card card-shadow">
        <van-grid :column-num="2" :border="false">
          <van-grid-item icon="aim" :text="$t('knowledge.diagnosis')" @click="goDiagnosis" />
          <van-grid-item icon="description" :text="$t('knowledge.lecture')" @click="onLecture" />
          <van-grid-item icon="edit" :text="$t('knowledge.practice')" @click="onPractice" />
          <van-grid-item icon="cluster" :text="$t('knowledge.mindmap')" @click="onMindMap" />
          <van-grid-item icon="cluster-o" :text="$t('hub.neighbors')" @click="openNeighbors" />
          <van-grid-item icon="chart-trending-o" :text="$t('knowledge.report')" @click="onReport" />
        </van-grid>
      </div>
    </div>

    <!-- Related problems -->
    <div class="section" v-if="showProblems">
      <div class="section-title">{{ $t('knowledge.relatedProblems') }}</div>
      <van-skeleton :row="4" :loading="problemsLoading" class="block-skeleton">
        <div v-if="problems.length" class="problem-list">
          <div
            v-for="p in problems"
            :key="p._id"
            class="problem-card card-shadow"
            @click="goProblem(p)"
          >
            <div class="problem-header">
              <span class="problem-id">#{{ p._id }}</span>
              <van-tag :type="diffTagType(p.difficulty)" size="medium">{{ diffLabel(p.difficulty) }}</van-tag>
            </div>
            <div class="problem-title">{{ p.title }}</div>
          </div>
        </div>
        <van-empty v-else :description="$t('knowledge.noProblems')" />
      </van-skeleton>
    </div>

    <!-- 入口诊断弹层（AI 生成选择题，与 PC 端学习舱一致） -->
    <van-popup
      v-model="showDiag"
      round
      closeable
      position="bottom"
      :style="{ height: '85%' }"
    >
      <div class="diag-popup">
        <div class="popup-title">{{ $t('knowledge.diagnosis') }}</div>

        <!-- 待开始 -->
        <div v-if="diagStage === 'idle'" class="diag-intro">
          <p>{{ $t('knowledge.diagIntro', { topic: topicName }) }}</p>
          <van-button
            type="primary"
            color="#1e3a8a"
            round
            block
            :loading="diagLoading"
            :loading-text="$t('knowledge.generating')"
            @click="startDiagnosis"
          >{{ $t('knowledge.startDiagnosis') }}</van-button>
        </div>

        <!-- 答题 -->
        <div v-else-if="diagStage === 'quiz' && currentQuiz" :key="'quiz-' + diagIndex" class="diag-quiz">
          <div class="quiz-counter">{{ $t('knowledge.quizProgress', { current: diagIndex + 1, total: diagQuestions.length }) }}</div>
          <div class="quiz-question">{{ currentQuiz.question }}</div>
          <van-radio-group v-model="diagSelection" @change="onQuizSelect">
            <van-radio
              v-for="(opt, i) in currentQuiz.options"
              :key="i"
              :name="i"
              class="quiz-option"
            >{{ String.fromCharCode(65 + i) }}. {{ opt }}</van-radio>
          </van-radio-group>
        </div>

        <!-- 单题结果 -->
        <div v-else-if="diagStage === 'answered' && currentQuiz" :key="'result-' + diagIndex" class="diag-quiz">
          <div class="quiz-counter">{{ $t('knowledge.quizProgress', { current: diagIndex + 1, total: diagQuestions.length }) }}</div>
          <div class="quiz-question">{{ currentQuiz.question }}</div>
          <div class="quiz-feedback" :class="quizIsCorrect ? 'correct' : 'wrong'">
            {{ quizIsCorrect ? $t('knowledge.correct') : $t('knowledge.wrong') }}
            <span v-if="!quizIsCorrect">{{ $t('knowledge.correctAnswer') }}：{{ String.fromCharCode(65 + currentQuiz.answer) }}</span>
          </div>
          <div class="quiz-explanation" v-if="currentQuiz.explanation">
            <span class="exp-label">{{ $t('knowledge.explanation') }}</span>
            <div class="exp-text markdown-body" v-html="renderMarkdown(currentQuiz.explanation)"></div>
          </div>
          <van-button
            v-if="diagIndex < diagQuestions.length - 1"
            type="primary"
            color="#1e3a8a"
            round
            block
            size="small"
            class="quiz-next"
            @click="nextQuiz"
          >{{ $t('knowledge.next') }}</van-button>
          <van-button
            v-else
            type="primary"
            color="#07c160"
            round
            block
            size="small"
            class="quiz-next"
            @click="finishDiagnosis"
          >{{ $t('knowledge.viewReport') }}</van-button>
        </div>

        <!-- 诊断报告 -->
        <div v-else-if="diagStage === 'done'" class="diag-report">
          <div class="report-summary">
            <div class="report-score">{{ diagCorrectCount }} / {{ diagQuestions.length }}</div>
            <div class="report-label">{{ diagMasteryLevel }}</div>
          </div>
          <div class="report-advice">{{ diagAdvice }}</div>
          <van-button
            type="primary"
            color="#1e3a8a"
            round
            block
            size="small"
            @click="restartDiagnosis"
          >{{ $t('knowledge.restart') }}</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 讲义弹层 -->
    <van-popup
      v-model="showLecture"
      round
      closeable
      position="bottom"
      :style="{ height: '85%' }"
    >
      <div class="lecture-popup">
        <div class="popup-title">{{ $t('knowledge.lecture') }}</div>
        <div v-if="lectureLoading" class="block-loading">
          <van-loading size="24px">{{ $t('common.loading') }}</van-loading>
        </div>
        <div v-else-if="lectureHtml" class="lecture-content markdown-body" v-html="lectureHtml"></div>
        <van-empty v-else :description="$t('knowledge.noLecture')" />
      </div>
    </van-popup>

    <!-- 思维导图弹层 -->
    <van-popup
      v-model="showMindmap"
      round
      closeable
      position="bottom"
      :style="{ height: '85%' }"
    >
      <div class="mindmap-popup">
        <div class="popup-title">{{ $t('knowledge.mindmap') }}</div>
        <van-button
          type="primary"
          color="#1e3a8a"
          round
          block
          size="small"
          :loading="mindmapLoading"
          :loading-text="$t('knowledge.generatingShort')"
          :disabled="mindmapLoaded"
          @click="genMindmap"
        >{{ mindmapLoaded ? $t('knowledge.generated') : $t('knowledge.generateMindmap') }}</van-button>
        <div v-if="mindmapNodes.length" class="mindmap-tree">
          <div
            v-for="(node, i) in mindmapNodes"
            :key="i"
            class="tree-node"
            :class="{ 'is-root': node.depth === 0 }"
            :style="{ marginLeft: node.depth * 20 + 'px' }"
          >
            <span class="node-bullet" :class="'depth-' + (node.depth % 3)"></span>
            <span class="node-label">{{ node.name }}</span>
          </div>
        </div>
        <van-empty v-else-if="!mindmapLoading" :description="$t('knowledge.mindmapHint')" />
      </div>
    </van-popup>

    <!-- Learning report popup -->
    <van-popup
      v-model="showReport"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '80%' }"
    >
      <div class="report-popup">
        <div class="popup-title">{{ $t('knowledge.report') }}</div>
        <div v-if="reportLoading" class="block-loading">
          <van-loading size="24px">{{ $t('common.loading') }}</van-loading>
        </div>
        <template v-else-if="reportRows.length">
          <div class="report-card card-shadow" v-for="(row, i) in reportRows" :key="i">
            <div class="report-row">
              <span class="report-label">{{ row.label }}</span>
              <span class="report-value">{{ row.value }}</span>
            </div>
          </div>
        </template>
        <van-empty v-else :description="$t('user.noLearningData')" />
      </div>
    </van-popup>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'KnowledgeDetail',
  data () {
    return {
      topicName: this.$route.params.topic,
      showNeighbors: false,
      neighbors: {},
      neighborsLoading: false,
      knowledge: {},
      showProblems: false,
      problems: [],
      problemsLoading: false,
      // 入口诊断
      showDiag: false,
      diagStage: 'idle',
      diagQuestions: [],
      diagIndex: 0,
      diagSelection: null,
      diagCorrectCount: 0,
      diagLoading: false,
      // 讲义
      showLecture: false,
      lectureHtml: '',
      lectureLoading: false,
      lectureNotFound: false,
      // 思维导图
      showMindmap: false,
      mindmapTree: null,
      mindmapLoading: false,
      mindmapLoaded: false,
      // 学习报告
      showReport: false,
      reportLoading: false,
      reportData: null
    }
  },
  computed: {
    neighborGroups () {
      return ['prerequisites', 'successors', 'related'].filter(key => this.neighbors[key] && this.neighbors[key].length)
    },
    masteryValue () {
      let m = Number(this.knowledge && this.knowledge.mastery)
      if (isNaN(m)) m = 0
      // 后端 mastery 为 0~1 小数，转百分比
      if (m > 0 && m <= 1) m = m * 100
      return Math.max(0, Math.min(100, Math.round(m)))
    },
    currentQuiz () {
      return this.diagQuestions[this.diagIndex]
    },
    quizIsCorrect () {
      return this.currentQuiz && this.diagSelection === this.currentQuiz.answer
    },
    diagMasteryLevel () {
      if (!this.diagQuestions.length) return ''
      const r = this.diagCorrectCount / this.diagQuestions.length
      if (r >= 0.75) return this.$t('knowledge.levelGood')
      if (r >= 0.5) return this.$t('knowledge.levelFair')
      return this.$t('knowledge.levelWeak')
    },
    diagAdvice () {
      const total = this.diagQuestions.length
      if (!total) return ''
      const wrong = this.diagQuestions.map((q, i) => ({ idx: i + 1, q })).filter(x => !x.q.userCorrect)
      const wrongNums = wrong.map(x => x.idx).join('、')
      const params = { total, wrong: wrongNums, correct: this.diagCorrectCount }
      if (wrong.length === 0) {
        return this.$t('knowledge.adviceAll', params)
      }
      const r = this.diagCorrectCount / total
      if (r >= 0.75) {
        return this.$t('knowledge.adviceGood', params)
      }
      if (r >= 0.5) {
        return this.$t('knowledge.adviceFair', params)
      }
      return this.$t('knowledge.adviceWeak', params)
    },
    mindmapNodes () {
      if (!this.mindmapTree) return []
      return this.flattenTree(this.mindmapTree)
    },
    reportRows () {
      const d = this.reportData
      if (!d || typeof d !== 'object') return []
      // 只展示标量字段（tags/lang_stats 为数组，不适合键值对展示）
      return Object.keys(d)
        .filter(k => d[k] !== null && d[k] !== undefined && typeof d[k] !== 'object')
        .map(k => ({ label: this.reportLabel(k), value: d[k] }))
    }
  },
  created () {
    this.fetchKnowledge()
    this.loadProblems()
  },
  methods: {
    renderMarkdown,
    diffLabel (d) {
      const map = {
        Low: this.$t('problems.easy'),
        Mid: this.$t('problems.medium'),
        High: this.$t('problems.hard')
      }
      return map[d] || this.$t('problems.unclassified')
    },
    diffTagType (d) {
      return { Low: 'success', Mid: 'warning', High: 'danger' }[d] || 'default'
    },
    goProblem (p) {
      this.$router.push('/problem/' + p._id)
    },
    // ============ 入口诊断（AI 生成选择题，与 PC 端学习舱一致） ============
    goDiagnosis () {
      this.showDiag = true
    },
    async startDiagnosis () {
      this.diagLoading = true
      this.diagQuestions = []
      this.diagIndex = 0
      this.diagCorrectCount = 0
      this.diagSelection = null
      const msg = `请为知识点「${this.topicName}」生成4道选择题，用于入门诊断。每题4个选项。严格用以下JSON格式返回（不要任何其他文字）：\n[{"question":"题干","options":["选项A","选项B","选项C","选项D"],"answer":0,"explanation":"解析"}]\nanswer是正确选项的索引(0-3)。`
      try {
        const res = await api.sendChat({ message: msg })
        const text = (res && res.data && res.data.answer) || ''
        const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
        const match = jsonStr.match(/\[[\s\S]*\]/)
        const questions = JSON.parse(match ? match[0] : jsonStr)
        if (!Array.isArray(questions) || !questions.length) throw new Error('empty')
        this.diagQuestions = questions
        this.diagStage = 'quiz'
      } catch (e) {
        Toast.fail(this.$t('knowledge.aiFormatError'))
      } finally {
        this.diagLoading = false
      }
    },
    onQuizSelect () {
      const correct = this.quizIsCorrect
      if (correct) this.diagCorrectCount++
      this.currentQuiz.userCorrect = correct
      this.diagStage = 'answered'
    },
    nextQuiz () {
      this.diagIndex++
      this.diagSelection = null
      this.diagStage = 'quiz'
    },
    finishDiagnosis () {
      this.diagStage = 'done'
    },
    restartDiagnosis () {
      this.diagStage = 'idle'
      this.diagQuestions = []
      this.diagIndex = 0
      this.diagCorrectCount = 0
      this.diagSelection = null
    },
    // ============ 讲义（系统讲义，与 PC 端学习舱一致） ============
    async onLecture () {
      this.showLecture = true
      if (this.lectureHtml || this.lectureNotFound) return
      this.lectureLoading = true
      try {
        const res = await api.getLessonPlanList({ keyword: this.topicName })
        const d = (res && res.data && res.data.data) || {}
        const results = d.results || (Array.isArray(d) ? d : [])
        const match = results.find(r => r.title === this.topicName) || results[0]
        if (match) {
          const res2 = await api.getLessonPlanDetail(match.id)
          let content = (((res2 && res2.data && res2.data.data) || {}).content) || ''
          if (content.startsWith('[MD]')) {
            content = content.substring(4).trim()
            content = renderMarkdown(content)
          } else if (content && !/<(?:[a-zA-Z!][^>]*)>/.test(content.substring(0, 500))) {
            content = renderMarkdown(content)
          }
          this.lectureHtml = content
        } else {
          this.lectureNotFound = true
        }
      } catch (e) {
        this.lectureNotFound = true
      } finally {
        this.lectureLoading = false
      }
    },
    // ============ 代码练习（按知识点关联题目，与 PC 端一致） ============
    onPractice () {
      this.showProblems = true
    },
    async loadProblems () {
      if (!this.topicName) return
      this.problemsLoading = true
      this.showProblems = true
      try {
        // topic-problems 接口通过 Neo4j BELONGS_TO 关系查关联题目
        const res = await api.getTopicProblems({ topic: this.topicName })
        const d = (res && res.data) || {}
        this.problems = d.problems || []
      } catch (e) {
        this.problems = []
      } finally {
        this.problemsLoading = false
      }
    },
    // ============ 思维导图（AI 生成） ============
    onMindMap () {
      this.showMindmap = true
    },
    async genMindmap () {
      this.mindmapLoading = true
      this.mindmapTree = null
      const msg = `请为知识点「${this.topicName}」生成思维导图，用以下JSON树格式返回（不要任何其他文字）：\n{"name":"知识点名称","children":[{"name":"核心概念1","children":[{"name":"细节1"},{"name":"细节2"}]},{"name":"核心概念2","children":[{"name":"子概念"}]}]}`
      try {
        const res = await api.sendChat({ message: msg })
        const text = (res && res.data && res.data.answer) || ''
        const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
        const match = jsonStr.match(/\{[\s\S]*\}/)
        this.mindmapTree = JSON.parse(match ? match[0] : jsonStr)
        this.mindmapLoaded = true
      } catch (e) {
        Toast.fail(this.$t('knowledge.aiFormatError'))
      } finally {
        this.mindmapLoading = false
      }
    },
    flattenTree (node, depth = 0, result = []) {
      if (!node) return result
      result.push({ name: String(node.name || node.title || this.$t('common.unknown')), depth })
      if (Array.isArray(node.children)) {
        node.children.forEach(child => this.flattenTree(child, depth + 1, result))
      }
      return result
    },
    async openNeighbors () {
      this.showNeighbors = true
      this.neighborsLoading = true
      try {
        const { data } = await api.getTopicNeighbors({ topic: this.topicName })
        this.neighbors = data
      } catch (_) { this.neighbors = {} } finally { this.neighborsLoading = false }
    },
    async onReport () {
      this.showReport = true
      if (this.reportData) return
      this.reportLoading = true
      try {
        const res = await api.getLearningStats()
        const d = (res && res.data && res.data.data) || res.data || null
        this.reportData = (d && typeof d === 'object' && !Array.isArray(d)) ? d : null
      } catch (e) {
        this.reportData = null
      } finally {
        this.reportLoading = false
      }
    },
    reportLabel (k) {
      const map = {
        total_submissions: this.$t('knowledge.reportTotalSubmissions'),
        total_ac: this.$t('knowledge.reportAccepted'),
        accepted_submissions: this.$t('knowledge.reportAccepted'),
        accuracy: this.$t('knowledge.reportAccuracy'),
        acceptance_rate: this.$t('knowledge.reportAcRate'),
        beat_percent: this.$t('knowledge.reportBeatPercent'),
        solved_problems: this.$t('knowledge.reportSolved'),
        total_problems: this.$t('knowledge.reportTotalProblems'),
        study_days: this.$t('knowledge.reportStudyDays'),
        mastery: this.$t('home.mastery'),
        ranking: this.$t('user.rank')
      }
      return map[k] || k
    },
    async fetchKnowledge () {
      try {
        const res = await api.getKnowledgeUniverse()
        // 裸结构 {nodes, edges}（无 error/data 包装），双层兼容
        const payload = (res && res.data && (res.data.data || res.data)) || {}
        const nodes = payload.nodes || []
        const node = nodes.find(n => n.name === this.topicName)
        this.knowledge = node || { name: this.topicName, problemCount: 0, mastery: 0 }
      } catch (e) {
        this.knowledge = { name: this.topicName, problemCount: 0, mastery: 0 }
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.knowledge-detail {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 60px;
}

.info-card {
  margin: 12px;
  background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
  border-radius: 12px;
  padding: 18px 16px;
  color: #fff;

  .info-name {
    font-size: 20px;
    font-weight: 700;
    line-height: 1.3;
    word-break: break-word;
  }

  .info-stats {
    display: flex;
    align-items: center;
    margin-top: 14px;

    .info-stat {
      flex: 1;
      text-align: center;

      .info-stat-value {
        font-size: 22px;
        font-weight: 700;
        line-height: 1.2;
      }

      .info-stat-label {
        margin-top: 4px;
        font-size: 12px;
        opacity: 0.85;
      }
    }

    .info-divider {
      width: 1px;
      height: 30px;
      background: rgba(255, 255, 255, 0.25);
    }
  }

  .info-progress {
    margin-top: 14px;

    .progress-label {
      display: block;
      font-size: 12px;
      opacity: 0.85;
      margin-bottom: 6px;
    }

    ::v-deep .van-progress {
      background: rgba(255, 255, 255, 0.25);
    }
  }
}

.section {
  margin: 18px 12px 0;
}

.section-title {
  position: relative;
  margin-bottom: 12px;
  padding-left: 10px;
  font-size: 16px;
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

.block-skeleton {
  display: block;
}

.block-loading {
  display: flex;
  justify-content: center;
  padding: 30px 0;
}

.grid-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;

  ::v-deep .van-grid-item__content {
    padding: 18px 8px;
  }

  ::v-deep .van-grid-item__icon {
    color: #1e3a8a;
    font-size: 28px;
  }

  ::v-deep .van-grid-item__text {
    margin-top: 8px;
    font-size: 13px;
    color: #323233;
  }
}

.problem-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.problem-card {
  background: #fff;
  border-radius: 12px;
  padding: 12px 14px;
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }

  .problem-header {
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

  .problem-title {
    font-size: 15px;
    color: #323233;
    line-height: 1.45;
  }
}

.popup-title {
  font-size: 18px;
  font-weight: 700;
  color: #1e3a8a;
  margin-bottom: 16px;
}

/* ============ 入口诊断 ============ */
.diag-popup {
  height: 100%;
  padding: 20px 16px 24px;
  overflow-y: auto;
}

.diag-intro {
  p {
    font-size: 14px;
    color: #646566;
    line-height: 1.6;
    margin-bottom: 20px;
  }
}

.diag-quiz {
  .quiz-counter {
    font-size: 12px;
    color: #969799;
    margin-bottom: 8px;
  }

  .quiz-question {
    font-size: 16px;
    font-weight: 600;
    color: #323233;
    line-height: 1.5;
    margin-bottom: 14px;
    word-break: break-word;
  }

  .quiz-option {
    padding: 12px 14px;
    margin-bottom: 8px;
    border: 1px solid #ebedf0;
    border-radius: 8px;
    font-size: 14px;
    color: #323233;
    line-height: 1.5;
    word-break: break-word;

    ::v-deep .van-radio__label {
      flex: 1;
      margin-left: 8px;
    }
  }

  .quiz-feedback {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 10px;

    &.correct {
      background: rgba(7, 193, 96, 0.08);
      color: #07c160;
    }

    &.wrong {
      background: rgba(238, 10, 36, 0.06);
      color: #ee0a24;
    }
  }

  .quiz-explanation {
    background: #f7f8fa;
    border-radius: 8px;
    padding: 12px 14px;
    margin-bottom: 12px;

    .exp-label {
      display: inline-block;
      font-size: 12px;
      font-weight: 600;
      color: #2563eb;
      margin-bottom: 6px;
    }

    .exp-text {
      font-size: 14px;
      color: #646566;
      line-height: 1.6;
      word-break: break-word;
    }
  }

  .quiz-next {
    margin-top: 4px;
  }
}

.diag-report {
  .report-summary {
    text-align: center;
    padding: 20px 0;

    .report-score {
      font-size: 34px;
      font-weight: 700;
      color: #1e3a8a;
    }

    .report-label {
      margin-top: 6px;
      font-size: 14px;
      color: #646566;
    }
  }

  .report-advice {
    background: #f7f8fa;
    border-radius: 10px;
    padding: 12px 14px;
    font-size: 14px;
    color: #646566;
    line-height: 1.7;
    margin-bottom: 16px;
    word-break: break-word;
  }
}

/* ============ 讲义 ============ */
.lecture-popup {
  height: 100%;
  padding: 20px 16px 24px;
  overflow-y: auto;
}

.lecture-content {
  font-size: 14px;
  line-height: 1.7;
  color: #323233;

  ::v-deep {
    h1, h2, h3, h4 {
      margin: 14px 0 8px;
      font-weight: 600;
      line-height: 1.4;
    }
    h1 { font-size: 18px; }
    h2 { font-size: 17px; }
    h3 { font-size: 16px; }
    h4 { font-size: 15px; }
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

/* ============ 思维导图 ============ */
.mindmap-popup {
  height: 100%;
  padding: 20px 16px 24px;
  overflow-y: auto;
}

.mindmap-tree {
  margin-top: 16px;
  padding: 4px 0;

  .tree-node {
    display: flex;
    align-items: flex-start;
    padding: 6px 0;
    font-size: 14px;
    line-height: 1.5;

    &.is-root .node-label {
      font-size: 15px;
      font-weight: 700;
      color: #1e3a8a;
    }

    .node-bullet {
      flex-shrink: 0;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin: 7px 8px 0 0;

      &.depth-0 { background: #1e3a8a; }
      &.depth-1 { background: #2563eb; }
      &.depth-2 { background: #07c160; }
    }

    .node-label {
      color: #323233;
      word-break: break-word;
    }
  }
}

/* ============ 学习报告 ============ */
.report-popup {
  padding: 20px 16px 24px;
  min-height: 200px;

  .block-loading {
    display: flex;
    justify-content: center;
    padding: 30px 0;
  }

  .report-card {
    background: #f7f8fa;
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 8px;

    &:last-child {
      margin-bottom: 0;
    }

    .report-row {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .report-label {
        font-size: 14px;
        color: #969799;
      }

      .report-value {
        font-size: 14px;
        font-weight: 600;
        color: #1e3a8a;
      }
    }
  }
}
</style>
