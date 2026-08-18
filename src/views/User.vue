<template>
  <div class="user-page">
    <van-nav-bar title="我的" />

    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <div class="user-card">
        <template v-if="user">
          <van-image
            round
            width="64"
            height="64"
            :src="avatarOf(user)"
          />
          <div class="user-meta">
            <div class="username">{{ user.username || user.nickname || '用户' }}</div>
            <div class="motto">{{ user.motto || user.signature || '这个人很懒，什么都没留下' }}</div>
          </div>
        </template>
        <template v-else>
          <van-image
            round
            width="64"
            height="64"
            :src="defaultAvatar"
          />
          <div class="user-meta">
            <div class="username">未登录</div>
            <van-button
              type="primary"
              color="#1e3a8a"
              size="small"
              round
              @click="goLogin"
            >登录 / 注册</van-button>
          </div>
        </template>
      </div>

      <van-row v-if="user" class="stats">
        <van-col span="6">
          <div class="stat-num">{{ user.submissionNumber || 0 }}</div>
          <div class="stat-label">提交数</div>
        </van-col>
        <van-col span="6">
          <div class="stat-num">{{ user.solved || 0 }}</div>
          <div class="stat-label">通过数</div>
        </van-col>
        <van-col span="6">
          <div class="stat-num">{{ acRate }}%</div>
          <div class="stat-label">AC率</div>
        </van-col>
        <van-col span="6">
          <div class="stat-num">{{ user.rank || '-' }}</div>
          <div class="stat-label">排名</div>
        </van-col>
      </van-row>

      <van-cell-group class="menu" :border="false">
        <van-cell
          title="我的提交"
          icon="records"
          is-link
          @click="$router.push('/submissions')"
        />
        <van-cell
          title="排名"
          icon="medal-o"
          is-link
          @click="$router.push('/ranking')"
        />
        <van-cell
          title="论坛社区"
          icon="chat-o"
          is-link
          @click="$router.push('/forum')"
        />
        <van-cell
          title="学习画像"
          icon="chart-trending-o"
          is-link
          @click="onShowProfile"
        />
        <van-cell
          title="设置"
          icon="setting-o"
          is-link
          @click="onSetting"
        />
        <van-cell
          v-if="user"
          title="退出登录"
          icon="close"
          is-link
          @click="onLogout"
        />
      </van-cell-group>
    </van-pull-refresh>

    <!-- 学习画像弹层 -->
    <van-popup
      v-model="showProfile"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '85%' }"
    >
      <div class="profile-popup">
        <div class="popup-title">学习画像</div>

        <!-- AC率进度环 -->
        <div class="profile-circle">
          <van-circle
            v-model="circleRate"
            :rate="acRate"
            :speed="100"
            :text="acRate + '%'"
            color="#1e3a8a"
            layer-color="#ebedf0"
            size="120px"
          />
          <div class="circle-label">AC率</div>
        </div>

        <!-- 基础统计 -->
        <van-grid :column-num="3" :border="false" class="profile-grid">
          <van-grid-item>
            <div class="grid-block">
              <div class="grid-num">{{ user && user.submissionNumber || 0 }}</div>
              <div class="grid-label">提交数</div>
            </div>
          </van-grid-item>
          <van-grid-item>
            <div class="grid-block">
              <div class="grid-num">{{ user && user.solved || 0 }}</div>
              <div class="grid-label">通过数</div>
            </div>
          </van-grid-item>
          <van-grid-item>
            <div class="grid-block">
              <div class="grid-num">{{ user && user.rank || '-' }}</div>
              <div class="grid-label">排名</div>
            </div>
          </van-grid-item>
        </van-grid>

        <!-- 各难度完成情况 -->
        <div class="difficulty-section">
          <div class="difficulty-title">各难度完成情况</div>
          <van-grid :column-num="3" :border="false" class="difficulty-grid">
            <van-grid-item v-for="d in difficulties" :key="d.key">
              <div class="diff-block" :class="d.key">
                <div class="diff-label">{{ d.label }}</div>
                <div class="diff-solved">{{ d.solved }}<span class="diff-total">/{{ d.total || '-' }}</span></div>
                <div class="diff-desc">已通过</div>
              </div>
            </van-grid-item>
          </van-grid>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'

export default {
  name: 'User',
  data () {
    return {
      user: null,
      refreshing: false,
      showProfile: false,
      circleRate: 0,
      difficulties: [
        { key: 'easy', label: '简单', solved: 0, total: 0 },
        { key: 'medium', label: '中等', solved: 0, total: 0 },
        { key: 'hard', label: '困难', solved: 0, total: 0 }
      ],
      defaultAvatar: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="%23ebedf0"/><circle cx="32" cy="24" r="10" fill="%23c8c9cc"/><path d="M12 56c0-12 9-20 20-20s20 8 20 20" fill="%23c8c9cc"/></svg>'
    }
  },
  computed: {
    acRate () {
      const sub = this.user && this.user.submissionNumber
      const solved = this.user && this.user.solved
      if (!sub) return 0
      return Math.round(((solved || 0) / sub) * 100)
    }
  },
  created () {
    this.loadUser()
  },
  methods: {
    avatarOf (u) {
      return (u && (u.avatar || u.avatarUrl)) || this.defaultAvatar
    },
    async loadUser () {
      try {
        const res = await api.getUserInfo()
        this.user = res.data.data
        this.$store.commit('SET_USER', res.data.data)
      } catch (e) {
        this.user = null
      }
    },
    async onRefresh () {
      await this.loadUser()
      this.refreshing = false
      Toast('刷新成功')
    },
    goLogin () {
      this.$router.push('/login')
    },
    onSetting () {
      this.$router.push('/settings')
    },
    onShowProfile () {
      this.showProfile = true
      this.circleRate = 0
      this.loadLearningStats()
    },
    difficultyLabel (raw) {
      const map = {
        easy: '简单', Easy: '简单', '0': '简单', Low: '简单',
        medium: '中等', Medium: '中等', '1': '中等', Mid: '中等',
        hard: '困难', Hard: '困难', '2': '困难', High: '困难', High3: '困难'
      }
      return map[raw] || raw || '—'
    },
    async loadLearningStats () {
      try {
        const res = await api.getLearningStats()
        const data = (res && res.data && res.data.data) || {}
        let diffData = data.difficulty_stats || data.difficulties || data.difficulty || null
        let items = []
        if (Array.isArray(diffData)) {
          items = diffData.map(d => ({
            key: String((d.difficulty || d.level || d.name || '').toLowerCase()),
            label: this.difficultyLabel(d.difficulty || d.level || d.name),
            solved: d.solved || d.solved_count || d.solvedNumber || 0,
            total: d.total || d.total_count || 0
          }))
        } else if (diffData && typeof diffData === 'object') {
          items = Object.keys(diffData).map(k => {
            const v = diffData[k]
            return {
              key: String(k).toLowerCase(),
              label: this.difficultyLabel(k),
              solved: (v && (v.solved || v.solved_count)) || (typeof v === 'number' ? v : 0),
              total: (v && (v.total || v.total_count)) || 0
            }
          })
        }
        if (items.length) {
          this.difficulties = items
        }
      } catch (e) {
        // 接口不可用时保留默认占位数据
      }
    },
    async onLogout () {
      try {
        await api.logout()
      } catch (e) {
        // 忽略登出接口错误，继续清理本地状态
      }
      this.$store.commit('CLEAR_USER')
      this.user = null
      Toast.success('已退出登录')
      this.$router.replace('/login')
    }
  }
}
</script>

<style lang="scss" scoped>
.user-page {
  min-height: 100vh;
  background: #f7f8fa;
}

.user-card {
  display: flex;
  align-items: center;
  padding: 20px 16px;
  margin: 0;
  background: linear-gradient(135deg, #1e3a8a, #2563eb);

  .van-image {
    flex-shrink: 0;
    border: 2px solid rgba(255, 255, 255, 0.6);
  }

  .user-meta {
    margin-left: 14px;
    color: #fff;

    .username {
      font-size: 18px;
      font-weight: 600;
    }

    .motto {
      margin-top: 4px;
      font-size: 12px;
      opacity: 0.85;
      line-height: 1.4;
    }

    .van-button {
      margin-top: 6px;
    }
  }
}

.stats {
  background: #fff;
  padding: 16px 0;
  text-align: center;

  .stat-num {
    font-size: 18px;
    font-weight: 600;
    color: #1e3a8a;
  }

  .stat-label {
    margin-top: 4px;
    font-size: 12px;
    color: #969799;
  }
}

.menu {
  margin-top: 10px;

  ::v-deep .van-cell {
    padding: 14px 16px;
    font-size: 15px;
  }
}

.profile-popup {
  padding: 16px 16px 24px;

  .popup-title {
    font-size: 16px;
    font-weight: 600;
    text-align: center;
    margin-bottom: 16px;
  }
}

.profile-circle {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0 16px;

  .circle-label {
    margin-top: 8px;
    font-size: 13px;
    color: #969799;
  }
}

.profile-grid {
  margin-bottom: 16px;

  .grid-block {
    text-align: center;
  }

  .grid-num {
    font-size: 20px;
    font-weight: 700;
    color: #1e3a8a;
  }

  .grid-label {
    margin-top: 4px;
    font-size: 12px;
    color: #969799;
  }
}

.difficulty-section {
  .difficulty-title {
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
}

.difficulty-grid {
  .diff-block {
    text-align: center;
    padding: 10px 4px;
    border-radius: 8px;
    background: #f7f8fa;
  }

  .diff-label {
    font-size: 13px;
    color: #646566;
    margin-bottom: 6px;
  }

  .diff-solved {
    font-size: 20px;
    font-weight: 700;
    color: #1e3a8a;
  }

  .diff-total {
    font-size: 13px;
    font-weight: 400;
    color: #969799;
  }

  .diff-desc {
    margin-top: 2px;
    font-size: 11px;
    color: #969799;
  }

  .diff-block.easy .diff-solved {
    color: #07c160;
  }

  .diff-block.medium .diff-solved {
    color: #ff976a;
  }

  .diff-block.hard .diff-solved {
    color: #ee0a24;
  }
}
</style>
