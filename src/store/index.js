import Vue from 'vue'
import Vuex from 'vuex'
import api from '@/api'

Vue.use(Vuex)

let profileRequest

export default new Vuex.Store({
  state: {
    user: null,
    profileLoaded: false,
    websiteConf: null
  },
  mutations: {
    SET_USER (state, user) {
      state.profileLoaded = true
      state.user = user
    },
    SET_WEBSITE_CONF (state, conf) {
      state.websiteConf = conf
    },
    CLEAR_USER (state) {
      state.profileLoaded = true
      state.user = null
    }
  },
  actions: {
    ensureProfile ({ state, dispatch }, refresh = false) {
      if (profileRequest) return profileRequest
      if (!refresh && state.profileLoaded) return state.user
      profileRequest = dispatch('fetchUserInfo').finally(() => { profileRequest = null })
      return profileRequest
    },
    async fetchUserInfo ({ commit }) {
      try {
        const res = await api.getUserInfo()
        commit('SET_USER', res.data.data)
        return res.data.data
      } catch (e) {
        return null
      }
    }
  }
})
