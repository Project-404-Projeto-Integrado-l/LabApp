"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  KeyRound,
  User,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ShieldCheck,
  AlertCircle,
  Loader2,
  GraduationCap,
} from "lucide-react";
import { Header } from "@/components/header";
import { useAuth } from "@/providers/auth-provider";

type AuthMode = "login" | "register";

function StudentLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/";
  const { setProfileDirect, refreshProfile } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [turma, setTurma] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePinChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "").slice(0, 6);
    setPin(digitsOnly);
  };

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg("Informe seu nome (mínimo 2 caracteres).");
      return;
    }

    if (!/^\d{4,6}$/.test(pin)) {
      setErrorMsg("Digite um PIN numérico de 4 a 6 dígitos.");
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint =
        mode === "register"
          ? "/api/auth/student-register"
          : "/api/auth/student-login";

      const payload =
        mode === "register"
          ? { name: name.trim(), pin, turma: turma.trim() }
          : { name: name.trim(), pin };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(
          data.error ||
            (mode === "register"
              ? "Não foi possível concluir o cadastro."
              : "Não foi possível entrar. Verifique nome e PIN.")
        );
        return;
      }

      if (data.profile) {
        setProfileDirect(data.profile);
      } else {
        await refreshProfile();
      }

      router.push(redirectTarget.startsWith("/") ? redirectTarget : "/");
      router.refresh();
    } catch {
      setErrorMsg("Erro de conexão com o servidor. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[460px] bg-lab-surface border border-lab-border rounded-2xl p-8 flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center items-center">
        <div className="w-16 h-16 rounded-2xl bg-lab-tint border border-lab-border flex items-center justify-center mb-1">
          {mode === "register" ? (
            <UserPlus className="w-8 h-8 text-lab-primary-strong" />
          ) : (
            <KeyRound className="w-8 h-8 text-lab-primary-strong" />
          )}
        </div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-lab-text">
          {mode === "register" ? "Cadastro de Aluno" : "Entrar no LabApp"}
        </h1>
        <p className="text-sm text-lab-muted font-semibold">
          {mode === "register"
            ? "Crie seu acesso rápido com seu nome e um PIN numérico de 4 a 6 dígitos."
            : "Informe seu nome e seu PIN numérico para acessar os jogos e salvar seu XP."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-lab-canvas border border-lab-border">
        <button
          type="button"
          onClick={() => handleModeSwitch("login")}
          className={`py-2.5 px-3 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
            mode === "login"
              ? "bg-lab-primary-strong text-lab-primary-btn-text"
              : "text-lab-muted hover:text-lab-text"
          }`}
        >
          Já tenho conta
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch("register")}
          className={`py-2.5 px-3 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
            mode === "register"
              ? "bg-lab-primary-strong text-lab-primary-btn-text"
              : "text-lab-muted hover:text-lab-text"
          }`}
        >
          Cadastrar aluno
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-xl bg-lab-error-bg border border-lab-error-border text-lab-error-text text-sm font-semibold"
        >
          <AlertCircle className="w-5 h-5 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="student-name"
            className="text-sm font-bold text-lab-text"
          >
            Nome
          </label>
          <div className="relative">
            <User className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="student-name"
              type="text"
              autoComplete="name"
              placeholder="ex: João Silva"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-semibold focus:outline-none focus:border-lab-primary-strong transition-colors"
            />
          </div>
        </div>

        {mode === "register" && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="student-turma"
              className="text-sm font-bold text-lab-text"
            >
              Turma (opcional)
            </label>
            <div className="relative">
              <GraduationCap className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="student-turma"
                type="text"
                placeholder="ex: Turma A - Manhã"
                value={turma}
                onChange={(e) => setTurma(e.target.value)}
                disabled={isSubmitting}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-semibold focus:outline-none focus:border-lab-primary-strong transition-colors"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="student-pin"
            className="text-sm font-bold text-lab-text"
          >
            {mode === "register"
              ? "Crie seu PIN (4 a 6 dígitos)"
              : "PIN de Acesso (4 a 6 dígitos)"}
          </label>
          <div className="relative">
            <KeyRound className="w-5 h-5 text-lab-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="student-pin"
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              autoComplete="current-password"
              placeholder="••••"
              maxLength={6}
              value={pin}
              onChange={(e) => handlePinChange(e.target.value)}
              disabled={isSubmitting}
              className="w-full pl-11 pr-12 py-3 rounded-xl bg-lab-canvas border border-lab-border text-lab-text font-mono text-lg tracking-widest font-bold focus:outline-none focus:border-lab-primary-strong transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              aria-label={showPin ? "Ocultar PIN" : "Mostrar PIN"}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-lab-muted hover:text-lab-text cursor-pointer"
            >
              {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full bg-lab-primary-strong hover:bg-lab-primary text-lab-primary-btn-text py-3.5 px-6 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{mode === "register" ? "Cadastrando..." : "Entrando..."}</span>
            </>
          ) : mode === "register" ? (
            <>
              <UserPlus className="w-5 h-5" />
              <span>Criar Conta e Entrar</span>
            </>
          ) : (
            <>
              <LogIn className="w-5 h-5" />
              <span>Entrar no LabApp</span>
            </>
          )}
        </button>
      </form>

      <div className="border-t border-lab-border pt-4 flex flex-col items-center gap-2 text-center">
        <span className="text-xs font-semibold text-lab-muted">
          {mode === "login"
            ? "Esqueceu seu PIN? Peça ao professor para redefinir."
            : "O cadastro público é exclusivo para alunos."}
        </span>
        <Link
          href="/admin/login"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-lab-lavender-text hover:underline"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Sou professor / administrador</span>
        </Link>
      </div>
    </div>
  );
}

export default function StudentLoginPage() {
  return (
    <div className="relative min-h-screen bg-lab-canvas text-lab-text font-sans flex flex-col justify-between">
      <div className="absolute inset-0 opacity-55 dark:opacity-35 pointer-events-none lab-dot-grid" />

      <Header />

      <main className="relative z-10 flex-1 max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-12 flex items-center justify-center">
        <Suspense
          fallback={
            <div className="w-full max-w-[460px] bg-lab-surface border border-lab-border rounded-2xl p-8 text-center font-semibold text-lab-muted">
              Carregando tela de acesso...
            </div>
          }
        >
          <StudentLoginForm />
        </Suspense>
      </main>

      <footer className="relative z-10 border-t border-lab-border bg-lab-surface/60">
        <div className="max-w-[1216px] w-full mx-auto px-6 lg:px-0 py-6 text-center text-sm font-semibold text-lab-muted">
          <p>LabApp — Projeto LabiNEC (UFC / SMD)</p>
        </div>
      </footer>
    </div>
  );
}
