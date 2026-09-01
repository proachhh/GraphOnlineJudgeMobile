<template>
  <div class="forum-page">
    <van-nav-bar :title="$t('m.forum.title')" fixed placeholder />

    <!-- Category tabs: horizontal scrollable -->
    <div class="category-bar">
      <div class="category-bar__inner">
        <div
          class="category-chip"
          :class="{ 'category-chip--active': !activeCategory }"
          @click="selectCategory(null)"
        >
          {{ $t('m.common.all') }}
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

    <div class="post-list">
      <template v-if="showSkeleton">
        <div v-for="n in 4" :key="n" class="post-card post-card--skeleton">
          <van-skeleton avatar :row="3" :loading="true" />
        </div>
      </template>
      <template v-else>
        <!-- 微博式帖子卡片：正文直接展示 -->
        <div
          v-for="post in list"
          :key="post.id"
          class="post-card card-shadow"
          @click="goDetail(post)"
        >
          <div class="post-card__head">
            <van-image
              v-if="post.author && post.author.avatar"
              :src="post.author.avatar"
              round
              width="38"
              height="38"
              fit="cover"
              class="post-card__avatar"
            >
              <template #error>
                <div class="avatar-fallback"><van-icon name="user-o" size="20" /></div>
              </template>
            </van-image>
            <div v-else class="avatar-fallback"><van-icon name="user-o" size="20" /></div>
            <div class="post-card__author">
              <div class="post-card__name">
                {{ post.author ? post.author.username : $t('m.forum.anonymous') }}
                <van-tag v-if="post.is_pinned" type="danger" size="mini">{{ $t('m.forum.pinned') }}</van-tag>
              </div>
              <div class="post-card__time">{{ formatTime(post.update_time || post.create_time) }}</div>
            </div>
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

          <div class="post-card__title" v-if="post.title">{{ post.title }}</div>
          <!-- 正文预览（纯文本，最多4行） -->
          <div class="post-card__content">{{ contentPreview(post.content) }}</div>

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
          </div>
        </div>

        <div v-if="loadingMore" class="load-more">
          <van-loading size="18px" color="#1e3a8a">{{ $t('m.common.loading') }}</van-loading>
        </div>
        <div v-if="finished && list.length" class="load-more finished">{{ $t('m.common.noMore') }}</div>
      </template>

      <van-empty v-if="!loading && list.length === 0" :description="$t('m.forum.emptyPosts')" />

      <div ref="sentinel" class="scroll-sentinel"></div>
    </div>

    <!-- FAB for creating new post -->
    <div class="fab" @click="onCreatePost">
      <van-icon name="edit" size="22" color="#fff" />
    </div>

    <!-- 发帖弹层 -->
    <van-popup
      v-model="showCreate"
      round
      closeable
      position="bottom"
      :style="{ maxHeight: '88%' }"
      class="create-popup"
    >
      <div class="create-form">
        <div class="create-form__title">{{ $t('m.forum.newPost') }}</div>
        <van-field
          v-model="newPost.title"
          :placeholder="$t('m.forum.titlePlaceholder')"
          maxlength="60"
          class="create-form__field"
        />
        <van-field
          readonly
          is-link
          :label="$t('m.forum.category')"
          :placeholder="$t('m.forum.selectCategory')"
          :value="categoryName"
          input-align="right"
          class="create-form__field"
          @click="showCategoryPicker = true"
        />
        <van-field
          v-model="newPost.content"
          type="textarea"
          :placeholder="$t('m.forum.contentPlaceholder')"
          :autosize="{ minHeight: 140 }"
          maxlength="10000"
          class="create-form__field create-form__content"
        />
        <van-button
          type="primary"
          color="#1e3a8a"
          block
          round
          :loading="publishing"
          class="create-form__submit"
          @click="onPublish"
        >
          {{ $t('m.forum.publish') }}
        </van-button>
      </div>
    </van-popup>

    <!-- 版块选择 -->
    <van-popup v-model="showCategoryPicker" position="bottom">
      <van-picker
        show-toolbar
        :columns="categoryNames"
        @confirm="onCategoryConfirm"
        @cancel="showCategoryPicker = false"
      />
    </van-popup>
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
      loading: true,
      loadingMore: false,
      finished: false,
      offset: 0,
      limit: 20,
      total: 0,
      // 发帖
      showCreate: false,
      showCategoryPicker: false,
      publishing: false,
      newPost: {
        title: '',
        content: '',
        category_id: ''
      }
    }
  },
  computed: {
    showSkeleton () {
      return this.list.length === 0 && this.loading
    },
    categoryNames () {
      return this.categories.map(c => c.name)
    },
    categoryName () {
      const cat = this.categories.find(c => c.id === this.newPost.category_id)
      return cat ? cat.name : ''
    }
  },
  created () {
    this.fetchCategories().then(() => {
      this.fetchPosts()
    })
  },
  mounted () {
    this.observer = new IntersectionObserver(this.onIntersect, { rootMargin: '320px 0px' })
    this.$nextTick(() => {
      if (this.$refs.sentinel) this.observer.observe(this.$refs.sentinel)
    })
  },
  beforeDestroy () {
    if (this.observer) this.observer.disconnect()
  },
  methods: {
    onIntersect (entries) {
      if (entries[0].isIntersecting && !this.loading && !this.loadingMore && !this.finished) {
        this.fetchPosts(true)
      }
    },
    async fetchCategories () {
      try {
        const res = await api.getForumCategories()
        this.categories = (res.data && res.data.data) || []
      } catch (e) {
        // interceptor handles error toast
      }
    },
    async fetchPosts (append) {
      if (append) this.loadingMore = true
      try {
        const res = await api.getForumPosts({
          offset: this.offset,
          limit: this.limit,
          category_id: this.activeCategory || undefined
        })
        const data = (res.data && res.data.data) || {}
        const results = data.results || []
        this.total = data.total || 0
        this.list.push(...results)
        this.offset += results.length
        if (results.length === 0 || this.offset >= this.total) {
          this.finished = true
        }
      } catch (e) {
        this.finished = true
      } finally {
        this.loading = false
        this.loadingMore = false
      }
    },
    selectCategory (categoryId) {
      if (this.activeCategory === categoryId) return
      this.activeCategory = categoryId
      this.list = []
      this.offset = 0
      this.total = 0
      this.finished = false
      this.loading = true
      this.fetchPosts()
    },
    goDetail (post) {
      this.$router.push(`/forum/${post.id}`)
    },
    // 正文预览：去掉 HTML 标签与公式符号，保留纯文本
    contentPreview (content) {
      if (!content) return ''
      const div = document.createElement('div')
      div.innerHTML = String(content)
      let text = (div.textContent || '').replace(/\s+/g, ' ').trim()
      if (!text) text = this.$t('m.forum.richContentHint')
      return text.length > 140 ? text.slice(0, 140) + '…' : text
    },
    onCreatePost () {
      if (!this.$store.state.user) {
        Toast(this.$t('m.common.loginRequired'))
        this.$router.push('/login')
        return
      }
      this.showCreate = true
    },
    onCategoryConfirm (name, index) {
      const cat = this.categories[index]
      if (cat) this.newPost.category_id = cat.id
      this.showCategoryPicker = false
    },
    async onPublish () {
      const { title, content, category_id } = this.newPost
      if (!title.trim()) return Toast(this.$t('m.forum.titleRequired'))
      if (!content.trim()) return Toast(this.$t('m.forum.contentRequired'))
      if (!category_id) return Toast(this.$t('m.forum.categoryRequired'))
      this.publishing = true
      try {
        await api.createForumPost({ title, content, category_id })
        Toast.success(this.$t('m.forum.publishSuccess'))
        this.showCreate = false
        this.newPost = { title: '', content: '', category_id: '' }
        this.selectCategoryAndReset()
      } catch (e) {
        // 错误由拦截器提示
      } finally {
        this.publishing = false
      }
    },
    selectCategoryAndReset () {
      this.list = []
      this.offset = 0
      this.total = 0
      this.finished = false
      this.loading = true
      this.fetchPosts()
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
      return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
  }
}
</script>

<style lang="scss" scoped>
.forum-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 90px;
}

.category-bar {
  position: sticky;
  top: 46px;
  z-index: 10;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(18px) saturate(1.8);
  -webkit-backdrop-filter: blur(18px) saturate(1.8);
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
  transition: all 0.25s cubic-bezier(0.32, 0.72, 0, 1);
  user-select: none;

  &:active {
    transform: scale(0.94);
  }

  &--active {
    background: #1e3a8a;
    color: #fff;
    font-weight: 500;
  }
}

.post-list {
  padding: 8px 12px;
}

.post-card {
  background: #fff;
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 10px;
  transition: transform 0.15s;

  &:active {
    transform: scale(0.985);
  }

  &--skeleton {
    padding: 14px;
  }

  &__head {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
  }

  &__author {
    flex: 1;
    min-width: 0;
    margin: 0 8px;
  }

  &__name {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: #323233;
  }

  &__time {
    margin-top: 2px;
    font-size: 11px;
    color: #c8c9cc;
  }

  &__cat {
    flex-shrink: 0;
  }

  &__title {
    font-size: 16px;
    font-weight: 600;
    color: #1e3a8a;
    line-height: 1.45;
    margin-bottom: 6px;
    word-break: break-word;
  }

  &__content {
    font-size: 14px;
    color: #323233;
    line-height: 1.6;
    word-break: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__footer {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid #f2f3f5;
    font-size: 12px;
    color: #969799;
  }
}

.post-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  .van-icon {
    font-size: 15px;
  }
}

.avatar-fallback {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #ebedf0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #969799;
  flex-shrink: 0;
}

.load-more {
  display: flex;
  justify-content: center;
  padding: 14px 0 4px;
  font-size: 12px;
  color: #969799;

  &.finished {
    color: #c8c9cc;
  }
}

.scroll-sentinel {
  height: 1px;
}

.fab {
  position: fixed;
  right: 18px;
  bottom: calc(84px + env(safe-area-inset-bottom));
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1e3a8a, #2563eb);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(30, 58, 138, 0.45);
  z-index: 100;
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);

  &:active {
    transform: scale(0.9) rotate(-8deg);
  }
}

/* 发帖弹层 */
.create-form {
  padding: 18px 16px calc(20px + env(safe-area-inset-bottom));

  &__title {
    font-size: 16px;
    font-weight: 600;
    text-align: center;
    margin-bottom: 14px;
  }

  &__field {
    border: 1px solid #ebedf0;
    border-radius: 10px;
    margin-bottom: 10px;
  }

  &__content {
    ::v-deep .van-field__control {
      font-size: 14px;
      line-height: 1.6;
    }
  }

  &__submit {
    margin-top: 6px;
  }
}
</style>
