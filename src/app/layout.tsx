import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'DayFlow — Your day, in rhythm',
  description: 'A personal scheduler that plans around your routines, deadlines, and priorities.',
  applicationName: 'DayFlow',
};

export const viewport: Viewport = {
  themeColor: '#111a2a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
