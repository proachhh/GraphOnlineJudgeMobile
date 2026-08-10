<template>
  <div class="forum-page">
    <van-nav-bar title="社区" left-arrow @click-left="onClickLeft" fixed placeholder />

    <!-- Category tabs: horizontal scrollable -->
    <div class="category-bar">
      <div class="category-bar__inner">
        <div
          class="category-chip"
          :class="{ 'category-chip--active': !activeCategory }"
          @click="selectCategory(null)"
        >
          全部
        </div>
        <div
          v-for="cat in categories"
          :key="cat.id"
          class="category-chip"
          :class="{ 'category-chip--active': activeCategory === cat.id }"
          @click="selectCategory(cat.id)"
        >
          {{ cat.name }}
        </div>
      </div>
    </div>

    <van-list
      v-model="loading"
      :finished="finished"
      :error="error"
      :finished-text="list.length > 0 ? '没有更多了' : ''"
      error-text="加载失败，点击重试"
      @load="onLoad"
    >
      <van-card
        v-for="post in list"
        :key="post.id"
        class="post-card"
        :border="false"
        @click="goDetail(post)"
      >
        <template #thumb>
          <van-image
            v-if="post.author && post.author.avatar"
            :src="post.author.avatar"
            round
            width="40"
            height="40"
            fit="cover"
          >
            <template #error>
              <div class="avatar-fallback">
                <van-icon name="user-o" size="22" />
              </div>
            </template>
          </van-image>
          <div v-else class="avatar-fallback">
            <van-icon name="user-o" size="22" />
          </div>
        </template>
        <template #title>
          <div class="post-card__title">
            {{ post.title }}
            <van-tag v-if="post.is_pinned" type="danger" size="mini" class="post-card__pin">置顶</van-tag>
          </div>
        </template>
        <template #desc>
          <div class="post-card__desc">
            <span class="post-card__author">{{ post.author ? post.author.username : '匿名' }}</span>
            <van-tag
              v-if="post.category && post.category.name"
              plain
              type="primary"
              size="mini"
              class="post-card__cat"
            >
              {{ post.category.name }}
            </van-tag>
          </div>
        </template>
        <template #footer>
          <div class="post-card__footer">
            <span class="post-stat">
              <van-icon name="chat-o" />
              {{ post.comment_count || 0 }}
            </span>
            <span class="post-stat">
              <van-icon name="eye-o" />
              {{ post.view_count || 0 }}
            </span>
            <span class="post-stat">
              <van-icon name="good-job-o" />
              {{ post.like_count || 0 }}
            </span>
            <span class="post-time">{{ formatTime(post.update_time || post.create_time) }}</span>
          </div>
        </template>
      </van-card>
    </van-list>

    <van-empty v-if="finished && list.length === 0 && !loading" description="暂无帖子" />

    <!-- FAB for creating new post -->
    <div class="fab" @click="onCreatePost">
      <van-icon name="plus" size="26" color="#fff" />
    </div>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'

export default {
  name: 'Forum',
  data () {
    return {
      categories: [],
      activeCategory: null,
      list: [],
      loading: false,
      finished: false,
      error: false,
      offset: 0,
      limit: 20,
      total: 0
    }
  },
  created () {
    this.fetchCategories()
  },
  methods: {
    async fetchCategories () {
      try {
        const res = await api.getForumCategories()
        this.categories = (res.data && res.data.data) || []
      } catch (e) {
        // interceptor handles error toast
      }
    },
    async onLoad () {
      const params = {
        offset: this.offset,
        limit: this.limit,
        category: this.activeCategory || undefined
      }
      try {
        const res = await api.getForumPosts(params)
        const data = (res.data && res.data.data) || {}
        const results = data.results || []
        this.total = data.total || 0
        this.list.push(...results)
        this.offset += results.length
        if (this.offset >= this.total || results.length === 0) {
          this.finished = true
        }
      } catch (e) {
        this.error = true
      } finally {
        this.loading = false
      }
    },
    selectCategory (categoryId) {
      if (this.activeCategory === categoryId) return
      this.activeCategory = categoryId
      this.list = []
      this.offset = 0
      this.total = 0
      this.finished = false
      this.error = false
      this.loading = true
      this.onLoad()
    },
    goDetail (post) {
      this.$router.push(`/forum/${post.id}`)
    },
    onCreatePost () {
      Toast('请使用PC端发帖')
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
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
  }
}
</script>

<style lang="scss" scoped>
.forum-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 70px;
}

.category-bar {
  position: sticky;
  top: 46px;
  z-index: 10;
  background: #fff;
  border-bottom: 1px solid #ebedf0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  &__inner {
    display: inline-flex;
    align-items: center;
    padding: 10px 12px;
    gap: 8px;
    white-space: nowrap;
  }
}

.category-chip {
  flex-shrink: 0;
  padding: 5px 14px;
  border-radius: 14px;
  font-size: 13px;
  color: #323233;
  background: #f2f3f5;
  transition: all 0.2s;
  user-select: none;

  &--active {
    background: #1e3a8a;
    color: #fff;
  }
}

.post-card {
  margin: 8px 12px !important;
  border-radius: 10px !important;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);

  ::v-deep .van-card__header {
    padding: 12px;
  }

  ::v-deep .van-card__thumb {
    width: 40px;
    height: 40px;
    margin-right: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  ::v-deep .van-card__content {
    min-height: 40px;
    justify-content: center;
  }

  ::v-deep .van-card__footer {
    padding: 0 12px 10px;
  }

  &__title {
    font-size: 15px;
    font-weight: 600;
    color: #323233;
    line-height: 1.4;
    display: flex;
    align-items: center;
    gap: 6px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__pin {
    flex-shrink: 0;
  }

  &__desc {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
    font-size: 12px;
    color: #969799;
  }

  &__author {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 120px;
  }

  &__cat {
    flex-shrink: 0;
  }

  &__footer {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 12px;
    color: #969799;
  }
}

.post-stat {
  display: inline-flex;
  align-items: center;
  gap: 3px;

  .van-icon {
    font-size: 14px;
  }
}

.post-time {
  margin-left: auto;
  color: #c8c9cc;
}

.avatar-fallback {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #ebedf0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #969799;
}

.fab {
  position: fixed;
  right: 18px;
  bottom: 72px;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1e3a8a, #2563eb);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 14px rgba(30, 58, 138, 0.45);
  z-index: 100;

  &:active {
    transform: scale(0.92);
  }
}
</style>
