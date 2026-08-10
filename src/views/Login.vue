<template>
  <div class="login-page">
    <van-nav-bar title="登录" left-arrow @click-left="goBack" />

    <div class="login-content">
      <div class="logo-circle">OJ</div>
      <div class="login-title">登录</div>
      <div class="login-subtitle">知识图谱OJ · 智能编程学习平台</div>

      <div class="form-card">
        <van-cell-group :border="false">
          <van-field
            v-model="form.username"
            clearable
            left-icon="manager-o"
            placeholder="请输入用户名"
            @keyup.enter="onLogin"
          />
          <van-field
            v-model="form.password"
            type="password"
            left-icon="lock"
            placeholder="请输入密码"
            @keyup.enter="onLogin"
          />
        </van-cell-group>
      </div>

      <van-button
        class="login-btn"
        type="primary"
        block
        round
        :loading="submitting"
        @click="onLogin"
      >
        登录
      </van-button>

      <div class="register-link" @click="goRegister">还没有账号？立即注册</div>
    </div>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Login',
  data () {
    return {
      form: {
        username: '',
        password: ''
      },
      submitting: false
    }
  },
  methods: {
    goBack () {
      this.$router.push('/')
    },
    goRegister () {
      this.$router.push('/register')
    },
    async onLogin () {
      const { username, password } = this.form
      if (!username || !password) {
        this.$toast.fail('请输入用户名和密码')
        return
      }
      this.submitting = true
      try {
        await api.login({ username, password })
        this.$toast.success('登录成功')
        this.$router.push('/user')
      } catch (e) {
        // error toast is handled by the api interceptor
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: calc(100vh - 50px);
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #1e3a8a 0%, #1e40af 100%);
}

.login-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.logo-circle {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.15);
  border: 2px solid rgba(255, 255, 255, 0.6);
  color: #fff;
  font-size: 26px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}

.login-title {
  color: #fff;
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 6px;
}

.login-subtitle {
  color: rgba(255, 255, 255, 0.8);
  font-size: 13px;
  margin-bottom: 28px;
}

.form-card {
  width: 100%;
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
}

.login-btn {
  height: 48px;
  font-size: 16px;
  font-weight: 500;
}

.register-link {
  margin-top: 18px;
  min-height: 44px;
  padding: 0 8px;
  display: flex;
  align-items: center;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
}
</style>
