<template>
  <header class="hub-header">
    <h1>{{ $t('tabBar.problems') }}</h1>
    <div class="practice-switch">
      <router-link to="/problems" replace>{{ $t('problems.title') }}</router-link>
      <router-link to="/contests" replace>{{ $t('tabBar.contests') }}</router-link>
    </div>
  </header>
</template>
<style lang="scss" scoped>
.hub-header { padding-inline: 16px; background: white; }
.practice-switch {
  display: flex;
  padding: 3px;
  border-radius: 12px;
  background: #edf1f8;
  a { padding: 0 15px; line-height: 32px; color: #586784; }
  .router-link-active {
    border-radius: 9px;
    color: var(--brand);
    font-weight: 600;
    background: white;
    box-shadow: 0 1px 4px #17378215;
  }
}
</style>
