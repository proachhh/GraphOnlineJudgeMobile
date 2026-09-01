<template>
  <div class="home page-container">
    <!-- 顶部装饰渐变条（原大标题与统计卡已按需求删除） -->
    <div class="top-band"></div>

    <!-- Announcements -->
    <div class="section">
      <div class="section-title">{{ $t('home.announcements') }}</div>
      <van-skeleton :row="3" :loading="loading" class="block-skeleton">
        <div v-if="announcements.length" class="ann-list">
          <div
            v-for="a in announcements"
            :key="a.id"
            class="ann-card card-shadow"
            @click="openAnnouncement(a)"
          >
            <div class="ann-title">
              <van-icon name="volume-o" class="ann-icon" />
              <span class="ann-text">{{ a.title }}</span>
            </div>
            <!-- 摘要预览：提取纯文本 -->
            <div class="ann-preview" v-if="textPreview(a.content)">{{ textPreview(a.content) }}</div>
            <div class="ann-time">{{ formatTime(a.create_time) }}</div>
          </div>
        </div>
        <van-empty v-else :description="$t('home.noAnnouncement')" />
      </van-skeleton>
    </div>

    <!-- Knowledge points -->
    <div class="section">
      <div class="section-title">{{ $t('home.knowledgePoints') }}</div>
      <van-skeleton :row="3" :loading="loading" class="block-skeleton">
        <div v-if="knowledgeNodes.length" class="know-list">
          <div
            v-for="(k, i) in knowledgeNodes"
            :key="i"
            class="know-card card-shadow"
            @click="goKnowledge(k)"
          >
            <div class="know-header">
              <span class="know-name">{{ k.name }}</span>
              <van-tag plain type="primary">{{ $t('home.problemCount', { n: problemCountOf(k) }) }}</van-tag>
            </div>
            <div class="know-mastery">
              <span class="mastery-label">{{ $t('home.mastery') }}</span>
              <van-progress
                :percentage="masteryOf(k)"
                color="#1e3a8a"
                track-color="#eef2ff"
                :show-pivot="false"
                stroke-width="8"
              />
              <span class="mastery-value">{{ masteryOf(k) }}%</span>
            </div>
          </div>
        </div>
        <van-empty v-else :description="$t('home.noKnowledge')" />
      </van-skeleton>
    </div>

    <!-- Hot problems -->
    <div class="section">
      <div class="section-title">{{ $t('home.hotProblems') }}</div>
      <van-skeleton title :row="3" :loading="loading" class="hot-skeleton">
        <div v-if="hotProblems.length" class="hot-list">
          <van-card
            v-for="p in hotProblems"
            :key="p._id"
            class="hot-card"
            :title="problemTitle(p)"
            :desc="acceptanceText(p)"
          >
            <template #tags>
              <van-tag type="danger">{{ $t('home.hot') }}</van-tag>
            </template>
            <template #footer>
              <van-button size="small" plain type="primary" @click="goProblem(p)">{{ $t('home.goPractice') }}</van-button>
            </template>
          </van-card>
        </div>
        <van-empty v-else :description="$t('home.noHotProblems')" />
      </van-skeleton>
    </div>

    <!-- Announcement detail popup -->
    <van-popup
      v-model="showAnnDetail"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '80%' }"
    >
      <div class="ann-detail" v-if="currentAnn">
        <div class="ann-detail-title">{{ currentAnn.title }}</div>
        <div class="ann-detail-time">{{ formatTime(currentAnn.create_time) }}</div>
        <!-- 富文本渲染：图片 / 公式 / markdown 均支持 -->
        <div class="ann-detail-content markdown-body" v-html="renderedContent(currentAnn.content)"></div>
      </div>
    </van-popup>
  </div>
</template>

<script>
import api from '@/api'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'Home',
  data () {
    return {
      loading: true,
      announcements: [],
      knowledgeNodes: [],
      hotProblems: [],
      showAnnDetail: false,
      currentAnn: null
    }
  },
  mounted () {
    this.fetchData()
  },
  methods: {
    goProblem (p) {
      this.$router.push(`/problem/${p._id}`)
    },
    goKnowledge (k) {
      this.$router.push(`/knowledge/${encodeURIComponent(k.name)}`)
    },
    openAnnouncement (a) {
      this.currentAnn = a
      this.showAnnDetail = true
    },
    // 后端字段为 problemCount（驼峰）
    problemCountOf (k) {
      return k.problemCount != null ? k.problemCount : (k.problem_count || 0)
    },
    // 后端 mastery 为 0~1 的小数
    masteryOf (k) {
      let m = Number(k && k.mastery)
      if (isNaN(m)) m = 0
      if (m > 0 && m <= 1) m = m * 100
      return Math.max(0, Math.min(100, Math.round(m)))
    },
    // 提取摘要纯文本（去标签、去公式标记）
    textPreview (content) {
      if (!content) return ''
      const div = document.createElement('div')
      div.innerHTML = String(content)
      const text = (div.textContent || '').replace(/\s+/g, ' ').trim()
      return text.length > 60 ? text.slice(0, 60) + '…' : text
    },
    renderedContent (content) {
      if (!content) return ''
      const t = String(content)
      // 公告内容多为 HTML（含图片），交给 markdown.js 的 HTML 直通分支（含 KaTeX）
      if (/<[a-zA-Z][^>]*>/.test(t)) return renderMarkdown(t)
      return renderMarkdown(t)
    },
    formatTime (t) {
      if (!t) return ''
      const d = new Date(t)
      if (isNaN(d.getTime())) return String(t)
      const pad = n => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    },
    problemTitle (p) {
      return p._id != null ? `${p._id}. ${p.title}` : p.title
    },
    acceptanceText (p) {
      const total = p.total_submit || 0
      const ac = p.total_accepted || 0
      if (!total) return this.$t('home.noSubmissionData')
      const rate = Math.round((ac / total) * 100)
      return this.$t('home.acceptanceSummary', { rate, total })
    },
    async fetchData () {
      this.loading = true
      const [annRes, knowRes, probRes] = await Promise.all([
        api.getAnnouncements({ offset: 0, limit: 5 }).catch(() => null),
        api.getKnowledgeUniverse().catch(() => null),
        api.getProblemList({ offset: 0, limit: 3 }).catch(() => null)
      ])
      if (annRes && annRes.data) {
        const d = annRes.data.data
        this.announcements = (d && (d.results || d)) || []
      }
      if (knowRes && knowRes.data) {
        // 该端点返回裸结构 {nodes, edges, meta}（无 error/data 包装），做双层兼容
        const payload = knowRes.data.data || knowRes.data
        let nodes = (payload && payload.nodes) || []
        // 按题目数排序，展示主要知识点
        nodes = nodes
          .slice()
          .sort((a, b) => (this.problemCountOf(b) || 0) - (this.problemCountOf(a) || 0))
          .slice(0, 8)
        this.knowledgeNodes = nodes
      }
      if (probRes && probRes.data) {
        const d = probRes.data.data
        this.hotProblems = (d && (d.results || d)) || []
      }
      this.loading = false
    }
  }
}
</script>

<style lang="scss" scoped>
.home {
  padding-bottom: 60px;
}

/* 顶部渐变装饰条 */
.top-band {
  height: 64px;
  background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
  border-radius: 0 0 20px 20px;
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

/* Announcements */
.ann-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ann-card {
  background: #fff;
  border-radius: 12px;
  padding: 12px 14px;
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }

  .ann-title {
    display: flex;
    align-items: center;
    font-size: 14px;
    color: #323233;
    line-height: 1.4;

    .ann-icon {
      flex-shrink: 0;
      color: #2563eb;
      font-size: 16px;
      margin-right: 6px;
    }

    .ann-text {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }
  }

  .ann-preview {
    margin-top: 6px;
    font-size: 12px;
    color: #969799;
    line-height: 1.5;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .ann-time {
    margin-top: 6px;
    font-size: 12px;
    color: #c8c9cc;
  }
}

.ann-detail {
  padding: 20px 16px 24px;

  .ann-detail-title {
    font-size: 18px;
    font-weight: 700;
    color: #1e3a8a;
    line-height: 1.4;
  }

  .ann-detail-time {
    margin-top: 6px;
    font-size: 12px;
    color: #969799;
  }

  .ann-detail-content {
    margin-top: 14px;
    white-space: normal;

    ::v-deep img {
      max-width: 100%;
      border-radius: 8px;
      display: block;
      margin: 8px 0;
    }
  }
}

/* Knowledge points */
.know-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.know-card {
  background: #fff;
  border-radius: 12px;
  padding: 14px;
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }

  .know-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;

    .know-name {
      font-size: 15px;
      font-weight: 600;
      color: #1e3a8a;
    }
  }

  .know-mastery {
    display: flex;
    align-items: center;

    .mastery-label {
      flex-shrink: 0;
      font-size: 12px;
      color: #969799;
      margin-right: 8px;
    }

    .van-progress {
      flex: 1;
    }

    .mastery-value {
      flex-shrink: 0;
      margin-left: 8px;
      font-size: 12px;
      color: #1e3a8a;
      font-weight: 600;
      min-width: 34px;
      text-align: right;
    }
  }
}

.hot-skeleton {
  padding: 12px;
  background: #fff;
  border-radius: 12px;
}

.hot-list {
  .hot-card {
    border-radius: 12px;
    margin-bottom: 10px;

    &:last-child {
      margin-bottom: 0;
    }
  }
}
</style>
