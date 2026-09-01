<template>
  <div class="forum-detail-page">
    <van-nav-bar :title="$t('m.forumDetail.title')" left-arrow @click-left="onClickLeft" fixed placeholder />

    <div v-if="loading" class="loading-wrap">
      <van-loading size="36px" color="#1e3a8a">{{ $t('m.common.loading') }}</van-loading>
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
            <span class="post-header__name">{{ post.author ? post.author.username : $t('m.forum.anonymous') }}</span>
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

      <!-- Post content：markdown + 公式渲染 -->
      <div class="post-content markdown-body" v-html="renderedPost"></div>

      <!-- Post actions -->
      <div class="post-actions">
        <span class="post-actions__item">
          <van-icon name="eye-o" />
          {{ post.view_count || 0 }}
        </span>
        <span class="post-actions__item like-btn" :class="{ liked: postLiked }" @click="onLikePost">
          <van-icon :name="postLiked ? 'good-job' : 'good-job-o'" />
          {{ postLikeCount }}
        </span>
        <span class="post-actions__item">
          <van-icon name="chat-o" />
          {{ commentTotal }}
        </span>
      </div>

      <!-- Reply section -->
      <div class="reply-section">
        <div class="reply-section__title">
          {{ $t('m.forum.reply') }}
          <span class="reply-section__count">({{ commentTotal }})</span>
        </div>

        <div v-if="commentsLoading" class="reply-loading">
          <van-loading size="20px" color="#969799">{{ $t('m.forumDetail.commentsLoading') }}</van-loading>
        </div>

        <template v-else>
          <div v-if="comments.length > 0" class="reply-list">
            <div v-for="comment in comments" :key="comment.id" class="reply-item">
              <van-image
                v-if="comment.author && comment.author.avatar"
                :src="comment.author.avatar"
                round
                width="32"
                height="32"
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
                  <span class="reply-item__author">{{ comment.author ? comment.author.username : $t('m.forum.anonymous') }}</span>
                  <span class="reply-item__time">{{ formatTime(comment.create_time) }}</span>
                </div>
                <div class="reply-item__content markdown-body" v-html="renderText(comment.content)"></div>
                <div class="reply-item__ops">
                  <span
                    class="op like"
                    :class="{ liked: comment.is_liked }"
                    @click="onLikeComment(comment)"
                  >
                    <van-icon :name="comment.is_liked ? 'good-job' : 'good-job-o'" />
                    {{ comment.like_count || 0 }}
                  </span>
                  <span class="op reply" @click="setReplyTarget(comment)">
                    <van-icon name="chat-o" />
                    {{ $t('m.forum.reply') }}
                  </span>
                </div>

                <!-- 楼中楼 -->
                <div v-if="comment.replies && comment.replies.length" class="sub-replies">
                  <div v-for="sub in comment.replies" :key="sub.id" class="sub-reply">
                    <span class="sub-reply__author">{{ sub.author ? sub.author.username : $t('m.forum.anonymous') }}</span>
                    <span class="sub-reply__content" v-html="renderText(sub.content)"></span>
                    <span class="sub-reply__time">{{ formatTime(sub.create_time) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <van-empty v-else :description="$t('m.forumDetail.noComments')" image="search" />
        </template>
      </div>
    </div>

    <van-empty v-else :description="$t('m.forumDetail.postNotFound')" />

    <!-- Reply input bar（移动端可直接回复） -->
    <div v-if="post" class="reply-bar">
      <div v-if="replyTarget" class="reply-bar__target">
        {{ $t('m.forumDetail.replyTo') }} @{{ replyTarget.author ? replyTarget.author.username : $t('m.forum.anonymous') }}
        <van-icon name="close" @click="replyTarget = null" />
      </div>
      <div class="reply-bar__row">
        <van-field
          v-model="replyText"
          :placeholder="$t('m.forumDetail.replyPlaceholder')"
          class="reply-bar__input"
          :border="false"
          @keyup.enter="onSendReply"
        />
        <van-button
          type="primary"
          size="small"
          color="#1e3a8a"
          round
          class="reply-bar__btn"
          :loading="sending"
          @click="onSendReply"
        >
          {{ $t('m.aiChat.send') }}
        </van-button>
      </div>
    </div>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'
import { renderMarkdown } from '@/utils/markdown'

export default {
  name: 'ForumDetail',
  data () {
    return {
      post: null,
      loading: true,
      replyText: '',
      replyTarget: null, // 楼中楼回复目标
      sending: false,
      comments: [],
      commentsLoading: true,
      commentTotal: 0,
      postLiked: false,
      postLikeCount: 0
    }
  },
  computed: {
    renderedPost () {
      if (!this.post || !this.post.content) return ''
      return renderMarkdown(this.post.content)
    }
  },
  created () {
    this.fetchData()
  },
  methods: {
    renderText (text) {
      return renderMarkdown(text)
    },
    async fetchData () {
      this.loading = true
      try {
        const res = await api.getForumPost(this.$route.params.id)
        this.post = (res.data && res.data.data) || null
        this.commentTotal = (this.post && this.post.comment_count) || 0
        this.postLikeCount = (this.post && this.post.like_count) || 0
        this.fetchComments()
      } catch (e) {
        this.post = null
      } finally {
        this.loading = false
      }
    },
    async fetchComments () {
      this.commentsLoading = true
      try {
        const res = await api.getForumComments({
          post_id: this.$route.params.id,
          page: 1,
          limit: 100
        })
        const data = (res.data && res.data.data) || {}
        this.comments = data.results || []
        this.commentTotal = data.total != null ? data.total : this.commentTotal
      } catch (e) {
        this.comments = []
      } finally {
        this.commentsLoading = false
      }
    },
    async onSendReply () {
      const content = this.replyText.trim()
      if (!content) {
        Toast(this.$t('m.forumDetail.replyRequired'))
        return
      }
      if (!this.$store.state.user) {
        Toast(this.$t('m.common.loginRequired'))
        this.$router.push('/login')
        return
      }
      this.sending = true
      try {
        await api.createForumComment({
          post_id: this.$route.params.id,
          content,
          parent_id: (this.replyTarget && this.replyTarget.id) || ''
        })
        Toast.success(this.$t('m.forumDetail.replySuccess'))
        this.replyText = ''
        this.replyTarget = null
        this.commentTotal += 1
        this.fetchComments() // 重新拉取以获取楼中楼结构
      } catch (e) {
        // 拦截器已提示
      } finally {
        this.sending = false
      }
    },
    setReplyTarget (comment) {
      this.replyTarget = comment
      // 聚焦输入框
      this.$nextTick(() => {
        const el = document.querySelector('.reply-bar__input .van-field__control')
        if (el) el.focus()
      })
    },
    async onLikePost () {
      if (!this.$store.state.user) {
        Toast(this.$t('m.common.loginRequired'))
        this.$router.push('/login')
        return
      }
      try {
        const res = await api.likeForumPost(this.post.id)
        const data = (res.data && res.data.data) || {}
        this.postLiked = !!data.liked
        this.postLikeCount = data.like_count != null ? data.like_count : this.postLikeCount
      } catch (e) {
        // 拦截器已提示
      }
    },
    async onLikeComment (comment) {
      if (!this.$store.state.user) {
        Toast(this.$t('m.common.loginRequired'))
        this.$router.push('/login')
        return
      }
      try {
        const res = await api.likeForumComment(comment.id)
        const data = (res.data && res.data.data) || {}
        comment.is_liked = !!data.liked
        comment.like_count = data.like_count != null ? data.like_count : (comment.like_count || 0)
      } catch (e) {
        // 拦截器已提示
      }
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
        return this.$t('m.common.today') + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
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
  padding-bottom: 90px;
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
    .katex-display {
      overflow-x: auto;
      overflow-y: hidden;
      padding: 4px 0;
    }
  }
}

.post-actions {
  display: flex;
  align-items: center;
  gap: 20px;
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

    &.like-btn {
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);

      &:active {
        transform: scale(0.85);
      }

      &.liked {
        color: #ee0a24;
      }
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

.reply-loading {
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

.reply-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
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

    ::v-deep p {
      margin: 0;
    }
  }

  &__ops {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 6px;

    .op {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 12px;
      color: #969799;

      .van-icon {
        font-size: 13px;
      }

      &.liked {
        color: #ee0a24;
      }

      &:active {
        opacity: 0.6;
      }
    }
  }
}

.sub-replies {
  margin-top: 10px;
  padding: 8px 10px;
  background: #f7f8fa;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sub-reply {
  font-size: 13px;
  line-height: 1.5;
  word-break: break-word;

  &__author {
    color: #1e3a8a;
    font-weight: 600;
    margin-right: 6px;
  }

  &__content {
    color: #323233;

    ::v-deep p {
      display: inline;
      margin: 0;
    }
  }

  &__time {
    margin-left: 8px;
    font-size: 11px;
    color: #c8c9cc;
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
    width: 32px;
    height: 32px;
  }
}

.reply-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(22px) saturate(1.8);
  -webkit-backdrop-filter: blur(22px) saturate(1.8);
  border-top: 1px solid rgba(235, 237, 240, 0.9);
  z-index: 100;
  padding: 8px 12px calc(8px + env(safe-area-inset-bottom));

  &__target {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 12px;
    color: #1e3a8a;
    background: #eef2ff;
    border-radius: 8px;
    padding: 4px 10px;
    margin-bottom: 6px;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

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
    height: 32px;
    padding: 0 16px;
  }
}
</style>
