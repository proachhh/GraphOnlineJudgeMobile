import Vue from 'vue'
import Vant from 'vant'
import 'vant/lib/index.css'
import 'katex/dist/katex.min.css'
import App from './App.vue'
import router from './router'
import store from './store'
import './styles/global.scss'

Vue.use(Vant)
Vue.config.productionTip = false

new Vue({
  router,
  store,
  render: h => h(App)
}).$mount('#app')
