<template>
  <div class="run-panel" :style="{ '--case-size': fonts.code + 'px' }">
    <div class="case-toolbar">
      <div ref="tabs" class="cases">
        <button v-for="(item,i) in cases" :key="i" :aria-pressed="index === i" @click="index = i">
          {{ $t(item.sample ? 'studio.sample' : 'studio.custom') }} {{ i+1 }}
        </button>
      </div>
      <button :aria-label="$t('studio.add')" @click="add">＋</button>
      <button :disabled="current.sample || cases.length === 1" :aria-label="$t('studio.remove')" @click="remove">−</button>
    </div>
    <div class="case-heading">
      <label for="test-in">{{ $t('studio.input') }}</label>
      <button v-if="edited" class="reset" @click="edit(current.sample.input)">{{ $t('studio.reset') }}</button>
    </div>
    <textarea id="test-in" :key="index" :value="current.input" rows="4" spellcheck="false" autocapitalize="off"
              autocorrect="off" @input="edit($event.target.value)" />
    <div v-if="current.sample && !edited">
      <h4>{{ $t('studio.expected') }}</h4>
      <pre>{{ current.sample.output }}</pre>
    </div>
    <div ref="output" aria-live="polite">
      <h4>{{ $t('studio.output') }}
        <span v-if="match !== null" :class="match ? 'match' : 'different'">{{ $t(match ? 'studio.match' : 'studio.different') }}</span>
      </h4>
      <van-loading v-if="pending === current" size="19px" />
      <template v-else-if="current.result">
        <pre :class="{ failed: current.result.error }">{{ current.result.text }}</pre>
        <p v-if="current.result.cost">{{ current.result.cost }}</p>
      </template>
      <p v-else>{{ $t('studio.noResult') }}</p>
    </div>
  </div>
</template>
<script>
import api from '@/api'
import { fonts, testSource } from '@/utils/workspace'

function makeCase (sample = null) {
  return { sample, input: sample?.input || '', result: null }
}
export default {
  props: { problem: Object, code: String, language: String, disabled: Boolean },
  data () {
    const samples = this.problem.samples || []
    return { fonts, index: 0, cases: samples.length ? samples.map(makeCase) : [makeCase()], pending: null }
  },
  computed: {
    current () { return this.cases[this.index] },
    match () {
      const { sample, result } = this.current
      if (!sample || this.edited || !result || result.error || this.problem.spj) return null
      const normalize = s => String(s ?? '').replace(/\r\n/g, '\n').trimEnd()
      return normalize(sample.output) === normalize(result.output)
    },
    edited () { return this.current.sample && this.current.input !== this.current.sample.input }
  },
  watch: { code: 'invalidate', language: 'invalidate' },
  methods: {
    invalidate () { this.cases.forEach(item => { item.result = null }) },
    edit (text) {
      this.current.input = text
      this.current.result = null
    },
    add () {
      this.index = this.cases.push(makeCase()) - 1
      this.$nextTick(() => { this.$refs.tabs.scrollLeft = this.$refs.tabs.scrollWidth })
    },
    remove () {
      if (this.current.sample || this.cases.length === 1) return
      this.cases.splice(this.index, 1)
      this.index = Math.min(this.index, this.cases.length - 1)
    },
    async run () {
      if (this.pending || this.disabled) return
      const item = this.current
      const { input } = item
      const { language, code } = this
      const source = testSource(this.problem, language, code)
      if (!source || !language) {
        this.$toast(this.$t('problemDetail.emptyCode'))
        return
      }
      this.pending = item
      this.$emit('running', true)
      item.result = null
      let result
      try {
        const { data } = await api.selfTest({ code: source, language, input })
        const run = data.data
        // The sandbox compares with an empty output. -1 is not a verdict on the real problem.
        const error = ![-1, 0].includes(run.result)
        const status = { '-2': 'ce', 1: 'tle', 2: 'tle', 3: 'mle', 4: 're', 5: 'se' }[run.result]
        result = {
          error, output: run.output,
          text: error ? this.$t('judgeStatus.' + (status || 'unknown')) + '\n' + (run.output || '') : run.output || this.$t('studio.empty'),
          cost: run.time_cost + ' ms · ' + (run.memory_cost / 1048576).toFixed(2) + ' MB'
        }
      } catch (err) {
        const message = err?.data?.data || err?.response?.data?.data
        result = { error: true, text: typeof message === 'string' ? message : this.$t('studio.runFailed') }
      } finally {
        this.pending = null
        this.$emit('running', false)
      }
      if (!this._isDestroyed && this.cases.includes(item) && input === item.input && code === this.code && language === this.language) {
        item.result = result
        if (item === this.current) this.$nextTick(() => this.$refs.output?.scrollIntoView({ block: 'nearest' }))
      }
    }
  }
}
</script>
<style scoped lang="scss">
.run-panel { color: #142c50; }
.case-toolbar, .cases, .case-heading { display: flex; align-items: center; gap: 6px; }
.cases { overflow: auto; flex: 1; }
button { flex: none; border: 0; background: #f1f4fa; color: #35476b; padding: 0 10px; height: 38px; border-radius: 10px; font-size: 14px; }
button[aria-pressed=true] { color: white; background: var(--brand); }
button:disabled { opacity: .4; }
.case-heading, h4 { font-size: 14px; margin: 16px 0 7px; font-weight: 600; justify-content: space-between; }
.reset { height: 30px; font-size: 13px; color: var(--brand); }
textarea, pre { font: var(--case-size)/1.48 var(--mono); display: block; background: #f3f6fa; padding: 10px 12px; border: 1px solid #e5eaf2; border-radius: 10px; width: 100%; overflow: auto; color: inherit; white-space: pre; }
.match, .different { margin-left: 6px; font-size: 13px; color: #05785a; font-weight: 500; }
.different { color: #a4401c; }
pre.failed { color: #b62a33; white-space: pre-wrap; word-break: break-word; }
p { margin: 6px 0; color: #5b6c85; font-size: 13px; }
</style>
