import { lazy, useCallback, useEffect, useState } from 'react'
import { LandingView } from './components/LandingView'
import { getBackend, isBackendConfigured } from './lib/backend'

const DemoExperience = lazy(() => import('./components/DemoExperience').then(m => ({ default: m.DemoExperience })))
const FamilyDashboard = lazy(() => import('./components/FamilyDashboard').then(m => ({ default: m.FamilyDashboard })))
const AuthView = lazy(() => import('./components/AuthView').then(m => ({ default: m.AuthView })))

type Screen = 'landing' | 'demo' | 'auth' | 'dashboard'

interface SessionUser {
  id: string
  email: string
  name?: string | null
}

function readInviteTokenFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search)
  return params.get('invite')
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [user, setUser] = useState<SessionUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [inviteToken, setInviteToken] = useState<string | null>(() =>
    readInviteTokenFromUrl(),
  )

  const refreshSession = useCallback(async () => {
    if (!isBackendConfigured()) {
      setUser(null)
      setCheckingSession(false)
      return
    }
    try {
      const { data } = await getBackend().auth.getSession()
      const sessionUser = data?.session?.user as SessionUser | undefined
      if (sessionUser) {
        setUser(sessionUser)
        setScreen('dashboard')
      } else {
        setUser(null)
      }
    } catch {
      setUser(null)
    } finally {
      setCheckingSession(false)
    }
  }, [])

  useEffect(() => {
    void refreshSession()
  }, [refreshSession])

  function clearInviteToken() {
    setInviteToken(null)
    const url = new URL(window.location.href)
    url.searchParams.delete('invite')
    window.history.replaceState({}, '', url.toString())
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
        Checking session...
      </div>
    )
  }

  if (user && screen === 'dashboard') {
    return (
      <FamilyDashboard
        user={user}
        initialInviteToken={inviteToken}
        onClearInviteToken={clearInviteToken}
        onSignedOut={() => {
          setUser(null)
          setScreen('landing')
        }}
      />
    )
  }

  if (screen === 'demo') {
    return (
      <DemoExperience
        onBack={() => setScreen('landing')}
        onSignIn={() => {
          setAuthMode('signin')
          setScreen('auth')
        }}
      />
    )
  }

  if (screen === 'auth') {
    return (
      <AuthView
        initialMode={authMode}
        inviteToken={inviteToken}
        onBack={() => setScreen('landing')}
        onAuthenticated={() => void refreshSession()}
      />
    )
  }

  return (
    <LandingView
      hasInviteToken={Boolean(inviteToken)}
      onOpenDemo={() => setScreen('demo')}
      onOpenAuth={(mode) => {
        setAuthMode(mode)
        setScreen('auth')
      }}
    />
  )
}
