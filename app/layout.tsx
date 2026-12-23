import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ZURI — Fashion. Discovered. Delivered.",
    template: "%s | ZURI",
  },
  description: "Discover Ugandan fashion brands, boutiques, clothing, shoes and accessories on ZURI. Find local style by category, location and budget.",
  applicationName: "ZURI",\n  icons: { icon: "/icon.svg", shortcut: "/icon.svg" },
  keywords: ["Ugandan fashion", "Kampala boutiques", "Uganda clothing", "fashion marketplace Uganda", "local fashion brands"],
  openGraph: {
    title: "ZURI — Fashion. Discovered. Delivered.",
    description: "Discover independent Ugandan fashion labels and boutiques in one place.",
    type: "website",
    locale: "en_UG",
    siteName: "ZURI",
  },
  twitter: {
    card: "summary",
    title: "ZURI — Fashion. Discovered. Delivered.",
    description: "Discover independent Ugandan fashion labels and boutiques in one place.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-UG"><body>{children}</body></html>;
}
