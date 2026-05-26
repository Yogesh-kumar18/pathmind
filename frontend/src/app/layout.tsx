import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PathMind — AI Learning Execution System',
  description: 'Your AI-powered system for consistent, structured skill mastery.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased bg-pm-bg text-white">
        {children}
      </body>
    </html>
  );
}
