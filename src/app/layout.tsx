import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Biyuya",
  applicationName: "Biyuya",
  appleWebApp: { title: "Biyuya" },
  icons: {
    icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  description: "Tu registro personal de gastos.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#102C3C" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-UY">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
