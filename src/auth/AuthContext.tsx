import { useCallback, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../api/authApi'
import { AuthContext } from './auth-context'
import { clearToken, readToken, writeToken } from './tokenStorage'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readToken())

  const persist = useCallback((next: string) => {
    writeToken(next)
    setToken(next)
  }, [])

  const login = useCallback(
    async (email: string, senha: string) => {
      const response = await authApi.login(email, senha)
      persist(response.token)
    },
    [persist],
  )

  const register = useCallback(
    async (email: string, senha: string) => {
      const response = await authApi.registro(email, senha)
      persist(response.token)
    },
    [persist],
  )

  const logout = useCallback(() => {
    clearToken()
    setToken(null)
  }, [])

  const value = useMemo(
    () => ({
      token,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
    }),
    [token, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
