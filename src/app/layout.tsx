import type { Metadata } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import './globals.css';
import { BuildWiseProvider } from '@/components/providers/BuildWiseProvider';

export const metadata: Metadata = {
  title: 'BUILDWISE AI | Engineering Smarter Construction',
  description:
    'AI-powered construction intelligence platform combining IS 456/10262 concrete mix design, material price intelligence, cost estimation, site inspection, and project management.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="architectural-premium">
      <body className="min-h-screen antialiased selection:bg-[#E32636] selection:text-white">
        <BuildWiseProvider>{children}</BuildWiseProvider>
      </body>
    </html>
  );
}
