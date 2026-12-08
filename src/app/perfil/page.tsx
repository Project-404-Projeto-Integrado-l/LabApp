"use client";

import React, { useEffect, useState } from "react";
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
  Star,
  Award,
  History,
  CheckCircle2,
  Lock,
  Clock,
} from "lucide-react";
import { Header } from "@/components/header";
import { useAuth } from "@/providers/auth-provider";
import type {
  CompletedCircuitSummary,
  EnrichedAttempt,
  StudentAchievement,
} from "@/lib/achievements";

interface ProfileHistoryData {
  attempts: EnrichedAttempt[];
  completedCircuits: CompletedCircuitSummary[];
  achievements: StudentAchievement[];
  summary: {
    totalAttempts: number;
    totalStars: number;
    circuitsCompleted: number;
    unlockedAchievements: number;
  };
}

function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0s";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function formatGameLabel(gameType: string): string {
  if (gameType === "quiz") return "Quiz";
  if (gameType === "eletronica") return "Eletrônica";
  if (gameType === "memorizacao") return "Memorização";
  return gameType;
}

function StarRating({ stars }: { stars: number }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${stars} de 3 estrelas`}>
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={`w-4 h-4 ${
            n <= stars
              ? "text-lab-amber fill-lab-amber"
              : "text-lab-border"
          }`}
        />
      ))}
    </div>
  );
}

export default function PerfilPage() {
  const router = useRouter();
  const { profile, isLoading, isAdmin, logout } = useAuth();
  const [historyData, setHistoryData] = useState<ProfileHistoryData | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (isLoading || !profile || isAdmin) return;
    let active = true;

    fetch("/api/profile/history", { cache: "no-store" })
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = (await res.json()) as ProfileHistoryData;
        if (active) {
          setHistoryData(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setHistoryLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isLoading, profile, isAdmin]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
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
              Entre com seu nome e PIN para visualizar seu perfil, acompanhar seu XP e aparecer no ranking.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/login"
                className="bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text px-6 py-3 rounded-xl font-bold text-sm transition-colors"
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

                  <Link
                    href="/admin/memorizacao"
                    className="bg-lab-surface border border-lab-border hover:border-lab-lavender rounded-2xl p-6 flex flex-col gap-3 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
                      <Dices className="w-6 h-6 text-lab-lavender-text" />
                    </div>
                    <h3 className="text-lg font-bold text-lab-text">
                      Gerenciar Memorização
                    </h3>
                    <p className="text-sm text-lab-muted font-semibold">
                      Adicionar, editar e organizar flashcards, alternativas e sinônimos dos componentes.
                    </p>
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* Resumo de Estrelas, Circuitos e Tentativas */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-lab-amber-bg border border-lab-amber-border/50 flex items-center justify-center">
                      <Star className="w-6 h-6 text-lab-amber-text fill-lab-amber" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase text-lab-muted">
                        Estrelas Obtidas
                      </p>
                      <p className="text-2xl font-extrabold text-lab-text">
                        {historyData?.summary.totalStars ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-lab-success-bg border border-lab-success-border/50 flex items-center justify-center">
                      <Cpu className="w-6 h-6 text-lab-success-text" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase text-lab-muted">
                        Circuitos Finalizados
                      </p>
                      <p className="text-2xl font-extrabold text-lab-text">
                        {historyData?.summary.circuitsCompleted ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                      <History className="w-6 h-6 text-lab-primary-strong" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase text-lab-muted">
                        Tentativas Registradas
                      </p>
                      <p className="text-2xl font-extrabold text-lab-text">
                        {historyData?.summary.totalAttempts ?? 0}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Conquistas */}
                <section className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Award className="w-6 h-6 text-lab-primary-strong" />
                      <h2 className="text-xl font-extrabold text-lab-text">
                        Conquistas
                      </h2>
                    </div>
                    {historyData && (
                      <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-lab-tint border border-lab-border text-lab-primary-strong">
                        {historyData.summary.unlockedAchievements} de{" "}
                        {historyData.achievements.length} desbloqueadas
                      </span>
                    )}
                  </div>

                  {historyLoading && !historyData ? (
                    <div className="bg-lab-surface border border-lab-border rounded-2xl p-6 text-sm text-lab-muted font-semibold">
                      Carregando conquistas...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {(historyData?.achievements || []).map((badge) => (
                        <div
                          key={badge.id}
                          className={`rounded-2xl border p-5 flex flex-col gap-2.5 transition-colors ${
                            badge.unlocked
                              ? "bg-lab-surface border-lab-success-border"
                              : "bg-lab-surface/60 border-lab-border opacity-70"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                                badge.unlocked
                                  ? "bg-lab-success-bg border-lab-success-border/60 text-lab-success-text"
                                  : "bg-lab-canvas border-lab-border text-lab-muted"
                              }`}
                            >
                              {badge.unlocked ? (
                                <CheckCircle2 className="w-5 h-5" />
                              ) : (
                                <Lock className="w-5 h-5" />
                              )}
                            </div>
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                                badge.unlocked
                                  ? "bg-lab-success-bg border-lab-success-border text-lab-success-text"
                                  : "bg-lab-canvas border-lab-border text-lab-muted"
                              }`}
                            >
                              {badge.unlocked ? "Desbloqueada" : "Bloqueada"}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-lab-text">
                            {badge.title}
                          </h3>
                          <p className="text-xs font-semibold text-lab-muted leading-relaxed">
                            {badge.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Circuitos Finalizados */}
                <section className="flex flex-col gap-4">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="w-6 h-6 text-lab-success-text" />
                    <h2 className="text-xl font-extrabold text-lab-text">
                      Circuitos Finalizados
                    </h2>
                  </div>

                  {!historyData || historyData.completedCircuits.length === 0 ? (
                    <div className="bg-lab-surface border border-lab-border rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-lab-muted">
                        Você ainda não finalizou nenhum circuito na bancada virtual.
                      </p>
                      <Link
                        href="/jogos/eletronica"
                        className="bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text px-5 py-2.5 rounded-xl font-bold text-sm transition-colors"
                      >
                        Montar Circuito
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {historyData.completedCircuits.map((circuit) => (
                        <div
                          key={circuit.title}
                          className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex flex-col gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-extrabold text-lab-text">
                              {circuit.title}
                            </h3>
                            <StarRating stars={circuit.bestStars} />
                          </div>
                          <div className="flex items-center justify-between text-xs font-semibold text-lab-muted border-t border-lab-border pt-3">
                            <span>Concluído {circuit.completions}x</span>
                            <span>
                              {new Date(circuit.lastCompletedAt).toLocaleDateString(
                                "pt-BR"
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Histórico de Tentativas */}
                <section className="flex flex-col gap-4">
                  <div className="flex items-center gap-2.5">
                    <History className="w-6 h-6 text-lab-primary-strong" />
                    <h2 className="text-xl font-extrabold text-lab-text">
                      Histórico de Tentativas
                    </h2>
                  </div>

                  <div className="bg-lab-surface border border-lab-border rounded-2xl p-6">
                    {!historyData || historyData.attempts.length === 0 ? (
                      <p className="text-center py-6 text-sm font-semibold text-lab-muted">
                        Nenhuma tentativa registrada ainda. Jogue o Quiz, Eletrônica ou Memorização para acompanhar seu histórico!
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-lab-border text-xs uppercase font-extrabold text-lab-muted">
                              <th className="py-3 px-3">Data</th>
                              <th className="py-3 px-3">Jogo</th>
                              <th className="py-3 px-3">Atividade</th>
                              <th className="py-3 px-3">Acertos / Erros</th>
                              <th className="py-3 px-3">Tempo</th>
                              <th className="py-3 px-3">Estrelas</th>
                              <th className="py-3 px-3">XP</th>
                            </tr>
                          </thead>
                          <tbody>
                            {historyData.attempts.map((att) => (
                              <tr
                                key={att.id}
                                className="border-b border-lab-border last:border-b-0 hover:bg-lab-canvas/60 transition-colors"
                              >
                                <td className="py-3 px-3 text-xs font-semibold text-lab-muted whitespace-nowrap">
                                  {new Date(att.created_at).toLocaleString("pt-BR", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </td>
                                <td className="py-3 px-3">
                                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-lab-tint border border-lab-border text-lab-primary-strong">
                                    {formatGameLabel(att.game_type)}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-sm font-semibold text-lab-text">
                                  {att.activity_title || "—"}
                                </td>
                                <td className="py-3 px-3 text-sm font-bold">
                                  <span className="text-lab-success-text">
                                    {att.correct_count}
                                  </span>{" "}
                                  /{" "}
                                  <span className="text-lab-error-text">
                                    {att.error_count}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-sm font-semibold text-lab-muted whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    {formatDuration(att.duration_seconds)}
                                  </span>
                                </td>
                                <td className="py-3 px-3">
                                  <StarRating stars={att.stars} />
                                </td>
                                <td className="py-3 px-3 text-sm font-extrabold text-lab-amber-text whitespace-nowrap">
                                  {att.score_xp > 0 ? `+${att.score_xp} XP` : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>

                {/* CTA Jogos */}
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
                        Ganhe mais XP e estrelas no Quiz e no Jogo de Eletrônica ou treine com os Flashcards.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/jogos"
                    className="bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text px-6 py-3 rounded-xl font-bold text-sm transition-colors"
                  >
                    Ir para Jogos
                  </Link>
                </div>
              </>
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
