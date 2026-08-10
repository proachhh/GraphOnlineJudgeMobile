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
      Toast('功能开发中')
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
</style>
