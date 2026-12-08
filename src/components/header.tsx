"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeHelp,
  Crown,
  Home as HomeIcon,
  Menu,
  Settings,
  X,
  Dices,
  Cpu,
  Sun,
  Moon,
  Users,
  LogIn,
  LogOut,
  User,
  ShieldCheck,
  BarChart3,
  ChevronDown,
} from "lucide-react";
import { RankingModal } from "@/components/modals/ranking-modal";
import { ConfigModal } from "@/components/modals/config-modal";
import { LabAppLogo } from "@/components/brand/labapp-logo";
import { useTheme } from "@/providers/theme-provider";
import { useAuth } from "@/providers/auth-provider";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { profile, isAdmin, isLoading: authLoading, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isRankingOpen, setIsRankingOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const isHome = pathname === "/";
  const isAjuda = pathname === "/ajuda";
  const isJogos = pathname.startsWith("/jogos");
  const isPerfil = pathname.startsWith("/perfil");
  const isAdminSection = pathname.startsWith("/admin");

  const handleLogout = async () => {
    setIsOpen(false);
    await logout();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="relative z-20 w-full border-b border-lab-border bg-lab-surface transition-colors">
      <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 h-24 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center" aria-label="LabApp — Página inicial">
          <LabAppLogo />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-4">
          <Link
            href="/"
            className={`flex items-center gap-2 py-2 text-base transition-colors ${
              isHome
                ? "border-b-2 border-lab-primary-strong text-lab-primary-strong font-bold"
                : "text-lab-muted hover:text-lab-text font-semibold"
            }`}
          >
            <HomeIcon className="w-5 h-5" />
            <span>Início</span>
          </Link>
          <Link
            href="/jogos"
            className={`flex items-center gap-2 py-2 text-base transition-colors ${
              isJogos
                ? "border-b-2 border-lab-primary-strong text-lab-primary-strong font-bold"
                : "text-lab-muted hover:text-lab-text font-semibold"
            }`}
          >
            <Dices className="w-5 h-5" />
            <span>Jogos</span>
          </Link>
          <button
            onClick={() => setIsConfigOpen(true)}
            className="flex items-center gap-2 py-2 text-lab-muted hover:text-lab-text text-base font-semibold transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5" />
            <span>Configurações</span>
          </button>
          <button
            onClick={() => setIsRankingOpen(true)}
            className="flex items-center gap-2 py-2 text-lab-muted hover:text-lab-text text-base font-semibold transition-colors cursor-pointer"
          >
            <Crown className="w-5 h-5" />
            <span>Ranking</span>
          </button>
          <Link
            href="/ajuda"
            className={`flex items-center gap-2 py-2 text-base transition-colors ${
              isAjuda
                ? "border-b-2 border-lab-primary-strong text-lab-primary-strong font-bold"
                : "text-lab-muted hover:text-lab-text font-semibold"
            }`}
          >
            <BadgeHelp className="w-5 h-5" />
            <span>Ajuda</span>
          </Link>

          {!authLoading && (
            profile ? (
              <div className="flex items-center gap-2">
                {isAdmin ? (
                  <div className="relative group">
                    <Link
                      href="/perfil"
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-bold transition-colors ${
                        isPerfil || isAdminSection
                          ? "bg-lab-lavender text-[#121926] border-lab-lavender"
                          : "bg-lab-lavender-bg hover:bg-lab-lavender/25 border-lab-lavender-border text-lab-lavender-text"
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-current" />
                      <span>Administrador</span>
                      <ChevronDown className="w-4 h-4 transition-transform group-hover:rotate-180" />
                    </Link>

                    <div className="hidden group-hover:block group-focus-within:block absolute right-0 top-full pt-2 z-40">
                      <div className="w-56 bg-lab-surface border border-lab-border rounded-xl shadow-lg p-2 flex flex-col gap-1">
                        <Link
                          href="/perfil"
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                            isPerfil
                              ? "bg-lab-lavender-bg text-lab-lavender-text font-bold"
                              : "text-lab-text hover:bg-lab-tint font-semibold"
                          }`}
                        >
                          <User className="w-4 h-4 text-lab-lavender-text" />
                          <span>Meu Perfil</span>
                        </Link>
                        <Link
                          href="/admin/alunos"
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                            pathname === "/admin/alunos"
                              ? "bg-lab-lavender-bg text-lab-lavender-text font-bold"
                              : "text-lab-text hover:bg-lab-tint font-semibold"
                          }`}
                        >
                          <Users className="w-4 h-4 text-lab-lavender-text" />
                          <span>Gerenciar Alunos</span>
                        </Link>
                        <Link
                          href="/admin/relatorio"
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                            pathname === "/admin/relatorio"
                              ? "bg-lab-lavender-bg text-lab-lavender-text font-bold"
                              : "text-lab-text hover:bg-lab-tint font-semibold"
                          }`}
                        >
                          <BarChart3 className="w-4 h-4 text-lab-lavender-text" />
                          <span>Relatório</span>
                        </Link>
                        <Link
                          href="/admin/circuitos"
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                            pathname === "/admin/circuitos"
                              ? "bg-lab-lavender-bg text-lab-lavender-text font-bold"
                              : "text-lab-text hover:bg-lab-tint font-semibold"
                          }`}
                        >
                          <Cpu className="w-4 h-4 text-lab-lavender-text" />
                          <span>Gerenciar Circuitos</span>
                        </Link>
                        <Link
                          href="/admin/quiz"
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                            pathname === "/admin/quiz"
                              ? "bg-lab-lavender-bg text-lab-lavender-text font-bold"
                              : "text-lab-text hover:bg-lab-tint font-semibold"
                          }`}
                        >
                          <Settings className="w-4 h-4 text-lab-lavender-text" />
                          <span>Gerenciar Quiz</span>
                        </Link>
                        <Link
                          href="/admin/memorizacao"
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                            pathname === "/admin/memorizacao"
                              ? "bg-lab-lavender-bg text-lab-lavender-text font-bold"
                              : "text-lab-text hover:bg-lab-tint font-semibold"
                          }`}
                        >
                          <Dices className="w-4 h-4 text-lab-lavender-text" />
                          <span>Gerenciar Memorização</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <Link
                    href="/perfil"
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-bold transition-colors ${
                      isPerfil
                        ? "bg-lab-primary-strong text-lab-primary-btn-text border-lab-primary-strong"
                        : "bg-lab-tint hover:bg-lab-border/60 border-lab-border text-lab-text"
                    }`}
                  >
                    <User
                      className={`w-4 h-4 ${
                        isPerfil ? "text-current" : "text-lab-primary-strong"
                      }`}
                    />
                    <span className="max-w-[120px] truncate">
                      {profile.name.split(" ")[0]}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-extrabold ${
                        isPerfil
                          ? "bg-white/90 text-[#8C5C00] dark:bg-[#121926] dark:text-[#FFE08A]"
                          : "bg-lab-amber-bg text-lab-amber-text"
                      }`}
                    >
                      {profile.xp} XP
                    </span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sair da conta"
                  aria-label="Sair da conta"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lab-error-bg hover:bg-lab-error-border/30 border border-lab-error-border text-lab-error-text text-sm font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text text-sm font-bold transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar</span>
              </Link>
            )
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
            title={theme === "dark" ? "Mudar para Light Mode" : "Mudar para Dark Mode"}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-lab-tint hover:bg-lab-border/60 border border-lab-border text-lab-text text-sm font-bold transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-4 h-4 text-lab-amber" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-lab-primary-strong" />
                <span>Dark</span>
              </>
            )}
          </button>
        </nav>

        {/* Tablet & Mobile Actions */}
        <div className="lg:hidden flex items-center gap-2">
          {!authLoading && (
            profile ? (
              <>
                <Link
                  href="/perfil"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${
                    isPerfil
                      ? "bg-lab-primary-strong text-lab-primary-btn-text border-lab-primary-strong"
                      : "bg-lab-tint border-lab-border text-lab-text"
                  }`}
                >
                  {isAdmin ? (
                    <ShieldCheck
                      className={`w-4 h-4 ${
                        isPerfil ? "text-current" : "text-lab-lavender-text"
                      }`}
                    />
                  ) : (
                    <User
                      className={`w-4 h-4 ${
                        isPerfil ? "text-current" : "text-lab-primary-strong"
                      }`}
                    />
                  )}
                  <span>{profile.name.split(" ")[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sair da conta"
                  title="Sair"
                  className="p-2 rounded-xl bg-lab-error-bg border border-lab-error-border text-lab-error-text cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lab-primary-strong text-lab-primary-btn-text text-xs font-bold"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar</span>
              </Link>
            )
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
            className="p-2.5 text-lab-text rounded-xl bg-lab-tint border border-lab-border hover:bg-lab-border/60 transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-5 h-5 text-lab-amber" />
            ) : (
              <Moon className="w-5 h-5 text-lab-primary-strong" />
            )}
          </button>

          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Alternar menu"
            className="p-2 text-lab-text focus:outline-none cursor-pointer rounded-xl bg-lab-tint border border-lab-border"
          >
            {isOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
          </button>
        </div>
      </div>

      {/* Dropdown Menu for Tablet and Mobile */}
      {isOpen && (
        <div className="lg:hidden absolute top-full left-0 w-full bg-lab-surface border-b border-lab-border px-6 py-4 shadow-xl z-30 flex flex-col gap-2">
          <Link
            href="/"
            onClick={() => setIsOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
              isHome
                ? "bg-lab-tint border-l-4 border-lab-primary-strong text-lab-primary-strong font-bold"
                : "text-lab-text hover:bg-lab-tint font-semibold"
            }`}
          >
            <HomeIcon className="w-6 h-6" />
            <span>Início</span>
          </Link>

          <Link
            href="/jogos"
            onClick={() => setIsOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
              isJogos
                ? "bg-lab-tint border-l-4 border-lab-primary-strong text-lab-primary-strong font-bold"
                : "text-lab-text hover:bg-lab-tint font-semibold"
            }`}
          >
            <Dices className="w-6 h-6" />
            <span>Jogos</span>
          </Link>

          <button
            onClick={() => {
              setIsOpen(false);
              setIsConfigOpen(true);
            }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-lab-text text-base font-semibold transition-colors hover:bg-lab-tint cursor-pointer text-left w-full"
          >
            <Settings className="w-6 h-6" />
            <span>Configurações</span>
          </button>

          <button
            onClick={() => {
              setIsOpen(false);
              setIsRankingOpen(true);
            }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-lab-text text-base font-semibold transition-colors hover:bg-lab-tint cursor-pointer text-left w-full"
          >
            <Crown className="w-6 h-6" />
            <span>Ranking</span>
          </button>

          <Link
            href="/ajuda"
            onClick={() => setIsOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
              isAjuda
                ? "bg-lab-tint border-l-4 border-lab-primary-strong text-lab-primary-strong font-bold"
                : "text-lab-text hover:bg-lab-tint font-semibold"
            }`}
          >
            <BadgeHelp className="w-6 h-6" />
            <span>Ajuda / Como Jogar</span>
          </Link>

          {isAdmin && (
            <>
              <Link
                href="/admin/alunos"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
                  pathname === "/admin/alunos"
                    ? "bg-lab-lavender-bg border-l-4 border-lab-lavender text-lab-lavender-text font-bold"
                    : "text-lab-text hover:bg-lab-tint font-semibold"
                }`}
              >
                <Users className="w-6 h-6 text-lab-lavender-text" />
                <span>Gerenciar Alunos</span>
              </Link>

              <Link
                href="/admin/relatorio"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
                  pathname === "/admin/relatorio"
                    ? "bg-lab-lavender-bg border-l-4 border-lab-lavender text-lab-lavender-text font-bold"
                    : "text-lab-text hover:bg-lab-tint font-semibold"
                }`}
              >
                <BarChart3 className="w-6 h-6 text-lab-lavender-text" />
                <span>Relatório</span>
              </Link>

              <Link
                href="/admin/circuitos"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
                  pathname === "/admin/circuitos"
                    ? "bg-lab-lavender-bg border-l-4 border-lab-lavender text-lab-lavender-text font-bold"
                    : "text-lab-text hover:bg-lab-tint font-semibold"
                }`}
              >
                <Cpu className="w-6 h-6 text-lab-lavender-text" />
                <span>Gerenciar Circuitos</span>
              </Link>

              <Link
                href="/admin/quiz"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
                  pathname === "/admin/quiz"
                    ? "bg-lab-lavender-bg border-l-4 border-lab-lavender text-lab-lavender-text font-bold"
                    : "text-lab-text hover:bg-lab-tint font-semibold"
                }`}
              >
                <Settings className="w-6 h-6 text-lab-lavender-text" />
                <span>Gerenciar Quiz</span>
              </Link>

              <Link
                href="/admin/memorizacao"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base transition-colors ${
                  pathname === "/admin/memorizacao"
                    ? "bg-lab-lavender-bg border-l-4 border-lab-lavender text-lab-lavender-text font-bold"
                    : "text-lab-text hover:bg-lab-tint font-semibold"
                }`}
              >
                <Dices className="w-6 h-6 text-lab-lavender-text" />
                <span>Gerenciar Memorização</span>
              </Link>
            </>
          )}

          {profile ? (
            <>
              <Link
                href="/perfil"
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-bold ${
                  isPerfil
                    ? "bg-lab-primary-strong text-lab-primary-btn-text"
                    : "text-lab-primary-strong bg-lab-tint"
                }`}
              >
                {isAdmin ? (
                  <ShieldCheck className="w-6 h-6 text-current" />
                ) : (
                  <User className="w-6 h-6 text-current" />
                )}
                <span>Meu Perfil ({profile.name.split(" ")[0]})</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-base text-lab-error-text bg-lab-error-bg font-bold cursor-pointer text-left w-full"
              >
                <LogOut className="w-6 h-6" />
                <span>Sair</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-base text-lab-primary-btn-text bg-lab-primary-strong font-bold"
            >
              <LogIn className="w-6 h-6" />
              <span>Entrar</span>
            </Link>
          )}
        </div>
      )}

      {/* Popups / Modals */}
      <RankingModal isOpen={isRankingOpen} onClose={() => setIsRankingOpen(false)} />
      <ConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />
    </header>
  );
}
