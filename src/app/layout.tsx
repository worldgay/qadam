import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Qadam — шаг за шагом",
  description: "Помощник для детей с РАС: бытовые дела по шагам, подсказки, которые подстраиваются, и прогресс для родителя и специалиста.",
  appleWebApp: { capable: true, title: "Qadam", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0F4C5C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
