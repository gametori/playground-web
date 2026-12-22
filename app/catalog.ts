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
