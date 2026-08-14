import type { Metadata } from "next";
import localFont from "next/font/local";
import { Shell } from "@/components/layout/shell";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";

const outfit = localFont({
  src: "./fonts/outfit-latin-wght-normal.woff2",
  variable: "--font-outfit",
  display: "swap",
  weight: "100 900",
});

const jetbrains = localFont({
  src: "./fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains",
  display: "swap",
  weight: "100 800",
});

export const metadata: Metadata = {
  title: "RoyaleLens",
  description: "Premium local Clash Royale analytics",
};

const themeBootScript = `
(function(){
  try {
    var stored = localStorage.getItem('rl-theme') || 'system';
    var dark = stored === 'dark' || (stored === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var theme = dark ? 'dark' : 'light';
    document.documentElement.classList.add(theme);
    document.documentElement.style.colorScheme = theme;
    var collapsed = localStorage.getItem('rl-sidebar-collapsed') === '1';
    document.documentElement.style.setProperty('--sidebar', collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-expanded)');
  } catch (e) {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ThemeProvider>
          <Shell>{children}</Shell>
        </ThemeProvider>
      </body>
    </html>
  );
}
