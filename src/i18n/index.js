import Vue from 'vue'
import VueI18n from 'vue-i18n'
// Vant 组件库多语言（按钮/日历等内置文案）
import { Locale as VantLocale } from 'vant'
import vantEnUS from 'vant/lib/locale/lang/en-US'
import vantZhCN from 'vant/lib/locale/lang/zh-CN'

import zhCN from './zh-CN'
import enUS from './en-US'

Vue.use(VueI18n)

// 与 PC 端一致的持久化 key，便于两端正则化联动（互不强制）
export const LANGUAGE_KEY = 'ojm_language'

export const languages = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' }
]

const messages = {
  'zh-CN': zhCN,
  'en-US': enUS
}

export function getSavedLanguage () {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_KEY)
    // 兼容历史遗留的非法值，只认受支持的语言
    return saved && messages[saved] ? saved : 'zh-CN'
  } catch (e) {
    return 'zh-CN'
  }
}

export function saveLanguage (locale) {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, locale)
  } catch (e) {
    // localStorage 不可用时忽略
  }
}

// 同步 Vant 组件库语言
export function applyVantLocale (locale) {
  if (locale === 'en-US') {
    VantLocale.use('en-US', vantEnUS)
    VantLocale('en-US')
  } else {
    VantLocale.use('zh-CN', vantZhCN)
    VantLocale('zh-CN')
  }
}

export function setupI18n () {
  const locale = getSavedLanguage()
  applyVantLocale(locale)
  return new VueI18n({
    locale,
    fallbackLocale: 'zh-CN',
    silentTranslationWarn: true, // 缺词条时回退中文而不刷控制台警告
    messages
  })
}

const i18n = setupI18n()

// 运行时切换语言（组件内调用 this.$i18n.locale 赋值后需同步 Vant，统一走此方法）
export function setLanguage (locale) {
  if (!messages[locale]) return
  i18n.locale = locale
  applyVantLocale(locale)
  saveLanguage(locale)
}

export default i18n
