import type { Metadata } from "next";
import { SoundProvider } from "@/providers/sound-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { AuthProvider } from "@/providers/auth-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "LabApp — Plataforma Gamificada de Ensino de Robótica",
  description:
    "Plataforma gamificada para o ensino lúdico e interativo de robótica básica, eletrônica e programação com Arduino.",
  icons: {
    icon: "/brand/labapp-symbol.svg",
    apple: "/brand/labapp-app-icon.svg",
  },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('labapp-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');document.documentElement.classList.add('dark');}else{document.documentElement.removeAttribute('data-theme');document.documentElement.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-lab-canvas text-lab-text font-sans flex flex-col">
        <ThemeProvider>
          <AuthProvider>
            <SoundProvider>{children}</SoundProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
