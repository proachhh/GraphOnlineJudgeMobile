<template>
  <div class="font-control" role="group" :aria-label="$t('studio.' + kind)">
    <button :disabled="fonts[kind] <= 14" :aria-label="$t('studio.smaller')" @click="resize(kind, -1)">A−</button>
    <span>{{ fonts[kind] }}</span>
    <button :disabled="fonts[kind] >= 24" :aria-label="$t('studio.larger')" @click="resize(kind, 1)">A+</button>
  </div>
</template>
<script>
import { fonts, resize } from '@/utils/workspace'
export default {
  props: { kind: String },
  data: () => ({ fonts }),
  methods: { resize }
}
</script>
<style scoped>
.font-control { display: inline-flex; align-items: center; border-radius: 12px; background: #f2f5fa; font-size: 13px; color: #536582; }
.font-control button { background: transparent; border: 0; color: #19335f; font-size: 15px; font-weight: 600; width: 40px; height: 36px; }
.font-control span { font-variant-numeric: tabular-nums; }
.font-control button:disabled { opacity: .38; }
</style>
