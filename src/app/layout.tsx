import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Biyuya | Tus gastos claros",
  description: "Biyuya, tu espacio personal para entender tus gastos.",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-UY">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
