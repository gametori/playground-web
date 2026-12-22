import type { Metadata } from 'next'
import '@fontsource-variable/unbounded'
import '@fontsource/jua/400.css'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './globals.css'

export const metadata: Metadata = {
  title: '겜토리 | 브라우저 게임 오락실',
  description:
    '겜토리에서 즐길 게임을 골라 보세요. 첫 번째 게임 VELOCE에서 키보드나 손동작으로 서킷을 달려 보세요.',
  icons: { icon: '/tori.svg' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Translation extensions can add a language class to the root before React starts.
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
