import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Consensus — The scoreboard for cultural debates",
  description:
    "Vote, debate, and settle the score. Battle rap, sports, music, and every cultural argument worth having.",
  applicationName: "The Consensus",
  openGraph: {
    title: "The Consensus",
    description: "The definitive scoreboard for cultural debates.",
    type: "website",
  },
  themeColor: "#0A0A0B",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0A0A0B",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text font-sans antialiased">{children}</body>
    </html>
  );
}
