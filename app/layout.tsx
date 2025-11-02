import type { Metadata } from 'next';
import './globals.css';
import Link from 'next/link';
import RegisterSW from './register-sw';

export const metadata: Metadata = {
  title: 'Couple Chat',
  description: 'Simple private messenger for two',
  themeColor: '#0ea5e9',
  manifest: '/manifest.webmanifest'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0ea5e9" />
        <link rel="icon" href="/icon.svg" />
      </head>
      <body>
        <RegisterSW />
        <header className="appHeader">
          <Link href="/" className="brand">?? Couple Chat</Link>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
