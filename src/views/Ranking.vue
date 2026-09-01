<template>
  <div class="ranking-page">
    <van-nav-bar :title="$t('m.ranking.title')" left-arrow @click-left="$router.back()" />

    <van-list
      v-model="loading"
      :finished="finished"
      :finished-text="$t('m.common.noMore')"
      @load="onLoad"
    >
      <div class="podium" v-if="topThree.length > 0">
        <div class="podium-col" v-if="topThree[1]">
          <van-image round width="48" height="48" :src="avatarOf(topThree[1])" class="podium-avatar silver" />
          <div class="podium-name">{{ nameOf(topThree[1]) }}</div>
          <div class="podium-num">{{ solvedOf(topThree[1]) }} AC</div>
          <div class="podium-bar silver">2</div>
        </div>
        <div class="podium-col gold-col" v-if="topThree[0]">
          <van-image round width="60" height="60" :src="avatarOf(topThree[0])" class="podium-avatar gold" />
          <div class="podium-name">{{ nameOf(topThree[0]) }}</div>
          <div class="podium-num">{{ solvedOf(topThree[0]) }} AC</div>
          <div class="podium-bar gold">1</div>
        </div>
        <div class="podium-col" v-if="topThree[2]">
          <van-image round width="48" height="48" :src="avatarOf(topThree[2])" class="podium-avatar bronze" />
          <div class="podium-name">{{ nameOf(topThree[2]) }}</div>
          <div class="podium-num">{{ solvedOf(topThree[2]) }} AC</div>
          <div class="podium-bar bronze">3</div>
        </div>
      </div>

      <div
        v-for="item in restList"
        :key="keyOf(item)"
        class="rank-item"
      >
        <div class="rank-no">{{ item._rank }}</div>
        <van-image round width="36" height="36" :src="avatarOf(item)" />
        <div class="info">
          <div class="name">{{ nameOf(item) }}</div>
          <div class="sub">{{ $t('m.ranking.subCount', { n: subOf(item) }) }}</div>
        </div>
        <div class="solved">
          <span class="num">{{ solvedOf(item) }}</span>
          <span class="label">AC</span>
        </div>
      </div>
    </van-list>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Ranking',
  data () {
    return {
      list: [],
      loading: false,
      finished: false,
      offset: 0,
      limit: 20,
      defaultAvatar: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" fill="%23ebedf0"/><circle cx="20" cy="15" r="6" fill="%23c8c9cc"/><path d="M8 36c0-7 5-12 12-12s12 5 12 12" fill="%23c8c9cc"/></svg>'
    }
  },
  computed: {
    topThree () {
      return this.list.slice(0, 3)
    },
    restList () {
      return this.list.slice(3)
    }
  },
  methods: {
    keyOf (item) {
      return item.userId || item.uid || item.id || item._rank
    },
    nameOf (item) {
      return item.username || item.nickname || this.$t('m.ranking.anonymous')
    },
    avatarOf (item) {
      return item.avatar || item.avatarUrl || this.defaultAvatar
    },
    solvedOf (item) {
      if (item.solved != null) return item.solved
      if (item.ac != null) return item.ac
      if (item.solvedNumber != null) return item.solvedNumber
      return 0
    },
    subOf (item) {
      if (item.submissionNumber != null) return item.submissionNumber
      if (item.submissions != null) return item.submissions
      if (item.totalSubmissions != null) return item.totalSubmissions
      return 0
    },
    async onLoad () {
      try {
        const res = await api.getRanking({ offset: this.offset, limit: this.limit })
        const body = res && res.data
        const payload = body && body.data
        let items = []
        if (Array.isArray(payload)) items = payload
        else if (payload && Array.isArray(payload.list)) items = payload.list
        else if (payload && Array.isArray(payload.rows)) items = payload.rows
        else if (payload && Array.isArray(payload.data)) items = payload.data

        const startRank = this.offset
        items.forEach((it, i) => {
          it._rank = startRank + i + 1
        })
        this.list.push(...items)
        this.offset += items.length

        if (items.length < this.limit) {
          this.finished = true
        }
      } catch (e) {
        this.finished = true
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.ranking-page {
  min-height: 100vh;
  background: #f7f8fa;
}

.podium {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 16px 12px 8px;
  background: linear-gradient(180deg, #1e3a8a 0%, #2563eb 60%, #f7f8fa 100%);

  .podium-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 33.3%;
    color: #fff;

    .podium-avatar {
      border: 3px solid rgba(255, 255, 255, 0.85);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

      &.gold { border-color: #ffd700; }
      &.silver { border-color: #d7d7d7; }
      &.bronze { border-color: #cd7f32; }
    }

    .podium-name {
      margin-top: 6px;
      font-size: 13px;
      font-weight: 600;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .podium-num {
      font-size: 11px;
      opacity: 0.9;
      margin-top: 2px;
    }

    .podium-bar {
      margin-top: 6px;
      width: 80%;
      border-radius: 6px 6px 0 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 700;
      color: #fff;

      &.gold {
        height: 56px;
        background: linear-gradient(180deg, #ffd700, #f0a500);
        color: #7a4b00;
      }
      &.silver {
        height: 42px;
        background: linear-gradient(180deg, #d7d7d7, #b0b0b0);
        color: #555;
      }
      &.bronze {
        height: 34px;
        background: linear-gradient(180deg, #cd7f32, #a05a1c);
      }
    }

    &.gold-col {
      margin-bottom: 8px;
    }
  }
}

.rank-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #f2f3f5;

  .rank-no {
    width: 28px;
    text-align: center;
    font-size: 15px;
    font-weight: 600;
    color: #969799;
    flex-shrink: 0;
  }

  .van-image {
    flex-shrink: 0;
    margin: 0 10px 0 6px;
  }

  .info {
    flex: 1;
    overflow: hidden;

    .name {
      font-size: 14px;
      font-weight: 500;
      color: #323233;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .sub {
      margin-top: 2px;
      font-size: 12px;
      color: #969799;
    }
  }

  .solved {
    text-align: right;
    flex-shrink: 0;

    .num {
      font-size: 16px;
      font-weight: 700;
      color: #1e3a8a;
    }

    .label {
      margin-left: 2px;
      font-size: 11px;
      color: #969799;
    }
  }
}
</style>
