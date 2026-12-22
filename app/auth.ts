export type Session =
  | { signedIn: false; clientId: string; nonce: string; csrfToken: string }
  | { signedIn: true; csrfToken: string }

function identityBase(origin: string) {
  if (origin === 'http://127.0.0.1:3000') return 'http://127.0.0.1:18081'
  if (origin === 'http://localhost:3000') return 'http://localhost:18081'
  return ''
}

function nonblank(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

async function readSession(response: Response): Promise<Session | null> {
  if (response.status !== 200) return null
  const data = await response.json()
  if (data?.enabled !== true || !nonblank(data.csrfToken)) return null
  const { account, clientId, nonce, csrfToken } = data
  if (nonblank(account?.id)) return { signedIn: true, csrfToken }
  if (account !== null || !nonblank(clientId) || !nonblank(nonce)) return null
  return { signedIn: false, clientId, nonce, csrfToken }
}

const options = { credentials: 'include', redirect: 'error', cache: 'no-store' } as const

export async function loadSession(origin: string, signal: AbortSignal, request = fetch) {
  try {
    const response = await request(identityBase(origin) + '/api/v1/auth/session', { ...options, signal })
    return await readSession(response)
  } catch {
    return null
  }
}

export async function changeSession(origin: string, session: Session, credential?: string, request = fetch) {
  const path = session.signedIn ? '/api/v1/auth/logout' : '/api/v1/auth/google'
  let completed = false
  try {
    const headers = new Headers({ 'X-CSRF-TOKEN': session.csrfToken })
    if (!session.signedIn) headers.set('Content-Type', 'application/json')
    const response = await request(identityBase(origin) + path, {
      ...options,
      method: 'POST',
      headers,
      body: session.signedIn ? undefined : JSON.stringify({ credential }),
      signal: AbortSignal.timeout(10000),
    })
    completed = response.status === 204
  } catch {
    // A lost response may still have changed the server session.
  }

  // Both actions rotate the session. A rejected login may also consume the nonce.
  const current = await loadSession(origin, AbortSignal.timeout(5000), request)
  if (current) return { session: current, failed: current.signedIn === session.signedIn }
  if (session.signedIn && !completed) return { session, failed: true }
  return { session: null, failed: !session.signedIn }
}
