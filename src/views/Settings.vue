<template>
  <div class="settings-page">
    <van-nav-bar title="设置" left-arrow @click-left="$router.back()" fixed placeholder />

    <!-- 修改密码 -->
    <van-cell-group title="修改密码" class="section">
      <van-field
        v-model="pwdForm.old_password"
        type="password"
        label="旧密码"
        placeholder="请输入旧密码"
        clearable
      />
      <van-field
        v-model="pwdForm.new_password"
        type="password"
        label="新密码"
        placeholder="不少于6位"
        clearable
      />
      <van-field
        v-model="pwdForm.confirm_password"
        type="password"
        label="确认密码"
        placeholder="请再次输入新密码"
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
        提交修改
      </van-button>
    </div>

    <!-- 修改头像 -->
    <van-cell-group title="修改头像" class="section">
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
              选择图片
            </van-button>
          </van-uploader>
          <div class="avatar-tip">支持 JPG / PNG，建议尺寸 200x200</div>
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
        上传头像
      </van-button>
    </div>

    <!-- 关于 -->
    <van-cell-group title="关于" class="section">
      <van-cell title="版本号" :value="version" />
      <van-cell title="应用名称" value="GraphOnlineJudge" />
    </van-cell-group>
  </div>
</template>

<script>
import api from '@/api'
import { Toast } from 'vant'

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
      defaultAvatar: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="%23ebedf0"/><circle cx="40" cy="30" r="12" fill="%23c8c9cc"/><path d="M16 70c0-14 11-24 24-24s24 10 24 24" fill="%23c8c9cc"/></svg>'
    }
  },
  created () {
    this.loadUser()
  },
  methods: {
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
        Toast.fail('图片读取失败')
      }
    },
    async onUpdateAvatar () {
      if (!this.avatarData) {
        Toast('请先选择图片')
        return
      }
      this.avatarLoading = true
      try {
        await api.updateProfile({ avatar: this.avatarData })
        Toast.success('头像更新成功')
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
        Toast('请填写所有字段')
        return
      }
      if (new_password.length < 6) {
        Toast.fail('新密码不少于6位')
        return
      }
      if (new_password !== confirm_password) {
        Toast.fail('两次密码不一致')
        return
      }
      this.pwdLoading = true
      try {
        await api.changePassword({ old_password, new_password })
        Toast.success('密码修改成功')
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
