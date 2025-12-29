import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SpotifyProvider } from "@/lib/contexts/SpotifyContext";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Surtaal",
  description: "Raula Rappa Sorted - Bulk organize and manage your Spotify playlists",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-black text-white`}>
        <SpotifyProvider>
          {children}
          <Toaster position="bottom-right" />
        </SpotifyProvider>
      </body>
    </html>
  );
}
