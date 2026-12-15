import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Web Animation Master — 3D Motion Showcase Editor',
  description:
    'Production-grade 3D motion showcase editor with 61 animation templates, keyframing, media uploads and MP4/WebM/PNG export.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-screen w-screen flex flex-col overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}