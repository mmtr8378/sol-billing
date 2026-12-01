import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "合同会社Sol Home | 見積・請求・入金管理",
  description:
    "合同会社Sol Home専用の見積書・請求書・領収書・入金消込管理Webアプリケーション",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800&family=Noto+Sans+JP:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen sol-sun-bg antialiased">{children}</body>
    </html>
  );
}
