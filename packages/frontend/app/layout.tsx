import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AuthProvider } from '@/components/auth-provider';

const manrope = localFont({
  src: [
    { path: '../fonts/manrope-400-normal.074249b78d.woff', weight: '400', style: 'normal' },
    { path: '../fonts/manrope-700-normal.7e0f71edb8.woff', weight: '700', style: 'normal' },
  ],
  variable: '--font-manrope',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#064e3b',
  colorScheme: 'light',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://soilsista.org'),
  title: {
    default: 'Soil Sista — Farm Intelligence & Mapping',
    template: '%s | Soil Sista',
  },
  description:
    'Register your farm, map boundaries on satellite imagery, and generate instant Farm Overviews and Needs Summaries for the Soil Sista pilot.',
  applicationName: 'Soil Sista',
  keywords: [
    'Soil Sista',
    'farm onboarding',
    'satellite mapping',
    'agriculture',
    'Caribbean',
    'farm management',
  ],
  authors: [{ name: 'Soil Sista' }],
  creator: 'Soil Sista',
  publisher: 'Soil Sista',
  openGraph: {
    type: 'website',
    siteName: 'Soil Sista',
    title: 'Soil Sista — Farm Intelligence & Mapping',
    description:
      'Map land boundaries using satellite imagery and generate instant Farm Overviews and Needs Summaries.',
    url: 'https://soilsista.org',
  },
  twitter: {
    card: 'summary',
    title: 'Soil Sista — Farm Intelligence & Mapping',
    description:
      'Map land boundaries using satellite imagery and generate instant Farm Overviews and Needs Summaries.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
