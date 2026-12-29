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
  bottom: 0;
  inset-inline: 0;
  height: var(--tab-height);
  background: white;
  border-top: 1px solid #e8edf5;
  box-shadow: 0 -3px 18px #18315d08;
  display: flex;
  justify-content: center;
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 100;
  a {
    flex: 1;
    max-width: 140px;
    color: #66738c;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    font-size: 12px;
    line-height: 16px;
    gap: 4px;
    padding-bottom: 8px;
    &.active { color: var(--brand); font-weight: 600; }
  }
  .assistant {
    display: grid;
    place-items: center;
    width: 47px;
    min-height: 47px;
    border-radius: 50%;
    box-shadow: 0 0 0 4px white, 0 2px 13px #2c5cef40;
    background: linear-gradient(145deg, #4d8aff, #2248e1);
    color: white;
    svg { width: 28px; }
  }
}
</style>
