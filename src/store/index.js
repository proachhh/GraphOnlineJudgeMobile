import Vue from 'vue'
import Vuex from 'vuex'
import api from '@/api'

Vue.use(Vuex)

export default new Vuex.Store({
  state: {
    user: null,
    websiteConf: null
  },
  mutations: {
    SET_USER (state, user) {
      state.user = user
    },
    SET_WEBSITE_CONF (state, conf) {
      state.websiteConf = conf
    },
    CLEAR_USER (state) {
      state.user = null
    }
  },
  actions: {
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
