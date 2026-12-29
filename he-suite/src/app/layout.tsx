import type { Metadata, Viewport } from "next";
import { Noto_Sans_Myanmar, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

const myanmar = Noto_Sans_Myanmar({
  subsets: ["myanmar"],
  weight: ["400", "600", "700"],
  variable: "--font-myanmar",
});

export const metadata: Metadata = {
  title: "HE Solar Design Suite",
  description: "Installer solar design checks for Myanmar sites: loads, strings, cables, earth, yield, and payback.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#12352a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="my" className={`${sans.variable} ${myanmar.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
