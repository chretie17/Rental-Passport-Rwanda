import './globals.css';
import { AuthProvider } from '@/components/AuthProvider';
import Shell from '@/components/Shell';

export const metadata = {
  title: 'Rental Passport Rwanda',
  description: 'Verified rental history and property performance assessment system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Shell>{children}</Shell>
        </AuthProvider>
      </body>
    </html>
  );
}
