'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  Gamepad2,
  Heart,
  Info,
  Keyboard,
  Lightbulb,
  Monitor,
  Play,
  Search,
  Users,
  X,
  Zap,
} from 'lucide-react'
import catalog from './games.json'
import { circuits, loadCatalog, matches, playUrl, type Game, type Track } from './catalog'
import { AuthControl } from './AuthControl'

const pages = { home: '홈', games: '전체 게임', favorites: '찜한 게임' }
type Page = keyof typeof pages
type Modal = { type: 'search' } | { type: 'info' | 'offline'; game: Game }
const ideas =
  'https://github.com/gametori/playground-web/issues/new?title=' +
  encodeURIComponent('[게임 제안] ') +
  '&body=' +
  encodeURIComponent('어떤 게임을 만들어 볼까요?\n\n몇 명이 어떻게 플레이하면 재미있을지 알려 주세요!')

function Brand() {
  return (
    <a className="brand flex items-center" href="#home" aria-label="겜토리 홈">
      <img src="/tori.svg" alt="" width="50" height="50" />
      겜토리
    </a>
  )
}

function Specs({ game }: { game: Game }) {
  return (
    <div className="specs flex items-center">
      <span>
        <Gamepad2 />
        {game.genre}
      </span>
      <span>
        <Users />
        {game.players}
      </span>
      <span>
        <Monitor />
        {game.device}
      </span>
    </div>
  )
}

function Tracks({ play, info }: { play: (track: Track) => void; info: () => void }) {
  return (
    <section className="tracks" aria-labelledby="circuits-heading">
      <div className="row-title flex items-center justify-between">
        <h2 id="circuits-heading" className="flex items-center">
          <svg viewBox="0 0 28 28" width="28" height="28" fill="currentColor" aria-hidden="true">
            <path d="M5 3H3v23h2V3Zm2 1q4-2 9 0t10 0v4q-5 2-10 0T7 8v4q4-2 9 0t10 0v4q-5 2-10 0T7 16Z" />
            <path d="M12 3v13m9 2V5" stroke="currentColor" strokeWidth="4.8" className="checker" />
          </svg>
          서킷 바로가기
        </h2>
        <button className="guide flex items-center" onClick={info}>
          <Keyboard size={18} />
          조작법 보기
          <ChevronRight size={15} />
        </button>
      </div>
      <div className="track-grid grid md:grid-cols-3">
        {circuits.map((track) => (
          <button
            key={track.id}
            className="track relative overflow-hidden text-left"
            onClick={() => play(track.id)}
            aria-label={track.title + ' 서킷 플레이'}
          >
            <img
              className="photo absolute inset-0"
              src={'/circuits/' + track.id + '.webp'}
              alt=""
              width="800"
              height="450"
            />
            <img
              className="course absolute"
              src={'/circuits/' + track.id + '.svg'}
              alt=""
              width="60"
              height="48"
            />
            <span className="track-info absolute">
              <span className="location flex items-center">
                <i className={'flag ' + track.id} />
                {track.country}
                <b />
                {track.distance} km
              </span>
              <strong>{track.title}</strong>
            </span>
            <span className="open-track absolute grid place-items-center">
              <ArrowUpRight size={20} />
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const [games, setGames] = useState<Game[]>(catalog)
  const featured = games[0]
  const [page, setPage] = useState<Page>('home')
  const [saved, setSaved] = useState<string[]>([])
  const [modal, setModal] = useState<Modal | null>(null)
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)

  function search() {
    setQuery('')
    setModal({ type: 'search' })
  }

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 5000)
    loadCatalog(location.hostname, catalog, controller.signal).then((list) => {
      window.clearTimeout(timer)
      if (!controller.signal.aborted) setGames(list)
    })
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [])

  useEffect(() => {
    function navigate() {
      const key = location.hash.slice(1)
      setPage(key === 'games' || key === 'favorites' ? key : 'home')
      setModal(null)
      window.scrollTo(0, 0)
    }
    function shortcut(event: KeyboardEvent) {
      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !dialog.current?.open) {
        event.preventDefault()
        search()
      }
    }
    navigate()
    try {
      const ids: unknown = JSON.parse(localStorage.getItem('gametori.saved') ?? '[]')
      if (Array.isArray(ids)) setSaved(ids.filter((id) => typeof id === 'string'))
    } catch {
      /* Keep favorites in memory when storage is unavailable. */
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])

  useEffect(() => {
    if (modal) {
      dialog.current?.showModal()
      if (modal.type === 'search') searchInput.current?.focus()
    } else dialog.current?.close()
  }, [modal])

  function launch(game: Game, track?: Track) {
    const href = playUrl(game, location.hostname, track)
    if (!href) return setModal({ type: 'offline', game })
    location.assign(href)
  }

  function favorite(game: Game) {
    const active = saved.includes(game.id)
    function toggle() {
      const next = active ? saved.filter((id) => id !== game.id) : [...saved, game.id]
      setSaved(next)
      try {
        localStorage.setItem('gametori.saved', JSON.stringify(next))
      } catch {
        /* Session only. */
      }
    }
    return (
      <button
        onClick={toggle}
        aria-pressed={active}
        aria-label={game.title + (active ? ' 찜 해제' : ' 찜하기')}
        className="heart"
      >
        <Heart size={21} fill={active ? 'currentColor' : 'none'} />
      </button>
    )
  }

  function gameRows(list: Game[]) {
    return (
      <ul className="game-rows">
        {list.map((game) => (
          <li key={game.id} className="flex items-center">
            <button
              className="game-preview flex items-center text-left min-w-0 flex-1"
              onClick={() => setModal({ type: 'info', game })}
            >
              <img width="144" height="82" alt="" src={game.cover} />
              <span>
                <strong>{game.title}</strong>
                <span>
                  {game.genre} · {game.players}
                </span>
              </span>
            </button>
            {favorite(game)}
            <button className="play small" onClick={() => launch(game)} aria-label={game.title + ' 플레이'}>
              <Play fill="currentColor" /> <span>플레이</span>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  const visibleGames = page === 'favorites' ? games.filter((game) => saved.includes(game.id)) : games
  const results = games.filter((game) => matches(game, query))
  const info = () => setModal({ type: 'info', game: featured })
  return (
    <>
      <header>
        <div className="wrap topbar flex items-center">
          <Brand />
          <nav className="flex" aria-label="메인 메뉴">
            {Object.entries(pages).map(([id, text]) => (
              <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>
                {text}
              </a>
            ))}
          </nav>
          <div className="actions flex items-center ml-auto">
            <button className="search flex items-center" onClick={search} aria-label="게임 검색">
              <Search size={18} />
              <span>게임 검색</span>
              <kbd>/</kbd>
            </button>
            <a
              className="idea flex items-center"
              href={ideas}
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub에서 게임 제안하기"
              aria-label="게임 제안"
            >
              <Lightbulb size={18} />
              <span>게임 제안</span>
            </a>
            <AuthControl />
          </div>
        </div>
      </header>

      <main className="wrap">
        {!games.length ? (
          <section className="empty text-center">
            <Gamepad2 size={36} />
            <h1>아직 등록된 게임이 없어요</h1>
            <p>새 게임이 등록되면 여기서 바로 플레이할 수 있어요.</p>
          </section>
        ) : page === 'home' ? (
          <>
            <section className="hero relative overflow-hidden flex items-center" aria-labelledby="feature">
              <img
                className="hero-art absolute inset-0"
                src={featured.cover}
                alt=""
                width="2060"
                height="763"
                fetchPriority="high"
              />
              <div className="hero-content relative">
                <span className="pick inline-flex items-center">
                  <Zap size={15} fill="currentColor" />
                  겜토리 PICK
                </span>
                <h1 id="feature" className={featured.id === 'veloce' ? 'racing-title' : ''}>
                  {featured.title}
                </h1>
                <Specs game={featured} />
                <p>{featured.about}</p>
                <div className="buttons flex items-center">
                  <button className="play" onClick={() => launch(featured)}>
                    <Play size={19} fill="currentColor" />
                    지금 플레이
                  </button>
                  <button className="info" onClick={info}>
                    <Info size={19} />
                    게임 정보
                  </button>
                  {favorite(featured)}
                </div>
              </div>
            </section>
            {featured.id === 'veloce' && <Tracks play={(track) => launch(featured, track)} info={info} />}
            {games.length > 1 && (
              <section className="library">
                <h2>더 많은 게임</h2>
                {gameRows(games.slice(1))}
              </section>
            )}
          </>
        ) : (
          <section className="library">
            <h1>
              {pages[page]} <span>{visibleGames.length}</span>
            </h1>
            {visibleGames.length ? (
              gameRows(visibleGames)
            ) : (
              <div className="empty text-center">
                <Heart size={36} />
                <h2>아직 찜한 게임이 없어요</h2>
                <p>마음에 드는 게임에 하트를 눌러 모아 보세요.</p>
                <a href="#games">
                  전체 게임 보기 <ChevronRight size={17} />
                </a>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="wrap flex items-center justify-between">
        <span>© 겜토리</span>
        <a href="https://github.com/gametori" target="_blank" rel="noopener noreferrer">
          GitHub <ArrowUpRight size={15} />
        </a>
      </footer>

      <dialog
        ref={dialog}
        aria-labelledby="dialog-title"
        onCancel={() => setModal(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setModal(null)
        }}
      >
        <div className="sheet">
          <button className="close" aria-label="닫기" onClick={() => setModal(null)}>
            <X size={22} />
          </button>
          {modal?.type === 'search' && (
            <>
              <h2 id="dialog-title">게임 검색</h2>
              <label className="query flex items-center">
                <Search size={20} />
                <input
                  type="search"
                  aria-label="게임 이름 또는 장르"
                  placeholder="게임 이름 또는 장르로 검색"
                  ref={searchInput}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              {results.length ? (
                gameRows(results)
              ) : (
                <p className="no-results" role="status">
                  검색 결과가 없어요. 다른 이름이나 장르를 입력해 보세요.
                </p>
              )}
            </>
          )}
          {modal?.type === 'info' && (
            <>
              <h2 id="dialog-title">{modal.game.title} 게임 정보</h2>
              <Specs game={modal.game} />
              <p>{modal.game.about}</p>
              {modal.game.instructions && modal.game.instructions.length > 0 && (
                <>
                  <h3>
                    <Keyboard size={19} />
                    조작법
                  </h3>
                  <dl>
                    {modal.game.instructions.map(([action, keys]) => (
                      <div key={action} className="flex justify-between">
                        <dt>{action}</dt>
                        <dd>{keys}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
              {modal.game.tips?.map((tip) => (
                <p key={tip}>{tip}</p>
              ))}
              <button className="play w-full" onClick={() => launch(modal.game)}>
                <Play size={18} fill="currentColor" />
                지금 플레이
              </button>
            </>
          )}
          {modal?.type === 'offline' && (
            <>
              <h2 id="dialog-title">
                <CircleHelp /> 게임 준비 중
              </h2>
              <p>
                {modal.game.title}의 온라인 버전은 아직 준비 중이에요. 지금은 로컬에서만 플레이할 수 있어요.
              </p>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}
