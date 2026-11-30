"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Search,
  Edit3,
  Trash2,
  KeyRound,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  AlertCircle,
  Shuffle,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/header";
import { UserProfile } from "@/lib/supabase";
import { useAuth } from "@/providers/auth-provider";

function suggestUsername(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "");
}

function generateRandomPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export default function AdminAlunosPage() {
  const { isAdmin, isLoading: authLoading } = useAuth();
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTurma, setSelectedTurma] = useState("todas");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<UserProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

  const [formName, setFormName] = useState("");
  const [formUsername, setFormUsername] = useState("");
  const [formTurma, setFormTurma] = useState("");
  const [formPin, setFormPin] = useState("");
  const [formActive, setFormActive] = useState(true);
  const [formXp, setFormXp] = useState("0");
  const [usernameEditedManually, setUsernameEditedManually] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (text: string, type: "success" | "error") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/admin/students", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || "Não foi possível carregar os alunos.");
        setStudents([]);
        return;
      }
      setStudents(data.students || []);
    } catch {
      setErrorBanner("Erro de conexão ao carregar lista de alunos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !isAdmin) return;
    let active = true;

    fetch("/api/admin/students", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorBanner(data.error || "Não foi possível carregar os alunos.");
          setStudents([]);
          return;
        }
        setErrorBanner(null);
        setStudents(data.students || []);
      })
      .catch(() => {
        if (active) {
          setErrorBanner("Erro de conexão ao carregar lista de alunos.");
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
    students.forEach((s) => {
      if (s.turma) set.add(s.turma);
    });
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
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
  }, [students, searchTerm, selectedTurma]);

  const totalXp = useMemo(
    () => students.reduce((acc, s) => acc + (s.xp || 0), 0),
    [students]
  );

  const activeCount = useMemo(
    () => students.filter((s) => s.is_active).length,
    [students]
  );

  const openCreateModal = () => {
    setEditingStudent(null);
    setFormName("");
    setFormUsername("");
    setFormTurma("");
    setFormPin(generateRandomPin());
    setFormActive(true);
    setFormXp("0");
    setUsernameEditedManually(false);
    setIsFormOpen(true);
  };

  const openEditModal = (student: UserProfile) => {
    setEditingStudent(student);
    setFormName(student.name);
    setFormUsername(student.username);
    setFormTurma(student.turma || "");
    setFormPin("");
    setFormActive(student.is_active);
    setFormXp(String(student.xp ?? 0));
    setUsernameEditedManually(true);
    setIsFormOpen(true);
  };

  const handleNameChange = (value: string) => {
    setFormName(value);
    if (!editingStudent && !usernameEditedManually) {
      setFormUsername(suggestUsername(value));
    }
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (editingStudent) {
        const payload: Record<string, unknown> = {
          name: formName.trim(),
          turma: formTurma.trim() || null,
          is_active: formActive,
          xp: Math.max(0, parseInt(formXp, 10) || 0),
        };
        if (formPin.trim()) {
          payload.pin = formPin.trim();
        }

        const res = await fetch(`/api/admin/students/${editingStudent.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "Erro ao atualizar aluno.", "error");
          return;
        }

        setStudents((prev) =>
          prev.map((item) => (item.id === editingStudent.id ? data.student : item))
        );
        showToast("Dados do aluno atualizados com sucesso.", "success");
        setIsFormOpen(false);
      } else {
        const res = await fetch("/api/admin/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formName.trim(),
            username: formUsername.trim(),
            turma: formTurma.trim(),
            pin: formPin.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "Erro ao cadastrar aluno.", "error");
          return;
        }

        setStudents((prev) => [data.student, ...prev]);
        showToast(
          `Aluno "${data.student.name}" cadastrado! Usuário: ${data.student.username}`,
          "success"
        );
        setIsFormOpen(false);
      }
    } catch {
      showToast("Erro de rede ao salvar aluno.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (student: UserProfile) => {
    try {
      const res = await fetch(`/api/admin/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !student.is_active }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Não foi possível alterar o status.", "error");
        return;
      }
      setStudents((prev) =>
        prev.map((item) => (item.id === student.id ? data.student : item))
      );
      showToast(
        data.student.is_active
          ? `Acesso de ${student.name} reativado.`
          : `Acesso de ${student.name} desativado.`,
        "success"
      );
    } catch {
      showToast("Erro de conexão.", "error");
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/students/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Erro ao excluir aluno.", "error");
        return;
      }
      setStudents((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast(`Aluno ${deleteTarget.name} removido.`, "success");
      setDeleteTarget(null);
    } catch {
      showToast("Erro ao remover aluno.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-10 flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-lab-lavender-text">
              <ShieldCheck className="w-4 h-4" />
              <span>Painel Administrativo</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-lab-text">
              Gestão de Alunos e PINs
            </h1>
            <p className="text-sm md:text-base text-lab-muted font-semibold">
              Cadastre alunos com usuário simples e PIN numérico, acompanhe o XP e gerencie acessos.
            </p>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={fetchStudents}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-lab-surface hover:bg-lab-tint border border-lab-border text-lab-text font-bold text-sm transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Atualizar</span>
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] font-bold text-sm transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Novo Aluno</span>
              </button>
            </div>
          )}
        </div>

        {toast && (
          <div
            role="status"
            className={`p-4 rounded-xl border font-semibold text-sm flex items-center justify-between gap-3 ${
              toast.type === "success"
                ? "bg-lab-success-bg border-lab-success-border text-lab-success-text"
                : "bg-lab-error-bg border-lab-error-border text-lab-error-text"
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!authLoading && !isAdmin ? (
          <div className="bg-lab-surface border border-lab-border rounded-2xl p-8 flex flex-col items-center text-center gap-4 max-w-xl mx-auto my-8">
            <div className="w-14 h-14 rounded-2xl bg-lab-lavender-bg border border-lab-lavender-border/50 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7 text-lab-lavender-text" />
            </div>
            <h2 className="text-xl font-bold text-lab-text">
              Acesso exclusivo para administradores
            </h2>
            <p className="text-sm text-lab-muted font-semibold">
              Entre com sua conta de administrador (e-mail e senha forte) para visualizar e gerenciar a lista de alunos.
            </p>
            <Link
              href="/admin/login?redirect=/admin/alunos"
              className="bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] px-6 py-3 rounded-xl font-bold text-sm transition-colors"
            >
              Ir para Login Admin
            </Link>
          </div>
        ) : (
          <>
            {errorBanner && (
              <div className="p-4 rounded-xl bg-lab-error-bg border border-lab-error-border text-lab-error-text text-sm font-semibold flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 mt-0.5" />
                <span>{errorBanner}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-tint border border-lab-border flex items-center justify-center">
                  <Users className="w-6 h-6 text-lab-primary-strong" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Total de Alunos
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {students.length}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-success-bg border border-lab-success-border/50 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-lab-success-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    Alunos Ativos
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {activeCount}
                  </p>
                </div>
              </div>

              <div className="bg-lab-surface border border-lab-border rounded-2xl p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-lab-amber-bg border border-lab-amber-border/50 flex items-center justify-center">
                  <KeyRound className="w-6 h-6 text-lab-amber-text" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-lab-muted">
                    XP Acumulado Geral
                  </p>
                  <p className="text-2xl font-extrabold text-lab-text">
                    {totalXp.toLocaleString("pt-BR")} XP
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
                    placeholder="Buscar por nome, usuário ou turma..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong transition-colors"
                  />
                </div>

                <select
                  value={selectedTurma}
                  onChange={(e) => setSelectedTurma(e.target.value)}
                  aria-label="Filtrar por turma"
                  className="px-4 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong transition-colors cursor-pointer"
                >
                  <option value="todas">Todas as turmas</option>
                  {turmas.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  <option value="sem-turma">Sem turma definida</option>
                </select>
              </div>

              {loading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-lab-muted font-semibold">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Carregando alunos...</span>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center gap-3">
                  <Users className="w-10 h-10 text-lab-muted" />
                  <p className="text-base font-bold text-lab-text">
                    Nenhum aluno encontrado
                  </p>
                  <p className="text-sm text-lab-muted font-semibold">
                    Clique em &ldquo;Novo Aluno&rdquo; para criar o primeiro acesso com PIN.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-lab-border text-xs uppercase font-extrabold text-lab-muted">
                        <th className="py-3 px-3">Aluno</th>
                        <th className="py-3 px-3">Usuário (Login)</th>
                        <th className="py-3 px-3">Turma</th>
                        <th className="py-3 px-3">XP Total</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStudents.map((student) => (
                        <tr
                          key={student.id}
                          className="border-b border-lab-border last:border-b-0 hover:bg-lab-canvas/60 transition-colors"
                        >
                          <td className="py-4 px-3 font-bold text-lab-text">
                            {student.name}
                          </td>
                          <td className="py-4 px-3">
                            <code className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-lab-tint border border-lab-border text-lab-primary-strong">
                              {student.username}
                            </code>
                          </td>
                          <td className="py-4 px-3 text-sm font-semibold text-lab-muted">
                            {student.turma || "—"}
                          </td>
                          <td className="py-4 px-3 text-sm font-extrabold text-lab-text">
                            {student.xp} XP
                          </td>
                          <td className="py-4 px-3">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(student)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                                student.is_active
                                  ? "bg-lab-success-bg border-lab-success-border text-lab-success-text"
                                  : "bg-lab-error-bg border-lab-error-border text-lab-error-text"
                              }`}
                            >
                              {student.is_active ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Ativo</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Inativo</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-4 px-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(student)}
                                title="Editar aluno ou redefinir PIN"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lab-tint hover:bg-lab-border/70 border border-lab-border text-lab-text text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Editar / PIN</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(student)}
                                title="Excluir aluno"
                                aria-label={`Excluir ${student.name}`}
                                className="p-2 rounded-lg bg-lab-error-bg hover:bg-lab-error-border/30 border border-lab-error-border text-lab-error-text transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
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
      </main>

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121926]/70"
          onClick={() => !isSaving && setIsFormOpen(false)}
        >
          <div
            className="bg-lab-surface border border-lab-border text-lab-text w-full max-w-[480px] rounded-2xl p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-lab-border pb-4">
              <h2 className="text-xl font-extrabold text-lab-text">
                {editingStudent ? "Editar Aluno / Redefinir PIN" : "Cadastrar Novo Aluno"}
              </h2>
              <button
                type="button"
                onClick={() => !isSaving && setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-lab-muted hover:text-lab-text hover:bg-lab-tint cursor-pointer"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Maria Clara Oliveira"
                  value={formName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  Usuário / Matrícula de Login
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingStudent)}
                  placeholder="ex: maria.oliveira"
                  value={formUsername}
                  onChange={(e) => {
                    setUsernameEditedManually(true);
                    setFormUsername(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-mono text-sm font-semibold focus:outline-none focus:border-lab-primary-strong disabled:opacity-60"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  Turma (opcional)
                </label>
                <input
                  type="text"
                  placeholder="ex: Robótica Turma A - Manhã"
                  value={formTurma}
                  onChange={(e) => setFormTurma(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-semibold focus:outline-none focus:border-lab-primary-strong"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-bold text-lab-text">
                  {editingStudent
                    ? "Novo PIN (deixe em branco para manter o atual)"
                    : "PIN de Acesso (4 a 6 dígitos)"}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required={!editingStudent}
                    placeholder={editingStudent ? "Opcional: ex: 4821" : "ex: 1234"}
                    value={formPin}
                    onChange={(e) =>
                      setFormPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-mono text-base tracking-widest font-bold focus:outline-none focus:border-lab-primary-strong"
                  />
                  <button
                    type="button"
                    onClick={() => setFormPin(generateRandomPin())}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-lab-tint hover:bg-lab-border/70 border border-lab-border text-lab-text text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>Gerar</span>
                  </button>
                </div>
              </div>

              {editingStudent && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-bold text-lab-text">
                      XP Atual
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={formXp}
                      onChange={(e) => setFormXp(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-bold focus:outline-none focus:border-lab-primary-strong"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-bold text-lab-text">
                      Situação
                    </label>
                    <select
                      value={formActive ? "ativo" : "inativo"}
                      onChange={(e) => setFormActive(e.target.value === "ativo")}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-lab-canvas border border-lab-border text-lab-text text-sm font-bold focus:outline-none focus:border-lab-primary-strong cursor-pointer"
                    >
                      <option value="ativo">Ativo</option>
                      <option value="inativo">Inativo</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-lab-border">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  disabled={isSaving}
                  className="px-4 py-2.5 rounded-xl bg-lab-tint hover:bg-lab-border/70 text-lab-text text-sm font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-lab-primary-strong hover:bg-lab-primary dark:bg-lab-primary dark:hover:bg-lab-primary-strong text-white dark:text-[#121926] text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSaving
                    ? "Salvando..."
                    : editingStudent
                    ? "Salvar Alterações"
                    : "Cadastrar Aluno"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121926]/70"
          onClick={() => !isSaving && setDeleteTarget(null)}
        >
          <div
            className="bg-lab-surface border border-lab-border text-lab-text w-full max-w-[420px] rounded-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-lab-text">
              Confirmar exclusão
            </h2>
            <p className="text-sm text-lab-muted font-semibold">
              Tem certeza que deseja remover o aluno{" "}
              <strong className="text-lab-text">{deleteTarget.name}</strong> (
              {deleteTarget.username})? Todo o histórico e acesso serão apagados.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isSaving}
                className="px-4 py-2.5 rounded-xl bg-lab-tint hover:bg-lab-border/70 text-lab-text text-sm font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteStudent}
                disabled={isSaving}
                className="px-4 py-2.5 rounded-xl bg-lab-error-text hover:opacity-90 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {isSaving ? "Excluindo..." : "Excluir Aluno"}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
        <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-6 text-center text-sm font-semibold text-lab-muted">
          <p>LabApp — Projeto LabiNEC (UFC / SMD)</p>
        </div>
      </footer>
    </div>
  );
}
