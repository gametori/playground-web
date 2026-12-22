import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import games from '../app/games.json' with { type: 'json' }
import { circuits, loadCatalog, matches, playUrl } from '../app/catalog.ts'

const veloce = games.find((game) => game.id === 'veloce')
test('게임 ID가 고유하고 이미지와 실행 주소가 있다', () => {
  assert.equal(new Set(games.map((game) => game.id)).size, games.length)
  for (const game of games) {
    assert.ok(existsSync('public' + game.cover))
    assert.ok(playUrl(game, 'localhost'))
    if (game.url) assert.ok(playUrl(game, 'games.example.org'))
  }
})
test('홈과 각 서킷은 VELOCE의 로컬 서버로 연결한다', () => {
  assert.equal(playUrl(veloce, '127.0.0.1'), 'http://127.0.0.1:5178/')
  assert.deepEqual(
    circuits.map((track) => track.id),
    ['costa', 'alpine', 'dunes'],
  )
  for (const track of circuits) {
    assert.equal(playUrl(veloce, 'localhost', track.id), 'http://127.0.0.1:5178/?track=' + track.id)
    for (const ext of ['svg', 'webp']) assert.ok(existsSync('public/circuits/' + track.id + '.' + ext))
  }
})
test('외부에서는 로컬 주소를 노출하지 않고 등록한 HTTPS 주소만 연다', () => {
  for (const url of ['', 'http://test.example', 'https://localhost/', 'javascript:alert(0)', 'bad url']) {
    assert.equal(playUrl({ ...veloce, url }, 'games.example.org'), null)
  }
  const game = { ...veloce, url: 'https://race.example.org/?event=1' }
  assert.equal(playUrl(game, 'games.example.org', 'dunes'), 'https://race.example.org/?event=1&track=dunes')
})
test('제목과 한글, 장르, 조작 방식으로 검색할 수 있다', () => {
  for (const term of [' vELocE ', '벨로체', '레이싱  웹캠', '']) assert.ok(matches(veloce, term))
  assert.equal(matches(veloce, '농구'), false)
})

test('서버 목록을 우선하고 로컬 실행 주소는 앱에 등록된 값만 사용한다', async () => {
  const signal = new AbortController().signal
  const remote = { ...veloce, title: 'New title', localUrl: 'http://127.0.0.1:4000/' }
  const added = { ...remote, id: 'puzzle', url: 'https://puzzle.example.org/' }
  const [first, second] = await loadCatalog('localhost', games, signal, async (path) => {
    assert.equal(path, 'http://127.0.0.1:18082/api/v1/games')
    return Response.json([remote, added])
  })
  assert.equal(first.title, remote.title)
  assert.equal(first.localUrl, veloce.localUrl)
  assert.equal(second.localUrl, undefined)
  assert.equal(playUrl(second, 'localhost'), added.url)
})

test('배포 환경에서 같은 호스트의 API가 빈 배열을 보내면 게임을 표시하지 않는다', async () => {
  const list = await loadCatalog('games.example.org', games, new AbortController().signal, async (path) => {
    assert.equal(path, '/api/v1/games')
    return Response.json([])
  })
  assert.deepEqual(list, [])
})

test('서비스 장애나 잘못된 응답에도 정적 목록으로 실행한다', async () => {
  const requests = [
    () => Promise.reject(new Error('offline')),
    () => new Response(null, { status: 503 }),
    () => new Response('not JSON'),
    () => Response.json([veloce, veloce]),
    () => Response.json([{ ...veloce, instructions: [null] }]),
    () => Response.json([{ id: 'missing-fields' }]),
  ]
  for (const request of requests) {
    const list = await loadCatalog('127.0.0.1', games, new AbortController().signal, request)
    assert.equal(list, games)
  }
})
