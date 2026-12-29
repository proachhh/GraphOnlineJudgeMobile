<template>
  <div v-if="item" class="study-tools">
    <button :aria-pressed="String(item.favorite)" :disabled="saving" @click="mark('favorite')">
      <van-icon :name="item.favorite ? 'star' : 'star-o'" />{{ $t(item.favorite ? 'study.saved' : 'study.favorites') }}
    </button>
    <button v-if="item.wrong && item.my_status!==0" :disabled="saving" @click="mark('mastered')">{{ $t(item.mastered ? 'study.restore' : 'study.master') }}</button>
    <div v-if="position >= 0">
      <button :aria-label="$t('study.prev')" :disabled="position===0" @click="move(-1)"><van-icon name="arrow-left" /></button>
      {{ position+1 }}/{{ sequence.length }}
      <button :aria-label="$t('study.next')" :disabled="position===sequence.length-1" @click="move(1)"><van-icon name="arrow" /></button>
    </div>
  </div>
</template>
<script>
import api from '@/api'
import { catalog, selectItems, studyRoute, progress } from '@/utils/practice'
export default {
  props: { problem: Object },
  data: () => ({ item: null, owner: null, sequence: [], saving: false }),
  computed: { position () { return this.sequence.indexOf(this.item) } },
  async created () {
    try {
      const index = await catalog()
      if (this._isDestroyed) return
      this.owner = index.owner
      this.item = index.items.find(p => p.id === this.problem.id)
      if (!this.item) return
      const query = this.$route.query
      this.sequence = selectItems(index.items, query)
      progress(index.owner, { id: this.item.id, query })
    } catch { /* A catalog outage must not block programming. */ }
  },
  methods: {
    move (step) { this.$router.replace(studyRoute(this.sequence[this.position + step], this.$route.query)) },
    async mark (field) {
      if (!this.owner) return this.$router.push({ path:'/login', query: { next: this.$route.fullPath } })
      this.saving = true
      try {
        const response = await api.practiceMark(this.item.id, field, !this.item[field])
        Object.assign(this.item, response.data.data)
      } catch { /* interceptor */ } finally { this.saving = false }
    }
  }
}
</script>
<style scoped>
.study-tools, .study-tools div, button { display: flex; align-items: center; gap: 5px; }
.study-tools { flex-wrap: wrap; font-size: 13px; margin-bottom: 8px; }
.study-tools div { margin-left: auto; font-variant-numeric: tabular-nums; }
button { min-height: 38px; padding: 0 9px; background: white; color: #2051ba; border: 1px solid #dde6f4; border-radius: 11px; }
button[aria-pressed=true] { color: #995900; background: #fff6dd; }
button:disabled { opacity: .45; }
</style>
