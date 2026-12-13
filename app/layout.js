import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import '@fontsource-variable/fraunces/opsz.css';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata = {
  title: { default: 'Rental Passport Rwanda', template: '%s · Rental Passport Rwanda' },
  description: 'Verified rental histories, tenant-controlled sharing and property performance for Rwanda.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
