import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "로드맵 캔버스 | 전체 슬라이드",
  description: "경영 영역 × 단계 전환 슬라이드 한눈에 보기",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
