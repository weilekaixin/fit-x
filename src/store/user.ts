/* ============================================================
 * 用户 store（pinia）—— token 持久化 + 当前用户 + 登录/登出。
 * token 存 uni.storage，App onLaunch 时 restore()。
 * ============================================================ */
import { defineStore } from 'pinia'
import { api } from '@/api'
import type { User, AuthResult } from '@/api/types'

const TOKEN_KEY = 'fit_token'

interface State {
  token: string
  user: User | null
}

export const useUserStore = defineStore('user', {
  state: (): State => ({ token: '', user: null }),
  getters: {
    loggedIn: (s) => !!s.token
  },
  actions: {
    restore() {
      try {
        const t = uni.getStorageSync(TOKEN_KEY)
        if (t) this.token = t
      } catch {}
    },
    setAuth(res: AuthResult) {
      this.token = res.token
      this.user = res.user
      uni.setStorageSync(TOKEN_KEY, res.token)
    },
    // 微信授权登录
    async wechatLogin() {
      const { code } = await uniLogin()
      const res = await api.wechatLogin(code)
      this.setAuth(res)
      return res
    },
    // 账号密码登录（微信非必须）
    async accountLogin(account: string, password: string) {
      const res = await api.accountLogin(account, password)
      this.setAuth(res)
      return res
    },
    // 账号密码注册（微信非必须）
    async register(account: string, password: string) {
      const res = await api.register(account, password)
      this.setAuth(res)
      return res
    },
    async refreshProfile() {
      this.user = await api.getProfile()
    },
    logout() {
      this.token = ''
      this.user = null
      try { uni.removeStorageSync(TOKEN_KEY) } catch {}
    }
  }
})

function uniLogin(): Promise<{ code: string }> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: (r) => resolve({ code: r.code }),
      fail: reject
    })
  })
}
