import Link from "next/link";
import { LabAppLogo } from "@/components/brand/labapp-logo";

const REPOSITORY_URL = "https://github.com/Project-404-Projeto-Integrado-l/LabApp";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
      <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm font-semibold text-lab-muted">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="LabApp — Início" className="inline-flex items-center">
            <LabAppLogo className="h-7 w-auto" />
          </Link>
          <span>LabApp — Projeto LabiNEC (UFC / SMD)</span>
        </div>

        <div className="flex items-center gap-4">
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-lab-primary-strong transition-colors underline-offset-4 hover:underline"
          >
            Repositório (GitHub)
          </a>
          <span aria-hidden="true" className="text-lab-border">
            •
          </span>
          <span>Licença GPL-3.0</span>
        </div>
      </div>
    </footer>
  );
}
