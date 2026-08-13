import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "QLdraw — design databases, tell their story",
    template: "%s · QLdraw",
  },
  description:
    "QLdraw is a canvas-first database design tool with a Schema Detective, a Time Machine, a Data Lab, and Schema Story mode.",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('qldraw-theme')||'light';var d=localStorage.getItem('qldraw-reduced-motion');var r=document.documentElement;if(t==='paper'||t==='ink'||t==='blueprint'){r.dataset.theme=t}else{delete r.dataset.theme}var dark=(t==='dark')||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches)||t==='ink';r.classList.toggle('dark',dark);if(d==='true'){r.setAttribute('data-reduced-motion','true')}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
