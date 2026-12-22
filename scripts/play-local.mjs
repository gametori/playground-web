import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const host = '127.0.0.1'
const port = 5178
const url = `http://${host}:${port}`
const busy = `${url}을 다른 프로그램이 사용 중입니다. 포트를 비우고 다시 실행하세요.`

async function startVeloce() {
  let response
  try {
    response = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(1500) })
  } catch (error) {
    if (error.cause?.code !== 'ECONNREFUSED') throw new Error(busy)
  }
  if (response) {
    if (!response.ok || response.headers.get('x-game') !== 'veloce-costa-azzurra') throw new Error(busy)
    console.log(`실행 중인 VELOCE에 연결합니다. ${url}`)
    return
  }

  const game = ['games/veloce-racing', 'racing-game', 'veloce-racing']
    .map((name) => new URL(`../../${name}/`, import.meta.url))
    .find((root) =>
      ['scripts/serve.mjs', 'dist/index.html', 'runtime/rooms.mjs'].every((file) =>
        existsSync(new URL(file, root)),
      ),
    )
  if (!game) {
    throw new Error('../games/veloce-racing에서 npm ci && npm run build를 먼저 실행하세요.')
  }
  // Use the game's server directly so it never switches to a different port.
  const { server } = await import(new URL('scripts/serve.mjs', game))
  await once(server().listen(port, host), 'listening')
  console.log(`VELOCE  ${url}`)
}

try {
  await startVeloce()
  const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url))
  const web = spawn(process.execPath, [next, 'dev', '--hostname', host, '--port', '3000'], {
    stdio: 'inherit',
  })
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => web.kill(signal))
  const [code, signal] = await once(web, 'exit')
  // Exiting also closes any local race sockets we own, including WebSockets.
  process.exit(code ?? (signal === 'SIGINT' ? 130 : 1))
} catch (error) {
  console.error(error.code === 'EADDRINUSE' ? busy : error.message)
  process.exit(1)
}
