<template>
  <div class="login-page">
    <van-nav-bar :title="title" left-arrow @click-left="goBack" />
    <div class="login-content">
      <div class="logo-circle">OJ</div>
      <div class="login-title">{{ title }}</div>
      <div class="login-subtitle">{{ $t('login.brand') }}</div>

      <van-loading v-if="register && checking" color="white" />
      <p v-else-if="register && !allowed" class="notice">
        {{ configFailed ? $t('common.networkError') : $t('login.closed') }}
      </p>
      <form v-else class="auth-form" @submit.prevent="submit">
        <div class="form-card">
          <van-field v-model.trim="form.username" name="username" autocomplete="username"
                     clearable left-icon="manager-o" :placeholder="$t('login.usernamePlaceholder')"
                     @input="twoFactor = false; form.tfa_code = ''" />
          <van-field v-if="register" v-model.trim="form.email" type="email" name="email" autocomplete="email"
                     maxlength="64" left-icon="envelop-o" :placeholder="$t('login.email')" />
          <van-field v-model="form.password" name="password" type="password" left-icon="lock"
                     :autocomplete="register ? 'new-password' : 'current-password'"
                     :placeholder="$t('login.passwordPlaceholder')" />
          <van-field v-if="twoFactor" v-model.trim="form.tfa_code" name="tfa_code" inputmode="numeric"
                     autocomplete="one-time-code" left-icon="shield-o" :placeholder="$t('login.twoFactor')" />
          <template v-if="register">
            <van-field v-model="repeat" type="password" name="confirm" autocomplete="new-password"
                       left-icon="lock" :placeholder="$t('login.repeat')" />
            <van-field v-model.trim="form.captcha" name="captcha" autocomplete="off" center
                       left-icon="photo-o" :placeholder="$t('login.captcha')">
              <template #button>
                <button class="captcha" type="button" :disabled="loadingImage || submitting"
                        :aria-label="$t('login.newImage')" @click="refreshCaptcha">
                  <img v-if="image" :src="image" :alt="$t('login.captcha')" @error="image = ''" />
                  <span v-else>{{ $t(loadingImage ? 'common.loading' : 'common.retry') }}</span>
                </button>
              </template>
            </van-field>
          </template>
        </div>
        <div v-if="register" class="agreement">
          <van-checkbox v-model="agreed" icon-size="17px">{{ $t('login.agree') }}</van-checkbox>
          <button type="button" @click="showTerms = true">{{ $t('login.terms') }}</button>
        </div>
        <van-button class="login-btn" type="primary" color="#1e3a8a" block round native-type="submit"
                    :disabled="register && (!image || loadingImage)" :loading="submitting">
          {{ register ? title : $t('login.loginBtn') }}
        </van-button>
      </form>
      <van-button v-if="configFailed" plain size="small" @click="loadConfig">{{ $t('common.retry') }}</van-button>
      <router-link v-if="register || allowed" class="register-link"
                   :to="{ name: register ? 'login' : 'register', query: $route.query }" replace>
        {{ register ? $t('login.back') : $t('login.noAccount') + $t('login.goRegister') }}
      </router-link>
    </div>
    <van-popup v-model="showTerms" round closeable position="bottom" class="terms">
      <AgreementContent />
    </van-popup>
  </div>
</template>

<script>
import api from '@/api'
import AgreementContent from '@/components/AgreementContent.vue'

export default {
  name: 'Login',
  components: { AgreementContent },
  data () {
    return {
      form: { username: '', password: '', email: '', captcha: '', tfa_code: '' },
      repeat: '', image: '', loadingImage: false, checking: true, configFailed: false,
      allowed: false, agreed: false, showTerms: false, twoFactor: false, submitting: false
    }
  },
  computed: {
    register () { return this.$route.name === 'register' },
    title () { return this.$t(this.register ? 'common.register' : 'common.login') },
    destination () {
      const next = this.$route.query.next
      if (typeof next === 'string' && /^\/(?![/\\])/.test(next)) {
        const route = this.$router.match(next)
        if (route.name && !['register', 'login', 'unavailable'].includes(route.name)) return route.fullPath
      }
      return '/user'
    }
  },
  created () { this.loadConfig() },
  methods: {
    goBack () { this.$router.replace(this.register ? { name: 'login', query: this.$route.query } : '/') },
    async loadConfig () {
      this.checking = true
      this.configFailed = false
      try {
        const { data } = await api.getWebsiteConf()
        this.allowed = data.data.allow_register === true
        if (this.allowed && this.register) this.refreshCaptcha()
      } catch {
        this.configFailed = true
      } finally {
        this.checking = false
      }
    },
    async refreshCaptcha () {
      if (this.loadingImage) return
      this.loadingImage = true
      this.image = this.form.captcha = ''
      try {
        const { data } = await api.getCaptcha()
        this.image = data.data
      } catch {
        // Keep the retry button available.
      } finally {
        this.loadingImage = false
      }
    },
    async submit () {
      if (this.submitting) return
      const { username, password, email, captcha, tfa_code } = this.form
      const warn = key => this.$toast.fail(this.$t('login.' + key))
      if (!username || !password) return warn('fillBoth')
      if (this.register) {
        if (!this.allowed || this.loadingImage || !this.image) return
        if (username.length > 32 || password.length < 6 || !email) return warn('invalid')
        if (this.repeat !== password) return warn('mismatch')
        if (!captcha) return warn('captcha')
        if (!this.agreed) return warn('acceptTerms')
      } else if (this.twoFactor && !tfa_code) return warn('twoFactor')
      this.submitting = true
      try {
        if (this.register) {
          await api.register({ username, password, email, captcha })
          this.$toast.success(this.$t('login.registered'))
          this.$router.replace({ name: 'login', query: this.$route.query })
        } else {
          await api.login({ username, password, ...(this.twoFactor ? { tfa_code } : {}) })
          await this.$store.dispatch('fetchUserInfo')
          this.$toast.success(this.$t('login.loginSuccess'))
          this.$router.replace(this.destination)
        }
      } catch (e) {
        if (this.register) this.refreshCaptcha()
        else if (e.data && e.data.data === 'tfa_required') {
          this.twoFactor = true
          this.$toast(this.$t('login.twoFactor'))
        }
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
.auth-form { width: 100%; max-width: 420px; }
.captcha {
  display: block; width: 100px; height: 36px; border: 0; border-radius: 5px;
  color: #174ca3; background: #eef4ff;
  img { width: 100%; height: 100%; object-fit: contain; }
}
.terms { max-height: 80vh; padding: 24px 10px; }
.notice { color: white; margin-bottom: 16px; }
.agreement {
  display: flex; align-items: center; flex-wrap: wrap; gap: 4px;
  font-size: 13px; margin-bottom: 16px;
  ::v-deep .van-checkbox__label { color: white; }
  button { color: white; background: none; border: none; text-decoration: underline; }
}
</style>
