/// <reference types="vite/client" />
import axios, { AxiosRequestConfig } from 'axios'

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '[::1]' ||
    window.location.hostname.startsWith('192.168.'))

// On local dev, always default to the local backend on port 8000
const API_BASE = isLocalhost
  ? import.meta.env.VITE_LOCAL_API_BASE_URL || 'http://localhost:8000/api/v1'
  : import.meta.env.VITE_API_BASE_URL || 'https://scnswf.onrender.com/api/v1'

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 65000,
})

let refreshPromise: Promise<string | null> | null = null

async function tryRefreshAccessToken(): Promise<string | null> {
  const refresh = localStorage.getItem('refresh_token')
  if (!refresh) return null

  if (!refreshPromise) {
    refreshPromise = axios
      .post<{ data?: { access?: string; accessToken?: string } }>(
        `${API_BASE}/auth/refresh`,
        { refresh },
        { headers: { 'Content-Type': 'application/json' }, timeout: 30000 }
      )
      .then((res) => {
        const token = res.data?.data?.accessToken || res.data?.data?.access || null
        if (token) {
          localStorage.setItem('access_token', token)
        }
        return token
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

function clearSessionAndRedirectIfProtected() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('auth_user')
  window.dispatchEvent(new Event('authChange'))

  if (typeof window !== 'undefined') {
    const path = window.location.pathname
    const isProtected =
      path.startsWith('/admin') ||
      path.startsWith('/portal') ||
      path.startsWith('/profile') ||
      path.startsWith('/dashboard')

    if (isProtected && !path.startsWith('/login')) {
      const next = encodeURIComponent(path + window.location.search)
      window.location.replace(`/login?next=${next}`)
    }
  }
}

// Request interceptor — attach JWT
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — silent refresh on 401, otherwise clean logout/redirect on protected routes
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalConfig = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
    const status = error.response?.status
    const url = originalConfig?.url || ''

    const isAuthAttempt =
      url.includes('/auth/login') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/register') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/reset-password')

    if (status === 401 && originalConfig && !originalConfig._retry && !isAuthAttempt) {
      originalConfig._retry = true
      const newToken = await tryRefreshAccessToken()
      if (newToken) {
        originalConfig.headers = {
          ...(originalConfig.headers || {}),
          Authorization: `Bearer ${newToken}`,
        }
        return apiClient.request(originalConfig)
      }
      clearSessionAndRedirectIfProtected()
    }

    return Promise.reject(error)
  }
)

export default apiClient
