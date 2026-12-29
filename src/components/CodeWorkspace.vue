<template>
  <div class="studio" :class="{ timed: !!clock }" role="dialog" aria-modal="true" :aria-label="problem.title"
       @keydown.esc="close" :style="viewport">
    <header class="studio-header">
      <button class="leave" :aria-label="$t('common.back')" @click="close"><van-icon name="arrow-left" size="19" /></button>
      <b class="van-ellipsis">{{ problem.title }}</b>
      <small v-if="clock">{{ clock }}</small>
      <button class="send" :disabled="busy || limit || !canSubmit" @click="$emit('submit')">
        <van-loading v-if="busy" color="white" size="16px" /><template v-else>{{ actionLabel || $t('common.submit') }}</template>
      </button>
    </header>
    <div class="modes">
      <button v-for="key in ['statement','code','test']" :key="key" :aria-pressed="tab === key"
              @click="tab = key">{{ $t('studio.' + key) }}</button>
    </div>
    <div v-if="notice" class="notice" role="status">{{ notice }}</div>
    <div v-show="tab === 'statement'" class="scroll">
      <problem-statement v-if="hasRead" :problem="problem" />
    </div>
    <div v-show="tab === 'code'" class="edit">
      <div class="tools">
        <select :aria-label="$t('problemDetail.language')" :value="language" :disabled="busy" @change="select">
          <option v-for="item in problem.languages" :key="item" :value="item">{{ item }}</option>
        </select>
        <font-control kind="code" />
        <button class="try" :disabled="busy || running" @click="run"><van-icon name="play" /> {{ $t('studio.execute') }}</button>
      </div>
      <fieldset v-if="fill" class="scroll" :disabled="busy">
        <homework-input :q="problem" :language="language" :value="value" @input="input" />
      </fieldset>
      <source-editor v-else :key="language" :parts="parts" :value="value" :language="language"
                     :disabled="busy" @input="input" />
    </div>
    <div v-show="tab === 'test'" class="scroll">
      <run-cases ref="cases" :problem="problem" :code="value" :language="language" :disabled="busy" @running="running = $event" />
    </div>
    <div v-show="tab === 'test'" class="run-actions">
      <button @click="tab = 'code'">{{ language }} · {{ $t('studio.code') }}</button>
      <button class="run" :disabled="busy || running" @click="run">
        <van-loading v-if="running" color="white" size="16px" />
        {{ $t('studio.run') }}
      </button>
    </div>
  </div>
</template>
<script>
import ProblemStatement from './ProblemStatement.vue'
import FontControl from './FontControl.vue'
import HomeworkInput from './HomeworkInput.vue'
import RunCases from './RunCases.vue'
import { blanks } from '@/utils/workspace'

export default {
  components: { ProblemStatement, FontControl, HomeworkInput, RunCases, SourceEditor: () => import('./SourceEditor.vue') },
  props: {
    problem: Object, value: String, language: String, busy: Boolean,
    limit: Boolean, actionLabel: String, notice: String, clock: String
  },
  data: () => ({ tab: 'code', hasRead: false, running: false, viewport: {} }),
  computed: {
    parts () { return this.problem.template_parts?.[this.language] || {} },
    fill () { return this.problem.problem_type === 'fill_blank' },
    canSubmit () { return this.language && (this.fill ? blanks(this.value).some(Boolean) : this.value.trim()) }
  },
  watch: {
    tab (tab) { if (tab === 'statement') this.hasRead = true }
  },
  mounted () {
    this.previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    this.fit()
    window.visualViewport?.addEventListener('resize', this.fit)
    window.visualViewport?.addEventListener('scroll', this.fit)
  },
  beforeDestroy () {
    document.documentElement.style.overflow = this.previousOverflow
    window.visualViewport?.removeEventListener('resize', this.fit)
    window.visualViewport?.removeEventListener('scroll', this.fit)
  },
  methods: {
    run () {
      this.tab = 'test'
      this.$nextTick(() => this.$refs.cases?.run())
    },
    fit () {
      const vp = window.visualViewport
      if (vp) this.viewport = { height: vp.height + 'px', top: vp.offsetTop + 'px' }
    },
    input (text) { if (!this.busy) this.$emit('input', text) },
    select (event) {
      const next = event.target.value
      event.target.value = this.language
      this.$emit('language', next)
    },
    close () { if (!this.busy) this.$emit('close') }
  }
}
</script>
<style scoped lang="scss">
.studio {
  position: fixed; inset: 0 0 auto; z-index: 1500; height: 100vh; height: 100dvh;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  background: #fff; color: #132749; text-align: left; display: flex; flex-direction: column;
  font-size: 14px; line-height: 1.45; overflow: hidden; overscroll-behavior: none;
}
.studio-header, .tools, .modes, .run-actions { display: flex; align-items: center; flex: none; gap: 8px; }
.studio-header { height: 52px; padding: 0 14px 0 4px; }
.studio-header b { flex: 1; font-size: 16px; }
small { font-variant-numeric: tabular-nums; color: #164ac7; }
button, select { border: 0; background: transparent; color: inherit; font: inherit; font-weight: 500; padding: 0 12px; height: 38px; border-radius: 11px; }
button:disabled { opacity: .48; }
.send, .run { background: var(--brand); color: white; min-width: 64px; display: flex; align-items: center; justify-content: center; gap: 6px; }
.modes { padding: 4px; margin: 4px 14px 8px; border-radius: 13px; gap: 2px; background: #eef2f8; }
.modes button { flex: 1; color: #51637c; height: 34px; }
.modes button[aria-pressed=true] { background: white; color: #174bbb; box-shadow: 0 1px 4px #2639561a; font-weight: 600; }
.notice { color: #9e4a12; font-size: 12px; text-align: center; padding: 3px; background: #fff5e5; }
.scroll { min-width: 0; border: 0; flex: 1; overflow: auto; overscroll-behavior: contain; padding: 10px 16px 22px; }
.edit { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.tools { justify-content: space-between; padding: 2px 14px 9px; border-bottom: 1px solid #eef1f6; }
.tools select { min-width: 0; max-width: 40%; font-size: 16px; text-overflow: ellipsis; padding: 0 6px; background: #f2f5fa; }
.try { padding: 0 6px; color: var(--brand); white-space: nowrap; }
.run-actions { padding: 10px 14px; border-top: 1px solid #e7edf6; justify-content: space-between; }
.run { min-width: 42%; height: 42px; }
@media (max-height: 470px) {
  .studio-header { height: 42px; }
  .modes { margin: 0 12px 4px; padding: 2px; }
  .tools { padding: 0 12px 4px; }
}
@media (max-height: 330px) {
  .modes { position: absolute; top: 2px; left: 36px; right: 85px; }
  .modes button { padding: 0 3px; }
  .studio-header b { visibility: hidden; }
  .timed .modes { right: 141px; }
  .timed .studio-header small { font-size: 11px; }
}
@media (max-height: 330px) and (max-width: 440px) {
  .timed .modes { position: static; margin: 0; }
}
</style>
