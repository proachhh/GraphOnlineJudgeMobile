<template>
  <div class="settings-page">
    <van-nav-bar :title="$t('m.settings.title')" left-arrow @click-left="$router.back()" fixed placeholder />

    <!-- 通用：语言切换 -->
    <van-cell-group :title="$t('m.settings.general')" class="section">
      <van-cell
        :title="$t('m.common.language')"
        :value="currentLanguageLabel"
        is-link
        @click="showLangSheet = true"
      />
    </van-cell-group>

    <!-- 修改密码 -->
    <van-cell-group :title="$t('m.settings.changePassword')" class="section">
      <van-field
        v-model="pwdForm.old_password"
        type="password"
        :label="$t('m.settings.oldPassword')"
        :placeholder="$t('m.settings.oldPasswordPlaceholder')"
        clearable
      />
      <van-field
        v-model="pwdForm.new_password"
        type="password"
        :label="$t('m.settings.newPassword')"
        :placeholder="$t('m.settings.newPasswordPlaceholder')"
        clearable
      />
      <van-field
        v-model="pwdForm.confirm_password"
        type="password"
        :label="$t('m.settings.confirmPassword')"
        :placeholder="$t('m.settings.confirmPasswordPlaceholder')"
        clearable
      />
    </van-cell-group>
    <div class="action-bar">
      <van-button
        type="primary"
        color="#1e3a8a"
        block
        round
        :loading="pwdLoading"
        @click="onChangePassword"
      >
        {{ $t('m.common.submit') }}
      </van-button>
    </div>

    <!-- 修改头像 -->
    <van-cell-group :title="$t('m.settings.changeAvatar')" class="section">
      <div class="avatar-row">
        <van-image
          round
          width="80"
          height="80"
          fit="cover"
          :src="avatarPreview || defaultAvatar"
        />
        <div class="avatar-actions">
          <van-uploader
            :after-read="onAvatarRead"
            :max-count="1"
            :preview-image="false"
            accept="image/*"
          >
            <van-button
              icon="photo-o"
              type="primary"
              color="#1e3a8a"
              size="small"
              round
            >
              {{ $t('m.settings.chooseImage') }}
            </van-button>
          </van-uploader>
          <div class="avatar-tip">{{ $t('m.settings.avatarTip') }}</div>
        </div>
      </div>
    </van-cell-group>
    <div class="action-bar">
      <van-button
        type="primary"
        color="#1e3a8a"
        block
        round
        :loading="avatarLoading"
        :disabled="!avatarData"
        @click="onUpdateAvatar"
      >
        {{ $t('m.settings.uploadAvatar') }}
      </van-button>
    </div>

    <!-- 关于 -->
    <van-cell-group :title="$t('m.settings.about')" class="section">
      <van-cell :title="$t('m.settings.currentVersion')" :value="version" />
      <van-cell :title="$t('m.settings.appName')" value="GraphOnlineJudge" />
    </van-cell-group>

    <!-- 语言选择 -->
    <van-action-sheet
      v-model="showLangSheet"
      :actions="langActions"
      @select="onSelectLanguage"
    />
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'
import { languages, setLanguage } from '@/i18n'

export default {
  name: 'Settings',
  data () {
    return {
      pwdForm: {
        old_password: '',
        new_password: '',
        confirm_password: ''
      },
      pwdLoading: false,
      avatarData: '',
      avatarPreview: '',
      avatarLoading: false,
      version: 'v1.0.0',
      showLangSheet: false,
      defaultAvatar: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="%23ebedf0"/><circle cx="40" cy="30" r="12" fill="%23c8c9cc"/><path d="M16 70c0-14 11-24 24-24s24 10 24 24" fill="%23c8c9cc"/></svg>'
    }
  },
  computed: {
    currentLanguageLabel () {
      const lang = languages.find(l => l.value === this.$i18n.locale)
      return lang ? lang.label : ''
    },
    langActions () {
      return languages.map(l => ({
        name: langLabel(l, this.$i18n.locale),
        value: l.value
      }))
    }
  },
  created () {
    this.loadUser()
  },
  methods: {
    onSelectLanguage (action) {
      setLanguage(action.value)
      this.showLangSheet = false
      Toast.success(this.$t('m.settings.languageSwitched'))
    },
    async loadUser () {
      try {
        const res = await api.getUserInfo()
        const user = res.data.data
        if (user && (user.avatar || user.avatarUrl)) {
          this.avatarPreview = user.avatar || user.avatarUrl
        }
      } catch (e) {
        // 忽略，未登录时由全局拦截器处理
      }
    },
    fileToBase64 (file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
    },
    async onAvatarRead (fileItem) {
      const file = (fileItem && fileItem.file) || fileItem
      if (!file) return
      try {
        const base64 = await this.fileToBase64(file)
        this.avatarData = base64
        this.avatarPreview = base64
      } catch (e) {
        Toast.fail(this.$t('m.settings.imageReadFailed'))
      }
    },
    async onUpdateAvatar () {
      if (!this.avatarData) {
        Toast(this.$t('m.settings.chooseImageFirst'))
        return
      }
      this.avatarLoading = true
      try {
        await api.updateProfile({ avatar: this.avatarData })
        Toast.success(this.$t('m.settings.avatarUpdated'))
        this.avatarData = ''
        // 同步更新本地用户信息
        try {
          const res = await api.getUserInfo()
          if (res.data && res.data.data) {
            this.$store.commit('SET_USER', res.data.data)
          }
        } catch (e) {
          // 忽略同步错误
        }
      } catch (e) {
        // 错误提示由全局拦截器处理
      } finally {
        this.avatarLoading = false
      }
    },
    async onChangePassword () {
      const { old_password, new_password, confirm_password } = this.pwdForm
      if (!old_password || !new_password || !confirm_password) {
        Toast(this.$t('m.settings.fillAllFields'))
        return
      }
      if (new_password.length < 6) {
        Toast.fail(this.$t('m.settings.passwordTooShort'))
        return
      }
      if (new_password !== confirm_password) {
        Toast.fail(this.$t('m.settings.passwordMismatch'))
        return
      }
      this.pwdLoading = true
      try {
        await api.changePassword({ old_password, new_password })
        Toast.success(this.$t('m.settings.passwordChanged'))
        this.pwdForm = {
          old_password: '',
          new_password: '',
          confirm_password: ''
        }
      } catch (e) {
        // 错误提示由全局拦截器处理
      } finally {
        this.pwdLoading = false
      }
    }
  }
}

// 生成语言选项文案：当前语言高亮标记
function langLabel (lang, currentLocale) {
  return lang.value === currentLocale ? `${lang.label} ✓` : lang.label
}
</script>

<style lang="scss" scoped>
.settings-page {
  min-height: 100vh;
  background: #f7f8fa;
  padding-bottom: 30px;
}

.section {
  margin-top: 10px;
}

.action-bar {
  padding: 12px 16px;
}

.avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;

  .van-image {
    flex-shrink: 0;
    border: 1px solid #ebedf0;
  }

  .avatar-actions {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .avatar-tip {
    font-size: 12px;
    color: #969799;
    line-height: 1.4;
  }
}
</style>
