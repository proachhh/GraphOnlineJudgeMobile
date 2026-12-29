<template>
  <div class="source-editor" :style="{ fontSize: fonts.code + 'px' }">
    <div v-if="parts.prepend || parts.append" class="frame">
      <details>
        <summary>{{ $t('studio.wrapper') }}</summary>
        <pre>{{ parts.prepend }}{{ '\n…\n' }}{{ parts.append }}</pre>
      </details>
    </div>
    <div ref="host" class="host" />
    <div class="symbols" v-if="!disabled">
      <button v-for="symbol in symbols" :key="symbol" :aria-label="label(symbol)" @mousedown.prevent @click="insert(symbol)">{{ symbol }}</button>
    </div>
  </div>
</template>
<script>
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab, indentMore, isolateHistory, undo, redo } from '@codemirror/commands'
import { bracketMatching, defaultHighlightStyle, syntaxHighlighting, indentOnInput, indentUnit, StreamLanguage } from '@codemirror/language'
import { fonts } from '@/utils/workspace'

const cpp = () => import('@codemirror/lang-cpp').then(m => m.cpp())
const python = () => import('@codemirror/lang-python').then(m => m.python())
const modes = {
  C: cpp, 'C++': cpp, Python3: python, Python: python,
  Java: () => import('@codemirror/lang-java').then(m => m.java()),
  JavaScript: () => import('@codemirror/lang-javascript').then(m => m.javascript()),
  Golang: () => import('@codemirror/legacy-modes/mode/go').then(m => StreamLanguage.define(m.go))
}

export default {
  props: { value: String, language: String, disabled: Boolean, parts: Object },
  data: () => ({ fonts, symbols: ['↶','↷','Tab','{','}','(',')','[',']',';', '=', '<', '>', ':', '"', "'", '#', '+', '-', '*', '/', '&', '|', '_', '%', ','] }),
  mounted () {
    const syntax = new Compartment()
    this.lock = new Compartment()
    this.view = new EditorView({
      parent: this.$refs.host,
      doc: this.value,
      extensions: [
        lineNumbers(), EditorView.lineWrapping, history(), drawSelection(), highlightActiveLine(), bracketMatching(),
        indentUnit.of('    '), indentOnInput(), syntaxHighlighting(defaultHighlightStyle),
        keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
        syntax.of([]),
        EditorView.contentAttributes.of({
          'aria-label': this.$t('studio.code'), autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false'
        }),
        this.lock.of(EditorState.readOnly.of(this.disabled)),
        EditorState.changeFilter.of(tr => {
          if (tr.newDoc.length <= 262144 || tr.newDoc.length <= tr.startState.doc.length) return true
          this.$toast(this.$t('studio.tooLong'))
          return false
        }),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            const text = update.state.doc.toString()
            if (text !== this.value) this.$emit('input', text)
          }
        })
      ]
    })
    // Do not block typing on the language download or replace the undo stack.
    modes[this.language]?.().then(mode => {
      if (!this._isDestroyed) this.view.dispatch({ effects: syntax.reconfigure(mode) })
    }).catch(() => { /* Editing remains available without highlighting. */ })
  },
  beforeDestroy () { this.view.destroy() },
  watch: {
    disabled (flag) { this.view.dispatch({ effects: this.lock.reconfigure(EditorState.readOnly.of(flag)) }) },
    value (text) {
      const doc = this.view.state.doc
      if (text !== doc.toString()) this.view.dispatch({ changes: { from: 0, to: doc.length, insert: text } })
    },
    'fonts.code' () { this.$nextTick(() => this.view?.requestMeasure()) }
  },
  methods: {
    label (symbol) {
      if (symbol === '↶') return this.$t('studio.undo')
      if (symbol === '↷') return this.$t('studio.redo')
      return symbol
    },
    insert (symbol) {
      const v = this.view
      if (this.disabled) return
      v.focus()
      if (symbol === '↶') return undo(v)
      if (symbol === '↷') return redo(v)
      if (symbol === 'Tab' && !v.state.selection.main.empty) return indentMore(v)
      v.dispatch({ ...v.state.replaceSelection(symbol === 'Tab' ? '    ' : symbol), scrollIntoView: true, annotations: isolateHistory.of('full'), userEvent: 'input.type' })
    }
  }
}
</script>
<style scoped lang="scss">
.source-editor { flex: 1; display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.frame { max-height: 30%; overflow: auto; padding: 6px 14px; font-size: 13px; color: #465c7a; }
.host { flex: 1; min-height: 0; }
.host ::v-deep {
  .cm-editor { height: 100%; outline: none; color: #162746; }
  .cm-scroller { font-family: var(--mono); line-height: 1.62; overscroll-behavior: contain; }
  .cm-content { padding: 10px 0 36px; }
  .cm-line { padding: 0 10px; }
  .cm-gutters { background: #fafbfe; border-color: #eff2f8; color: #8392ad; }
  .cm-lineNumbers .cm-gutterElement { min-width: 2.4em; padding-right: 8px; }
  .cm-activeLine { background: #eef4ff; }
  .cm-cursor { border-left: 2px solid var(--brand); }
}
.symbols { flex: none; display: flex; gap: 5px; padding: 6px 10px; overflow-x: auto; background: #edf1f7; }
.symbols button { flex: none; min-width: 35px; height: 36px; padding: 0 8px; border: 0; border-radius: 7px; box-shadow: 0 1px 1px #18264125; background: white; color: #1a304f; font: 16px var(--mono); }
.symbols button:active { background: #dbe7ff; }
</style>
