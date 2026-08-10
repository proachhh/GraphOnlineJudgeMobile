<template>
  <div id="app">
    <transition :name="transitionName">
      <router-view />
    </transition>
    <van-tabbar v-model="activeTab" @change="onTabChange" v-if="showTabbar" active-color="#1e3a8a">
      <van-tabbar-item icon="home-o">首页</van-tabbar-item>
      <van-tabbar-item icon="search">题目</van-tabbar-item>
      <van-tabbar-item icon="trophy-o">竞赛</van-tabbar-item>
      <van-tabbar-item icon="chat-o">AI</van-tabbar-item>
      <van-tabbar-item icon="user-o">我的</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script>
export default {
  name: 'App',
  data () {
    return {
      activeTab: 0,
      transitionName: ''
    }
  },
  computed: {
    showTabbar () {
      const hiddenRoutes = ['problem-detail', 'submission-detail', 'ai-chat', 'forum-detail', 'contest-detail']
      return !hiddenRoutes.includes(this.$route.name)
    }
  },
  watch: {
    $route (to, from) {
      if (to.meta && to.meta.tabIndex !== undefined) {
        this.activeTab = to.meta.tabIndex
      }
      if (from && to) {
        if (to.meta.depth > from.meta.depth) {
          this.transitionName = 'slide-left'
        } else if (to.meta.depth < from.meta.depth) {
          this.transitionName = 'slide-right'
        } else {
          this.transitionName = ''
        }
      }
    }
  },
  methods: {
    onTabChange (index) {
      const routes = ['/', '/problems', '/contests', '/ai-chat', '/user']
      if (this.$route.path !== routes[index]) {
        this.$router.push(routes[index])
      }
    }
  }
}
</script>

<style lang="scss">
#app {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  padding-bottom: 50px;
  min-height: 100vh;
  background: #f7f8fa;
}

.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition: transform 0.3s ease;
}
.slide-left-enter { transform: translateX(100%); }
.slide-left-leave-to { transform: translateX(-30%); }
.slide-right-enter { transform: translateX(-30%); }
.slide-right-leave-to { transform: translateX(100%); }
</style>
