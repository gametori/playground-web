export type Game = {
  id: string
  title: string
  keywords: string[]
  genre: string
  players: string
  device: string
  about: string
  cover: string
  localUrl?: string
  url: string
  instructions?: string[][]
  tips?: string[]
}

export const circuits = [
  { id: 'costa', title: 'Costa Azzurra', country: '이탈리아', distance: '4.572' },
  { id: 'alpine', title: 'Alpen Ring', country: '오스트리아', distance: '4.837' },
  { id: 'dunes', title: 'Dune Sprint', country: '아랍에미리트', distance: '4.714' },
] as const

export type Track = (typeof circuits)[number]['id']
const loopback = (host: string) => ['localhost', '127.0.0.1', '[::1]'].includes(host)

const strings = (values: unknown): values is string[] =>
  Array.isArray(values) && values.every((value) => typeof value === 'string')

function isGame(value: unknown): value is Game {
  if (!value || typeof value !== 'object') return false
  const game = value as Partial<Game>
  const fields = [game.id, game.title, game.genre, game.players, game.device, game.about, game.cover]
  return (
    fields.every((field) => typeof field === 'string' && field.trim() !== '') &&
    typeof game.url === 'string' &&
    strings(game.keywords) &&
    (game.tips === undefined || strings(game.tips)) &&
    (game.instructions === undefined ||
      (Array.isArray(game.instructions) &&
        game.instructions.every((row) => strings(row) && row.length === 2)))
  )
}

export async function loadCatalog(host: string, fallback: Game[], signal: AbortSignal, request = fetch) {
  const path = '/api/v1/games'
  try {
    const response = await request(loopback(host) ? 'http://127.0.0.1:18082' + path : path, {
      signal,
      cache: 'no-store',
      credentials: 'omit',
    })
    if (!response.ok) return fallback
    const data: unknown = await response.json()
    if (!Array.isArray(data) || !data.every(isGame)) return fallback
    if (new Set(data.map((game) => game.id)).size !== data.length) return fallback
    // Only bundled entries may point to services on the player's own computer.
    const localUrls = new Map(fallback.map((game) => [game.id, game.localUrl]))
    return data.map((game) => ({ ...game, localUrl: localUrls.get(game.id) }))
  } catch {
    return fallback
  }
}

export function playUrl(game: Game, host: string, track?: Track) {
  const local = loopback(host) && Boolean(game.localUrl)
  const target = local ? game.localUrl : game.url
  if (!target || !URL.canParse(target)) return null
  const url = new URL(target)
  if (url.username || url.password) return null
  if (local) {
    if (!loopback(url.hostname) || !['http:', 'https:'].includes(url.protocol)) return null
  } else if (url.protocol !== 'https:' || loopback(url.hostname)) return null
  if (track && game.id === 'veloce') url.searchParams.set('track', track)
  return url.href
}

export function matches(game: Game, query: string) {
  const text = [game.title, game.genre, ...game.keywords].join(' ').toLowerCase()
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
