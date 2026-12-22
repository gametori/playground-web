# 겜토리 🐿️

브라우저 게임을 골라 바로 플레이하는 홈페이지입니다. [겜토리](https://github.com/gametori/playground-web)와 [VELOCE](https://github.com/gametori/veloce-racing)는 각각 공개 저장소에서 독립적으로 개발하고 배포합니다. 홈에서 게임을 제안하면 GitHub Issues 작성 화면이 열립니다. 내용을 확인하고 직접 제출하세요.

## 설치

Node.js 22.14 이상이 필요합니다. 22.x를 권장합니다. 홈페이지는 Next.js 16, TypeScript, Tailwind CSS로 만들었습니다.

```sh
mkdir -p gametori
cd gametori
git clone https://github.com/gametori/playground-web.git
cd playground-web
npm ci
```

## 로컬 실행

홈페이지만 보려면 `npm run dev`를 실행하고 [겜토리](http://127.0.0.1:3000)를 여세요.

**VELOCE도 함께 실행**하려면 `playground-web` 폴더에서 아래 명령을 실행하세요. 이미 빌드한 `../games/veloce-racing`이 있으면 마지막 줄만 실행하면 됩니다. 기존 경로인 `../racing-game`, `../veloce-racing`도 지원합니다.

```sh
mkdir -p ../games
git clone https://github.com/gametori/veloce-racing.git ../games/veloce-racing
(cd ../games/veloce-racing && npm ci && npm run build)
npm run dev:local
```

[겜토리](http://127.0.0.1:3000)에서 플레이를 누르면 [VELOCE](http://127.0.0.1:5178)가 열립니다. 이미 실행 중인 VELOCE는 그대로 사용합니다. Ctrl+C로 종료하면 이번에 시작한 서버만 닫힙니다.

## 카탈로그 연결과 배포

브라우저는 처음에 [기본 게임 목록](app/games.json)을 표시하고 페이지를 열 때마다 카탈로그 서비스에서 최신 목록을 가져옵니다. 서버에 연결할 수 없거나 5초 안에 유효한 응답을 받지 못하면 기본 목록을 유지합니다. 정상 응답이 빈 배열이면 등록된 게임이 없다고 안내합니다.

- **로컬**에서는 카탈로그 서버가 실행 중일 때 `http://127.0.0.1:18082/api/v1/games`를 조회합니다. 게임 실행 주소는 `id`가 일치하는 기본 목록의 `localUrl`을 우선합니다.
- **배포**할 때는 `npm run check`로 타입 검사, 테스트, 빌드를 마친 뒤 `out/` 전체를 웹 루트에 올리세요. 같은 호스트의 `GET /api/v1/games`를 카탈로그 서비스로 전달하세요. 게임의 공개 HTTPS 주소는 `url`에 넣습니다. 비어 있으면 준비 중 안내가 표시됩니다.

DB에서 게임 목록을 바꾸면 새로고침으로 반영됩니다. 기본 목록이나 정적 자산을 수정하면 다시 빌드하세요.

홈페이지 빌드에는 게임 서버가 포함되지 않습니다. VELOCE 멀티플레이는 게임 호스트의 `/ws` 연결이 필요합니다. 서킷별 링크는 게임 주소 뒤에 `?track=costa`, `?track=alpine`, `?track=dunes`를 붙입니다.

## 이미지와 글꼴

- [VELOCE 서킷 사진](https://github.com/gametori/veloce-racing/tree/main/assets) 세 장과 [주행 경로](https://github.com/gametori/veloce-racing/blob/main/src/simulation/track.ts)를 사용했습니다. 코스 윤곽선은 각 경로를 21m 간격으로 샘플링한 SVG입니다.
- [대표 이미지](public/veloce.webp)는 이탈리아 해안 서킷을 달리는 포뮬러 차량을 그린 홍보용 일러스트입니다.
- Pretendard, Jua, Unbounded 글꼴과 Lucide 아이콘의 [라이선스](public/licenses.txt)를 함께 배포합니다.
