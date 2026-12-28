import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ErrorMonitor } from '@/components/ErrorMonitor';
import { VideoHud } from '@/components/hud/VideoHud';

export const metadata: Metadata = {
  title: 'Yörünge — 3D Bilgi Yarışması',
  description:
    'Öğretmenlerin yapay zekâ ile saniyeler içinde yarışma hazırladığı, öğrencilerin 3D karakterlerle yarıştığı bilgi platformu.',
};

export const viewport: Viewport = {
  themeColor: '#070b1d',
  width: 'device-width',
  initialScale: 1,
};

/** Tema ve dil tercihini ilk boyamadan önce uygular (yanıp sönmeyi önler). */
const PREFS_SCRIPT = `(function(){try{var t=localStorage.getItem('yorunge:theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}else{document.documentElement.dataset.theme='dark';}var l=localStorage.getItem('yorunge:lang');if(l&&/^[a-z]{2}$/.test(l)){document.documentElement.lang=l;document.documentElement.dir=['ar','ur','fa','he'].indexOf(l)>=0?'rtl':'ltr';}document.documentElement.dataset.contrast=localStorage.getItem('yorunge:contrast')==='1'?'high':'normal';var f=localStorage.getItem('yorunge:fps');var weak=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2)||(navigator.deviceMemory&&navigator.deviceMemory<=2);document.documentElement.dataset.fps=f===null?(weak?'1':'0'):(f==='1'?'1':'0');}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body>
        <div className="bg-orbs" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="relative z-10">{children}</div>
        <VideoHud />
        <ErrorMonitor />
      </body>
    </html>
  );
}
