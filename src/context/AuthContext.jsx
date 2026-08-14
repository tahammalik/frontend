import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchUser = useCallback(async () => {
    try {
      const res = await authApi.me()
      setUser(res.data)
      return res.data
    } catch {
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem('access_token')
      if (token) {
        await fetchUser()
      }
      setLoading(false)
    }
    init()
  }, [fetchUser])

  const login = async (credentials) => {
    const res = await authApi.login(credentials)
    localStorage.setItem('access_token', res.data.access_token)
    const userData = await fetchUser()
    return userData
  }

  const signup = async (data) => {
    const res = await authApi.signup(data)
    return res.data
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {
      // ignore
    }
    localStorage.removeItem('access_token')
    setUser(null)
    setWorkspace(null)
  }

  const isAdmin = user?.role === 'admin'
  const isManager = user?.role === 'manager'
  const isUser = user?.role === 'user'
  const canManage = isAdmin || isManager

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        workspace,
        setWorkspace,
        loading,
        login,
        signup,
        logout,
        fetchUser,
        isAdmin,
        isManager,
        isUser,
        canManage,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
