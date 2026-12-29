<template>
  <div class="problem-detail-page">
    <van-nav-bar
      left-arrow
      class="sticky-title"
      :title="navTitle"
      @click-left="$router.back()"
    />

    <div v-if="loading" class="loading-wrap">
      <van-skeleton title :row="10" />
    </div>

    <template v-else-if="problem">
      <div class="info-bar card-shadow">
        <div class="info-item">
          <span class="label">{{ $t('problemDetail.id') }}</span>
          <span class="value">#{{ problem._id }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ $t('problemDetail.timeLimit') }}</span>
          <span class="value">{{ timeLimit }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ $t('problemDetail.memoryLimit') }}</span>
          <span class="value">{{ problem.memory_limit }}MB</span>
        </div>
        <div class="info-item">
          <span class="label">{{ $t('problemDetail.difficulty') }}</span>
          <van-tag :type="diffTagType(problem.difficulty)" size="medium">{{ diffLabel(problem.difficulty) }}</van-tag>
        </div>
      </div>

      <div class="content">
        <h1 class="problem-title">{{ problem.title }}</h1>

        <study-tools :problem="problem" />
        <problem-statement :problem="problem" class="sheet" />
      </div>
    </template>

    <van-empty v-else :description="$t('problemDetail.loadFailed')" />

    <div class="bottom-bar" v-if="problem">
      <van-button type="primary" color="var(--brand)" block round @click="openSubmit">
        {{ $t('studio.open') }}
      </van-button>
    </div>

    <code-workspace v-if="showSubmit" :problem="problem" :language="language" v-model="code"
                    :busy="submitting" @language="onLangConfirm" @close="showSubmit = false" @submit="submitCode" />
  </div>
</template>

<script>
import api from '@/api'
import submissionEditor from '@/utils/submissionEditor'
import StudyTools from '@/components/StudyTools.vue'

export default {
  name: 'ProblemDetail',
  mixins: [submissionEditor],
  components: { StudyTools },
  data () {
    return {
      problemId: this.$route.params.id,
      loading: true,
      problem: null,
      showSubmit: false,
      submitting: false
    }
  },
  computed: {
    navTitle () {
      return this.problem && this.problem._id ? '#' + this.problem._id : this.$t('problemDetail.navTitle')
    },
    languages () {
      return this.problem && this.problem.languages ? this.problem.languages.slice() : []
    },
    timeLimit () {
      if (!this.problem) return ''
      const ms = this.problem.time_limit
      if (!ms && ms !== 0) return ''
      return ms >= 1000 ? (ms / 1000) + 's' : ms + 'ms'
    }
  },
  created () {
    this.fetchProblem()
  },
  methods: {
    async fetchProblem () {
      this.loading = true
      try {
        const res = await api.getProblem(this.problemId)
        this.problem = (res && res.data && res.data.data) || null
      } catch (e) {
        this.problem = null
      } finally {
        this.loading = false
      }
    },
    openSubmit () {
      if (this.problem) this.editDraft(this.problem)
    },
    diffLabel (d) {
      const map = {
        Low: this.$t('problems.easy'),
        Mid: this.$t('problems.medium'),
        High: this.$t('problems.hard')
      }
      return map[d] || this.$t('problems.unclassified')
    },
    diffTagType (d) {
      return { Low: 'success', Mid: 'warning', High: 'danger' }[d] || 'default'
    }
  }
}
</script>

<style lang="scss" scoped>
.problem-detail-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 80px;
}

.loading-wrap {
  padding: 12px;
}

.info-bar {
  display: flex;
  flex-wrap: wrap;
  background: #fff;
  margin: 8px;
  border-radius: 10px;
  padding: 12px 8px;

  .info-item {
    width: 50%;
    display: flex;
    align-items: center;
    padding: 4px 8px;

    .label {
      font-size: 12px;
      color: #969799;
      margin-right: 6px;
    }

    .value {
      font-size: 14px;
      color: #323233;
      font-weight: 500;
    }
  }
}

.content {
  padding: 0 12px;
}

.problem-title {
  font-size: 18px;
  font-weight: 700;
  color: #323233;
  line-height: 1.4;
  margin: 4px 0 12px;
}

.sheet { padding: 14px; border-radius: 16px; background: white; }

.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 8px 12px;
  background: #fff;
  box-shadow: 0 -1px 6px rgba(0, 0, 0, 0.06);
  padding-bottom: calc(8px + constant(safe-area-inset-bottom));
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
  z-index: 10;
}

</style>
