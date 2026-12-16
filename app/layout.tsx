import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Yörünge — 3D Güneş Sistemi Bilgi Yarışması',
  description:
    'Öğretmenlerin yapay zekâ ile saniyeler içinde yarışma hazırladığı, öğrencilerin 3D karakterlerle yarıştığı bilgi platformu.',
};

export const viewport: Viewport = {
  themeColor: '#070b1d',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
