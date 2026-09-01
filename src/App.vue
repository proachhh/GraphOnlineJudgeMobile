<template>
  <div id="app">
    <transition :name="transitionName">
      <router-view :key="$route.fullPath" />
    </transition>

    <!-- 右上角头像入口（保留底部菜单"我的"） -->
    <div v-if="showTabbar" class="top-avatar" @click="goUser">
      <van-image round width="34" height="34" fit="cover" :src="avatar">
        <template #error>
          <div class="top-avatar__fallback">
            <van-icon name="user-o" size="18" />
          </div>
        </template>
      </van-image>
    </div>

    <nav class="tabbar-frosted" v-if="showTabbar">
      <router-link
        v-for="(tab, i) in tabs"
        :key="i"
        :to="tab.path"
        class="tab-item"
        :class="{ active: activeTab === i }"
        @click.native="onTabClick(i)"
      >
        <van-icon :name="tab.icon" />
        <span>{{ $t(tab.label) }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script>
export default {
  name: 'App',
  data () {
    return {
      activeTab: 0,
      transitionName: '',
      tabs: [
        { label: 'tabBar.home', icon: 'home-o', path: '/' },
        { label: 'tabBar.problems', icon: 'search', path: '/problems' },
        { label: 'tabBar.contests', icon: 'medal-o', path: '/contests' },
        { label: 'tabBar.ai', icon: 'chat-o', path: '/ai-chat' },
        { label: 'tabBar.forum', icon: 'comment-o', path: '/forum' },
        { label: 'tabBar.mine', icon: 'user-o', path: '/user' }
      ]
    }
  },
  computed: {
    showTabbar () {
      const hiddenRoutes = ['problem-detail', 'submission-detail', 'forum-detail', 'contest-detail', 'login', 'settings']
      return !hiddenRoutes.includes(this.$route.name)
    },
    avatar () {
      const u = this.$store.state.user
      return (u && (u.avatar || u.avatarUrl)) || this.defaultAvatar
    },
    defaultAvatar () {
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="0 0 68 68"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs><rect width="68" height="68" rx="34" fill="url(#g)"/><circle cx="34" cy="26" r="11" fill="rgba(255,255,255,.92)"/><path d="M12 60c0-13 10-22 22-22s22 9 22 22" fill="rgba(255,255,255,.92)"/></svg>'
      )
    }
  },
  watch: {
    $route (to, from) {
      if (to.meta && to.meta.tabIndex !== undefined) {
        this.activeTab = to.meta.tabIndex
      }
      if (from && to) {
        const dTo = (to.meta && to.meta.depth) || 0
        const dFrom = (from.meta && from.meta.depth) || 0
        if (dTo > dFrom) {
          this.transitionName = 'ios-push' // 进入详情
        } else if (dTo < dFrom) {
          this.transitionName = 'ios-pop' // 返回
        } else {
          this.transitionName = 'fade-switch' // 同级 tab 切换
        }
      }
    }
  },
  mounted () {
    this.syncTab()
    // 静默获取用户信息用于右上角头像
    this.$store.dispatch('fetchUserInfo')
  },
  methods: {
    syncTab () {
      if (this.$route.meta && this.$route.meta.tabIndex !== undefined) {
        this.activeTab = this.$route.meta.tabIndex
      }
    },
    onTabClick (index) {
      this.activeTab = index
    },
    goUser () {
      if (this.$route.path !== '/user') this.$router.push('/user')
    }
  }
}
</script>

<style lang="scss">
#app {
  font-family: -apple-system, BlinkMacSystemFont, 'HarmonyOS Sans SC', 'Segoe UI', Roboto,
    'Helvetica Neue', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  padding-bottom: 84px;
  min-height: 100vh;
  background: #f7f8fa;
}

/* ============ iOS / HarmonyOS 风格页面转场 ============ */
/* iOS 标准缓动曲线 */
$ios-ease: cubic-bezier(0.32, 0.72, 0, 1);

/* 进入详情：新页从右侧全屏推入，旧页向左视差退场并压暗 */
.ios-push-enter-active,
.ios-push-leave-active {
  transition: transform 0.42s $ios-ease, opacity 0.42s $ios-ease;
  will-change: transform, opacity;
}
/* 离场页脱离文档流，避免两页堆叠引起布局跳动 */
.ios-push-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 0;
}
.ios-push-enter-active {
  z-index: 1;
  position: relative;
}
.ios-push-enter {
  transform: translateX(100%);
}
.ios-push-leave-to {
  transform: translateX(-28%);
  opacity: 0.36;
}

/* 返回：旧页从左滑回，当前页从右侧滑出 */
.ios-pop-enter-active,
.ios-pop-leave-active {
  transition: transform 0.42s $ios-ease, opacity 0.42s $ios-ease;
  will-change: transform, opacity;
}
.ios-pop-leave-active {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 1;
  box-shadow: -8px 0 24px rgba(0, 0, 0, 0.14);
}
.ios-pop-enter-active {
  position: relative;
  z-index: 0;
}
.ios-pop-enter {
  transform: translateX(-28%);
  opacity: 0.36;
}
.ios-pop-leave-to {
  transform: translateX(100%);
}

/* 同级 tab 切换：柔和交叉淡入 + 轻微上浮，类 HarmonyOS 一镜到底 */
.fade-switch-enter-active {
  transition: opacity 0.28s ease, transform 0.34s cubic-bezier(0.22, 0.61, 0.36, 1);
  position: relative;
  z-index: 1;
}
.fade-switch-leave-active {
  transition: opacity 0.2s ease;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  z-index: 0;
  background: #f7f8fa;
}
.fade-switch-enter {
  opacity: 0;
  transform: translateY(14px) scale(0.995);
}
.fade-switch-leave-to {
  opacity: 0;
}

/* ============ 右上角头像（亚克力徽标） ============ */
.top-avatar {
  position: fixed;
  top: calc(10px + env(safe-area-inset-top));
  right: 12px;
  z-index: 1200;
  padding: 2px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
  backdrop-filter: blur(14px) saturate(1.6);
  -webkit-backdrop-filter: blur(14px) saturate(1.6);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 2px 10px rgba(30, 58, 138, 0.16);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);

  &:active {
    transform: scale(0.88);
  }

  .van-image {
    display: block;
  }

  &__fallback {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: linear-gradient(135deg, #1e3a8a, #3b82f6);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

/* ============ 悬浮亚克力 / 毛玻璃 tabbar ============ */
.tabbar-frosted {
  position: fixed;
  bottom: calc(12px + env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  width: calc(100% - 24px);
  max-width: 420px;
  display: flex;
  justify-content: space-around;
  align-items: center;
  height: 58px;
  /* 亚克力材质：更透明的毛玻璃（低不透明度 + 高背景模糊 + 高饱和度） */
  background: rgba(255, 255, 255, 0.32);
  backdrop-filter: blur(36px) saturate(1.8);
  -webkit-backdrop-filter: blur(36px) saturate(1.8);
  border-radius: 29px;
  box-shadow:
    0 8px 32px rgba(30, 58, 138, 0.14),
    0 2px 8px rgba(0, 0, 0, 0.05),
    inset 0 1px 1px rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.4);
  z-index: 999;
  padding: 0 6px;

  .tab-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-size: 10px;
    color: #7c7f86;
    text-decoration: none;
    transition: color 0.25s ease;
    padding: 4px 0;
    border-radius: 16px;

    .van-icon {
      font-size: 20px;
      margin-bottom: 2px;
      transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    &.active {
      color: #1e3a8a;
      font-weight: 600;

      .van-icon {
        color: #1e3a8a;
        transform: translateY(-2px) scale(1.12);
      }
    }

    &:active .van-icon {
      transform: scale(0.86);
    }
  }
}
</style>
