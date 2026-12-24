import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "ZURI — Discover your next look", description: "Ugandan fashion, boutiques and independent labels in one place." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
