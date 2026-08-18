<template>
  <div class="knowledge-detail page-container">
    <van-nav-bar
      left-arrow
      fixed
      placeholder
      :title="topicName"
      @click-left="$router.back()"
    />

    <!-- Knowledge info card -->
    <div class="info-card card-shadow">
      <div class="info-name">{{ topicName }}</div>
      <div class="info-stats">
        <div class="info-stat">
          <div class="info-stat-value">{{ knowledge.problemCount != null ? knowledge.problemCount : (knowledge.problem_count || 0) }}</div>
          <div class="info-stat-label">题目数</div>
        </div>
        <div class="info-divider"></div>
        <div class="info-stat">
          <div class="info-stat-value">{{ masteryValue }}%</div>
          <div class="info-stat-label">掌握度</div>
        </div>
      </div>
      <div class="info-progress">
        <span class="progress-label">掌握度进度</span>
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
      <div class="section-title">学习空间</div>
      <div class="grid-card card-shadow">
        <van-grid :column-num="2" :border="false">
          <van-grid-item icon="aim" text="入口诊断" @click="goDiagnosis" />
          <van-grid-item icon="description" text="讲义" @click="onLecture" />
          <van-grid-item icon="edit" text="代码练习" @click="onPractice" />
          <van-grid-item icon="cluster" text="思维导图" @click="onMindMap" />
          <van-grid-item icon="chat-o" text="协作讨论" @click="goForum" />
          <van-grid-item icon="chart-trending-o" text="学习报告" @click="onReport" />
        </van-grid>
      </div>
    </div>

    <!-- Related problems -->
    <div class="section" v-if="showProblems">
      <div class="section-title">相关题目</div>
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
        <van-empty v-else description="暂无相关题目" />
      </van-skeleton>
    </div>

    <!-- Learning report popup -->
    <van-popup
      v-model="showReport"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '80%' }"
    >
      <div class="report-popup">
        <div class="popup-title">学习报告</div>
        <div v-if="reportLoading" class="report-loading">
          <van-loading size="24px">加载中...</van-loading>
        </div>
        <template v-else-if="reportRows.length">
          <div class="report-card card-shadow" v-for="(row, i) in reportRows" :key="i">
            <div class="report-row">
              <span class="report-label">{{ row.label }}</span>
              <span class="report-value">{{ row.value }}</span>
            </div>
          </div>
        </template>
        <van-empty v-else description="暂无学习数据" />
      </div>
    </van-popup>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'

export default {
  name: 'KnowledgeDetail',
  data () {
    return {
      topicName: '',
      knowledge: {},
      showProblems: false,
      problems: [],
      problemsLoading: false,
      showReport: false,
      reportLoading: false,
      reportData: null
    }
  },
  computed: {
    masteryValue () {
      let m = Number(this.knowledge && this.knowledge.mastery)
      if (isNaN(m)) m = 0
      // 后端 mastery 为 0~1 小数，转百分比
      if (m > 0 && m <= 1) m = m * 100
      return Math.max(0, Math.min(100, Math.round(m)))
    },
    reportRows () {
      const d = this.reportData
      if (!d || typeof d !== 'object') return []
      const keys = Object.keys(d).filter(k => d[k] !== null && d[k] !== undefined)
      return keys.map(k => ({ label: this.reportLabel(k), value: d[k] }))
    }
  },
  watch: {
    $route: {
      immediate: true,
      handler () {
        this.topicName = decodeURIComponent(this.$route.params.topic || '')
        this.fetchKnowledge()
      }
    }
  },
  methods: {
    diffLabel (d) {
      return { Low: '简单', Mid: '中等', High: '困难' }[d] || '未分类'
    },
    diffTagType (d) {
      return { Low: 'success', Mid: 'warning', High: 'danger' }[d] || 'default'
    },
    goProblem (p) {
      this.$router.push('/problem/' + p._id)
    },
    goDiagnosis () {
      const question = `请帮我诊断我在「${this.topicName}」知识点上的掌握情况，并给出针对性的学习建议。`
      try {
        sessionStorage.setItem('aiChatPresetQuestion', question)
      } catch (e) {
        // ignore storage errors
      }
      this.$router.push('/ai-chat')
    },
    onLecture () {
      Toast('暂无讲义')
    },
    onMindMap () {
      Toast('暂无思维导图')
    },
    goForum () {
      this.$router.push('/forum')
    },
    async onPractice () {
      this.showProblems = true
      if (this.problems.length) return
      this.problemsLoading = true
      try {
        const res = await api.getProblemList({ keyword: this.topicName, limit: 20 })
        const d = (res && res.data && res.data.data) || {}
        this.problems = d.results || (Array.isArray(d) ? d : [])
      } catch (e) {
        this.problems = []
      } finally {
        this.problemsLoading = false
      }
    },
    async onReport () {
      this.showReport = true
      if (this.reportData) return
      this.reportLoading = true
      try {
        const res = await api.getLearningStats()
        const d = (res && res.data && res.data.data) || null
        this.reportData = (d && typeof d === 'object' && !Array.isArray(d)) ? d : null
      } catch (e) {
        this.reportData = null
      } finally {
        this.reportLoading = false
      }
    },
    reportLabel (k) {
      const map = {
        total_submissions: '总提交数',
        accepted_submissions: '通过提交',
        acceptance_rate: '通过率',
        solved_problems: '已解决题目',
        total_problems: '题目总数',
        study_days: '学习天数',
        mastery: '掌握度',
        accuracy: '正确率',
        ranking: '排名'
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

.report-popup {
  padding: 20px 16px 24px;
  min-height: 200px;

  .popup-title {
    font-size: 18px;
    font-weight: 700;
    color: #1e3a8a;
    margin-bottom: 16px;
  }

  .report-loading {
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
