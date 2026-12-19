import { useState, type FormEvent } from 'react'
import { ArrowLeft, BookHeart, MailCheck } from 'lucide-react'
import { getBackend, isBackendConfigured } from '../lib/backend'
import { RegionPicker, useRegion } from './Region'

interface AuthViewProps {
  initialMode: 'signin' | 'signup'
  inviteToken: string | null
  onBack: () => void
  onAuthenticated: () => void
}

export function AuthView({
  initialMode,
  inviteToken,
  onBack,
  onAuthenticated,
}: AuthViewProps) {
  const { t } = useRegion()
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const configured = isBackendConfigured()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)

    if (!configured) {
      setErrorMsg(
        'Amplify Gen 3 backend environment variables are not set. Start with `aws amplifygen3 local run` or deploy to Amplify.',
      )
      return
    }

    setLoading(true)
    try {
      const backend = getBackend()
      if (mode === 'signup') {
        const res = await backend.auth.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.trim().split('@')[0],
        })
        if (res.error) {
          setErrorMsg(res.error.message || 'Could not create account.')
          return
        }
        const signInRes = await backend.auth.signIn.email({
          email: email.trim(),
          password,
        })
        if (signInRes.error) {
          setErrorMsg(
            signInRes.error.message ||
              'Account created. Please sign in to continue.',
          )
          setMode('signin')
          return
        }
      } else {
        const res = await backend.auth.signIn.email({
          email: email.trim(),
          password,
        })
        if (res.error) {
          setErrorMsg(res.error.message || 'Invalid email or password.')
          return
        }
      }

      onAuthenticated()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 px-6 py-10">
      <div className="mx-auto max-w-md">
        <div className="float-right"><RegionPicker /></div>
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Back to OpenFamily')}
        </button>

        <div className="rounded-2xl border border-stone-200 bg-white p-7 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white">
              <BookHeart className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-stone-900">
                {mode === 'signin'
                  ? t('Sign in to OpenFamily')
                  : t('Create your OpenFamily account')}
              </h1>
              <p className="text-xs text-stone-500">
                {t('Preserve yesterday.')} {t('Organize today.')} {t('Write tomorrow.')}
              </p>
            </div>
          </div>

          {inviteToken && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                You have a family invitation link. Sign in or create an account
                using the invited email address to join.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  {t('Full Name')}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Elena Rivera"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-700">
                {t('Email Address')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                {t('Password')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('Minimum 8 characters')}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-amber-700 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60"
            >
              {loading
                ? t('Please wait...')
                : mode === 'signin'
                  ? t('Sign In')
                  : t('Create Account')}
            </button>
          </form>

          <div className="mt-5 border-t border-stone-100 pt-4 text-center text-xs text-stone-600">
            {mode === 'signin' ? (
              <>
                {t('New to OpenFamily?')}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup')
                    setErrorMsg(null)
                  }}
                  className="font-semibold text-amber-800 hover:underline"
                >
                  {t('Create Account')}
                </button>
              </>
            ) : (
              <>
                {t('Already have an account?')}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setErrorMsg(null)
                  }}
                  className="font-semibold text-amber-800 hover:underline"
                >
                  {t('Sign In')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
