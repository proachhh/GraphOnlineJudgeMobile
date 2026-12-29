<template>
  <router-link class="problem-row" :to="{name:'problem-detail',params:{id:problem._id},query}">
    <div>
      <h3 class="van-ellipsis">
        <van-icon v-if="problem.my_status === 0" name="checked" color="#07966e" aria-label="AC" />
        <van-icon v-else-if="problem.my_status === -1" name="clear" color="#c94c45" :aria-label="$t('study.wrong')" />
        {{ problem.title }}
      </h3>
      <p class="van-ellipsis">#{{ problem._id }} <span v-if="caption"> · {{ caption }}</span></p>
    </div>
    <span :class="['difficulty', problem.difficulty]">{{ difficulty }}</span>
    <van-icon name="arrow" />
  </router-link>
</template>

<script>
export default {
  name: 'ProblemRow',
  props: {
    problem: { type: Object, required: true },
    query: Object, caption: String
  },
  computed: {
    difficulty () {
      const levels = { Low: 'easy', Mid: 'medium', High: 'hard' }
      return this.$t('problems.' + (levels[this.problem.difficulty] || 'unclassified'))
    }
  }
}
</script>

<style lang="scss" scoped>
.problem-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 70px;
  padding: 10px 0;
  margin-inline: 15px;
  & + & { border-top: 1px solid #eef1f6; }
  div { flex: 1; min-width: 0; }
  h3 { font-size: 15px; line-height: 22px; font-weight: 600; }
  p { color: var(--secondary); margin-top: 4px; font-size: 12px; }
  .van-icon { color: #9dabc1; }
}
.difficulty {
  padding: 4px 9px;
  border-radius: 7px;
  font-size: 12px;
  &.Low { background: #e1f8f2; color: #007357; }
  &.Mid { background: #fff4dd; color: #985a00; }
  &.High { background: #ffebee; color: #bf3642; }
}
</style>
