import { useEffect, useState } from 'react'
import { AuthContext } from './authContext.js'

const STORAGE_KEY = 'est_stage_auth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && parsed.user) setUser(parsed.user)
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    } finally {
      setReady(true)
    }
  }, [])

  function loginUser(session) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    setUser(session.user)
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, ready, loginUser, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
