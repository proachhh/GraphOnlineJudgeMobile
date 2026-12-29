<template>
  <div class="statement" :style="{ '--reading-size': fonts.statement + 'px' }">
    <div class="reading">
      <b>{{ $t('studio.statement') }}</b><font-control kind="statement" />
    </div>
    <template v-for="field in ['description', 'input_description', 'output_description', 'samples', 'hint']">
      <section v-if="field === 'samples' && problem.samples && problem.samples.length" :key="field">
        <article v-for="(s, i) in problem.samples" :key="i">
          <div v-for="part in ['input','output']" :key="part">
            <header>
              {{ $t(part === 'input' ? 'problemDetail.sampleInput' : 'problemDetail.sampleOutput') }} {{ i + 1 }}
              <button class="copy-sample" @click="copy(s[part])"><van-icon name="description" /> {{ $t('studio.copy') }}</button>
            </header>
            <pre>{{ s[part] }}</pre>
          </div>
        </article>
      </section>
      <section v-else-if="field !== 'samples' && problem[field]" :key="field">
        <h3 v-if="field !== 'description'">{{ $t('problemDetail.' + field.split('_')[0]) }}</h3>
        <div class="markdown-body" v-html="render(problem[field])" />
      </section>
    </template>
  </div>
</template>
<script>
import { renderMarkdown } from '@/utils/markdown'
import { fonts } from '@/utils/workspace'
import FontControl from './FontControl.vue'
export default {
  components: { FontControl },
  props: { problem: Object },
  data: () => ({ fonts }),
  methods: {
    render: renderMarkdown,
    async copy (text) {
      try {
        await navigator.clipboard.writeText(String(text ?? ''))
      } catch {
        const field = document.createElement('textarea')
        field.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'
        field.value = text ?? ''
        this.$el.appendChild(field)
        try {
          field.select()
          if (!document.execCommand('copy')) throw Error()
        } catch { return this.$toast(this.$t('studio.copyFail')) } finally { field.remove() }
      }
      this.$toast(this.$t('studio.copied'))
    }
  }
}
</script>
<style scoped lang="scss">
.statement { color: #172d50; text-align: left; min-width: 0; }
.reading, header { display: flex; align-items: center; justify-content: space-between; }
.reading { margin-bottom: 10px; font-size: 16px; }
section + section { margin-top: 18px; }
h3 { font-size: 15px; margin-bottom: 6px; }
.statement .markdown-body { font-size: var(--reading-size); line-height: 1.8; overflow-x: auto; color: #263851; }
.markdown-body ::v-deep {
  p, li, td, th, code { font-size: inherit !important; line-height: inherit !important; }
  h1, h2, h3, h4 { font-size: 1.1em; }
}
header { font-size: 14px; font-weight: 600; }
button.copy-sample { border: 0; color: var(--brand); background: transparent; padding: 10px 2px 10px 10px; font-size: 13px; }
article pre { overflow: auto; font: var(--reading-size)/1.48 var(--mono); padding: 10px 12px; border-radius: 10px; background: #f3f6fa; }
</style>
