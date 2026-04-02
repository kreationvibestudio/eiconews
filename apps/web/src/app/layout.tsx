import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eico News",
  description: "News from around the world",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-zinc-950">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="page-shell py-10 text-sm text-zinc-600">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>© {new Date().getFullYear()} Eico News</div>
              <div className="flex gap-4">
                <a className="hover:text-zinc-900" href="/category/news/">
                  News
                </a>
                <a className="hover:text-zinc-900" href="/category/tech/">
                  Tech
                </a>
                <a className="hover:text-zinc-900" href="/category/lifestyle/">
                  Lifestyle
                </a>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
