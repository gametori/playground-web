import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { LogOut, X } from 'lucide-react'
import { changeSession, loadSession, type Session } from './auth'

interface GoogleIdentity {
  initialize(options: { client_id: string; nonce: string; callback: (result: { credential: string }) => void }): void
  renderButton(target: HTMLElement, options: Record<string, string>): void
  disableAutoSelect(): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

export function AuthControl() {
  const [session, setSession] = useState<Session | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const wide = useRef<HTMLDivElement>(null)
  const compact = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 5000)
    loadSession(location.origin, controller.signal).then((result) => {
      window.clearTimeout(timer)
      if (!controller.signal.aborted) setSession(result)
    })
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [])

  async function submit(credential?: string) {
    if (!session || pending) return
    setPending(true)
    setError('')
    const result = await changeSession(location.origin, session, credential)
    if (result.failed) {
      const action = session.signedIn ? '로그아웃' : 'Google 로그인'
      setError(action + '을 확인하지 못했어요. ' + (result.session ? '다시 시도해 주세요.' : '새로고침해 주세요.'))
    } else if (session.signedIn) {
      window.google?.accounts?.id?.disableAutoSelect()
    }
    setSession(result.session)
    setPending(false)
  }

  function ready() {
    const google = window.google?.accounts?.id
    const target = wide.current
    if (!session || session.signedIn || !target || !compact.current || !google) return
    google.initialize({
      client_id: session.clientId,
      nonce: session.nonce,
      callback: ({ credential }) => {
        if (target === wide.current && credential) submit(credential)
      },
    })
    const options = { theme: 'filled_black', size: 'large', shape: 'pill', locale: 'ko', text: 'signin_with' }
    google.renderButton(target, { ...options, type: 'standard' })
    google.renderButton(compact.current, { ...options, type: 'icon' })
  }

  if (!session && !error) return null
  return (
    <div className="auth relative">
      {pending ? (
        <span role="status">처리 중</span>
      ) : session?.signedIn ? (
        <button className="auth-action" aria-label="로그아웃" onClick={() => submit()}>
          <LogOut size={16} />
          <span>로그아웃</span>
        </button>
      ) : session && (
        <>
          <Script
            key={session.nonce}
            src="https://accounts.google.com/gsi/client?hl=ko"
            onReady={ready}
            onError={() => setSession(null)}
          />
          <div className="google-wide" ref={wide} />
          <div className="google-compact" ref={compact} />
        </>
      )}
      {error && (
        <div className="auth-error absolute flex items-center" role="alert">
          {error}
          <button aria-label="인증 안내 닫기" onClick={() => setError('')}><X size={17} /></button>
        </div>
      )}
    </div>
  )
}
