<template>
  <van-empty :description="$t('common.unavailable')">
    <van-button type="primary" round replace to="/">{{ $t('tabBar.home') }}</van-button>
  </van-empty>
</template>
