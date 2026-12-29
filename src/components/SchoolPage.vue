<template>
  <main class="hub-page school">
    <van-skeleton v-if="loading" title :row="5" class="hub-info" />
    <van-empty v-else-if="failed" :description="$t('common.networkError')">
      <button class="hub-primary" @click="load">{{ $t('common.retry') }}</button>
    </van-empty>
    <van-empty v-else-if="!profile" :description="$t('hub.classLogin')">
      <router-link class="hub-primary" :to="{ name: 'login', query: { next: $route.fullPath } }">{{ $t('common.login') }}</router-link>
    </van-empty>
    <van-empty v-else-if="!profile.school_enabled" :description="$t('hub.disabled')" />
    <slot v-else />
    <router-link v-if="!loading && (failed || !profile || !profile.school_enabled)" class="hub-action" to="/">{{ $t('tabBar.home') }}</router-link>
  </main>
</template>
<script>
export default {
  name: 'SchoolPage',
  data () { return { loading: true, failed: false } },
  computed: {
    profile () { return this.$store.state.user }
  },
  created () { this.load() },
  methods: {
    async load () {
      this.loading = true
      const profile = await this.$store.dispatch('ensureProfile', true)
      if (this._isDestroyed) return
      this.failed = !this.$store.state.profileLoaded || this.profile !== profile
      this.loading = false
      if (!this.failed && profile && profile.school_enabled) this.$emit('ready', profile)
    }
  }
}
</script>
<style lang="scss">
.school {
  padding-bottom: calc(28px + env(safe-area-inset-bottom));
  overflow-wrap: anywhere;
  .hub-header { gap: 12px; }
  .hub-header h1 { font-size: 20px; }
  .hub-header a, .hub-header button { flex-shrink: 0; }
  .school-card {
    padding: 16px; margin-bottom: 12px;
    h2 { font-size: 19px; line-height: 1.45; }
    h3 { font-size: 16px; margin: 5px 0; line-height: 1.5; }
    p { font-size: 13px; color: var(--secondary); line-height: 1.65; margin: 4px 0; }
  }
  .school-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .school-row > :first-child { min-width: 0; }
  .school-row > :last-child { flex-shrink: 0; }
  .school-label { display: inline-block; color: var(--brand); font-size: 13px; font-weight: 600; }
  .school-status { padding: 4px 9px; color: #465b7b; background: #eef2fa; border-radius: 8px; font-size: 12px; }
  .school-status.running, .school-status.scored, .school-status.online { background: #ddf7ee; color: #06775b; }
  .school-status.published, .school-status.pending { color: #935500; background: #fff2db; }
  .school-actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 12px; }
  .school-actions .hub-action, .school-actions .hub-primary { padding: 10px 14px; border-radius: 10px; }
  .school-actions .hub-action { background: #eef4ff; }
  .school-actions .danger { color: #bb3546; background: #fff0f2; }
  .school-tabs { display: flex; gap: 8px; overflow-x: auto; margin: 16px 0; }
  .school-tabs button {
    flex-shrink: 0; background: #e7edf7; border-radius: 20px; padding: 10px 15px; color: #435575;
    &[aria-pressed=true] { background: var(--brand); color: white; }
  }
  .school-list { padding: 0 14px; }
  .school-list > * { padding: 14px 0; }
  .school-list > * + * { border-top: 1px solid #e9eef7; }
  .school-list small { display: block; color: var(--secondary); margin-top: 5px; }
  .school-stat { display: flex; padding: 14px 0 0; gap: 6px; }
  .school-stat > div { flex: 1; font-size: 12px; color: var(--secondary); }
  .school-stat b { display: block; font-size: 20px; color: #162e57; margin-bottom: 4px; }
  .van-search { border-radius: 14px; margin-bottom: 12px; }
  .van-nav-bar { margin: 0 -16px 14px; }
  button:disabled { opacity: .55; }
  .school-sheet { padding: 20px 16px calc(20px + env(safe-area-inset-bottom)); }
  .school-sheet h2 { font-size: 18px; padding: 0 32px 12px 0; }
  .school-sheet .hub-primary { width: 100%; justify-content: center; margin-top: 18px; }
}
</style>
