<template>
  <div class="answer">
    <template v-if="q.choices && q.choices.length">
      <label v-for="c in q.choices" :key="c.key" :class="{ selected: selected(c.key) }">
        <input :type="multi ? 'checkbox' : 'radio'" :checked="selected(c.key)" name="choice" @change="choose(c.key)" />
        <b>{{ c.key }}.</b><span class="markdown-body" v-html="render(c.text)" />
      </label>
      <button class="hub-action" @click="change(multi ? [] : '')">{{ $t('school.clear') }}</button>
    </template>
    <textarea v-else-if="q.problem_type === 'short_answer'" :placeholder="$t('school.mine')" :value="answer"
              maxlength="20000" rows="6" @input="change($event.target.value)" />
    <template v-else-if="q.problem_type === 'fill_blank'">
      <pre v-if="!q.bank_question">{{ template }}</pre>
      <label v-for="i in blankCount" :key="i">{{ i }}.
        <input type="text" :maxlength="q.bank_question ? 3000 : 200" :value="answer[i - 1] || ''"
               :placeholder="$t('school.blank', { n: i })" @input="fill(i - 1, $event.target.value)" />
      </label>
    </template>
    <template v-else>
      <pre v-if="parts.prepend">{{ parts.prepend }}</pre>
      <textarea class="source" :value="value" rows="12" spellcheck="false" autocomplete="off" autocapitalize="off"
                autocorrect="off" maxlength="262144" :placeholder="$t('school.codeHere')" @input="$emit('input', $event.target.value)" />
      <pre v-if="parts.append">{{ parts.append }}</pre>
    </template>
  </div>
</template>
<script>
import { renderMarkdown } from '@/utils/markdown'
export default {
  props: { q: Object, language: String, value: String },
  computed: {
    multi () { return this.q.problem_type === 'multiple_choice' },
    answer () {
      try { return JSON.parse(this.value) || '' } catch (_) { return '' }
    },
    template () { return this.q.template?.[this.language] || '' },
    parts () { return this.q.template_parts?.[this.language] || {} },
    blankCount () { return this.q.bank_question ? this.q.blank_count : this.template.split(/_{3,}/).length - 1 }
  },
  methods: {
    render: renderMarkdown,
    change (value) { this.$emit('input', JSON.stringify(value)) },
    selected (key) { return this.multi ? this.answer.includes(key) : this.answer === key },
    choose (key) {
      if (!this.multi) return this.change(key)
      const keys = new Set(this.answer)
      if (!keys.delete(key)) keys.add(key)
      this.change([...keys].sort())
    },
    fill (index, value) {
      this.change(Array.from({ length: this.blankCount }, (_, j) => j === index ? value : this.answer[j] || ''))
    }
  }
}
</script>
<style scoped lang="scss">
.answer {
  label { display: flex; gap: 8px; padding: 10px; margin-top: 8px; border: 1px solid #dfe6f2; border-radius: 10px; align-items: center; }
  label.selected { border-color: #4a74ed; background: #eef4ff; }
  input { accent-color: var(--brand); }
  input[type=text] { border: 0; min-width: 0; flex: 1; font-size: 16px; }
  textarea, pre { display: block; width: 100%; border-radius: 10px; padding: 12px; background: #f6f8fc; border: 1px solid #dfe6f2; font-size: 16px; line-height: 1.6; overflow: auto; }
  pre, .source { font-family: monospace; white-space: pre; tab-size: 4; }
  .markdown-body { overflow-x: auto; }
}
</style>
