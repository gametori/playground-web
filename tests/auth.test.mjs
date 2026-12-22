import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadSession, changeSession } from '../app/auth.ts'

const site = 'https://games.example.org'
const signal = new AbortController().signal
const start = { enabled: true, account: null, clientId: 'web', nonce: 'first', csrfToken: 'initial' }
const member = { enabled: true, account: { id: 'player' }, clientId: null, nonce: null, csrfToken: 'next' }
const guest = { signedIn: false, clientId: 'web', nonce: 'first', csrfToken: 'initial' }
const signedIn = { signedIn: true, csrfToken: 'next' }

test('세션 조회는 배포 사이트의 동일 출처와 지정한 개발 호스트만 사용한다', async () => {
  for (const [origin, base] of [
    [site, ''],
    ['http://127.0.0.1:3000', 'http://127.0.0.1:18081'],
    ['http://localhost:3000', 'http://localhost:18081'],
    ['https://localhost.example.org:3000', ''],
  ]) {
    const calls = []
    const session = await loadSession(origin, signal, async (path, options) => {
      calls.push([path, options])
      return Response.json(start)
    })
    assert.deepEqual(calls, [[base + '/api/v1/auth/session', {
      credentials: 'include', cache: 'no-store', redirect: 'error', signal,
    }]])
    assert.deepEqual(session, guest)
  }
})

test('인증이 꺼져 있거나 세션이 불완전하면 로그인 UI를 활성화하지 않는다', async () => {
  for (const request of [
    () => Promise.reject(new Error('offline')),
    () => new Response('invalid'),
    () => Response.json(start, { status: 503 }),
    () => Response.json({ ...start, enabled: false }),
    () => Response.json({ ...start, account: {} }),
    () => Response.json({ ...start, clientId: null }),
    () => Response.json({ ...start, nonce: ' ' }),
    () => Response.json({ ...member, csrfToken: null }),
  ]) {
    assert.equal(await loadSession(site, signal, request), null)
  }
})

test('로그인은 JSON 본문과 CSRF 헤더를 사용하고 새 세션의 CSRF 토큰만 유지한다', async () => {
  const calls = []
  const result = await changeSession(site, guest, 'example', async (path, options) => {
    calls.push([path, options])
    return calls.length === 1 ? new Response(null, { status: 204 }) : Response.json(member)
  })
  assert.deepEqual(calls.map(([path]) => path), ['/api/v1/auth/google', '/api/v1/auth/session'])
  const [, options] = calls[0]
  assert.equal(options.method, 'POST')
  assert.equal(options.credentials, 'include')
  assert.equal(options.redirect, 'error')
  assert.equal(options.headers.get('X-CSRF-TOKEN'), 'initial')
  assert.equal(options.headers.get('Content-Type'), 'application/json')
  assert.deepEqual(JSON.parse(options.body), { credential: 'example' })
  assert.deepEqual(result, { session: signedIn, failed: false })
})

test('로그인이 거절되면 인증 정보를 재전송하지 않고 새 nonce로 다시 시작한다', async () => {
  const paths = []
  const result = await changeSession(site, guest, 'expired', async (path) => {
    paths.push(path)
    return paths.length === 1 ? new Response(null, { status: 401 }) : Response.json({ ...start, nonce: 'second' })
  })
  assert.deepEqual(paths, ['/api/v1/auth/google', '/api/v1/auth/session'])
  assert.deepEqual(result, { session: { ...guest, nonce: 'second' }, failed: true })
})

test('로그아웃은 최신 CSRF 토큰으로 요청한 후 비회원 세션을 조회한다', async () => {
  const calls = []
  const result = await changeSession(site, signedIn, undefined, async (path, options) => {
    calls.push([path, options])
    return calls.length === 1 ? new Response(null, { status: 204 }) : Response.json(start)
  })
  assert.deepEqual(calls.map(([path]) => path), ['/api/v1/auth/logout', '/api/v1/auth/session'])
  const [, options] = calls[0]
  assert.equal(options.method, 'POST')
  assert.equal(options.credentials, 'include')
  assert.equal(options.headers.get('X-CSRF-TOKEN'), 'next')
  assert.equal(options.body, undefined)
  assert.deepEqual(result, { session: guest, failed: false })
})

test('연결이 끊겨 로그아웃을 확인할 수 없으면 로그아웃 버튼을 유지한다', async () => {
  const offline = async () => { throw new Error('offline') }
  assert.deepEqual(await changeSession(site, signedIn, undefined, offline), { session: signedIn, failed: true })
})
