<template>
  <div class="forum-detail-page">
    <van-nav-bar title="帖子详情" left-arrow @click-left="onClickLeft" fixed placeholder />

    <div v-if="loading" class="loading-wrap">
      <van-loading size="36px" color="#1e3a8a">加载中...</van-loading>
    </div>

    <div v-else-if="post" class="detail-content">
      <!-- Post header -->
      <div class="post-header">
        <div class="post-header__title">{{ post.title }}</div>
        <div class="post-header__meta">
          <div class="post-header__author">
            <van-image
              v-if="post.author && post.author.avatar"
              :src="post.author.avatar"
              round
              width="32"
              height="32"
              fit="cover"
            >
              <template #error>
                <div class="avatar-fallback avatar-fallback--sm">
                  <van-icon name="user-o" size="18" />
                </div>
              </template>
            </van-image>
            <div v-else class="avatar-fallback avatar-fallback--sm">
              <van-icon name="user-o" size="18" />
            </div>
            <span class="post-header__name">{{ post.author ? post.author.username : '匿名' }}</span>
          </div>
          <van-tag
            v-if="post.category && post.category.name"
            plain
            type="primary"
            size="medium"
          >
            {{ post.category.name }}
          </van-tag>
        </div>
        <div class="post-header__time">{{ formatTime(post.create_time) }}</div>
      </div>

      <!-- Post content -->
      <div class="post-content" v-html="post.content"></div>

      <!-- Post stats -->
      <div class="post-stats">
        <span class="post-stats__item">
          <van-icon name="eye-o" />
          {{ post.view_count || 0 }} 浏览
        </span>
        <span class="post-stats__item">
          <van-icon name="chat-o" />
          {{ post.comment_count || 0 }} 回复
        </span>
        <span class="post-stats__item">
          <van-icon name="good-job-o" />
          {{ post.like_count || 0 }} 赞
        </span>
      </div>

      <!-- Reply section -->
      <div class="reply-section">
        <div class="reply-section__title">
          回复
          <span class="reply-section__count">({{ post.comment_count || 0 }})</span>
        </div>
        <div v-if="replies.length > 0" class="reply-list">
          <div v-for="reply in replies" :key="reply.id" class="reply-item">
            <van-image
              v-if="reply.author && reply.author.avatar"
              :src="reply.author.avatar"
              round
              width="30"
              height="30"
              fit="cover"
            >
              <template #error>
                <div class="avatar-fallback avatar-fallback--xs">
                  <van-icon name="user-o" size="16" />
                </div>
              </template>
            </van-image>
            <div v-else class="avatar-fallback avatar-fallback--xs">
              <van-icon name="user-o" size="16" />
            </div>
            <div class="reply-item__body">
              <div class="reply-item__header">
                <span class="reply-item__author">{{ reply.author ? reply.author.username : '匿名' }}</span>
                <span class="reply-item__time">{{ formatTime(reply.create_time) }}</span>
              </div>
              <div class="reply-item__content">{{ reply.content }}</div>
            </div>
          </div>
        </div>
        <van-empty v-else description="暂无回复，快来抢沙发吧" image="search" />
      </div>
    </div>

    <!-- Reply input bar -->
    <div v-if="post" class="reply-bar">
      <van-field
        v-model="replyText"
        placeholder="请输入回复内容..."
        class="reply-bar__input"
        :border="false"
        @keyup.enter="onSendReply"
      />
      <van-button
        type="primary"
        size="small"
        icon="chat-o"
        class="reply-bar__btn"
        @click="onSendReply"
      >
        发送
      </van-button>
    </div>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'

export default {
  name: 'ForumDetail',
  data () {
    return {
      post: null,
      loading: true,
      replyText: ''
    }
  },
  computed: {
    replies () {
      if (!this.post) return []
      return this.post.comments || []
    }
  },
  created () {
    this.fetchData()
  },
  methods: {
    async fetchData () {
      this.loading = true
      try {
        const res = await api.getForumPost(this.$route.params.id)
        this.post = (res.data && res.data.data) || null
      } catch (e) {
        // interceptor handles error toast
      } finally {
        this.loading = false
      }
    },
    onSendReply () {
      if (!this.replyText.trim()) {
        Toast('请输入回复内容')
        return
      }
      Toast('请使用PC端回复')
      this.replyText = ''
    },
    onClickLeft () {
      this.$router.back()
    },
    formatTime (time) {
      if (!time) return ''
      const d = new Date(time)
      if (isNaN(d.getTime())) return time
      const now = new Date()
      const pad = n => String(n).padStart(2, '0')
      const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
      if (dateStr === todayStr) {
        return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`
      }
      return `${dateStr} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
  }
}
</script>

<style lang="scss" scoped>
.forum-detail-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 60px;
}

.loading-wrap {
  display: flex;
  justify-content: center;
  padding: 80px 0;
}

.detail-content {
  padding-bottom: 20px;
}

.post-header {
  background: #fff;
  padding: 16px;
  margin-bottom: 8px;

  &__title {
    font-size: 19px;
    font-weight: 700;
    color: #323233;
    line-height: 1.4;
    margin-bottom: 12px;
    word-break: break-word;
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }

  &__author {
    display: flex;
    align-items: center;
    gap: 8px;
    overflow: hidden;
  }

  &__name {
    font-size: 14px;
    color: #323233;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    font-size: 12px;
    color: #969799;
  }
}

.post-content {
  background: #fff;
  padding: 16px;
  margin-bottom: 8px;
  font-size: 15px;
  line-height: 1.7;
  color: #323233;
  word-break: break-word;

  ::v-deep {
    p {
      margin: 0 0 10px;
    }
    h1, h2, h3, h4, h5, h6 {
      margin: 16px 0 8px;
      font-weight: 600;
    }
    img {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
      margin: 8px 0;
    }
    a {
      color: #1e3a8a;
      word-break: break-all;
    }
    ul, ol {
      padding-left: 20px;
      margin: 8px 0;
    }
    blockquote {
      margin: 8px 0;
      padding: 8px 12px;
      border-left: 3px solid #1e3a8a;
      background: #f7f8fa;
      color: #646566;
    }
    code {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
      font-size: 13px;
      background: #f2f3f5;
      padding: 2px 5px;
      border-radius: 3px;
    }
    pre {
      background: #1e1e1e;
      color: #d4d4d4;
      padding: 12px;
      border-radius: 6px;
      overflow-x: auto;
      margin: 8px 0;
      font-size: 13px;
      line-height: 1.5;

      code {
        background: none;
        padding: 0;
        color: inherit;
      }
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0;

      th, td {
        border: 1px solid #ebedf0;
        padding: 6px 10px;
        font-size: 14px;
      }
      th {
        background: #f7f8fa;
        font-weight: 600;
      }
    }
  }
}

.post-stats {
  display: flex;
  align-items: center;
  gap: 18px;
  background: #fff;
  padding: 10px 16px;
  margin-bottom: 8px;

  &__item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    color: #969799;

    .van-icon {
      font-size: 15px;
    }
  }
}

.reply-section {
  background: #fff;
  padding: 12px 16px;

  &__title {
    font-size: 15px;
    font-weight: 600;
    color: #323233;
    margin-bottom: 12px;
  }

  &__count {
    font-size: 13px;
    color: #969799;
    font-weight: 400;
  }
}

.reply-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.reply-item {
  display: flex;
  gap: 10px;

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 4px;
  }

  &__author {
    font-size: 13px;
    font-weight: 600;
    color: #323233;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    font-size: 11px;
    color: #c8c9cc;
    flex-shrink: 0;
  }

  &__content {
    font-size: 14px;
    line-height: 1.5;
    color: #323233;
    word-break: break-word;
  }
}

.avatar-fallback {
  border-radius: 50%;
  background: #ebedf0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #969799;
  flex-shrink: 0;

  &--sm {
    width: 32px;
    height: 32px;
  }

  &--xs {
    width: 30px;
    height: 30px;
  }
}

.reply-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #fff;
  border-top: 1px solid #ebedf0;
  z-index: 100;
  padding-bottom: calc(8px + constant(safe-area-inset-bottom));
  padding-bottom: calc(8px + env(safe-area-inset-bottom));

  &__input {
    flex: 1;
    background: #f2f3f5;
    border-radius: 18px;
    padding: 6px 14px;

    ::v-deep .van-field__control {
      font-size: 14px;
    }
  }

  &__btn {
    flex-shrink: 0;
    border-radius: 16px;
    height: 32px;
    padding: 0 14px;
  }
}
</style>
