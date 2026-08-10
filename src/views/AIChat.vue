<template>
  <div class="ai-chat">
    <van-nav-bar title="AI 助手" />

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
          <span v-else class="text">{{ msg.text }}</span>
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
          placeholder="请输入问题..."
          :border="false"
          clearable
          @keydown.enter.native.prevent="onSend"
        />
        <van-button
          type="primary"
          color="#1e3a8a"
          :loading="loading"
          @click="onSend"
        >发送</van-button>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'AIChat',
  data () {
    return {
      inputText: '',
      loading: false,
      messages: [
        { role: 'ai', text: '你好！我是AI编程助手，有什么可以帮你的？', loading: false }
      ],
      suggestions: ['如何学习算法?', '推荐一道简单题', '解释动态规划']
    }
  },
  methods: {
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
      this.messages.push({ role: 'user', text, loading: false })
      this.inputText = ''
      this.scrollToBottom()

      const aiMsg = { role: 'ai', text: '', loading: true }
      this.messages.push(aiMsg)
      this.loading = true
      this.scrollToBottom()

      try {
        const res = await api.sendChat({ message: text })
        const body = res && res.data
        let reply = ''
        if (body && body.data !== undefined && body.data !== null) {
          const d = body.data
          if (typeof d === 'string') reply = d
          else if (d && typeof d === 'object') reply = d.reply || d.message || d.answer || d.text || ''
        } else if (typeof body === 'string') {
          reply = body
        }
        aiMsg.text = reply || '抱歉，我没有收到有效的回复。'
      } catch (e) {
        aiMsg.text = '请求失败，请稍后重试。'
      } finally {
        aiMsg.loading = false
        this.loading = false
        this.scrollToBottom()
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.ai-chat {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  background: #f2f3f5;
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
  padding-bottom: env(safe-area-inset-bottom);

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
      background: #f2f3f5;
      border-radius: 18px;
    }

    .van-button {
      margin-left: 8px;
      border-radius: 18px;
      height: 36px;
    }
  }
}
</style>
