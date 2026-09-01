<template>
  <div class="user-page">
    <van-nav-bar :title="$t('user.title')" />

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
            <div class="username">{{ usernameOf(user) }}</div>
            <div class="motto">{{ user.mood || user.motto || $t('user.lazyMotto') }}</div>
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
            <div class="username">{{ $t('user.notLoggedIn') }}</div>
            <van-button
              type="primary"
              color="#1e3a8a"
              size="small"
              round
              @click="goLogin"
            >{{ $t('common.login') }} / {{ $t('common.register') }}</van-button>
          </div>
        </template>
      </div>

      <van-row v-if="user" class="stats">
        <van-col span="6">
          <div class="stat-num">{{ submissionCount }}</div>
          <div class="stat-label">{{ $t('user.submissions') }}</div>
        </van-col>
        <van-col span="6">
          <div class="stat-num">{{ acceptedCount }}</div>
          <div class="stat-label">{{ $t('user.accepted') }}</div>
        </van-col>
        <van-col span="6">
          <div class="stat-num">{{ acRate }}%</div>
          <div class="stat-label">{{ $t('user.acRate') }}</div>
        </van-col>
        <van-col span="6">
          <div class="stat-num">{{ userRank || '-' }}</div>
          <div class="stat-label">{{ $t('user.rank') }}</div>
        </van-col>
      </van-row>

      <van-cell-group class="menu" :border="false">
        <van-cell
          :title="$t('user.mySubmissions')"
          icon="records"
          is-link
          @click="$router.push('/submissions')"
        />
        <van-cell
          :title="$t('user.rank')"
          icon="medal-o"
          is-link
          @click="$router.push('/ranking')"
        />
        <van-cell
          :title="$t('user.forum')"
          icon="chat-o"
          is-link
          @click="$router.push('/forum')"
        />
        <van-cell
          :title="$t('user.profile')"
          icon="chart-trending-o"
          is-link
          @click="onShowProfile"
        />
        <van-cell
          :title="$t('common.settings')"
          icon="setting-o"
          is-link
          @click="onSetting"
        />
        <van-cell
          v-if="user"
          :title="$t('common.logout')"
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
        <div class="popup-title">{{ $t('profile.title') }}</div>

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
          <div class="circle-label">{{ $t('user.acRate') }}</div>
        </div>

        <!-- 基础统计 -->
        <van-grid :column-num="3" :border="false" class="profile-grid">
          <van-grid-item>
            <div class="grid-block">
              <div class="grid-num">{{ submissionCount }}</div>
              <div class="grid-label">{{ $t('user.submissions') }}</div>
            </div>
          </van-grid-item>
          <van-grid-item>
            <div class="grid-block">
              <div class="grid-num">{{ acceptedCount }}</div>
              <div class="grid-label">{{ $t('user.accepted') }}</div>
            </div>
          </van-grid-item>
          <van-grid-item>
            <div class="grid-block">
              <div class="grid-num">{{ userRank || '-' }}</div>
              <div class="grid-label">{{ $t('user.rank') }}</div>
            </div>
          </van-grid-item>
        </van-grid>

        <!-- 知识点掌握（learning-stats tags） -->
        <div class="profile-section" v-if="tagStats.length">
          <div class="section-heading">{{ $t('profile.knowledgeMastery') }}</div>
          <div class="tag-list">
            <div class="tag-item" v-for="(t, i) in tagStats" :key="i">
              <div class="tag-head">
                <span class="tag-name">{{ t.tag_name }}</span>
                <span class="tag-acc">{{ t.accuracy }}%</span>
              </div>
              <van-progress
                :percentage="t.accuracy"
                color="#1e3a8a"
                track-color="#eef2ff"
                :show-pivot="false"
                stroke-width="6"
              />
            </div>
          </div>
        </div>

        <!-- 语言统计（learning-stats lang_stats） -->
        <div class="profile-section" v-if="langStats.length">
          <div class="section-heading">{{ $t('profile.langStats') }}</div>
          <div class="tag-list">
            <div class="tag-item" v-for="(l, i) in langStats" :key="i">
              <div class="tag-head">
                <span class="tag-name">{{ l.lang_name }}</span>
                <span class="tag-acc">{{ l.accuracy }}%</span>
              </div>
              <van-progress
                :percentage="l.accuracy"
                color="#07c160"
                track-color="#eef2ff"
                :show-pivot="false"
                stroke-width="6"
              />
            </div>
          </div>
        </div>

        <!-- 超越用户比例 -->
        <div class="beat-tip" v-if="beatPercent != null">
          {{ $t('profile.beatUsers', { percent: beatPercent }) }}
        </div>
        <van-empty v-if="!profileLoading && !tagStats.length && !langStats.length && beatPercent == null" :description="$t('user.noLearningData')" />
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
      userRank: null,
      profileLoading: false,
      profileStats: null,
      defaultAvatar: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="%23ebedf0"/><circle cx="32" cy="24" r="10" fill="%23c8c9cc"/><path d="M12 56c0-12 9-20 20-20s20 8 20 20" fill="%23c8c9cc"/></svg>'
    }
  },
  computed: {
    // 后端 UserProfile 字段为下划线风格：submission_number / accepted_number
    submissionCount () {
      const v = this.user && (this.user.submission_number != null ? this.user.submission_number : this.user.submissionNumber)
      return v || 0
    },
    acceptedCount () {
      const v = this.user && (this.user.accepted_number != null ? this.user.accepted_number : this.user.solved)
      return v || 0
    },
    acRate () {
      const sub = this.submissionCount
      if (!sub) return 0
      return Math.round((this.acceptedCount / sub) * 100)
    },
    tagStats () {
      const t = this.profileStats && this.profileStats.tags
      return Array.isArray(t) ? t : []
    },
    langStats () {
      const l = this.profileStats && this.profileStats.lang_stats
      return Array.isArray(l) ? l : []
    },
    beatPercent () {
      const b = this.profileStats && this.profileStats.beat_percent
      return (typeof b === 'number') ? b : null
    }
  },
  created () {
    this.loadUser()
  },
  methods: {
    avatarOf (u) {
      return (u && (u.avatar || u.avatarUrl)) || this.defaultAvatar
    },
    // profile 接口的 username 嵌套在 user 对象内
    usernameOf (u) {
      return (u && ((u.user && u.user.username) || u.username || u.nickname)) || this.$t('user.defaultName')
    },
    async loadUser () {
      try {
        const res = await api.getUserInfo()
        this.user = res.data.data
        this.$store.commit('SET_USER', res.data.data)
        this.loadRank()
      } catch (e) {
        this.user = null
      }
    },
    // 通过排行榜接口计算当前用户名次
    async loadRank () {
      if (this.userRank) return
      try {
        const username = this.usernameOf(this.user)
        if (!username) return
        const res = await api.getRanking({ offset: 0, limit: 250 })
        const payload = res && res.data && res.data.data
        const items = (payload && (payload.results || payload)) || []
        const idx = items.findIndex(it => (it.user && it.user.username) === username)
        if (idx >= 0) this.userRank = idx + 1
      } catch (e) {
        // 排名接口不可用时保留 '-'
      }
    },
    async onRefresh () {
      await this.loadUser()
      this.refreshing = false
      Toast(this.$t('common.refreshSuccess'))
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
    // learning-stats 接口返回：total_submissions / total_ac / accuracy / beat_percent / tags / lang_stats
    async loadLearningStats () {
      if (this.profileStats) return
      this.profileLoading = true
      try {
        const res = await api.getLearningStats()
        const d = (res && res.data && (res.data.data || res.data)) || null
        this.profileStats = (d && typeof d === 'object' && !Array.isArray(d)) ? d : null
      } catch (e) {
        this.profileStats = null
      } finally {
        this.profileLoading = false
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
      Toast.success(this.$t('user.logoutSuccess'))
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

.profile-section {
  margin-bottom: 18px;

  .section-heading {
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

.tag-list {
  display: flex;
  flex-direction: column;
  gap: 10px;

  .tag-item {
    .tag-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;

      .tag-name {
        font-size: 13px;
        color: #323233;
        font-weight: 500;
      }

      .tag-acc {
        font-size: 12px;
        color: #1e3a8a;
        font-weight: 600;
      }
    }
  }
}

.beat-tip {
  text-align: center;
  font-size: 13px;
  color: #969799;
  padding: 6px 0 2px;

  .beat-num {
    color: #1e3a8a;
    font-weight: 700;
    font-size: 15px;
  }
}
</style>
