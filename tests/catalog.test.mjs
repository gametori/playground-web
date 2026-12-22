import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import games from '../app/games.json' with { type: 'json' }
import { circuits, matches, playUrl } from '../app/catalog.ts'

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
