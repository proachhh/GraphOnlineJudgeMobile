<template>
  <div class="ai-chat">
    <van-nav-bar :title="$t('aiChat.title')" />

    <div class="messages" ref="messages">
      <div
        v-for="(msg, idx) in messages"
        :key="idx"
        class="message-row"
        :class="msg.role"
      >
        <div class="avatar">
          <van-icon :name="msg.role === 'user' ? 'manager-o' : 'chat-o'" />
        </div>
        <div class="bubble">
          <van-loading v-if="msg.loading" type="spinner" size="18px" />
          <div v-else class="markdown-body" v-html="msg.html || renderMarkdown(msg.text)"></div>
        </div>
      </div>
    </div>

    <div class="input-bar">
      <div class="chips">
        <span
          v-for="chip in suggestions"
          :key="chip"
          class="chip"
          @click="onChipClick(chip)"
        >{{ chip }}</span>
      </div>
      <div class="input-row">
        <van-field
          v-model="inputText"
          :placeholder="$t('aiChat.inputPlaceholder')"
          :border="false"
          clearable
          @keydown.enter.native.prevent="onSend"
        />
        <van-button
          type="primary"
          color="#1e3a8a"
          :loading="loading"
          @click="onSend"
        >{{ $t('aiChat.send') }}</van-button>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/api'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'AIChat',
  data () {
    return {
      inputText: '',
      loading: false,
      messages: [
        { role: 'ai', text: this.$t('aiChat.welcome'), html: '', loading: false }
      ]
    }
  },
  computed: {
    suggestions () {
      return [
        this.$t('aiChat.suggestion1'),
        this.$t('aiChat.suggestion2'),
        this.$t('aiChat.suggestion3')
      ]
    }
  },
  created () {
    const preset = sessionStorage.getItem('aiChatPresetQuestion')
    if (preset) {
      sessionStorage.removeItem('aiChatPresetQuestion')
      this.inputText = preset
      this.$nextTick(() => this.onSend())
    }
  },
  methods: {
    renderMarkdown,
    scrollToBottom () {
      this.$nextTick(() => {
        const el = this.$refs.messages
        if (el) el.scrollTop = el.scrollHeight
      })
    },
    onChipClick (text) {
      if (this.loading) return
      this.inputText = text
      this.onSend()
    },
    async onSend () {
      const text = this.inputText.trim()
      if (!text || this.loading) return
      this.messages.push({ role: 'user', text, html: renderMarkdown(text), loading: false })
      this.inputText = ''
      this.scrollToBottom()

      const aiMsg = { role: 'ai', text: '', html: '', loading: true }
      this.messages.push(aiMsg)
      this.loading = true
      aiMsg.loading = false
      this.scrollToBottom()

      try {
        await api.sendChatStream({ message: text }, (chunk) => {
          aiMsg.text += chunk
          aiMsg.html = renderMarkdown(aiMsg.text)
          this.scrollToBottom()
        })
        if (!aiMsg.text) {
          aiMsg.text = this.$t('aiChat.noReply')
          aiMsg.html = renderMarkdown(aiMsg.text)
        }
      } catch (e) {
        aiMsg.text = this.$t('aiChat.requestFailed')
        aiMsg.html = renderMarkdown(aiMsg.text)
      } finally {
        this.loading = false
        this.scrollToBottom()
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.ai-chat {
  height: calc(100vh - var(--tab-height));
  height: calc(100dvh - var(--tab-height));
  display: flex;
  flex-direction: column;
  background: var(--surface);
}

.messages {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 12px;
}

.message-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12px;

  .avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #1e3a8a;
    font-size: 18px;
    flex-shrink: 0;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  }

  .bubble {
    max-width: 72%;
    padding: 9px 12px;
    border-radius: 8px;
    font-size: 14px;
    line-height: 1.5;
    word-break: break-word;
  }

  &.ai {
    .bubble {
      background: #fff;
      color: #323233;
      margin-left: 8px;
      border-top-left-radius: 2px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
    }
  }

  &.user {
    flex-direction: row-reverse;

    .avatar {
      background: #1e3a8a;
      color: #fff;
    }

    .bubble {
      background: #2563eb;
      color: #fff;
      margin-right: 8px;
      border-top-right-radius: 2px;
    }
  }
}

.input-bar {
  flex-shrink: 0;
  background: #fff;
  border-top: 1px solid #ebedf0;
  padding-bottom: 16px;

  .chips {
    display: flex;
    padding: 8px 12px 0;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;

    &::-webkit-scrollbar { display: none; }

    .chip {
      flex-shrink: 0;
      margin-right: 8px;
      padding: 4px 12px;
      font-size: 12px;
      color: #1e3a8a;
      background: #eef2ff;
      border-radius: 14px;
      white-space: nowrap;
    }
  }

  .input-row {
    display: flex;
    align-items: center;
    padding: 8px 12px;

    ::v-deep .van-field {
      flex: 1;
      padding: 6px 12px;
      background: var(--surface);
      border-radius: 18px;
    }

    .van-button {
      margin-left: 8px;
      border-radius: 18px;
      height: 36px;
    }
  }
}

.markdown-body {
  ::v-deep {
    h1, h2, h3, h4, h5, h6 { margin: 8px 0 4px; font-weight: 600; }
    h1 { font-size: 16px; }
    h2 { font-size: 15px; }
    h3 { font-size: 14px; }
    p { margin: 4px 0; }
    pre {
      background: #f6f8fa;
      padding: 8px;
      border-radius: 6px;
      overflow-x: auto;
      margin: 6px 0;
    }
    code {
      font-family: Menlo, Consolas, monospace;
      font-size: 13px;
    }
    pre code { background: transparent; padding: 0; }
    p code, li code {
      background: #f0f1f3;
      padding: 2px 4px;
      border-radius: 4px;
    }
    ul, ol { padding-left: 18px; margin: 4px 0; }
    li { margin: 2px 0; }
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 6px 0;
      th, td { border: 1px solid #ebedf0; padding: 4px 8px; font-size: 13px; }
      th { background: #f7f8fa; }
    }
    img { max-width: 100%; }
    strong { font-weight: 600; }
  }
}
</style>
