import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'ZURI — Fashion. Discovered. Delivered.', description: 'Discover Uganda’s next fashion favorites on ZURI.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }