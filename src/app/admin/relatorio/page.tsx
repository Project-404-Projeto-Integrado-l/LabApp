"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Search,
  Download,
  RefreshCw,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Trophy,
} from "lucide-react";
import { Header } from "@/components/header";
import { useAuth } from "@/providers/auth-provider";

interface StudentReportRow {
  id: string;
  name: string;
  username: string;
  turma: string | null;
  xp: number;
  is_active: boolean;
  activitiesCount: number;
  totalCorrect: number;
  totalErrors: number;
  totalDurationSeconds: number;
  accuracyPercent: number | null;
  lastActivityAt: string | null;
  gamesPlayed: {
    quiz: number;
    eletronica: number;
    memorizacao: number;
  };
}

interface RecentAttemptRow {
  id: string;
  user_id: string;
  studentName: string;
  studentTurma: string | null;
  game_type: "quiz" | "eletronica" | "memorizacao";
  activity_title: string | null;
  score_xp: number;
  correct_count: number;
  error_count: number;
  duration_seconds: number;
  completed: boolean;
  created_at: string;
}

function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0s";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function formatGameLabel(gameType: string): string {
  if (gameType === "quiz") return "Quiz";
  if (gameType === "eletronica") return "Eletrônica";
  if (gameType === "memorizacao") return "Memorização";
  return gameType;
}

export default function AdminRelatorioPage() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [studentReports, setStudentReports] = useState<StudentReportRow[]>([]);
  const [recentAttempts, setRecentAttempts] = useState<RecentAttemptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTurma, setSelectedTurma] = useState("todas");
  const [selectedGame, setSelectedGame] = useState("todos");

  const loadReport = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/reports", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível carregar o relatório.");
        return;
      }
      setStudentReports(data.studentReports || []);
      setRecentAttempts(data.recentAttempts || []);
    } catch {
      setErrorMsg("Erro de conexão ao carregar métricas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    let active = true;

    fetch("/api/admin/reports", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error || "Não foi possível carregar o relatório.");
          return;
        }
        setErrorMsg(null);
        setStudentReports(data.studentReports || []);
        setRecentAttempts(data.recentAttempts || []);
      })
      .catch(() => {
        if (active) {
          setErrorMsg("Erro de conexão ao carregar métricas.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAdmin]);

  const turmas = useMemo(() => {
    const set = new Set<string>();
    studentReports.forEach((s) => {
      if (s.turma) set.add(s.turma);
    });
    return Array.from(set).sort();
  }, [studentReports]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return studentReports.filter((s) => {
      const matchesTurma =
        selectedTurma === "todas" ||
        (selectedTurma === "sem-turma" ? !s.turma : s.turma === selectedTurma);
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        (s.turma && s.turma.toLowerCase().includes(q));
      return matchesTurma && matchesSearch;
    });
  }, [studentReports, searchTerm, selectedTurma]);

  const filteredAttempts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return recentAttempts.filter((att) => {
      const matchesTurma =
        selectedTurma === "todas" ||
        (selectedTurma === "sem-turma"
          ? !att.studentTurma
          : att.studentTurma === selectedTurma);
      const matchesGame =
        selectedGame === "todos" || att.game_type === selectedGame;
      const matchesSearch =
        !q ||
        att.studentName.toLowerCase().includes(q) ||
        (att.activity_title && att.activity_title.toLowerCase().includes(q));
      return matchesTurma && matchesGame && matchesSearch;
    });
  }, [recentAttempts, searchTerm, selectedTurma, selectedGame]);

  const summary = useMemo(() => {
    const totalActivities = filteredStudents.reduce(
      (acc, s) => acc + s.activitiesCount,
      0
    );
    const totalDuration = filteredStudents.reduce(
      (acc, s) => acc + s.totalDurationSeconds,
      0
    );
    const totalErrors = filteredStudents.reduce(
      (acc, s) => acc + s.totalErrors,
      0
    );
    const totalCorrect = filteredStudents.reduce(
      (acc, s) => acc + s.totalCorrect,
      0
    );
    const totalAnswers = totalCorrect + totalErrors;
    const avgAccuracy =
      totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

    return {
      totalActivities,
      totalDuration,
      totalErrors,
      avgAccuracy,
    };
  }, [filteredStudents]);

  const handleExportCsv = () => {
    const headers = [
      "Aluno",
      "Usuario",
      "Turma",
      "Atividades",
      "Acertos",
      "Erros",
      "Aproveitamento (%)",
      "Tempo Investido (s)",
      "XP Total",
    ];
    const rows = filteredStudents.map((s) => [
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.username}"`,
      `"${s.turma || ""}"`,
      s.activitiesCount,
      s.totalCorrect,
      s.totalErrors,
      s.accuracyPercent ?? "",
      s.totalDurationSeconds,
      s.xp,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "relatorio-alunos-labapp.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-10 flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-lab-lavender-text">
              <BarChart3 className="w-4 h-4" />
              <span>Acompanhamento Pedagógico</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-lab-text">
              Relatório de Acompanhamento
            </h1>
            <p className="text-sm md:text-base text-lab-muted font-semibold">
              Métricas de progresso, tempo investido e erros cometidos pelos alunos nas atividades.
            </p>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={loadReport}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-lab-surface hover:bg-lab-tint border border-lab-border text-lab-text font-bold text-sm transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Atualizar</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>Exportar CSV</span>
              </button>
            </div>
          )}
        </div>

        {!authLoading && !isAdmin ? (
          <div className="bg-lab-surface border border-lab-border rounded-2xl p-8 flex flex-col items-center text-center gap-4 max-w-xl mx-auto my-8">
            <div className="w-14 h-14 rounded-2xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-lab-lavender-text" />
            </div>
            <h2 className="text-xl font-bold text-lab-text">
              Acesso exclusivo para professores e administradores
            </h2>
            <p className="text-sm text-lab-muted font-semibold">
              Entre com sua conta administrativa para visualizar o relatório de desempenho dos alunos.
            </p>
            <Link
              href="/admin/login?redirect=/admin/relatorio"
              className="bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text px-6 py-3 rounded-xl font-bold text-sm transition-colors"
            >
              Ir para Login Admin
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div className="p-4 rounded-xl bg-lab-error-bg border border-lab-error-border text-lab-error-text text-sm font-semibold flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-lab-primary-strong" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Atividades Concluídas
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {summary.totalActivities}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-lab-lavender-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Tempo Investido
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {formatDuration(summary.totalDuration)}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-error-bg border border-lab-error-border/50 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-lab-error-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Erros Registrados
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {summary.totalErrors}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-success-bg border border-lab-success-border/50 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-lab-success-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Aproveitamento Médio
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {summary.avgAccuracy}%
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lab-surface border border-lab-border rounded-2xl p-6 flex flex-col gap-6">
              <div className="flex flex-col md:flex-row gap-4 justify-between">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Buscar por aluno, turma ou atividade..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong transition-colors"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <select
                    value={selectedTurma}
                    onChange={(e) => setSelectedTurma(e.target.value)}
                    aria-label="Filtrar por turma"
                    className="px-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong cursor-pointer"
                  >
                    <option value="todas">Todas as turmas</option>
                    {turmas.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="sem-turma">Sem turma</option>
                  </select>

                  <select
                    value={selectedGame}
                    onChange={(e) => setSelectedGame(e.target.value)}
                    aria-label="Filtrar por jogo"
                    className="px-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong cursor-pointer"
                  >
                    <option value="todos">Todos os jogos</option>
                    <option value="quiz">Quiz</option>
                    <option value="eletronica">Eletrônica</option>
                    <option value="memorizacao">Memorização</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-lab-muted font-semibold">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Carregando relatório...</span>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="text-lg font-extrabold text-lab-text mb-3">
                      Desempenho por Aluno
                    </h2>
                    {filteredStudents.length === 0 ? (
                      <p className="py-8 text-center text-sm text-lab-muted font-semibold">
                        Nenhum aluno encontrado para os filtros selecionados.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-lab-border text-xs uppercase font-extrabold text-lab-muted">
                              <th className="py-3 px-3">Aluno</th>
                              <th className="py-3 px-3">Turma</th>
                              <th className="py-3 px-3">Atividades</th>
                              <th className="py-3 px-3">Acertos</th>
                              <th className="py-3 px-3">Erros</th>
                              <th className="py-3 px-3">Aproveitamento</th>
                              <th className="py-3 px-3">Tempo Investido</th>
                              <th className="py-3 px-3">XP Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredStudents.map((student) => (
                              <tr
                                key={student.id}
                                className="border-b border-lab-border last:border-b-0 hover:bg-lab-canvas/60 transition-colors"
                              >
                                <td className="py-3.5 px-3 font-bold text-lab-text">
                                  {student.name}
                                </td>
                                <td className="py-3.5 px-3 text-sm font-semibold text-lab-muted">
                                  {student.turma || "—"}
                                </td>
                                <td className="py-3.5 px-3 text-sm font-bold text-lab-text">
                                  {student.activitiesCount}
                                </td>
                                <td className="py-3.5 px-3 text-sm font-bold text-lab-success-text">
                                  {student.totalCorrect}
                                </td>
                                <td className="py-3.5 px-3 text-sm font-bold text-lab-error-text">
                                  {student.totalErrors}
                                </td>
                                <td className="py-3.5 px-3">
                                  {student.accuracyPercent === null ? (
                                    <span className="text-xs text-lab-muted font-semibold">
                                      Sem dados
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-2 min-w-[110px]">
                                      <div className="flex-1 h-2 rounded-full bg-lab-canvas border border-lab-border overflow-hidden">
                                        <div
                                          className="h-full bg-lab-primary-strong"
                                          style={{
                                            width: `${student.accuracyPercent}%`,
                                          }}
                                        />
                                      </div>
                                      <span className="text-xs font-extrabold text-lab-text">
                                        {student.accuracyPercent}%
                                      </span>
                                    </div>
                                  )}
                                </td>
                                <td className="py-3.5 px-3 text-sm font-semibold text-lab-text">
                                  {formatDuration(student.totalDurationSeconds)}
                                </td>
                                <td className="py-3.5 px-3 text-sm font-extrabold text-lab-amber-text">
                                  {student.xp} XP
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-lab-border pt-6">
                    <h2 className="text-lg font-extrabold text-lab-text mb-3">
                      Histórico Recente de Atividades
                    </h2>
                    {filteredAttempts.length === 0 ? (
                      <p className="py-8 text-center text-sm text-lab-muted font-semibold">
                        Nenhuma atividade registrada até o momento.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-lab-border text-xs uppercase font-extrabold text-lab-muted">
                              <th className="py-3 px-3">Data</th>
                              <th className="py-3 px-3">Aluno</th>
                              <th className="py-3 px-3">Jogo</th>
                              <th className="py-3 px-3">Atividade</th>
                              <th className="py-3 px-3">Acertos / Erros</th>
                              <th className="py-3 px-3">Tempo</th>
                              <th className="py-3 px-3">XP</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredAttempts.map((att) => (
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
                                <td className="py-3 px-3 text-sm font-bold text-lab-text">
                                  {att.studentName}
                                </td>
                                <td className="py-3 px-3">
                                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-lab-tint border border-lab-border text-lab-primary-strong">
                                    {formatGameLabel(att.game_type)}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-sm font-semibold text-lab-muted">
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
                                <td className="py-3 px-3 text-sm font-semibold text-lab-text">
                                  {formatDuration(att.duration_seconds)}
                                </td>
                                <td className="py-3 px-3 text-sm font-extrabold text-lab-amber-text">
                                  {att.score_xp > 0 ? `+${att.score_xp} XP` : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </>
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
