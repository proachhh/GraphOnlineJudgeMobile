<template>
  <div class="home page-container">
    <!-- Gradient header -->
    <div class="header">
      <div class="header-title">知识图谱OJ</div>
      <div class="header-subtitle">智能编程学习平台</div>
    </div>

    <!-- Announcement notice bar (at top) -->
    <van-notice-bar
      v-if="latestAnnouncement"
      class="notice"
      left-icon="volume-o"
      background="#ecf5ff"
      color="#1e3a8a"
      :text="latestAnnouncement"
    />

    <!-- Statistics cards -->
    <van-row :gutter="12" class="stats-row">
      <van-col span="8">
        <div class="stat-card card-shadow">
          <div class="stat-value">{{ loading ? '--' : stats.problems }}</div>
          <div class="stat-label">题目总数</div>
        </div>
      </van-col>
      <van-col span="8">
        <div class="stat-card card-shadow">
          <div class="stat-value">{{ loading ? '--' : stats.users }}</div>
          <div class="stat-label">用户总数</div>
        </div>
      </van-col>
      <van-col span="8">
        <div class="stat-card card-shadow">
          <div class="stat-value">{{ loading ? '--' : stats.submissions }}</div>
          <div class="stat-label">提交总数</div>
        </div>
      </van-col>
    </van-row>

    <!-- Quick entry -->
    <div class="section">
      <div class="section-title">快速入口</div>
      <div class="quick-card card-shadow">
        <van-grid :column-num="4" :border="false">
          <van-grid-item icon="notes-o" text="题库" @click="go('/problems')" />
          <van-grid-item icon="trophy-o" text="竞赛" @click="go('/contests')" />
          <van-grid-item icon="bar-chart-o" text="排名" @click="go('/ranking')" />
          <van-grid-item icon="chat-o" text="论坛" @click="go('/forum')" />
        </van-grid>
      </div>
    </div>

    <!-- Hot problems -->
    <div class="section">
      <div class="section-title">热门题目</div>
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
              <van-tag type="danger">热门</van-tag>
            </template>
            <template #footer>
              <van-button size="small" plain type="primary" @click="goProblem(p)">去练习</van-button>
            </template>
          </van-card>
        </div>
        <van-empty v-else description="暂无热门题目" />
      </van-skeleton>
    </div>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Home',
  data () {
    return {
      loading: true,
      websiteConf: null,
      announcements: [],
      hotProblems: []
    }
  },
  computed: {
    stats () {
      const c = this.websiteConf || {}
      return {
        problems: c.number_of_problems || c.problem_count || c.problems_count || 0,
        users: c.number_of_users || c.user_count || c.users_count || 0,
        submissions: c.number_of_submissions || c.submission_count || c.submissions_count || 0
      }
    },
    latestAnnouncement () {
      const a = this.announcements[0]
      return a ? a.title : ''
    }
  },
  mounted () {
    this.fetchData()
  },
  methods: {
    go (path) {
      this.$router.push(path)
    },
    goProblem (p) {
      this.$router.push(`/problem/${p._id}`)
    },
    problemTitle (p) {
      return p._id != null ? `${p._id}. ${p.title}` : p.title
    },
    acceptanceText (p) {
      const total = p.total_submit || 0
      const ac = p.total_accepted || 0
      if (!total) return '暂无提交数据'
      const rate = Math.round((ac / total) * 100)
      return `通过率 ${rate}% · 提交 ${total}`
    },
    async fetchData () {
      this.loading = true
      const [confRes, annRes, probRes] = await Promise.all([
        api.getWebsiteConf().catch(() => null),
        api.getAnnouncements({ offset: 0, limit: 5 }).catch(() => null),
        api.getProblemList({ offset: 0, limit: 3 }).catch(() => null)
      ])
      if (confRes && confRes.data) this.websiteConf = confRes.data.data
      if (annRes && annRes.data) {
        const d = annRes.data.data
        this.announcements = (d && (d.results || d)) || []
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

.header {
  height: 180px;
  padding: 44px 20px 20px;
  background: linear-gradient(180deg, #1e3a8a 0%, #2563eb 100%);
  border-radius: 0 0 24px 24px;
  color: #fff;
  display: flex;
  flex-direction: column;
  justify-content: center;

  .header-title {
    font-size: 26px;
    font-weight: 700;
    letter-spacing: 1px;
  }

  .header-subtitle {
    margin-top: 8px;
    font-size: 14px;
    opacity: 0.85;
  }
}

.notice {
  margin: 12px;
  border-radius: 8px;
}

.stats-row {
  padding: 0 12px;
}

.stat-card {
  background: #fff;
  border-radius: 12px;
  padding: 16px 8px;
  text-align: center;

  .stat-value {
    font-size: 22px;
    font-weight: 700;
    color: #1e3a8a;
    line-height: 1.2;
  }

  .stat-label {
    margin-top: 4px;
    font-size: 12px;
    color: #969799;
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

.quick-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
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
