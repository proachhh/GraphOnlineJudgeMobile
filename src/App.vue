<template>
  <div id="app" :class="{ 'has-tabs': active != null }">
    <router-view :key="$route.fullPath" />
    <nav v-if="active != null" class="mobile-tabs" :aria-label="$t('hub.navigation')">
      <router-link v-for="(tab, i) in tabs" :key="tab.path" :to="tab.path" exact
                   :class="{ active: active === i }" :aria-current="active === i ? 'page' : null">
        <van-icon v-if="tab.icon" :name="tab.icon" size="23" />
        <span v-else class="assistant"><orbit-mark /></span>
        {{ $t('tabBar.' + tab.label) }}
      </router-link>
    </nav>
  </div>
</template>

<script>
import OrbitMark from '@/components/OrbitMark.vue'

export default {
  name: 'App',
  components: { OrbitMark },
  data () {
    return {
      tabs: [
        { label: 'home', icon: 'wap-home-o', path: '/' },
        { label: 'problems', icon: 'notes-o', path: '/problems' },
        { label: 'ai', path: '/ai-chat' },
        { label: 'classes', icon: 'friends-o', path: '/class' },
        { label: 'mine', icon: 'user-o', path: '/user' }
      ]
    }
  },
  computed: {
    active () { return this.$route.meta.tabIndex }
  }
}
</script>

<style scoped lang="scss">
.has-tabs { padding-bottom: var(--tab-height); }
.mobile-tabs {
  position: fixed;
  bottom: calc(10px + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  width: min(calc(100% - 28px), 540px);
  padding: 5px;
  border-radius: 26px;
  background-color: #fff;
  border: 1px solid rgba(255,255,255,.92);
  box-shadow: 0 6px 24px #152c5621, 0 1px 4px #13295212, inset 0 1px 1px white;
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    background-color: rgba(255,255,255,.81);
    -webkit-backdrop-filter: blur(22px) saturate(135%);
    backdrop-filter: blur(22px) saturate(135%);
  }
  display: flex;
  z-index: 100;
  a {
    flex: 1;
    min-width: 0;
    height: 53px;
    border-radius: 20px;
    color: #506079;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    font-size: clamp(10px, 3vw, 12px);
    white-space: nowrap;
    line-height: 15px;
    gap: 3px;
    &.active { background: #e6efff; color: #164ac7; font-weight: 600; }
  }
  .assistant { display: grid; place-items: center; width: 24px; height: 23px; }
  .assistant svg { width: 24px; }
}
</style>
