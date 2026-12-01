import type { Metadata, Viewport } from "next";
import { Jua, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import "./globals.css";

const jua = Jua({ variable: "--font-jua", weight: "400", subsets: ["latin"], preload: false });
const sans = Noto_Sans_KR({ variable: "--font-sans-kr", weight: ["400", "700", "900"], subsets: ["latin"], preload: false });
const serif = Noto_Serif_KR({ variable: "--font-serif-kr", weight: ["700", "900"], subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  title: "한자 놀이터",
  description: "8급~1급 한자 3,500자 · 카드로 익히고, 따라 쓰고, 퀴즈로 확인해요",
};

export const viewport: Viewport = {
  themeColor: "#E3F2FD",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} ${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
