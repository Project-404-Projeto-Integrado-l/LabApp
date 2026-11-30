"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  ShieldCheck,
  Trophy,
  Users,
  Cpu,
  Settings,
  Dices,
  LogOut,
  Loader2,
  GraduationCap,
  BarChart3,
} from "lucide-react";
import { Header } from "@/components/header";
import { useAuth } from "@/providers/auth-provider";

export default function PerfilPage() {
  const router = useRouter();
  const { profile, isLoading, isAdmin, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-12 flex flex-col gap-8">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center py-16 gap-2 text-lab-muted font-semibold">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Carregando perfil...</span>
          </div>
        ) : !profile ? (
          <div className="bg-lab-surface border border-lab-border rounded-2xl p-8 max-w-lg mx-auto text-center flex flex-col items-center gap-4 my-8">
            <div className="w-16 h-16 rounded-2xl bg-lab-tint border border-lab-border flex items-center justify-center">
              <User className="w-8 h-8 text-lab-primary-strong" />
            </div>
            <h1 className="text-2xl font-extrabold text-lab-text">
              Você ainda não entrou
            </h1>
            <p className="text-sm text-lab-muted font-semibold">
              Entre com seu usuário e PIN para visualizar seu perfil, acompanhar seu XP e aparecer no ranking.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] px-6 py-3 rounded-xl font-bold text-sm transition-colors"
              >
                Entrar como Aluno
              </Link>
              <Link
                href="/admin/login"
                className="bg-lab-tint hover:bg-lab-border/70 border border-lab-border text-lab-text px-5 py-3 rounded-xl font-bold text-sm transition-colors"
              >
                Acesso Admin
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            <div className="bg-lab-surface border border-lab-border rounded-2xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div
                  className={`w-20 h-20 rounded-2xl border flex items-center justify-center ${
                    isAdmin
                      ? "bg-lab-lavender-bg border-lab-lavender-border/50"
                      : "bg-lab-tint border-lab-border"
                  }`}
                >
                  {isAdmin ? (
                    <ShieldCheck className="w-10 h-10 text-lab-lavender-text" />
                  ) : (
                    <GraduationCap className="w-10 h-10 text-lab-primary-strong" />
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                        isAdmin
                          ? "bg-lab-lavender-bg border-lab-lavender-border text-lab-lavender-text"
                          : "bg-lab-tint border-lab-border text-lab-primary-strong"
                      }`}
                    >
                      {isAdmin ? "Administrador / Professor" : "Aluno"}
                    </span>
                    {profile.turma && (
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-lab-canvas border border-lab-border text-lab-muted">
                        {profile.turma}
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-lab-text">
                    {profile.name}
                  </h1>
                  <p className="text-sm font-mono font-semibold text-lab-muted">
                    @{profile.username}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                {!isAdmin && (
                  <div className="px-5 py-3 rounded-2xl bg-lab-amber-bg border border-lab-amber-border/60 flex items-center gap-3">
                    <Trophy className="w-6 h-6 text-lab-amber-text" />
                    <div>
                      <p className="text-xs font-bold uppercase text-lab-amber-text">
                        XP Total
                      </p>
                      <p className="text-xl font-extrabold text-lab-text">
                        {profile.xp} XP
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lab-error-bg hover:bg-lab-error-border/30 border border-lab-error-border text-lab-error-text font-bold text-sm transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair da conta</span>
                </button>
              </div>
            </div>

            {isAdmin ? (
              <div className="flex flex-col gap-4">
                <h2 className="text-xl font-extrabold text-lab-text">
                  Painéis de Gestão
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Link
                    href="/admin/alunos"
                    className="bg-lab-surface border border-lab-border hover:border-lab-primary-strong rounded-2xl p-6 flex flex-col gap-3 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                      <Users className="w-6 h-6 text-lab-primary-strong" />
                    </div>
                    <h3 className="text-lg font-bold text-lab-text">
                      Gerenciar Alunos
                    </h3>
                    <p className="text-sm text-lab-muted font-semibold">
                      Cadastrar novos alunos, gerar/redefinir PINs numéricos, organizar turmas e acompanhar XP.
                    </p>
                  </Link>

                  <Link
                    href="/admin/relatorio"
                    className="bg-lab-surface border border-lab-border hover:border-lab-primary-strong rounded-2xl p-6 flex flex-col gap-3 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-lab-success-bg border border-lab-success-border/50 flex items-center justify-center">
                      <BarChart3 className="w-6 h-6 text-lab-success-text" />
                    </div>
                    <h3 className="text-lg font-bold text-lab-text">
                      Relatório de Alunos
                    </h3>
                    <p className="text-sm text-lab-muted font-semibold">
                      Visualizar métricas de progresso, tempo investido e erros cometidos nas atividades.
                    </p>
                  </Link>

                  <Link
                    href="/admin/circuitos"
                    className="bg-lab-surface border border-lab-border hover:border-lab-lavender rounded-2xl p-6 flex flex-col gap-3 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
                      <Cpu className="w-6 h-6 text-lab-lavender-text" />
                    </div>
                    <h3 className="text-lg font-bold text-lab-text">
                      Gerenciar Circuitos
                    </h3>
                    <p className="text-sm text-lab-muted font-semibold">
                      Configurar desafios práticos, componentes e metas da bancada de eletrônica.
                    </p>
                  </Link>

                  <Link
                    href="/admin/quiz"
                    className="bg-lab-surface border border-lab-border hover:border-lab-lavender rounded-2xl p-6 flex flex-col gap-3 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
                      <Settings className="w-6 h-6 text-lab-lavender-text" />
                    </div>
                    <h3 className="text-lg font-bold text-lab-text">
                      Gerenciar Quiz
                    </h3>
                    <p className="text-sm text-lab-muted font-semibold">
                      Criar, editar e organizar perguntas, alternativas e explicações do quiz.
                    </p>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <h2 className="text-xl font-extrabold text-lab-text">
                  Continuar Aprendendo
                </h2>
                <div className="bg-lab-surface border border-lab-border rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                      <Dices className="w-6 h-6 text-lab-primary-strong" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-lab-text">
                        Explore os Jogos do LabApp
                      </h3>
                      <p className="text-sm text-lab-muted font-semibold">
                        Ganhe mais XP no Quiz e no Jogo de Eletrônica ou treine sua memória com os Flashcards.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/jogos"
                    className="bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] px-6 py-3 rounded-xl font-bold text-sm transition-colors"
                  >
                    Ir para Jogos
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
        <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-6 text-center text-sm font-semibold text-lab-muted">
          <p>LabApp — Projeto LabiNEC (UFC / SMD)</p>
        </div>
      </footer>
    </div>
  );
}
