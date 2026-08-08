import type { Metadata } from "next";
import { JetBrains_Mono, Outfit } from "next/font/google";
import { Shell } from "@/components/layout/shell";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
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
