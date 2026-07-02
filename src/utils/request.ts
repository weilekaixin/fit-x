/* ============================================================
 * 统一请求层 —— 跨端(uni.request 在 mp/H5/App 通用)
 *  - 自动附加 Authorization: Bearer <token>
 *  - 解包统一响应体 { code, msg, data }；code≠0 抛业务错误
 *  - 401 自动跳登录
 *  - BASE_URL 上线前改成你的后端网关；小程序需在「开发管理→服务器域名」把它加为 request 合法域名
 * ============================================================ */
import { useUserStore } from '@/store/user'

// TODO(上线): 改成真实网关。开发期可用本地/测试域名。
export const BASE_URL = 'https://api.example.com/api'

export interface ApiResp<T = unknown> {
  code: number
  msg: string
  data: T
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

export function request<T = unknown>(method: Method, path: string, data?: Record<string, any>): Promise<T> {
  const user = useUserStore()
  return new Promise<T>((resolve, reject) => {
    uni.request({
      url: BASE_URL + path,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        ...(user.token ? { Authorization: `Bearer ${user.token}` } : {})
      },
      success: (res) => {
        const status = res.statusCode
        if (status === 401) {
          user.logout()
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error('未登录或登录已过期'))
          return
        }
        const body = res.data as ApiResp<T>
        if (status >= 200 && status < 300 && body && body.code === 0) {
          resolve(body.data)
        } else {
          const msg = (body && body.msg) || `请求失败(${status})`
          uni.showToast({ title: msg, icon: 'none' })
          reject(new Error(msg))
        }
      },
      fail: (err) => {
        uni.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
        reject(err)
      }
    })
  })
}

export const http = {
  get: <T = unknown>(path: string, params?: Record<string, any>) => request<T>('GET', withQuery(path, params)),
  post: <T = unknown>(path: string, body?: Record<string, any>) => request<T>('POST', path, body),
  put: <T = unknown>(path: string, body?: Record<string, any>) => request<T>('PUT', path, body),
  del: <T = unknown>(path: string, body?: Record<string, any>) => request<T>('DELETE', path, body)
}

function withQuery(path: string, params?: Record<string, any>): string {
  if (!params) return path
  const q = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&')
  return q ? `${path}?${q}` : path
}
