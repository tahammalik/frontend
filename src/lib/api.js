import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401 with token refresh
let isRefreshing = false
let refreshSubscribers = []

function onRefreshed(token) {
  refreshSubscribers.forEach((cb) => cb(token))
  refreshSubscribers = []
}

function addRefreshSubscriber(cb) {
  refreshSubscribers.push(cb)
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve) => {
          addRefreshSubscriber((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            resolve(api(originalRequest))
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(
          `${API_BASE}/v1/auth/refresh`,
          {},
          { withCredentials: true }
        )
        const { access_token } = res.data
        localStorage.setItem('access_token', access_token)
        api.defaults.headers.common.Authorization = `Bearer ${access_token}`
        onRefreshed(access_token)
        isRefreshing = false
        return api(originalRequest)
      } catch (refreshError) {
        isRefreshing = false
        localStorage.removeItem('access_token')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  }
)

// Auth API
export const authApi = {
  signup: (data) => api.post('/v1/auth/signup', data),
  login: (data) => {
    const params = new URLSearchParams()
    params.append('username', data.username)
    params.append('password', data.password)
    return api.post('/v1/auth/login', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
  },
  logout: () => api.post('/v1/auth/logout'),
  me: () => api.get('/v1/auth/me'),
}

// Workspace API
export const workspaceApi = {
  create: (data) => api.post('/v1/workspace/create', data),
  current: () => api.get('/v1/workspace/current'),
  delete: (id) => api.delete(`/v1/workspace/delete/${id}`),
  invite: (data) => api.post('/v1/workspace/invite', data),
  acceptInvite: (data) => api.post('/v1/workspace/invite/accept', data),
}

// Teams API
export const teamApi = {
  create: (data) => api.post('/v1/teams/create', data),
  list: () => api.get('/v1/teams/show'),
  delete: (id) => api.delete(`/v1/teams/delete/${id}`),
  assignUser: (userId, teamId) => api.post(`/v1/teams/assign/${userId}/${teamId}`),
  projects: (teamId) => api.get(`/v1/teams/${teamId}/assigned-projects`),
}

// Projects API
export const projectApi = {
  create: (data) => api.post('/v1/projects/create', data),
  list: () => api.get('/v1/projects/show'),
  update: (id, data) => api.patch(`/v1/projects/update/${id}`, data),
  delete: (id) => api.delete(`/v1/projects/delete/${id}`),
  assignTeam: (projectId, teamId) => api.post(`/v1/projects/assign/${projectId}/${teamId}`),
}

// Tasks API
export const taskApi = {
  create: (data) => api.post('/v1/task/create', data),
  list: () => api.get('/v1/task/show'),
  update: (id, data) => api.patch(`/v1/task/update/${id}`, data),
  delete: (id) => api.delete(`/v1/task/delete/${id}`),
  progress: () => api.get('/v1/task/progress'),
}
